import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { publicRegistrationSchema } from "@/lib/validation";
import { generateRegistrationId } from "@/lib/id-generator";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyRegistrationConfirmation } from "@/lib/integrations/notifications";
import { assertSameOrigin } from "@/lib/auth";
import {
  computeEndDateFromDuration,
  DEFAULT_DELIVERY_CHANNEL,
  getTodayIsoDate,
} from "@/lib/subscription-utils";
import { resolveTierFeeForDuration } from "@/lib/package-utils";
import {
  resolveOrCreatePortalUser,
  syncCrmLeadFromTouchpoint,
} from "@/lib/crm-and-compliance";
import { resolveLeadAttribution } from "@/lib/integrations/ads-platform";
import { trackServerConversionEvent } from "@/lib/integrations/ad-pixels";
import {
  AFFILIATE_CLICK_COOKIE_NAME,
  AFFILIATE_COOKIE_NAME,
  attributeAffiliateRegistration,
  resolveApprovedAffiliate,
} from "@/lib/affiliate-service";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`pub_reg:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many registration attempts. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();

    // Explicitly block sensitive fields if anyone attempts to inject PAN/DOB/Aadhaar on public registration
    if ("pan" in body || "panNumber" in body || "dob" in body || "aadhaar" in body) {
      return NextResponse.json(
        {
          error:
            "PAN, Date of Birth, and Aadhaar are not collected during initial registration. They are collected securely after Admin review.",
        },
        { status: 400 }
      );
    }

    const parsed = publicRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration data" },
        { status: 400 }
      );
    }

    const {
      fullName: rawFullName,
      mobile,
      email: rawEmail,
      packageId,
      preferredDuration,
      selectedPlans,
      address,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      value1,
      value2,
      value3,
      value4,
      value5,
      sourcePage,
      gclid,
      fbclid,
      adCampaignId,
      landingUrl,
    } = parsed.data;
    const fullName = rawFullName.trim();
    const email = rawEmail.trim().toLowerCase();

    // Duplicate registration check (non-deleted, non-rejected/expired active workflow)
    const existing = await prisma.client.findFirst({
      where: {
        deletedAt: null,
        status: { notIn: ["REJECTED", "EXPIRED"] },
        OR: [{ mobile }, { email }],
      },
      select: { registrationId: true, status: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `A registration already exists for this mobile or email (${existing.registrationId}, current status: ${existing.status}). Please contact Your Company support if you need assistance.`,
        },
        { status: 409 }
      );
    }

    const planChoices =
      selectedPlans && selectedPlans.length > 0
        ? selectedPlans
        : [{ packageId, durationLabel: preferredDuration }];

    const requestedIds = Array.from(new Set(planChoices.map((c) => c.packageId)));
    const foundPackages = await prisma.package.findMany({
      where: { id: { in: requestedIds }, isActive: true },
    });

    if (foundPackages.length === 0) {
      return NextResponse.json({ error: "Selected package was not found." }, { status: 400 });
    }

    const pkgMap = new Map(foundPackages.map((p) => [p.id, p]));
    const resolvedItems = planChoices
      .map((c) => {
        const p = pkgMap.get(c.packageId);
        if (!p) return null;
        const dur = c.durationLabel || preferredDuration || p.durationLabel;
        const fee = resolveTierFeeForDuration(p, dur);
        const gst = Number(((fee * p.gstRate) / 100).toFixed(2));
        return { pkg: p, durationLabel: dur, fee, gst };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (resolvedItems.length === 0) {
      return NextResponse.json({ error: "Selected package was not found." }, { status: 400 });
    }

    const primaryItem = resolvedItems[0];
    const pkg = primaryItem.pkg;

    const registrationId = await generateRegistrationId();

    const user = await resolveOrCreatePortalUser({ email, mobile, fullName });

    const client = await prisma.client.create({
      data: {
        registrationId,
        userId: user.id,
        fullName,
        mobile,
        email,
        address: address || null,
        registrationSource: "SELF_WEBSITE",
        status: "NEW_REGISTRATION",
        isDraft: false,
      },
    });

    const combinedPackageNames = resolvedItems.map((r) => r.pkg.name).join(" + ");
    const combinedSegments = Array.from(new Set(resolvedItems.map((r) => r.pkg.segment))).join(", ");
    const combinedDurations =
      resolvedItems.length === 1
        ? primaryItem.durationLabel
        : resolvedItems.map((r) => `${r.pkg.name}: ${r.durationLabel}`).join(" | ");

    await prisma.clientRegistration.create({
      data: {
        clientId: client.id,
        selectedPackageId: pkg.id,
        packageNameInput: combinedPackageNames,
        preferredDuration: combinedDurations.slice(0, 180),
        addressInput: address || null,
        source: "SELF_WEBSITE",
        reviewDecision: "PENDING",
      },
    });

    // Seed initial draft subscription combining all selected plans & total payable fee
    const agreedFee = Number(resolvedItems.reduce((sum, r) => sum + r.fee, 0).toFixed(2));
    const gstAmount = Number(resolvedItems.reduce((sum, r) => sum + r.gst, 0).toFixed(2));
    const totalPayable = Number((agreedFee + gstAmount).toFixed(2));
    const todayIso = getTodayIsoDate();
    const candidateEnds = resolvedItems
      .map((r) => computeEndDateFromDuration(todayIso, r.durationLabel))
      .filter(Boolean)
      .sort();
    const computedEndIso = candidateEnds[candidateEnds.length - 1] || "";

    const subscription = await prisma.subscription.create({
      data: {
        clientId: client.id,
        packageId: pkg.id,
        packageName: combinedPackageNames,
        segment: combinedSegments,
        durationLabel:
          resolvedItems.length === 1
            ? primaryItem.durationLabel
            : resolvedItems
                .map((r) => r.durationLabel)
                .sort()
                .slice(-1)[0] || primaryItem.durationLabel,
        selectedPackageIdsJson: JSON.stringify(resolvedItems.map((r) => r.pkg.id)),
        commencementDate: new Date(`${todayIso}T00:00:00.000Z`),
        endDate: computedEndIso ? new Date(`${computedEndIso}T00:00:00.000Z`) : null,
        agreedFee,
        gstAmount,
        totalPayable,
        deliveryChannel: DEFAULT_DELIVERY_CHANNEL,
        isDraft: true,
      },
    });

    await prisma.payment.create({
      data: {
        clientId: client.id,
        subscriptionId: subscription.id,
        amountPaid: 0,
        remainingAmount: totalPayable,
        paymentStatus: "PENDING",
      },
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: email,
      action: "PUBLIC_REGISTRATION_SUBMITTED",
      entityType: "Client",
      entityId: client.id,
      clientId: client.id,
      details: {
        registrationId,
        packageName: combinedPackageNames,
        selectedPlansCount: resolvedItems.length,
        totalPayable,
      },
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    const attrib = await resolveLeadAttribution({
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      gclid,
      fbclid,
      adCampaignId,
      landingUrl,
      fallbackSource: "WEBSITE_REGISTRATION",
    });

    const rawRefCode =
      typeof (body as Record<string, unknown>)?.affiliateCode === "string"
        ? String((body as Record<string, unknown>).affiliateCode)
        : typeof (body as Record<string, unknown>)?.ref === "string"
          ? String((body as Record<string, unknown>).ref)
          : req.cookies.get(AFFILIATE_COOKIE_NAME)?.value || "";
    const affPartner = rawRefCode ? await resolveApprovedAffiliate(rawRefCode) : null;
    const affClickId = req.cookies.get(AFFILIATE_CLICK_COOKIE_NAME)?.value || null;
    const isAffReg = Boolean(affPartner);

    const leadId = await syncCrmLeadFromTouchpoint({
      fullName,
      mobile,
      email,
      source: isAffReg
        ? "AFFILIATE"
        : (attrib.crmSource as
            | "GOOGLE_ADS"
            | "META_ADS"
            | "AD_LANDING"
            | "WEBSITE_REGISTRATION"),
      status: "NEW",
      priority: "HIGH",
      segmentInterest: combinedSegments || undefined,
      interestedPackageId: pkg.id,
      interestedPackageName: combinedPackageNames,
      preferredDuration: combinedDurations.slice(0, 120),
      expectedValue: totalPayable,
      clientId: client.id,
      adCampaignId: attrib.adCampaignId,
      adPlatform: isAffReg ? "AFFILIATE" : attrib.adPlatform,
      affiliatePartnerId: affPartner?.id ?? null,
      affiliateCode: affPartner?.affiliateCode ?? null,
      affiliateClickId: affClickId,
      utmSource: attrib.utmSource,
      utmMedium: attrib.utmMedium,
      utmCampaign: attrib.utmCampaign,
      utmContent: attrib.utmContent,
      value1,
      value2,
      value3,
      value4,
      value5,
      sourcePage: sourcePage || attrib.landingUrl,
      gclid: attrib.gclid,
      fbclid: attrib.fbclid,
      landingUrl: attrib.landingUrl,
      campaignCoordinatorId: attrib.campaignCoordinatorId,
      activitySummary: isAffReg && affPartner
        ? `Public Plan Registration ${registrationId} via Affiliate ${affPartner.affiliateCode} (₹${totalPayable.toLocaleString("en-IN")}).`
        : `Public Plan Registration ${registrationId} [${attrib.adPlatform}] submitted (₹${totalPayable.toLocaleString("en-IN")}).`,
    });

    if (affPartner) {
      await attributeAffiliateRegistration({
        affiliateCode: affPartner.affiliateCode,
        clickEventId: affClickId,
        leadId: leadId || null,
        clientId: client.id,
        stage: "COMPLETE_REGISTRATION",
        fullName,
        email,
        mobile,
        ipAddress: ip,
        userAgent: req.headers.get("user-agent"),
      }).catch(() => null);
    }

    // Fire notifications safely so provider errors never block confirmation
    try {
      await notifyRegistrationConfirmation({
        clientId: client.id,
        registrationId,
        fullName,
        email,
        mobile,
        packageName: `${combinedPackageNames} (${resolvedItems.map((r) => r.durationLabel).join(", ")})`,
      });
    } catch (notifyErr) {
      console.warn("notifyRegistrationConfirmation warning:", notifyErr);
    }

    const pixelRes = await trackServerConversionEvent({
      eventName: "Lead",
      eventId: `reg_${registrationId}`,
      email,
      mobile,
      fullName,
      valueInr: totalPayable,
      contentName: combinedPackageNames,
      adPlatform: attrib.adPlatform,
      fbclid: attrib.fbclid,
      gclid: attrib.gclid,
      sourceUrl: attrib.landingUrl || "/register",
      clientIp: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json(
      {
        success: true,
        registrationId,
        leadId: leadId || null,
        pixelEventId: pixelRes.eventId,
        status: "NEW_REGISTRATION",
        message:
          "Thank you for registering with Your Company! Your request has been added to our Lead CRM Desk and our advisory team will call you shortly to guide your onboarding.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/registrations error:", err);
    return NextResponse.json(
      { error: "Unable to process registration. Please try again." },
      { status: 500 }
    );
  }
}
