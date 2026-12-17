import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { INDIAN_MOBILE_REGEX, normalizeIndianMobile } from "@/lib/validation";
import { syncCrmLeadFromTouchpoint } from "@/lib/crm-and-compliance";
import { resolveLeadAttribution } from "@/lib/integrations/ads-platform";
import {
  AFFILIATE_CLICK_COOKIE_NAME,
  AFFILIATE_COOKIE_NAME,
  attributeAffiliateRegistration,
  resolveApprovedAffiliate,
} from "@/lib/affiliate-service";
import { recordAuditLog } from "@/lib/audit";

const captureSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  segmentInterest: z.string().trim().max(120).optional(),
  utmSource: z.string().trim().max(100).optional(),
  utmMedium: z.string().trim().max(100).optional(),
  utmCampaign: z.string().trim().max(150).optional(),
  utmContent: z.string().trim().max(150).optional(),
  value1: z.string().trim().max(180).optional(),
  value2: z.string().trim().max(180).optional(),
  value3: z.string().trim().max(180).optional(),
  value4: z.string().trim().max(180).optional(),
  value5: z.string().trim().max(180).optional(),
  sourcePage: z.string().trim().max(300).optional(),
  gclid: z.string().trim().max(150).optional(),
  fbclid: z.string().trim().max(150).optional(),
  adCampaignId: z.string().trim().max(80).optional(),
      landingUrl: z.string().trim().max(300).optional(),
      notes: z.string().trim().max(1000).optional(),
      affiliateCode: z.string().trim().max(40).optional(),
    });

function buildCorsHeaders(origin: string | null) {
  const allowed =
    origin &&
    (origin.includes("yourcompany.com") ||
      origin.includes("hostingersite.com") ||
      origin.includes("localhost"))
      ? origin
      : "https://yourcompany.com";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(req.headers.get("origin")),
  });
}

/**
 * Public Lead Capture Endpoint for landing pages (including https://yourcompany.com/free-trial).
 * Saves all UTM parameters (value1..value5), sets initial status NEW/FRESH, and auto-assigns via TL leave-aware round-robin.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const corsHeaders = buildCorsHeaders(origin);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`lead_capture:${ip}`, 25, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429, headers: corsHeaders }
    );
  }

  try {
    const raw = (await req.json()) as Record<string, unknown>;
    const sp = req.nextUrl.searchParams;
    const normalizedInput = {
      fullName: raw.fullName ?? raw.name ?? raw.full_name,
      mobile: raw.mobile ?? raw.phone ?? raw.phone_number,
      email: raw.email ?? "",
      segmentInterest: raw.segmentInterest ?? raw.segment,
      utmSource: raw.utmSource ?? raw.utm_source ?? sp.get("utm_source") ?? undefined,
      utmMedium: raw.utmMedium ?? raw.utm_medium ?? sp.get("utm_medium") ?? undefined,
      utmCampaign: raw.utmCampaign ?? raw.utm_campaign ?? sp.get("utm_campaign") ?? undefined,
      utmContent: raw.utmContent ?? raw.utm_content ?? sp.get("utm_content") ?? undefined,
      value1: raw.value1 ?? raw.creative ?? sp.get("value1") ?? undefined,
      value2: raw.value2 ?? raw.keyword ?? sp.get("value2") ?? undefined,
      value3: raw.value3 ?? raw.placement ?? sp.get("value3") ?? undefined,
      value4: raw.value4 ?? raw.device ?? sp.get("value4") ?? undefined,
      value5: raw.value5 ?? sp.get("value5") ?? undefined,
      sourcePage:
        raw.sourcePage ??
        raw.source_page ??
        sp.get("source_page") ??
        raw.landingUrl ??
        "https://yourcompany.com/free-trial",
      gclid: raw.gclid ?? sp.get("gclid") ?? undefined,
      fbclid: raw.fbclid ?? sp.get("fbclid") ?? undefined,
      adCampaignId: raw.adCampaignId ?? raw.ad_campaign_id ?? sp.get("ad_campaign_id") ?? undefined,
      landingUrl:
        raw.landingUrl ??
        raw.landing_url ??
        "https://yourcompany.com/free-trial",
      notes: raw.notes ?? raw.message,
      affiliateCode:
        raw.affiliateCode ??
        raw.ref ??
        sp.get("ref") ??
        req.cookies.get(AFFILIATE_COOKIE_NAME)?.value ??
        undefined,
    };

    const parsed = captureSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid lead payload" },
        { status: 400, headers: corsHeaders }
      );
    }

    const d = parsed.data;
    const attrib = await resolveLeadAttribution({
      utmSource: d.utmSource,
      utmMedium: d.utmMedium,
      utmCampaign: d.utmCampaign,
      utmContent: d.utmContent,
      gclid: d.gclid,
      fbclid: d.fbclid,
      adCampaignId: d.adCampaignId,
      landingUrl: d.landingUrl,
      fallbackSource: "FREE_TRIAL",
    });

    const affPartner = d.affiliateCode
      ? await resolveApprovedAffiliate(d.affiliateCode)
      : null;
    const affClickId = req.cookies.get(AFFILIATE_CLICK_COOKIE_NAME)?.value || null;
    const isAffLead = Boolean(affPartner);

    const emailVal = d.email || `${d.mobile}@lead.yourcompany.com`;
    const leadId = await syncCrmLeadFromTouchpoint({
      fullName: d.fullName,
      mobile: d.mobile,
      email: emailVal,
      source: isAffLead
        ? "AFFILIATE"
        : (attrib.crmSource as
            | "FREE_TRIAL"
            | "CONTACT_US"
            | "WEBSITE_REGISTRATION"
            | "GOOGLE_ADS"
            | "META_ADS"
            | "AD_LANDING"),
      status: "NEW",
      callStatus: "FRESH",
      segmentInterest: d.segmentInterest || undefined,
      notes: d.notes || undefined,
      adCampaignId: attrib.adCampaignId,
      adPlatform: isAffLead ? "AFFILIATE" : attrib.adPlatform,
      affiliatePartnerId: affPartner?.id ?? null,
      affiliateCode: affPartner?.affiliateCode ?? null,
      affiliateClickId: affClickId,
      utmSource: d.utmSource || attrib.utmSource,
      utmMedium: d.utmMedium || attrib.utmMedium,
      utmCampaign: d.utmCampaign || attrib.utmCampaign,
      utmContent: d.utmContent,
      value1: d.value1,
      value2: d.value2,
      value3: d.value3,
      value4: d.value4,
      value5: d.value5,
      sourcePage: d.sourcePage,
      gclid: d.gclid,
      fbclid: d.fbclid,
      landingUrl: d.landingUrl,
      campaignCoordinatorId: attrib.campaignCoordinatorId,
      activitySummary: isAffLead && affPartner
        ? `Affiliate Lead captured via partner ${affPartner.affiliateCode} (${d.sourcePage || "Landing Form"}).`
        : `Fresh landing lead captured (${d.sourcePage || "Landing Form"}) with tracking values.`,
    });

    if (affPartner && leadId) {
      await attributeAffiliateRegistration({
        affiliateCode: affPartner.affiliateCode,
        clickEventId: affClickId,
        leadId,
        stage: "INCOMPLETE_LEAD",
        fullName: d.fullName,
        email: emailVal,
        mobile: d.mobile,
        ipAddress: ip,
        userAgent: req.headers.get("user-agent"),
      }).catch(() => null);
    }

    await recordAuditLog({
      actorType: "SYSTEM",
      action: "LANDING_LEAD_CAPTURED",
      entityType: "CrmLead",
      entityId: leadId || undefined,
      ipAddress: ip,
      details: {
        sourcePage: d.sourcePage,
        value1: d.value1,
        value2: d.value2,
        value3: d.value3,
        value4: d.value4,
        value5: d.value5,
      },
    });

    return NextResponse.json(
      { success: true, leadId, status: "FRESH" },
      { status: 201, headers: corsHeaders }
    );
  } catch (err) {
    console.error("POST /api/leads/capture error:", err);
    return NextResponse.json(
      { error: "Unable to capture lead" },
      { status: 500, headers: corsHeaders }
    );
  }
}
