import crypto from "node:crypto";
import { prisma } from "@/lib/db";

export const AFFILIATE_COOKIE_NAME = "yc_aff_ref";
export const AFFILIATE_CLICK_COOKIE_NAME = "yc_aff_click";
export const AFFILIATE_SETTINGS_KEY = "affiliate_program_config";

export interface AffiliateProgramSettings {
  defaultCommissionType: "PERCENTAGE" | "FIXED_INR";
  defaultCommissionRate: number;
  attributionWindowDays: number;
  autoApproveCommissionOnPaid: boolean;
  minimumPayoutInr: number;
  allowPublicSignup: boolean;
}

export const DEFAULT_AFFILIATE_SETTINGS: AffiliateProgramSettings = {
  defaultCommissionType: "PERCENTAGE",
  defaultCommissionRate: 15,
  attributionWindowDays: 30,
  autoApproveCommissionOnPaid: true,
  minimumPayoutInr: 1000,
  allowPublicSignup: true,
};

export async function getAffiliateProgramSettings(): Promise<AffiliateProgramSettings> {
  try {
    const row = await prisma.systemSetting.findUnique({
      where: { key: AFFILIATE_SETTINGS_KEY },
    });
    if (!row) return { ...DEFAULT_AFFILIATE_SETTINGS };
    const parsed = JSON.parse(row.valueJson) as Partial<AffiliateProgramSettings>;
    const rawType = String(parsed.defaultCommissionType || "PERCENTAGE");
    return {
      defaultCommissionType:
        rawType === "FIXED_INR" || rawType === "FIXED" ? "FIXED_INR" : "PERCENTAGE",
      defaultCommissionRate: Number.isFinite(Number(parsed.defaultCommissionRate))
        ? Math.max(0, Number(parsed.defaultCommissionRate))
        : DEFAULT_AFFILIATE_SETTINGS.defaultCommissionRate,
      attributionWindowDays: Math.max(
        1,
        Math.min(365, Math.round(Number(parsed.attributionWindowDays ?? 30)))
      ),
      autoApproveCommissionOnPaid: parsed.autoApproveCommissionOnPaid !== false,
      minimumPayoutInr: Math.max(0, Number(parsed.minimumPayoutInr ?? 1000)),
      allowPublicSignup: parsed.allowPublicSignup !== false,
    };
  } catch {
    return { ...DEFAULT_AFFILIATE_SETTINGS };
  }
}

export async function saveAffiliateProgramSettings(
  input: Partial<AffiliateProgramSettings>
): Promise<AffiliateProgramSettings> {
  const current = await getAffiliateProgramSettings();
  const rawType = String(input.defaultCommissionType || current.defaultCommissionType);
  const next: AffiliateProgramSettings = {
    defaultCommissionType:
      rawType === "FIXED_INR" || rawType === "FIXED" ? "FIXED_INR" : "PERCENTAGE",
    defaultCommissionRate: Number.isFinite(Number(input.defaultCommissionRate))
      ? Math.max(0, Number(input.defaultCommissionRate))
      : current.defaultCommissionRate,
    attributionWindowDays: Number.isFinite(Number(input.attributionWindowDays))
      ? Math.max(1, Math.min(365, Math.round(Number(input.attributionWindowDays))))
      : current.attributionWindowDays,
    autoApproveCommissionOnPaid:
      typeof input.autoApproveCommissionOnPaid === "boolean"
        ? input.autoApproveCommissionOnPaid
        : current.autoApproveCommissionOnPaid,
    minimumPayoutInr: Number.isFinite(Number(input.minimumPayoutInr))
      ? Math.max(0, Number(input.minimumPayoutInr))
      : current.minimumPayoutInr,
    allowPublicSignup:
      typeof input.allowPublicSignup === "boolean"
        ? input.allowPublicSignup
        : current.allowPublicSignup,
  };

  await prisma.systemSetting.upsert({
    where: { key: AFFILIATE_SETTINGS_KEY },
    update: { valueJson: JSON.stringify(next) },
    create: {
      key: AFFILIATE_SETTINGS_KEY,
      valueJson: JSON.stringify(next),
      description: "Affiliate program defaults, cookie window, and payout rules",
    },
  });

  return next;
}

export function generateAffiliateCode(): string {
  return `AFF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function resolveApprovedAffiliate(rawCode: string | null | undefined) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return null;
  const partner = await prisma.affiliatePartner.findFirst({
    where: {
      affiliateCode: code,
      status: "APPROVED",
    },
  });
  return partner;
}

export function sanitizePostbackUrl(urlStr: string | null | undefined): string | null {
  if (!urlStr) return null;
  try {
    const u = new URL(urlStr.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

export async function fireAffiliatePixelPostback(params: {
  pixelUrl: string | null | undefined;
  event: "LEAD" | "COMPLETE_REGISTRATION" | "CONVERTED_PAID";
  affiliateCode: string;
  clickId?: string | null;
  amount?: number;
  commission?: number;
}) {
  const safeUrl = sanitizePostbackUrl(params.pixelUrl);
  if (!safeUrl) return false;

  try {
    let target = safeUrl
      .replaceAll("{event}", encodeURIComponent(params.event))
      .replaceAll("{code}", encodeURIComponent(params.affiliateCode))
      .replaceAll("{click_id}", encodeURIComponent(params.clickId || ""))
      .replaceAll("{amount}", encodeURIComponent(String(params.amount ?? 0)))
      .replaceAll("{commission}", encodeURIComponent(String(params.commission ?? 0)));

    if (target === safeUrl) {
      const sep = target.includes("?") ? "&" : "?";
      target = `${target}${sep}event=${encodeURIComponent(params.event)}&code=${encodeURIComponent(params.affiliateCode)}&amount=${encodeURIComponent(String(params.amount ?? 0))}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    await fetch(target, { method: "GET", signal: controller.signal }).catch(() => null);
    clearTimeout(timer);
    return true;
  } catch {
    return false;
  }
}

/**
 * Records an affiliate click or banner impression ONLY if the affiliate partner is APPROVED.
 */
export async function recordAffiliateTouch(params: {
  code: string;
  assetId?: string | null;
  eventType: "CLICK" | "IMPRESSION";
  ipAddress?: string | null;
  userAgent?: string | null;
  referrerUrl?: string | null;
  landingPath?: string | null;
}) {
  const partner = await resolveApprovedAffiliate(params.code);
  if (!partner) {
    return {
      ok: false as const,
      error: "Affiliate link is inactive or pending Admin approval.",
    };
  }

  let validAssetId: string | null = null;
  let targetUrl = "/register";
  if (params.assetId) {
    const asset = await prisma.affiliateAsset.findFirst({
      where: { id: params.assetId, isActive: true },
    });
    if (asset) {
      validAssetId = asset.id;
      if (asset.targetPath) {
        if (asset.targetPath.startsWith("/")) {
          targetUrl = asset.targetPath;
        } else {
          const safeExt = sanitizePostbackUrl(asset.targetPath);
          if (safeExt) targetUrl = safeExt;
        }
      }
    }
  }

  const event = await prisma.affiliateClickEvent.create({
    data: {
      affiliateId: partner.id,
      assetId: validAssetId,
      eventType: params.eventType,
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent ? params.userAgent.slice(0, 400) : null,
      referrerUrl: params.referrerUrl ? params.referrerUrl.slice(0, 500) : null,
      landingPath: params.landingPath || targetUrl,
      registrationStage: "VISITED",
    },
  });

  return {
    ok: true as const,
    partner,
    clickEvent: event,
    targetUrl,
  };
}

/**
 * Updates or creates an attribution event when a visitor submits a Lead (INCOMPLETE_LEAD)
 * or completes full KYC/Plan Registration (COMPLETE_REGISTRATION).
 */
export async function attributeAffiliateRegistration(params: {
  affiliateCode: string;
  clickEventId?: string | null;
  leadId?: string | null;
  clientId?: string | null;
  stage: "INCOMPLETE_LEAD" | "COMPLETE_REGISTRATION";
  fullName: string;
  email: string;
  mobile: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const partner = await resolveApprovedAffiliate(params.affiliateCode);
  if (!partner) return null;

  let click = params.clickEventId
    ? await prisma.affiliateClickEvent.findFirst({
        where: { id: params.clickEventId, affiliateId: partner.id },
      })
    : null;

  if (!click && params.clientId) {
    click = await prisma.affiliateClickEvent.findFirst({
      where: { clientId: params.clientId, affiliateId: partner.id },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!click && params.leadId) {
    click = await prisma.affiliateClickEvent.findFirst({
      where: { leadId: params.leadId, affiliateId: partner.id },
      orderBy: { createdAt: "desc" },
    });
  }

  const nextStage = (current: string | undefined): string => {
    if (current === "CONVERTED_PAID") return "CONVERTED_PAID";
    if (current === "COMPLETE_REGISTRATION" && params.stage === "INCOMPLETE_LEAD") {
      return "COMPLETE_REGISTRATION";
    }
    return params.stage;
  };

  if (click) {
    const updated = await prisma.affiliateClickEvent.update({
      where: { id: click.id },
      data: {
        registrationStage: nextStage(click.registrationStage),
        leadId: params.leadId ?? click.leadId,
        clientId: params.clientId ?? click.clientId,
        visitorName: params.fullName,
        visitorEmail: params.email,
        visitorMobile: params.mobile,
      },
    });
    void fireAffiliatePixelPostback({
      pixelUrl: partner.pixelUrl,
      event: params.stage === "COMPLETE_REGISTRATION" ? "COMPLETE_REGISTRATION" : "LEAD",
      affiliateCode: partner.affiliateCode,
      clickId: updated.id,
    });
    return updated;
  }

  const created = await prisma.affiliateClickEvent.create({
    data: {
      affiliateId: partner.id,
      eventType: "CLICK",
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent ? params.userAgent.slice(0, 400) : null,
      registrationStage: params.stage,
      leadId: params.leadId ?? null,
      clientId: params.clientId ?? null,
      visitorName: params.fullName,
      visitorEmail: params.email,
      visitorMobile: params.mobile,
    },
  });

  void fireAffiliatePixelPostback({
    pixelUrl: partner.pixelUrl,
    event: params.stage === "COMPLETE_REGISTRATION" ? "COMPLETE_REGISTRATION" : "LEAD",
    affiliateCode: partner.affiliateCode,
    clickId: created.id,
  });

  return created;
}

/**
 * Credits affiliate commission once when a referred client's payment reaches PAID.
 * Idempotent per paymentId so retries never duplicate commission rows.
 */
export async function creditAffiliateCommissionForPayment(params: {
  clientId: string;
  paymentId: string;
  grossAmount: number;
  packageName?: string | null;
}) {
  if (!params.clientId || !params.paymentId || params.grossAmount <= 0) {
    return null;
  }

  const alreadyCredited = await prisma.affiliateCommission.findFirst({
    where: { paymentId: params.paymentId },
  });
  if (alreadyCredited) return alreadyCredited;

  // Locate partner from CrmLead OR AffiliateClickEvent linked to this client
  const leadWithAff = await prisma.crmLead.findFirst({
    where: {
      clientId: params.clientId,
      affiliatePartnerId: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });

  let partnerId = leadWithAff?.affiliatePartnerId || null;
  let clickId = leadWithAff?.affiliateClickId || null;

  if (!partnerId) {
    const click = await prisma.affiliateClickEvent.findFirst({
      where: { clientId: params.clientId },
      orderBy: { createdAt: "desc" },
    });
    if (click) {
      partnerId = click.affiliateId;
      clickId = click.id;
    }
  }

  if (!partnerId) return null;

  const partner = await prisma.affiliatePartner.findFirst({
    where: { id: partnerId, status: "APPROVED" },
  });
  if (!partner) return null;

  const settings = await getAffiliateProgramSettings();
  const isFixed =
    partner.commissionType === "FIXED_INR" || partner.commissionType === "FIXED";
  const commissionAmount = isFixed
    ? Number(partner.commissionRate.toFixed(2))
    : Number(((params.grossAmount * partner.commissionRate) / 100).toFixed(2));

  if (commissionAmount <= 0) return null;

  const commission = await prisma.affiliateCommission.create({
    data: {
      affiliateId: partner.id,
      clientId: params.clientId,
      paymentId: params.paymentId,
      orderAmount: params.grossAmount,
      commissionAmount,
      status: settings.autoApproveCommissionOnPaid ? "APPROVED" : "PENDING",
      notes: `Plan conversion${params.packageName ? `: ${params.packageName}` : ""}`,
    },
  });

  if (clickId) {
    await prisma.affiliateClickEvent
      .update({
        where: { id: clickId },
        data: {
          registrationStage: "CONVERTED_PAID",
          clientId: params.clientId,
        },
      })
      .catch(() => null);
  } else {
    await prisma.affiliateClickEvent.updateMany({
      where: { clientId: params.clientId, affiliateId: partner.id },
      data: {
        registrationStage: "CONVERTED_PAID",
      },
    });
  }

  void fireAffiliatePixelPostback({
    pixelUrl: partner.pixelUrl,
    event: "CONVERTED_PAID",
    affiliateCode: partner.affiliateCode,
    clickId,
    amount: params.grossAmount,
    commission: commissionAmount,
  });

  return commission;
}
