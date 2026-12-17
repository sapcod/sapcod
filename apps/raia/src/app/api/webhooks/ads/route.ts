import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { resolveLeadAttribution } from "@/lib/integrations/ads-platform";
import { syncCrmLeadFromTouchpoint } from "@/lib/crm-and-compliance";
import { normalizeIndianMobile, INDIAN_MOBILE_REGEX } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { maskSensitivePayload } from "@/lib/pii-mask";
import { trackServerConversionEvent } from "@/lib/integrations/ad-pixels";

/**
 * GET /api/webhooks/ads
 * Handles Meta Lead Ads / Facebook Graph Webhook verification challenge.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("hub.mode");
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");

  const cfg = await getEffectiveIntegrationConfigs();
  const expectedToken = cfg.meta_ads.verifyToken || "yc-meta-verify-token";

  if (mode === "subscribe" && token && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification token mismatch" }, { status: 403 });
}

interface GoogleLeadWebhookPayload {
  lead_id?: string;
  campaign_id?: string | number;
  adgroup_id?: string | number;
  creative_id?: string | number;
  google_key?: string;
  gcl_id?: string;
  user_column_data?: Array<{
    column_id?: string;
    string_value?: string;
  }>;
}

interface MetaLeadWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        leadgen_id?: string;
        form_id?: string;
        ad_id?: string;
        adgroup_id?: string;
        campaign_id?: string;
        full_name?: string;
        phone_number?: string;
        email?: string;
        segment?: string;
      };
    }>;
  }>;
  // Direct simplified JSON test format too
  platform?: string;
  fullName?: string;
  mobile?: string;
  email?: string;
  campaignId?: string;
  utmCampaign?: string;
  segment?: string;
}

/**
 * POST /api/webhooks/ads
 * Captures instant leads directly from Google Ads Lead Form Assets and Meta Instant Lead Ads,
 * attributes them to their exact AdCampaign, and routes to Dedicated Lead Coordinator in CRM.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  let body: GoogleLeadWebhookPayload & MetaLeadWebhookPayload;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const cfg = await getEffectiveIntegrationConfigs();
  const maskedPayload = JSON.stringify(maskSensitivePayload(body));

  // Detect Google Ads Lead Form Webhook
  const isGoogle = Boolean(body.google_key !== undefined || body.user_column_data || body.lead_id);
  if (isGoogle) {
    const gSecret = cfg.google_ads.webhookSecret;
    if (gSecret && body.google_key !== gSecret) {
      await prisma.webhookEvent.create({
        data: {
          provider: "GOOGLE_ADS",
          eventId: String(body.lead_id || Date.now()),
          idempotencyKey: `gads_err_${Date.now()}_${Math.random()}`,
          signatureValid: false,
          payloadJson: maskedPayload,
          status: "REJECTED",
          errorMessage: "Invalid Google Ads google_key",
        },
      });
      return NextResponse.json({ error: "Invalid google_key" }, { status: 401 });
    }

    const cols = body.user_column_data || [];
    const pick = (keys: string[]) =>
      cols.find((c) => keys.includes((c.column_id || "").toUpperCase()))?.string_value?.trim() || "";

    const fullName = pick(["FULL_NAME", "FIRST_NAME", "NAME"]) || "Google Ad Lead";
    const rawMobile = pick(["PHONE_NUMBER", "MOBILE", "PHONE"]);
    const mobile = normalizeIndianMobile(rawMobile || "9800000000");
    const email = pick(["EMAIL"]) || `gads.${mobile}@lead.yourcompany.com`;
    const segment = pick(["SEGMENT", "SERVICE", "TRADING_INTEREST"]) || "Nifty Options";

    if (!INDIAN_MOBILE_REGEX.test(mobile)) {
      return NextResponse.json({ error: "Valid 10-digit Indian mobile missing in Google lead" }, { status: 400 });
    }

    const idemKey = `gads:${body.lead_id || `${mobile}_${body.campaign_id || "none"}`}`;
    const dup = await prisma.webhookEvent.findUnique({ where: { idempotencyKey: idemKey } });
    if (dup) return NextResponse.json({ ok: true, duplicate: true });

    await prisma.webhookEvent.create({
      data: {
        provider: "GOOGLE_ADS",
        eventId: String(body.lead_id || mobile),
        idempotencyKey: idemKey,
        signatureValid: true,
        payloadJson: maskedPayload,
        status: "RECEIVED",
      },
    });

    const attrib = await resolveLeadAttribution({
      utmSource: "google",
      utmMedium: "lead_form",
      utmCampaign: body.campaign_id ? `gads_${body.campaign_id}` : undefined,
      gclid: body.gcl_id || body.lead_id,
      fallbackSource: "GOOGLE_ADS",
    });

    const leadId = await syncCrmLeadFromTouchpoint({
      fullName,
      mobile,
      email,
      source: "GOOGLE_ADS",
      status: "NEW",
      priority: "HIGH",
      segmentInterest: segment,
      adCampaignId: attrib.adCampaignId,
      adPlatform: "GOOGLE_ADS",
      utmSource: attrib.utmSource,
      utmMedium: attrib.utmMedium,
      utmCampaign: attrib.utmCampaign,
      gclid: attrib.gclid,
      campaignCoordinatorId: attrib.campaignCoordinatorId,
      notes: `Google Ads Instant Lead Form (${body.lead_id || "webhook"})`,
      activitySummary: `Google Ads Lead Form captured (${attrib.utmCampaign || "Direct Campaign"})`,
    });

    await prisma.webhookEvent.update({
      where: { idempotencyKey: idemKey },
      data: { status: "PROCESSED", processedAt: new Date() },
    });

    await trackServerConversionEvent({
      eventName: "Lead",
      eventId: `wh_gads_${body.lead_id || leadId}`,
      email,
      mobile,
      fullName,
      contentName: segment,
      adPlatform: "GOOGLE_ADS",
      gclid: attrib.gclid,
    });

    await recordAuditLog({
      actorType: "WEBHOOK",
      action: "GOOGLE_ADS_LEAD_WEBHOOK",
      entityType: "CrmLead",
      entityId: leadId,
      details: { campaignId: body.campaign_id, adCampaignId: attrib.adCampaignId },
    });

    return NextResponse.json({ ok: true, leadId, platform: "GOOGLE_ADS" });
  }

  // Meta Lead Ads Webhook
  const sigHeader = req.headers.get("x-hub-signature-256");
  const appSecret = cfg.meta_ads.appSecret;
  if (appSecret && sigHeader) {
    const expected = `sha256=${crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
    const a = Buffer.from(sigHeader.trim());
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Invalid x-hub-signature-256" }, { status: 401 });
    }
  } else if (cfg.meta_ads.provider === "meta_ads" && appSecret && !sigHeader) {
    return NextResponse.json({ error: "Missing Meta webhook signature" }, { status: 401 });
  }

  const changeVal = body.entry?.[0]?.changes?.[0]?.value;
  const fullName = changeVal?.full_name || body.fullName || "Meta Ad Lead";
  const mobile = normalizeIndianMobile(changeVal?.phone_number || body.mobile || "");
  const email = (changeVal?.email || body.email || `meta.${mobile || "lead"}@lead.yourcompany.com`).toLowerCase();
  const campRef = changeVal?.campaign_id ? `meta_${changeVal.campaign_id}` : body.utmCampaign || body.campaignId;
  const segment = changeVal?.segment || body.segment || "Equity Cash";

  if (!INDIAN_MOBILE_REGEX.test(mobile)) {
    return NextResponse.json({ error: "Valid 10-digit Indian mobile missing in Meta lead" }, { status: 400 });
  }

  const eventRef = changeVal?.leadgen_id || `${mobile}_${campRef || Date.now()}`;
  const idemKey = `meta:${eventRef}`;
  const dup = await prisma.webhookEvent.findUnique({ where: { idempotencyKey: idemKey } });
  if (dup) return NextResponse.json({ ok: true, duplicate: true });

  await prisma.webhookEvent.create({
    data: {
      provider: "META_ADS",
      eventId: String(eventRef),
      idempotencyKey: idemKey,
      signatureValid: true,
      payloadJson: maskedPayload,
      status: "RECEIVED",
    },
  });

  const attrib = await resolveLeadAttribution({
    utmSource: "meta",
    utmMedium: "lead_ad",
    utmCampaign: campRef || undefined,
    fbclid: changeVal?.leadgen_id,
    adCampaignId: body.campaignId || undefined,
    fallbackSource: "META_ADS",
  });

  const leadId = await syncCrmLeadFromTouchpoint({
    fullName,
    mobile,
    email,
    source: "META_ADS",
    status: "NEW",
    priority: "HIGH",
    segmentInterest: segment,
    adCampaignId: attrib.adCampaignId,
    adPlatform: "META_ADS",
    utmSource: attrib.utmSource,
    utmMedium: attrib.utmMedium,
    utmCampaign: attrib.utmCampaign,
    fbclid: attrib.fbclid,
    campaignCoordinatorId: attrib.campaignCoordinatorId,
    notes: `Meta Lead Ad Form (${eventRef})`,
    activitySummary: `Meta Lead Ad captured (${attrib.utmCampaign || "Instant Form"})`,
  });

  await prisma.webhookEvent.update({
    where: { idempotencyKey: idemKey },
    data: { status: "PROCESSED", processedAt: new Date() },
  });

  await trackServerConversionEvent({
    eventName: "Lead",
    eventId: `wh_meta_${eventRef}`,
    email,
    mobile,
    fullName,
    contentName: segment,
    adPlatform: "META_ADS",
    fbclid: attrib.fbclid,
  });

  await recordAuditLog({
    actorType: "WEBHOOK",
    action: "META_ADS_LEAD_WEBHOOK",
    entityType: "CrmLead",
    entityId: leadId,
    details: { eventRef, adCampaignId: attrib.adCampaignId },
  });

  return NextResponse.json({ ok: true, leadId, platform: "META_ADS" });
}
