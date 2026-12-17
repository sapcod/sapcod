import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizeIndianMobile, INDIAN_MOBILE_REGEX } from "@/lib/validation";
import { getWebsiteConfig } from "@/lib/website-config";
import { sendNotification } from "@/lib/integrations/notifications";
import { renderPremiumEmail } from "@/lib/email-templates";
import { prisma } from "@/lib/db";
import { syncCrmLeadFromTouchpoint } from "@/lib/crm-and-compliance";
import { resolveLeadAttribution } from "@/lib/integrations/ads-platform";
import { trackServerConversionEvent } from "@/lib/integrations/ad-pixels";

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Full Name is required").max(120),
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().email("Enter a valid email address").max(150),
  topic: z.string().trim().min(2).max(200).default("General Advisory Inquiry"),
  message: z.string().trim().min(5, "Please describe your inquiry briefly").max(1500),
  selectedServices: z.array(z.string().trim().max(120)).max(15).optional(),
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
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`pub_contact:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid inquiry details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const siteCfg = await getWebsiteConfig();
    const ticketRef = `INQ-${Date.now().toString().slice(-6)}`;
    const isTrial =
      d.topic.toLowerCase().includes("trial") || (d.selectedServices?.length ?? 0) > 0;

    let selectedPkgNames: string[] = d.selectedServices ? [...d.selectedServices] : [];
    let primaryPkgId: string | null = null;
    let primarySegment: string | null = null;
    let expectedValue = 0;

    if (selectedPkgNames.length > 0) {
      const matchedPkgs = await prisma.package.findMany({
        where: {
          isActive: true,
          OR: [{ id: { in: selectedPkgNames } }, { name: { in: selectedPkgNames } }],
        },
        orderBy: { sortOrder: "asc" },
      });
      if (matchedPkgs.length > 0) {
        selectedPkgNames = matchedPkgs.map((p) => p.name);
        primaryPkgId = matchedPkgs[0].id;
        primarySegment =
          matchedPkgs.length > 1 ? "Multi-Segment Bundle" : matchedPkgs[0].segment;
        expectedValue = matchedPkgs.reduce(
          (sum, p) => sum + Math.round(p.baseFee * (1 + p.gstRate / 100)),
          0
        );
      } else {
        primarySegment =
          selectedPkgNames.length > 1 ? "Multi-Segment Bundle" : selectedPkgNames[0];
      }
    }

    const utmParts = [
      d.utmSource ? `utm_source=${d.utmSource}` : "",
      d.utmMedium ? `utm_medium=${d.utmMedium}` : "",
      d.utmCampaign ? `utm_campaign=${d.utmCampaign}` : "",
      d.gclid ? `gclid=${d.gclid}` : "",
      d.fbclid ? `fbclid=${d.fbclid}` : "",
    ].filter(Boolean);

    const attrib = await resolveLeadAttribution({
      utmSource: d.utmSource,
      utmMedium: d.utmMedium,
      utmCampaign: d.utmCampaign,
      utmContent: d.utmContent,
      gclid: d.gclid,
      fbclid: d.fbclid,
      adCampaignId: d.adCampaignId,
      landingUrl: d.landingUrl,
      fallbackSource: isTrial ? "FREE_TRIAL" : "CONTACT_US",
    });

    const leadSummaryLabel =
      selectedPkgNames.length > 0 ? selectedPkgNames.join(" + ") : d.topic;
    const fullNotes = [
      selectedPkgNames.length > 0 ? `Selected Services (${selectedPkgNames.length}): ${leadSummaryLabel}` : "",
      d.message,
      utmParts.length > 0 ? `Ad Attribution (${attrib.adPlatform}): ${utmParts.join(" | ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const leadId = await syncCrmLeadFromTouchpoint({
      fullName: d.fullName,
      mobile: d.mobile,
      email: d.email,
      source: attrib.crmSource as
        | "GOOGLE_ADS"
        | "META_ADS"
        | "AD_LANDING"
        | "FREE_TRIAL"
        | "CONTACT_US",
      status: isTrial ? "TRIAL_ACTIVE" : "NEW",
      priority: selectedPkgNames.length >= 2 || isTrial ? "HIGH" : "MEDIUM",
      segmentInterest: primarySegment,
      interestedPackageId: primaryPkgId,
      interestedPackageName: leadSummaryLabel,
      preferredDuration: isTrial ? "7 Days Free Trial" : null,
      expectedValue,
      notes: fullNotes,
      adCampaignId: attrib.adCampaignId,
      adPlatform: attrib.adPlatform,
      utmSource: attrib.utmSource,
      utmMedium: attrib.utmMedium,
      utmCampaign: attrib.utmCampaign,
      utmContent: attrib.utmContent,
      value1: d.value1,
      value2: d.value2,
      value3: d.value3,
      value4: d.value4,
      value5: d.value5,
      sourcePage: d.sourcePage || attrib.landingUrl,
      gclid: attrib.gclid,
      fbclid: attrib.fbclid,
      landingUrl: attrib.landingUrl,
      campaignCoordinatorId: attrib.campaignCoordinatorId,
      activitySummary: `${
        isTrial ? "7-Day Free Trial" : "Contact Inquiry"
      } (${ticketRef}) [${attrib.adPlatform}] — ${leadSummaryLabel}`,
    });

    const crmSource = attrib.crmSource;

    const pixelRes = await trackServerConversionEvent({
      eventName: "Lead",
      eventId: `lead_${ticketRef}`,
      email: d.email,
      mobile: d.mobile,
      fullName: d.fullName,
      valueInr: expectedValue || 0,
      contentName: leadSummaryLabel,
      adPlatform: attrib.adPlatform,
      fbclid: attrib.fbclid,
      gclid: attrib.gclid,
      sourceUrl: d.landingUrl || "/free-trial",
      clientIp: ip,
      userAgent: req.headers.get("user-agent"),
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorEmail: d.email,
      action: "PUBLIC_CONTACT_INQUIRY",
      entityType: "ContactInquiry",
      entityId: ticketRef,
      details: {
        fullName: d.fullName,
        mobile: d.mobile,
        topic: d.topic,
        selectedServices: selectedPkgNames,
        crmSource,
        leadId,
      },
    });

    await Promise.allSettled([
      sendNotification({
        channel: "EMAIL",
        templateKey: "CONTACT_INQUIRY_ACK",
        recipient: d.email,
        subject: `We Received Your Inquiry (${ticketRef}) — Your Company`,
        bodyText: `Dear ${d.fullName},\n\nThank you for contacting Your Company (${ticketRef}). Our research support team will respond shortly.\n\nTopic: ${d.topic}\nQuery: ${d.message}\n\nHelpline: ${siteCfg.expertPhone}`,
        bodyHtml: renderPremiumEmail({
          badge: "Inquiry Received",
          badgeTone: "blue",
          title: "We Have Received Your Message",
          greetingName: d.fullName,
          summary:
            "Thank you for reaching out. Our research support desk has logged your inquiry and will respond shortly.",
          rows: [
            { label: "Ticket Reference", value: ticketRef, mono: true },
            { label: "Topic", value: d.topic },
            { label: "Support Helpline", value: siteCfg.expertPhone },
          ],
        }),
      }),
      sendNotification({
        channel: "EMAIL",
        templateKey: "CONTACT_INQUIRY_ADMIN",
        recipient: siteCfg.supportEmail,
        subject: `New Website Contact Inquiry [${ticketRef}] from ${d.fullName}`,
        bodyText: `Name: ${d.fullName}\nMobile: ${d.mobile}\nEmail: ${d.email}\nTopic: ${d.topic}\n\nMessage:\n${d.message}`,
        bodyHtml: renderPremiumEmail({
          badge: "Website Inquiry",
          badgeTone: "amber",
          title: `Contact Inquiry · ${d.fullName}`,
          summary: d.message,
          rows: [
            { label: "Ticket Ref", value: ticketRef, mono: true },
            { label: "Name", value: d.fullName },
            { label: "Mobile", value: d.mobile },
            { label: "Email", value: d.email },
            { label: "Topic", value: d.topic },
          ],
        }),
      }),
    ]);

    return NextResponse.json({
      success: true,
      ticketRef,
      leadId,
      pixelEventId: pixelRes.eventId,
      message: "Thank you! Your message has been forwarded to our advisory support desk.",
    });
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return NextResponse.json({ error: "Failed to submit inquiry." }, { status: 500 });
  }
}
