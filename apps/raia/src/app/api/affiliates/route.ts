import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import {
  generateAffiliateCode,
  getAffiliateProgramSettings,
  sanitizePostbackUrl,
  saveAffiliateProgramSettings,
} from "@/lib/affiliate-service";

const publicJoinSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address is required"),
  mobile: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 10, "Valid 10-digit mobile number is required"),
  promotionPlan: z.string().trim().max(500).optional().or(z.literal("")),
  websiteOrSocial: z.string().trim().max(300).optional().or(z.literal("")),
  payoutMethod: z.enum(["UPI", "BANK_TRANSFER"]).default("UPI"),
  payoutDetails: z.string().trim().max(250).optional().or(z.literal("")),
  pixelUrl: z.string().trim().max(500).optional().or(z.literal("")),
});

function sanitizeAssetTarget(rawTarget: string): string {
  const val = rawTarget.trim();
  if (!val) return "/register";
  if (val.startsWith("/")) return val;
  const safeExternal = sanitizePostbackUrl(val);
  return safeExternal || "/register";
}

function sanitizeBannerImageUrl(rawImg: string): string | null {
  const val = rawImg.trim();
  if (!val) return null;
  if (val.startsWith("/api/affiliate/banner/") ) {
    return val;
  }
  return sanitizePostbackUrl(val);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("mode");

  // Public self-service partner lookup by email + mobile (for /affiliate dashboard)
  if (mode === "lookup") {
    const email = (sp.get("email") || "").trim().toLowerCase();
    const mobile = (sp.get("mobile") || "").replace(/\D/g, "");
    if (!email || mobile.length !== 10) {
      return NextResponse.json(
        {
          error:
            "Enter registered email and 10-digit mobile number to view your affiliate dashboard.",
        },
        { status: 400 }
      );
    }

    const partner = await prisma.affiliatePartner.findFirst({
      where: {
        email,
        mobile: { contains: mobile },
      },
      include: {
        clicks: { orderBy: { createdAt: "desc" }, take: 150 },
        commissions: { orderBy: { createdAt: "desc" }, take: 100 },
      },
    });

    if (!partner) {
      return NextResponse.json(
        { error: "No affiliate account matched these details." },
        { status: 404 }
      );
    }

    const assets =
      partner.status === "APPROVED"
        ? await prisma.affiliateAsset.findMany({
            where: { isActive: true },
            orderBy: { createdAt: "desc" },
          })
        : [];

    const clicksOnly = partner.clicks.filter((c) => c.eventType === "CLICK");
    const impressionsOnly = partner.clicks.filter((c) => c.eventType === "IMPRESSION");
    const completeRegs = partner.clicks.filter(
      (c) =>
        c.registrationStage === "COMPLETE_REGISTRATION" ||
        c.registrationStage === "CONVERTED_PAID"
    );
    const incompleteRegs = partner.clicks.filter(
      (c) => c.registrationStage === "INCOMPLETE_LEAD"
    );

    return NextResponse.json({
      partner: {
        id: partner.id,
        affiliateCode: partner.affiliateCode,
        fullName: partner.fullName,
        email: partner.email,
        mobile: partner.mobile,
        source: partner.source,
        status: partner.status,
        commissionType: partner.commissionType,
        commissionRate: partner.commissionRate,
        approvedAt: partner.approvedAt,
        rejectionReason: partner.rejectionReason,
        pixelUrl: partner.pixelUrl,
        payoutMethod: partner.payoutMethod,
        payoutDetails: partner.payoutDetails,
      },
      stats: {
        clicks: clicksOnly.length,
        impressions: impressionsOnly.length,
        incompleteRegistrations: incompleteRegs.length,
        completeRegistrations: completeRegs.length,
        paidConversions: partner.clicks.filter((c) => c.registrationStage === "CONVERTED_PAID")
          .length,
        totalCommission: Number(
          partner.commissions
            .filter((c) => c.status !== "CANCELLED")
            .reduce((s, c) => s + c.commissionAmount, 0)
            .toFixed(2)
        ),
        paidCommission: Number(
          partner.commissions
            .filter((c) => c.status === "PAID")
            .reduce((s, c) => s + c.commissionAmount, 0)
            .toFixed(2)
        ),
      },
      assets: assets.map((a) => ({
        id: a.id,
        title: a.title,
        assetType: a.assetType,
        bannerText: a.bannerHeadline,
        bannerCtaText: a.bannerCtaText,
        imageUrl: a.bannerImageUrl,
        targetUrl: a.targetPath,
        bannerWidth: a.bannerWidth,
        bannerHeight: a.bannerHeight,
        dimensions: `${a.bannerWidth}x${a.bannerHeight}`,
        utmCampaign: a.utmCampaign,
      })),
      recentClicks: partner.clicks.slice(0, 50),
      incompleteRegistrations: incompleteRegs,
      completeRegistrations: completeRegs,
      commissions: partner.commissions,
    });
  }

  // Admin full management dashboard
  try {
    await requireAdmin();
    const [partners, assets, allClicks, commissions, settings] = await Promise.all([
      prisma.affiliatePartner.findMany({
        include: {
          client: { select: { id: true, registrationId: true, fullName: true } },
          _count: { select: { clicks: true, commissions: true, leads: true } },
        },
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.affiliateAsset.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.affiliateClickEvent.findMany({
        include: {
          affiliate: {
            select: { affiliateCode: true, fullName: true, status: true },
          },
          asset: { select: { id: true, title: true, assetType: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 400,
      }),
      prisma.affiliateCommission.findMany({
        include: {
          affiliate: { select: { affiliateCode: true, fullName: true, email: true } },
          client: { select: { id: true, registrationId: true, fullName: true, mobile: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 250,
      }),
      getAffiliateProgramSettings(),
    ]);

    const partnerMetrics = new Map<
      string,
      {
        clicks: number;
        impressions: number;
        incomplete: number;
        complete: number;
        paidConversions: number;
        commissionEarned: number;
        commissionPaid: number;
      }
    >();

    for (const p of partners) {
      partnerMetrics.set(p.id, {
        clicks: 0,
        impressions: 0,
        incomplete: 0,
        complete: 0,
        paidConversions: 0,
        commissionEarned: 0,
        commissionPaid: 0,
      });
    }

    for (const ev of allClicks) {
      const m = partnerMetrics.get(ev.affiliateId);
      if (!m) continue;
      if (ev.eventType === "CLICK") m.clicks += 1;
      if (ev.eventType === "IMPRESSION") m.impressions += 1;
      if (ev.registrationStage === "INCOMPLETE_LEAD") m.incomplete += 1;
      if (
        ev.registrationStage === "COMPLETE_REGISTRATION" ||
        ev.registrationStage === "CONVERTED_PAID"
      ) {
        m.complete += 1;
      }
      if (ev.registrationStage === "CONVERTED_PAID") m.paidConversions += 1;
    }

    for (const cm of commissions) {
      const m = partnerMetrics.get(cm.affiliateId);
      if (!m) continue;
      if (cm.status !== "CANCELLED") m.commissionEarned += cm.commissionAmount;
      if (cm.status === "PAID") m.commissionPaid += cm.commissionAmount;
    }

    const enrichedPartners = partners.map((p) => {
      const m = partnerMetrics.get(p.id)!;
      return {
        ...p,
        websiteOrSocial: p.websiteOrChannel,
        metrics: {
          ...m,
          commissionEarned: Number(m.commissionEarned.toFixed(2)),
          commissionPaid: Number(m.commissionPaid.toFixed(2)),
          conversionRatePct:
            m.clicks > 0 ? Number(((m.complete / m.clicks) * 100).toFixed(1)) : 0,
        },
      };
    });

    const mappedClicks = allClicks.map((c) => ({
      ...c,
      affiliatePartner: c.affiliate,
      leadName: c.visitorName,
      leadEmail: c.visitorEmail,
      leadMobile: c.visitorMobile,
    }));

    const completeRegistrations = mappedClicks.filter(
      (c) =>
        c.registrationStage === "COMPLETE_REGISTRATION" ||
        c.registrationStage === "CONVERTED_PAID"
    );
    const incompleteRegistrations = mappedClicks.filter(
      (c) => c.registrationStage === "INCOMPLETE_LEAD"
    );

    return NextResponse.json({
      partners: enrichedPartners,
      assets: assets.map((a) => ({
        ...a,
        bannerText: a.bannerHeadline,
        imageUrl: a.bannerImageUrl,
        targetUrl: a.targetPath,
        dimensions: `${a.bannerWidth}x${a.bannerHeight}`,
      })),
      clicks: mappedClicks,
      completeRegistrations,
      incompleteRegistrations,
      commissions: commissions.map((cm) => ({
        ...cm,
        grossAmount: cm.orderAmount,
        payoutReference: cm.payoutRef,
        affiliatePartner: cm.affiliate,
      })),
      settings,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/affiliates error:", err);
    return NextResponse.json({ error: "Failed to load affiliate portal data." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const adminAction = typeof raw.adminAction === "string" ? raw.adminAction : null;

  // 1. Admin directly creating an Affiliate Partner
  if (adminAction === "create_partner") {
    try {
      const admin = await requireAdmin();
      const fullName = String(raw.fullName || "").trim();
      const email = String(raw.email || "").trim().toLowerCase();
      const mobile = String(raw.mobile || "").replace(/\D/g, "");
      if (fullName.length < 2 || !email.includes("@") || mobile.length !== 10) {
        return NextResponse.json(
          { error: "Full name, valid email, and 10-digit mobile number are required." },
          { status: 400 }
        );
      }

      const duplicate = await prisma.affiliatePartner.findFirst({
        where: { OR: [{ email }, { mobile }] },
      });
      if (duplicate) {
        return NextResponse.json(
          { error: `An affiliate partner already exists with this email/mobile (${duplicate.affiliateCode}).` },
          { status: 409 }
        );
      }

      const customCode = String(raw.affiliateCode || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "");
      const affiliateCode = customCode.length >= 3 ? customCode : generateAffiliateCode();
      const codeCollision = await prisma.affiliatePartner.findUnique({
        where: { affiliateCode },
      });
      if (codeCollision) {
        return NextResponse.json(
          { error: `Affiliate code ${affiliateCode} is already taken.` },
          { status: 409 }
        );
      }

      const settings = await getAffiliateProgramSettings();
      const status =
        String(raw.status || "APPROVED").toUpperCase() === "PENDING" ? "PENDING" : "APPROVED";
      const commissionType =
        raw.commissionType === "FIXED_INR" || raw.commissionType === "FIXED"
          ? "FIXED_INR"
          : "PERCENTAGE";
      const commissionRate =
        raw.commissionRate !== undefined && Number.isFinite(Number(raw.commissionRate))
          ? Math.max(0, Number(raw.commissionRate))
          : settings.defaultCommissionRate;

      const linkedClient = await prisma.client.findFirst({
        where: { OR: [{ email }, { mobile }], deletedAt: null },
        select: { id: true },
      });

      const created = await prisma.affiliatePartner.create({
        data: {
          affiliateCode,
          fullName,
          email,
          mobile,
          clientId: linkedClient?.id || null,
          source: "ADMIN",
          websiteOrChannel: String(raw.websiteOrSocial || "").trim() || null,
          promotionPlan: String(raw.promotionPlan || "").trim() || "Created directly by Admin",
          payoutMethod: raw.payoutMethod === "BANK_TRANSFER" ? "BANK_TRANSFER" : "UPI",
          payoutDetails: String(raw.payoutDetails || "").trim() || null,
          pixelUrl: sanitizePostbackUrl(String(raw.pixelUrl || "")) || null,
          status,
          commissionType,
          commissionRate,
          approvedAt: status === "APPROVED" ? new Date() : null,
          approvedByAdminId: status === "APPROVED" ? admin.adminId : null,
        },
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ADMIN_CREATED_AFFILIATE_PARTNER",
        entityType: "AffiliatePartner",
        entityId: created.id,
        details: { affiliateCode: created.affiliateCode, status, commissionRate, commissionType },
      });

      return NextResponse.json(
        {
          success: true,
          partner: created,
          message: `Affiliate Partner ${created.fullName} (${created.affiliateCode}) created (${status}).`,
        },
        { status: 201 }
      );
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      console.error("Admin create_partner error:", err);
      return NextResponse.json({ error: "Failed to create affiliate partner." }, { status: 500 });
    }
  }

  // 2. Admin creating Banner or Link asset
  if (adminAction === "create_asset") {
    try {
      const admin = await requireAdmin();
      const title = String(raw.title || "").trim();
      const assetType = String(raw.assetType || "BANNER").toUpperCase() === "LINK" ? "LINK" : "BANNER";
      const bannerHeadline = String(raw.bannerText || "").trim() || null;
      const bannerCtaText = String(raw.bannerCtaText || "").trim() || "Join Your Company";
      const targetPath = sanitizeAssetTarget(String(raw.targetUrl || "/register"));
      const bannerWidth = Math.max(
        20,
        Math.min(4000, Math.round(Number(raw.bannerWidth) || Number(String(raw.dimensions || "300x250").split("x")[0]) || 300))
      );
      const bannerHeight = Math.max(
        20,
        Math.min(4000, Math.round(Number(raw.bannerHeight) || Number(String(raw.dimensions || "300x250").split("x")[1]) || 250))
      );
      const bannerImageUrl = sanitizeBannerImageUrl(String(raw.imageUrl || ""));
      const utmCampaign = String(raw.utmCampaign || "").trim() || null;

      if (title.length < 2) {
        return NextResponse.json({ error: "Campaign / Banner title is required." }, { status: 400 });
      }

      const asset = await prisma.affiliateAsset.create({
        data: {
          title,
          assetType,
          bannerHeadline,
          bannerCtaText,
          targetPath,
          bannerWidth,
          bannerHeight,
          bannerImageUrl,
          utmCampaign,
          createdByAdminId: admin.adminId,
          isActive: true,
        },
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "AFFILIATE_ASSET_CREATED",
        entityType: "AffiliateAsset",
        entityId: asset.id,
        details: { title, assetType, targetPath, dimensions: `${bannerWidth}x${bannerHeight}`, hasImage: Boolean(bannerImageUrl) },
      });

      return NextResponse.json({ success: true, asset }, { status: 201 });
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      return NextResponse.json({ error: "Failed to create affiliate asset." }, { status: 500 });
    }
  }

  // 3. Public affiliate signup
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = checkRateLimit(`aff_signup:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const settings = await getAffiliateProgramSettings();
    if (!settings.allowPublicSignup) {
      return NextResponse.json(
        { error: "Public affiliate applications are currently paused by Admin." },
        { status: 403 }
      );
    }

    const parsed = publicJoinSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid affiliate form details." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const emailLower = d.email.toLowerCase();

    const existing = await prisma.affiliatePartner.findFirst({
      where: { OR: [{ email: emailLower }, { mobile: d.mobile }] },
    });
    if (existing) {
      return NextResponse.json(
        {
          success: true,
          alreadyExists: true,
          partner: {
            affiliateCode: existing.affiliateCode,
            status: existing.status,
          },
          message: `Application already registered under code ${existing.affiliateCode} (Status: ${existing.status}).`,
        },
        { status: 200 }
      );
    }

    const linkedClient = await prisma.client.findFirst({
      where: { email: emailLower, deletedAt: null },
      select: { id: true },
    });

    const code = generateAffiliateCode();
    const created = await prisma.affiliatePartner.create({
      data: {
        affiliateCode: code,
        fullName: d.fullName,
        email: emailLower,
        mobile: d.mobile,
        clientId: linkedClient?.id || null,
        source: linkedClient ? "CLIENT_PORTAL" : "PUBLIC_WEBSITE",
        promotionPlan: d.promotionPlan || null,
        websiteOrChannel: d.websiteOrSocial || null,
        payoutMethod: d.payoutMethod,
        payoutDetails: d.payoutDetails || null,
        pixelUrl: sanitizePostbackUrl(d.pixelUrl) || null,
        status: "PENDING",
        commissionType: settings.defaultCommissionType,
        commissionRate: settings.defaultCommissionRate,
      },
    });

    await recordAuditLog({
      actorType: "SYSTEM",
      action: "PUBLIC_AFFILIATE_SIGNUP",
      entityType: "AffiliatePartner",
      entityId: created.id,
      ipAddress: ip,
      details: { affiliateCode: created.affiliateCode, email: emailLower },
    });

    return NextResponse.json(
      {
        success: true,
        partner: {
          affiliateCode: created.affiliateCode,
          status: created.status,
        },
        message:
          "Affiliate application submitted! Note: Your referral links remain inactive until Admin approval.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/affiliates error:", err);
    return NextResponse.json({ error: "Failed to register affiliate partner." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin();
    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(raw.action || "");

    if (action === "update_partner_status") {
      const partnerId = String(raw.partnerId || "");
      const status = String(raw.status || "").toUpperCase();
      if (!["APPROVED", "REJECTED", "SUSPENDED", "PENDING"].includes(status)) {
        return NextResponse.json({ error: "Invalid partner status." }, { status: 400 });
      }

      const data: Record<string, unknown> = {
        status,
        rejectionReason:
          status === "REJECTED" ? String(raw.rejectionReason || "").trim() || null : null,
      };
      if (status === "APPROVED") {
        data.approvedAt = new Date();
        data.approvedByAdminId = admin.adminId;
      }
      if (
        raw.commissionType === "FIXED_INR" ||
        raw.commissionType === "FIXED" ||
        raw.commissionType === "PERCENTAGE"
      ) {
        data.commissionType = raw.commissionType === "FIXED" ? "FIXED_INR" : raw.commissionType;
      }
      if (raw.commissionRate !== undefined && Number.isFinite(Number(raw.commissionRate))) {
        data.commissionRate = Math.max(0, Number(raw.commissionRate));
      }
      if (typeof raw.pixelUrl === "string") {
        data.pixelUrl = sanitizePostbackUrl(raw.pixelUrl);
      }

      const updated = await prisma.affiliatePartner.update({
        where: { id: partnerId },
        data,
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: `AFFILIATE_${status}`,
        entityType: "AffiliatePartner",
        entityId: partnerId,
        details: { affiliateCode: updated.affiliateCode, status },
      });

      return NextResponse.json({ success: true, partner: updated });
    }

    if (action === "update_commission_status") {
      const commissionId = String(raw.commissionId || "");
      const status = String(raw.status || "").toUpperCase();
      if (!["PENDING", "APPROVED", "PAID", "CANCELLED"].includes(status)) {
        return NextResponse.json({ error: "Invalid commission status." }, { status: 400 });
      }
      const updated = await prisma.affiliateCommission.update({
        where: { id: commissionId },
        data: {
          status,
          paidAt: status === "PAID" ? new Date() : undefined,
          payoutRef:
            status === "PAID" ? String(raw.payoutReference || "").trim() || null : undefined,
        },
      });
      return NextResponse.json({ success: true, commission: updated });
    }

    if (action === "toggle_asset") {
      const assetId = String(raw.assetId || "");
      const isActive = Boolean(raw.isActive);
      await prisma.affiliateAsset.update({
        where: { id: assetId },
        data: { isActive },
      });
      return NextResponse.json({ success: true });
    }

    if (action === "delete_asset") {
      const assetId = String(raw.assetId || "");
      await prisma.affiliateAsset.delete({ where: { id: assetId } });
      return NextResponse.json({ success: true });
    }

    if (action === "save_settings") {
      const next = await saveAffiliateProgramSettings(raw as Record<string, never>);
      return NextResponse.json({ success: true, settings: next });
    }

    return NextResponse.json({ error: "Unsupported affiliate admin action." }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Affiliate update failed." }, { status: 500 });
  }
}
