import { prisma } from "./db";
import { pickNextRoundRobinAssignee } from "./crm-auto-assign";

export const SEBI_FEE_CAP_INDIVIDUAL_HUF = 151000;
export const SEBI_COMPLIANCE_PROFILE_KEY = "sebi_ra_compliance_profile";

export interface SebiRaComplianceProfile {
  raRegistrationNo: string;
  raRegisteredName: string;
  raValidityDate: string;
  raasbName: string;
  raasbEnlistmentNo: string;
  raasbEnlistmentDate: string;
  continuationFeePaidDate: string;
  continuationFeeReceiptRef: string;
  nextContinuationDueDate: string;
  depositBankName: string;
  depositAmount: number;
  depositLienMarked: boolean;
  depositLienReceiptRef: string;
  aiToolsUsedInResearch: boolean;
  aiDisclosureSummary: string;
  distributionSegregationConfirmed: boolean;
  researchReportDisclaimer: string;
}

export const DEFAULT_SEBI_COMPLIANCE_PROFILE: SebiRaComplianceProfile = {
  raRegistrationNo: "DEMO-RA-2026001",
  raRegisteredName: "Your Company Advisory Desk",
  raValidityDate: "Perpetual (Subject to 5-Year Continuation Fee)",
  raasbName: "BSE Limited (RAASB)",
  raasbEnlistmentNo: "",
  raasbEnlistmentDate: "",
  continuationFeePaidDate: "",
  continuationFeeReceiptRef: "",
  nextContinuationDueDate: "",
  depositBankName: "",
  depositAmount: 100000,
  depositLienMarked: false,
  depositLienReceiptRef: "",
  aiToolsUsedInResearch: false,
  aiDisclosureSummary:
    "AI analytical tools, where used for market screening or data summarization, remain strictly supervised by the SEBI Registered Research Analyst (DEMO-RA-2026001) who bears full responsibility for all research recommendations.",
  distributionSegregationConfirmed: true,
  researchReportDisclaimer:
    "Registration granted by SEBI and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors. Investment in securities market are subject to market risks. Read all the related documents carefully before investing.",
};

export async function getSebiComplianceProfile(): Promise<SebiRaComplianceProfile> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: SEBI_COMPLIANCE_PROFILE_KEY },
  });
  if (!row) return DEFAULT_SEBI_COMPLIANCE_PROFILE;
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<SebiRaComplianceProfile>;
    return { ...DEFAULT_SEBI_COMPLIANCE_PROFILE, ...parsed };
  } catch {
    return DEFAULT_SEBI_COMPLIANCE_PROFILE;
  }
}

export function getRequiredDepositForClientCount(activeClientCount: number): {
  slabLabel: string;
  requiredAmount: number;
} {
  if (activeClientCount <= 150) {
    return { slabLabel: "Up to 150 clients", requiredAmount: 100000 };
  }
  if (activeClientCount <= 300) {
    return { slabLabel: "151 – 300 clients", requiredAmount: 200000 };
  }
  if (activeClientCount <= 1000) {
    return { slabLabel: "301 – 1,000 clients", requiredAmount: 500000 };
  }
  return { slabLabel: "Above 1,000 clients", requiredAmount: 1000000 };
}

export function isIndividualOrHufCategory(category?: string | null): boolean {
  const norm = (category || "Individual").trim().toLowerCase();
  return norm === "individual" || norm === "huf" || norm.includes("individual") && !norm.includes("non-individual");
}

/**
 * Checks whether an Individual/HUF client stays within the ₹1,51,000 (+ GST) annual SEBI RA fee cap.
 */
export function evaluateSebiFeeCap(params: {
  clientCategory?: string | null;
  existingAnnualBasePaid: number;
  newBaseFee: number;
}): {
  applies: boolean;
  capLimit: number;
  projectedAnnualBase: number;
  exceedsCap: boolean;
  remainingAllowance: number;
} {
  const applies = isIndividualOrHufCategory(params.clientCategory);
  const projectedAnnualBase = Number(
    (params.existingAnnualBasePaid + params.newBaseFee).toFixed(2),
  );
  if (!applies) {
    return {
      applies: false,
      capLimit: SEBI_FEE_CAP_INDIVIDUAL_HUF,
      projectedAnnualBase,
      exceedsCap: false,
      remainingAllowance: Number.MAX_SAFE_INTEGER,
    };
  }
  return {
    applies: true,
    capLimit: SEBI_FEE_CAP_INDIVIDUAL_HUF,
    projectedAnnualBase,
    exceedsCap: projectedAnnualBase > SEBI_FEE_CAP_INDIVIDUAL_HUF,
    remainingAllowance: Math.max(0, Number((SEBI_FEE_CAP_INDIVIDUAL_HUF - params.existingAnnualBasePaid).toFixed(2))),
  };
}

export function computeNismStatus(validTill?: Date | null): "VALID" | "EXPIRING_SOON" | "EXPIRED" | "NOT_SET" {
  if (!validTill) return "NOT_SET";
  const now = Date.now();
  const diffDays = Math.ceil((validTill.getTime() - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "EXPIRED";
  if (diffDays <= 45) return "EXPIRING_SOON";
  return "VALID";
}

export async function generateLeadCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `LD-${year}-`;
  const existing = await prisma.crmLead.findMany({
    where: { leadCode: { startsWith: prefix } },
    select: { leadCode: true },
  });
  let maxSeq = 0;
  for (const row of existing) {
    const tail = Number(row.leadCode.slice(prefix.length));
    if (Number.isFinite(tail) && tail > maxSeq) {
      maxSeq = tail;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

/**
 * Safely finds or creates a portal User without triggering Prisma P2002
 * when an email matches one legacy row or a mobile belongs to another row.
 */
export async function resolveOrCreatePortalUser(params: {
  email: string;
  mobile: string;
  fullName: string;
}) {
  const email = params.email.trim().toLowerCase();
  const mobile = params.mobile.trim();
  const fullName = params.fullName.trim();

  const [byEmail, byMobile] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.user.findUnique({ where: { mobile } }),
  ]);

  if (byEmail) {
    const canSyncMobile = !byMobile || byMobile.id === byEmail.id;
    return prisma.user.update({
      where: { id: byEmail.id },
      data: {
        fullName,
        ...(canSyncMobile ? { mobile } : {}),
      },
    });
  }

  if (byMobile) {
    return prisma.user.update({
      where: { id: byMobile.id },
      data: { fullName },
    });
  }

  return prisma.user.create({
    data: { email, mobile, fullName },
  });
}

export function inferLeadSegment(text?: string | null): string {
  const hay = (text || "").toLowerCase();
  if (!hay.trim()) return "General Inquiry";
  if (hay.includes("bank") && hay.includes("nifty")) return "Bank Nifty Options";
  if (hay.includes("nifty")) return "Nifty Options";
  if (hay.includes("commodity") || hay.includes("mcx") || hay.includes("gold") || hay.includes("crude")) {
    return "MCX Commodity";
  }
  if (hay.includes("stock") && hay.includes("option")) return "Stock Options";
  if (hay.includes("future") || hay.includes("f&o")) return "Futures & F&O";
  if (hay.includes("equity") || hay.includes("cash") || hay.includes("swing")) return "Equity Cash";
  if (hay.includes("hni") || hay.includes("all") || hay.includes("combo") || hay.includes("+")) {
    return "Multi-Segment / HNI";
  }
  return "General Inquiry";
}

export function computeLeadScoreAndTemp(params: {
  source?: string | null;
  status?: string | null;
  priority?: string | null;
  expectedValue?: number | null;
}): {
  leadScore: number;
  leadTemperature: "HOT" | "WARM" | "COLD";
  defaultCloseDays: number;
} {
  const src = (params.source || "").toUpperCase();
  const st = (params.status || "NEW").toUpperCase();
  const prio = (params.priority || "MEDIUM").toUpperCase();
  const val = Number(params.expectedValue || 0);

  let score = 45;
  let defaultCloseDays = 7;

  if (src === "CHECKOUT") {
    score = 88;
    defaultCloseDays = 1;
  } else if (src === "WEBSITE_REGISTRATION") {
    score = 80;
    defaultCloseDays = 2;
  } else if (src === "GOOGLE_ADS" || src === "META_ADS") {
    score = 78;
    defaultCloseDays = 3;
  } else if (src === "FREE_TRIAL") {
    score = 68;
    defaultCloseDays = 7;
  } else if (src === "WHATSAPP") {
    score = 62;
    defaultCloseDays = 3;
  } else if (src === "CONTACT_US") {
    score = 52;
    defaultCloseDays = 5;
  }

  if (st === "PAYMENT_PENDING") {
    score = Math.max(score, 92);
    defaultCloseDays = 1;
  } else if (st === "QUALIFIED") {
    score = Math.max(score, 82);
    defaultCloseDays = 2;
  } else if (st === "TRIAL_ACTIVE") {
    score = Math.max(score, 72);
    defaultCloseDays = 5;
  } else if (st === "FOLLOW_UP" || st === "CONTACTED") {
    score += 5;
  } else if (st === "CONVERTED") {
    score = 100;
    defaultCloseDays = 0;
  } else if (st === "LOST") {
    score = 10;
  }

  if (prio === "HIGH") score += 8;
  if (prio === "LOW") score -= 12;
  if (val >= 25000) score += 6;

  score = Math.max(5, Math.min(100, score));
  const leadTemperature: "HOT" | "WARM" | "COLD" =
    st === "LOST" ? "COLD" : score >= 75 ? "HOT" : score >= 45 ? "WARM" : "COLD";

  return { leadScore: score, leadTemperature, defaultCloseDays };
}

/**
 * Creates or updates a CRM lead from public touchpoints (Free Trial, Contact Us, Registration, Checkout)
 * and optionally auto-assigns to an active Level-1 staff member if available.
 */
export async function syncCrmLeadFromTouchpoint(params: {
  fullName: string;
  mobile: string;
  email: string;
  source:
    | "FREE_TRIAL"
    | "CONTACT_US"
    | "WEBSITE_REGISTRATION"
    | "CHECKOUT"
    | "MANUAL"
    | "WHATSAPP"
    | "GOOGLE_ADS"
    | "META_ADS"
    | "AD_LANDING"
    | "EXCEL_IMPORT"
    | "GOOGLE_SHEET"
    | "AFFILIATE"
    | "DATA_SCRAPER";
  status?: "NEW" | "CONTACTED" | "TRIAL_ACTIVE" | "FOLLOW_UP" | "QUALIFIED" | "PAYMENT_PENDING" | "CONVERTED" | "LOST";
  priority?: "HIGH" | "MEDIUM" | "LOW";
  segmentInterest?: string | null;
  interestedPackageId?: string | null;
  interestedPackageName?: string | null;
  preferredDuration?: string | null;
  expectedValue?: number;
  clientId?: string | null;
  notes?: string | null;
  adCampaignId?: string | null;
  adPlatform?: "GOOGLE_ADS" | "META_ADS" | "AFFILIATE" | "ORGANIC_DIRECT" | "MANUAL";
  affiliatePartnerId?: string | null;
  affiliateCode?: string | null;
  affiliateClickId?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmContent?: string | null;
  value1?: string | null;
  value2?: string | null;
  value3?: string | null;
  value4?: string | null;
  value5?: string | null;
  sourcePage?: string | null;
  callStatus?: string | null;
  capitalAmount?: string | null;
  gclid?: string | null;
  fbclid?: string | null;
  landingUrl?: string | null;
  campaignCoordinatorId?: string | null;
  activitySummary: string;
}): Promise<string> {
  try {
    const inferredSegment =
      params.segmentInterest || inferLeadSegment(params.interestedPackageName || params.notes);
    const { leadScore, leadTemperature, defaultCloseDays } = computeLeadScoreAndTemp({
      source: params.source,
      status: params.status,
      priority: params.priority,
      expectedValue: params.expectedValue,
    });
    const estimatedCloseDate = new Date(Date.now() + defaultCloseDays * 24 * 60 * 60 * 1000);

    const existing = await prisma.crmLead.findFirst({
      where: {
        mobile: params.mobile,
        status: { notIn: ["CONVERTED", "LOST"] },
      },
      orderBy: { createdAt: "desc" },
    });

    if (existing) {
      const nextStatus = params.status || existing.status;
      const updated = await prisma.crmLead.update({
        where: { id: existing.id },
        data: {
          fullName: params.fullName || existing.fullName,
          email: params.email || existing.email,
          status: nextStatus,
          priority: params.priority || existing.priority,
          leadScore: Math.max(existing.leadScore, leadScore),
          leadTemperature:
            leadTemperature === "HOT" || existing.leadTemperature === "HOT"
              ? "HOT"
              : leadTemperature,
          segmentInterest:
            existing.segmentInterest && existing.segmentInterest !== "General Inquiry"
              ? existing.segmentInterest
              : inferredSegment,
          expectedCloseDate: existing.expectedCloseDate ?? estimatedCloseDate,
          convertedAt: nextStatus === "CONVERTED" ? new Date() : existing.convertedAt,
          interestedPackageId: params.interestedPackageId ?? existing.interestedPackageId,
          interestedPackageName: params.interestedPackageName ?? existing.interestedPackageName,
          preferredDuration: params.preferredDuration ?? existing.preferredDuration,
          expectedValue:
            params.expectedValue && params.expectedValue > 0
              ? params.expectedValue
              : existing.expectedValue,
          clientId: params.clientId ?? existing.clientId,
          adCampaignId: existing.adCampaignId ?? params.adCampaignId ?? null,
          adPlatform:
            existing.adPlatform && existing.adPlatform !== "ORGANIC_DIRECT"
              ? existing.adPlatform
              : params.adPlatform || existing.adPlatform,
          affiliatePartnerId: existing.affiliatePartnerId ?? params.affiliatePartnerId ?? null,
          affiliateCode: existing.affiliateCode ?? params.affiliateCode ?? null,
          affiliateClickId: existing.affiliateClickId ?? params.affiliateClickId ?? null,
          utmSource: existing.utmSource ?? params.utmSource ?? null,
          utmMedium: existing.utmMedium ?? params.utmMedium ?? null,
          utmCampaign: existing.utmCampaign ?? params.utmCampaign ?? null,
          utmContent: existing.utmContent ?? params.utmContent ?? null,
          value1: existing.value1 ?? params.value1 ?? null,
          value2: existing.value2 ?? params.value2 ?? null,
          value3: existing.value3 ?? params.value3 ?? null,
          value4: existing.value4 ?? params.value4 ?? null,
          value5: existing.value5 ?? params.value5 ?? null,
          sourcePage: existing.sourcePage ?? params.sourcePage ?? null,
          capitalAmount: existing.capitalAmount ?? params.capitalAmount ?? null,
          gclid: existing.gclid ?? params.gclid ?? null,
          fbclid: existing.fbclid ?? params.fbclid ?? null,
          landingUrl: existing.landingUrl ?? params.landingUrl ?? null,
          notes: params.notes ? `${existing.notes ? `${existing.notes}\n` : ""}${params.notes}` : existing.notes,
        },
      });
      await prisma.crmLeadActivity.create({
        data: {
          leadId: updated.id,
          activityType: params.status === "CONVERTED" ? "CONVERSION" : "NOTE",
          summary: params.activitySummary,
          details: params.notes || null,
        },
      });
      return updated.id;
    }

    // Check Dedicated Lead Coordinator routing config (Admin-controlled)
    const effectiveAdPlatform =
      params.adPlatform ||
      (params.source === "GOOGLE_ADS"
        ? "GOOGLE_ADS"
        : params.source === "META_ADS"
          ? "META_ADS"
          : params.source === "AFFILIATE" || params.affiliatePartnerId
            ? "AFFILIATE"
            : "ORGANIC_DIRECT");

    let coordinatorStaff: { id: string; staffLevel: number; fullName: string } | null = null;
    try {
      const routingRow = await prisma.systemSetting.findUnique({
        where: { key: "ads_routing_config" },
      });
      const routingCfg = routingRow ? (JSON.parse(routingRow.valueJson) as {
        coordinatorAdminId?: string | null;
        routeAdLeadsToCoordinator?: boolean;
        routeOrganicLeadsToCoordinator?: boolean;
      }) : { routeAdLeadsToCoordinator: true, routeOrganicLeadsToCoordinator: false };

      const isPaidAdLead =
        effectiveAdPlatform === "GOOGLE_ADS" || effectiveAdPlatform === "META_ADS";
      const wantsCoordinator =
        Boolean(params.campaignCoordinatorId) ||
        (isPaidAdLead && routingCfg.routeAdLeadsToCoordinator !== false) ||
        (!isPaidAdLead && Boolean(routingCfg.routeOrganicLeadsToCoordinator));

      const targetCoordId = params.campaignCoordinatorId || routingCfg.coordinatorAdminId || null;
      if (wantsCoordinator && targetCoordId) {
        coordinatorStaff = await prisma.adminUser.findFirst({
          where: { id: targetCoordId, isActive: true, deletedAt: null },
          select: { id: true, staffLevel: true, fullName: true },
        });
      }
    } catch {
      // ignore routing config JSON edge
    }

    // Sequential leave-aware round-robin across eligible Team Leaders & Team Members
    const roundRobinStaff = !coordinatorStaff ? await pickNextRoundRobinAssignee() : null;
    const hasActiveStaffInSystem =
      (await prisma.adminUser.count({
        where: {
          isActive: true,
          deletedAt: null,
          role: "STAFF",
        },
      })) > 0;

    let chosenStaffId: string | null = coordinatorStaff?.id ?? roundRobinStaff?.id ?? null;
    let chosenStaffLevel = coordinatorStaff?.staffLevel ?? roundRobinStaff?.staffLevel ?? 1;
    let chosenTeamLeaderId: string | null = roundRobinStaff?.resolvedTeamLeaderId ?? null;

    // Fallback only if no Team Leader / Team Member exists in DB yet (and none skipped solely due to leave)
    if (!chosenStaffId && !hasActiveStaffInSystem) {
      const candidates = await prisma.adminUser.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          staffLevel: { in: [1, 2] },
        },
        select: {
          id: true,
          fullName: true,
          staffLevel: true,
          teamLeaderId: true,
          _count: { select: { assignedLeads: true } },
        },
        orderBy: [{ staffLevel: "asc" }, { createdAt: "asc" }],
      });
      candidates.sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);
      if (candidates[0]) {
        chosenStaffId = candidates[0].id;
        chosenStaffLevel = candidates[0].staffLevel;
        chosenTeamLeaderId = candidates[0].teamLeaderId ?? null;
      }
    }

    const leadCode = await generateLeadCode();
    const created = await prisma.crmLead.create({
      data: {
        leadCode,
        fullName: params.fullName,
        mobile: params.mobile,
        email: params.email,
        source: params.source,
        status: params.status || "NEW",
        callStatus: params.callStatus || "FRESH",
        capitalAmount: params.capitalAmount ?? null,
        priority: params.priority || (params.source === "CHECKOUT" ? "HIGH" : "MEDIUM"),
        leadScore,
        leadTemperature,
        segmentInterest: inferredSegment,
        expectedCloseDate: estimatedCloseDate,
        convertedAt: params.status === "CONVERTED" ? new Date() : null,
        interestedPackageId: params.interestedPackageId ?? null,
        interestedPackageName: params.interestedPackageName ?? null,
        preferredDuration: params.preferredDuration ?? null,
        expectedValue: params.expectedValue ?? 0,
        assignedLevel: chosenStaffLevel,
        assignedToAdminId: chosenStaffId,
        teamLeaderId: chosenTeamLeaderId,
        assignedAt: chosenStaffId ? new Date() : null,
        clientId: params.clientId ?? null,
        adCampaignId: params.adCampaignId ?? null,
        adPlatform: effectiveAdPlatform,
        affiliatePartnerId: params.affiliatePartnerId ?? null,
        affiliateCode: params.affiliateCode ?? null,
        affiliateClickId: params.affiliateClickId ?? null,
        utmSource: params.utmSource ?? null,
        utmMedium: params.utmMedium ?? null,
        utmCampaign: params.utmCampaign ?? null,
        utmContent: params.utmContent ?? null,
        value1: params.value1 ?? null,
        value2: params.value2 ?? null,
        value3: params.value3 ?? null,
        value4: params.value4 ?? null,
        value5: params.value5 ?? null,
        sourcePage: params.sourcePage ?? null,
        gclid: params.gclid ?? null,
        fbclid: params.fbclid ?? null,
        landingUrl: params.landingUrl ?? null,
        notes: params.notes ?? null,
      },
    });

    await prisma.crmLeadActivity.create({
      data: {
        leadId: created.id,
        activityType: params.status === "CONVERTED" ? "CONVERSION" : "NOTE",
        summary: coordinatorStaff
          ? `${params.activitySummary} · Routed to Coordinator ${coordinatorStaff.fullName}`
          : params.activitySummary,
        details: params.notes || null,
      },
    });

    return created.id;
  } catch (err) {
    console.error("syncCrmLeadFromTouchpoint warning:", err);
    return "";
  }
}

export async function detectPersonalTradeConflict(params: {
  symbol: string;
  tradeDate: Date;
}): Promise<{ status: "CLEAR" | "CONFLICT_30D_WINDOW"; matchedTipCode: string | null }> {
  const cleanSymbol = params.symbol.trim().toUpperCase().split(/\s+/)[0] || params.symbol.trim().toUpperCase();
  if (!cleanSymbol) return { status: "CLEAR", matchedTipCode: null };

  const from = new Date(params.tradeDate.getTime() - 30 * 24 * 60 * 60 * 1000);
  const to = new Date(params.tradeDate.getTime() + 30 * 24 * 60 * 60 * 1000);

  const nearbyTips = await prisma.marketTip.findMany({
    where: {
      dispatchedAt: { gte: from, lte: to },
    },
    select: { tipCode: true, symbol: true },
    take: 250,
  });

  const matched = nearbyTips.find((t) => {
    const tipSym = t.symbol.trim().toUpperCase();
    return tipSym === params.symbol.trim().toUpperCase() || tipSym.includes(cleanSymbol) || cleanSymbol.includes(tipSym.split(/\s+/)[0]);
  });

  if (matched) {
    return { status: "CONFLICT_30D_WINDOW", matchedTipCode: matched.tipCode };
  }
  return { status: "CLEAR", matchedTipCode: null };
}
