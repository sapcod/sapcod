import { prisma } from "./db";
import { encryptSensitive, generateSecureToken } from "./crypto";
import { generateRegistrationId } from "./id-generator";
import { recordAuditLog } from "./audit";
import {
  DEFAULT_DELIVERY_CHANNEL,
  DEFAULT_PAYMENT_SOURCE_OPTIONS,
  computeEndDateFromDuration,
} from "./subscription-utils";
import { resolveOrCreatePortalUser } from "./crm-and-compliance";
import { normalizeHierarchyRole } from "./crm-auto-assign";
import { scheduleInvoiceForPayment } from "./trial-and-lifecycle";
import { notifyOnboardingLink, notifyPaymentTransaction } from "./integrations/notifications";
import { Prisma } from "@prisma/client";

export const CALL_STATUS_OPTIONS = [
  "FRESH",
  "INTERESTED",
  "NOT_INTERESTED",
  "UNANSWERED",
  "SWITCH_OFF",
  "CALL_BACK",
] as const;

export type CallStatusType = (typeof CALL_STATUS_OPTIONS)[number];

export const PAYMENT_SOURCES_SETTING_KEY = "payment_source_options";

export interface PaymentSourceOptions {
  company: string[];
  others: string[];
}

export async function getPaymentSourceOptions(): Promise<PaymentSourceOptions> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: PAYMENT_SOURCES_SETTING_KEY },
  });
  if (!row?.valueJson) {
    return {
      company: [...DEFAULT_PAYMENT_SOURCE_OPTIONS.company],
      others: [...DEFAULT_PAYMENT_SOURCE_OPTIONS.others],
    };
  }
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<PaymentSourceOptions>;
    return {
      company: Array.from(
        new Set([...DEFAULT_PAYMENT_SOURCE_OPTIONS.company, ...(parsed.company || [])])
      ),
      others: Array.from(
        new Set([...DEFAULT_PAYMENT_SOURCE_OPTIONS.others, ...(parsed.others || [])])
      ),
    };
  } catch {
    return {
      company: [...DEFAULT_PAYMENT_SOURCE_OPTIONS.company],
      others: [...DEFAULT_PAYMENT_SOURCE_OPTIONS.others],
    };
  }
}

export async function addCustomPaymentSource(
  category: "COMPANY" | "OTHERS",
  sourceName: string,
  adminId: string
): Promise<PaymentSourceOptions> {
  const clean = sourceName.trim();
  if (!clean) return getPaymentSourceOptions();
  const current = await getPaymentSourceOptions();
  const listKey = category === "COMPANY" ? "company" : "others";
  if (!current[listKey].some((item) => item.toLowerCase() === clean.toLowerCase())) {
    current[listKey] = [...current[listKey], clean];
  }
  await prisma.systemSetting.upsert({
    where: { key: PAYMENT_SOURCES_SETTING_KEY },
    update: { valueJson: JSON.stringify(current), updatedByAdminId: adminId },
    create: {
      key: PAYMENT_SOURCES_SETTING_KEY,
      category: "FINANCE",
      description: "Company and custom payment source options for manual Paid conversions",
      valueJson: JSON.stringify(current),
      updatedByAdminId: adminId,
    },
  });
  return current;
}

/**
 * Computes Prisma `where` clause enforcing Research Analyst / Manager -> all,
 * Team Leader -> own + team members' leads, Team Member -> own assigned leads only.
 */
export function buildHierarchyLeadScopeWhere(user: {
  id: string;
  role?: string | null;
  staffLevel?: number | null;
  hierarchyRole?: string | null;
}): Prisma.CrmLeadWhereInput {
  const h = normalizeHierarchyRole(user);
  if (h === "RESEARCH_ANALYST" || h === "MANAGER") {
    return {};
  }
  if (h === "TEAM_LEADER") {
    return {
      OR: [
        { assignedToAdminId: user.id },
        { teamLeaderId: user.id },
        { assignedToAdmin: { teamLeaderId: user.id } },
      ],
    };
  }
  return { assignedToAdminId: user.id };
}

export interface LeadTabCounts {
  trialRunning: number;
  trialExpired: number;
  followUp: number;
  notInterested: number;
  fresh: number;
  all: number;
}

export function classifyLeadTab(lead: {
  status: string;
  callStatus: string;
  trials?: Array<{ status: string }>;
}): "TRIAL_RUNNING" | "TRIAL_EXPIRED" | "FOLLOW_UP" | "NOT_INTERESTED" | "FRESH" | "OTHER" {
  const hasRunningTrial = Boolean(lead.trials?.some((t) => t.status === "RUNNING"));
  const hasExpiredTrial = Boolean(lead.trials?.some((t) => t.status === "EXPIRED"));

  if (lead.status === "TRIAL_ACTIVE" || hasRunningTrial) {
    return "TRIAL_RUNNING";
  }
  if (hasExpiredTrial && lead.status !== "CONVERTED" && lead.status !== "LOST") {
    return "TRIAL_EXPIRED";
  }
  if (
    ["UNANSWERED", "SWITCH_OFF", "CALL_BACK"].includes(lead.callStatus) ||
    lead.status === "FOLLOW_UP"
  ) {
    return "FOLLOW_UP";
  }
  if (lead.callStatus === "NOT_INTERESTED" || lead.status === "LOST") {
    return "NOT_INTERESTED";
  }
  if (lead.callStatus === "FRESH" && lead.status === "NEW") {
    return "FRESH";
  }
  return "OTHER";
}

export function computeLeadTabCounts(
  leads: Array<{
    status: string;
    callStatus: string;
    trials?: Array<{ status: string }>;
  }>
): LeadTabCounts {
  const counts: LeadTabCounts = {
    trialRunning: 0,
    trialExpired: 0,
    followUp: 0,
    notInterested: 0,
    fresh: 0,
    all: leads.length,
  };
  for (const lead of leads) {
    const bucket = classifyLeadTab(lead);
    if (bucket === "TRIAL_RUNNING") counts.trialRunning += 1;
    else if (bucket === "TRIAL_EXPIRED") counts.trialExpired += 1;
    else if (bucket === "FOLLOW_UP") counts.followUp += 1;
    else if (bucket === "NOT_INTERESTED") counts.notInterested += 1;
    else if (bucket === "FRESH") counts.fresh += 1;
  }
  return counts;
}

/** Updates a lead's Call Status cleanly, enforcing Segment + Capital when Interested is marked. */
export async function applyCallStatusUpdate(params: {
  leadId: string;
  actorAdminId: string;
  actorName: string;
  callStatus: CallStatusType;
  segmentInterest?: string | null;
  capitalAmount?: string | null;
  nextFollowUpAt?: string | null;
  notes?: string | null;
}) {
  const existing = await prisma.crmLead.findUnique({ where: { id: params.leadId } });
  if (!existing) throw new Error("Lead not found.");

  const seg = params.segmentInterest?.trim() || existing.segmentInterest || "";
  const cap = params.capitalAmount?.trim() || existing.capitalAmount || "";

  if (params.callStatus === "INTERESTED" && (!seg || !cap)) {
    throw new Error(
      "Segment and Capital are mandatory when marking Call Status as Interested."
    );
  }

  let nextLeadStatus = existing.status;
  let nextTemp = existing.leadTemperature;
  let nextScore = existing.leadScore;

  if (params.callStatus === "INTERESTED") {
    if (!["TRIAL_ACTIVE", "CONVERTED", "PAYMENT_PENDING"].includes(existing.status)) {
      nextLeadStatus = "QUALIFIED";
    }
    nextTemp = "HOT";
    nextScore = Math.max(82, existing.leadScore);
  } else if (params.callStatus === "NOT_INTERESTED") {
    nextLeadStatus = "LOST";
    nextTemp = "COLD";
    nextScore = 10;
  } else if (["UNANSWERED", "SWITCH_OFF", "CALL_BACK"].includes(params.callStatus)) {
    if (!["TRIAL_ACTIVE", "CONVERTED"].includes(existing.status)) {
      nextLeadStatus = "FOLLOW_UP";
    }
    nextTemp = params.callStatus === "CALL_BACK" ? "WARM" : existing.leadTemperature;
  }

  const updated = await prisma.crmLead.update({
    where: { id: existing.id },
    data: {
      callStatus: params.callStatus,
      status: nextLeadStatus,
      leadTemperature: nextTemp,
      leadScore: nextScore,
      segmentInterest: seg || existing.segmentInterest,
      capitalAmount: cap || existing.capitalAmount,
      ...(params.nextFollowUpAt !== undefined
        ? {
            nextFollowUpAt: params.nextFollowUpAt
              ? new Date(params.nextFollowUpAt)
              : null,
          }
        : {}),
      ...(params.notes !== undefined
        ? {
            notes: params.notes
              ? `${existing.notes ? `${existing.notes}\n` : ""}${params.notes}`
              : existing.notes,
          }
        : {}),
    },
  });

  await prisma.crmLeadActivity.create({
    data: {
      leadId: existing.id,
      actorAdminId: params.actorAdminId,
      activityType: "CALL",
      summary: `Call marked [${params.callStatus}] by ${params.actorName}${
        params.callStatus === "INTERESTED" ? ` · Segment: ${seg} · Capital: ${cap}` : ""
      }`,
      details: params.notes || null,
    },
  });

  return updated;
}

/**
 * Converts ANY lead (from Trial Expired, Trial Active, Not Interested, Switch Off,
 * Unanswered, or no trial) into a Paid client with approved Subscription, PAID Payment,
 * Onboarding KYC+eSign link email, and 2-3 day delayed Serial Invoice scheduling.
 */
export async function markLeadAsPaidManual(params: {
  leadId: string;
  actorAdminId: string;
  actorEmail: string;
  actorName: string;
  paymentDateIso: string;
  amountInclusiveGst: number;
  paymentSourceCategory: "COMPANY" | "OTHERS";
  paymentSourceName: string;
  segment: string;
  durationLabel: string;
  startDateIso: string;
  endDateIso?: string | null;
  transactionReference?: string | null;
  notes?: string | null;
  appUrl: string;
  customSourceAdd?: boolean;
}) {
  const lead = await prisma.crmLead.findUnique({ where: { id: params.leadId } });
  if (!lead) throw new Error("Lead not found.");

  if (params.customSourceAdd && params.paymentSourceName.trim()) {
    await addCustomPaymentSource(
      params.paymentSourceCategory,
      params.paymentSourceName,
      params.actorAdminId
    );
  }

  const totalAmount = Number(Number(params.amountInclusiveGst).toFixed(2));
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    throw new Error("Amount (GST Inclusive) must be greater than 0.");
  }

  const baseFee = Number((totalAmount / 1.18).toFixed(2));
  const gstAmount = Number((totalAmount - baseFee).toFixed(2));

  const computedEndIso =
    params.endDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.endDateIso)
      ? params.endDateIso
      : computeEndDateFromDuration(params.startDateIso, params.durationLabel) || params.startDateIso;

  const paymentDate = new Date(`${params.paymentDateIso}T09:00:00.000Z`);
  const startDate = new Date(`${params.startDateIso}T00:00:00.000Z`);
  const endDate = new Date(`${computedEndIso}T23:59:59.000Z`);

  // Find or create linked Client record cleanly
  let client = lead.clientId
    ? await prisma.client.findUnique({ where: { id: lead.clientId } })
    : await prisma.client.findFirst({
        where: {
          deletedAt: null,
          OR: [
            { mobile: lead.mobile },
            ...(lead.email ? [{ email: lead.email.toLowerCase() }] : []),
          ],
        },
        orderBy: { createdAt: "desc" },
      });

  const emailVal = (lead.email || `${lead.mobile}@lead.yourcompany.com`).trim().toLowerCase();
  if (!client) {
    const user = await resolveOrCreatePortalUser({
      email: emailVal,
      mobile: lead.mobile,
      fullName: lead.fullName,
    });
    const registrationId = await generateRegistrationId();
    client = await prisma.client.create({
      data: {
        registrationId,
        userId: user.id,
        fullName: lead.fullName,
        mobile: lead.mobile,
        email: emailVal,
        registrationSource: "ADMIN_PANEL",
        status: "APPROVED_BY_ADMIN",
        isDraft: false,
      },
    });
  } else {
    client = await prisma.client.update({
      where: { id: client.id },
      data: {
        isDraft: false,
        status:
          ["NEW_REGISTRATION", "PENDING_ADMIN_REVIEW", "REJECTED", "EXPIRED"].includes(client.status)
            ? "APPROVED_BY_ADMIN"
            : client.status,
        blockedReason: null,
      },
    });
  }

  const matchedPkg = await prisma.package.findFirst({
    where: {
      isActive: true,
      OR: [
        { segment: { contains: params.segment.split(" ")[0] } },
        { name: { contains: params.segment.split(" ")[0] } },
      ],
    },
    select: { id: true, name: true },
  });

  const subscription = await prisma.subscription.create({
    data: {
      clientId: client.id,
      packageId: matchedPkg?.id ?? lead.interestedPackageId ?? null,
      packageName: matchedPkg?.name || `${params.segment} Advisory`,
      segment: params.segment,
      durationLabel: params.durationLabel,
      commencementDate: startDate,
      endDate,
      agreedFee: baseFee,
      gstAmount,
      totalPayable: totalAmount,
      deliveryChannel: DEFAULT_DELIVERY_CHANNEL,
      deliveryContact: client.mobile,
      isDraft: false,
      approvedByAdminId: params.actorAdminId,
      approvedAt: new Date(),
    },
  });

  const payment = await prisma.payment.create({
    data: {
      clientId: client.id,
      subscriptionId: subscription.id,
      amountPaid: totalAmount,
      remainingAmount: 0,
      paymentStatus: "PAID",
      paymentDate,
      paymentMode: `${params.paymentSourceCategory === "COMPANY" ? "Company" : "Others"}: ${params.paymentSourceName}`,
      paymentSourceCategory: params.paymentSourceCategory,
      paymentSourceName: params.paymentSourceName,
      transactionReference: params.transactionReference || `MAN-${Date.now().toString().slice(-6)}`,
      gatewayProvider: "MANUAL",
      isCashMode: false,
      notes: params.notes || `Marked Paid from CRM by ${params.actorName}`,
      recordedByAdminId: params.actorAdminId,
    },
  });

  // Schedule 2-3 day delayed serial GST invoice sorted by paymentDate
  await scheduleInvoiceForPayment({
    clientId: client.id,
    paymentId: payment.id,
    paymentDate,
    totalAmount,
    paymentSource: `${params.paymentSourceCategory}: ${params.paymentSourceName}`,
  });

  // Update Lead & any running/expired Trials -> CONVERTED
  await prisma.clientTrial.updateMany({
    where: { leadId: lead.id, status: { in: ["RUNNING", "EXPIRED"] } },
    data: { status: "CONVERTED", clientId: client.id },
  });

  await prisma.crmLead.update({
    where: { id: lead.id },
    data: {
      clientId: client.id,
      status: "CONVERTED",
      callStatus: "INTERESTED",
      leadTemperature: "HOT",
      leadScore: 100,
      expectedValue: totalAmount,
      segmentInterest: params.segment,
      preferredDuration: params.durationLabel,
      convertedAt: new Date(),
    },
  });

  // Create fresh Onboarding KYC + Agreement link and email to client
  let onboardingUrl: string | null = null;
  if (!client.kycCompleted || !client.agreementSigned) {
    await prisma.onboardingToken.updateMany({
      where: { clientId: client.id, revokedAt: null },
      data: { revokedAt: new Date(), revokeReason: "Replaced upon manual Paid conversion" },
    });
    const { rawToken, tokenHash } = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 72 * 3600 * 1000);
    await prisma.onboardingToken.create({
      data: {
        clientId: client.id,
        tokenHash,
        encryptedToken: encryptSensitive(rawToken),
        expiresAt,
        createdByAdminId: params.actorAdminId,
      },
    });
    onboardingUrl = `${params.appUrl.replace(/\/$/, "")}/client-onboarding/${rawToken}`;

    await prisma.client.update({
      where: { id: client.id },
      data: { status: "ONBOARDING_LINK_SENT" },
    });

    await Promise.allSettled([
      client.email
        ? notifyPaymentTransaction({
            clientId: client.id,
            registrationId: client.registrationId,
            fullName: client.fullName,
            email: client.email,
            direction: "IN",
            amount: totalAmount,
            remainingAmount: 0,
            packageName: subscription.packageName,
            paymentStatus: "PAID",
            paymentMode: payment.paymentMode || params.paymentSourceName,
            transactionReference: payment.transactionReference,
            transactionDate: paymentDate,
          })
        : Promise.resolve(),
      notifyOnboardingLink({
        clientId: client.id,
        fullName: client.fullName,
        email: client.email,
        mobile: client.mobile,
        onboardingUrl,
        expiresAtIso: expiresAt.toISOString(),
      }),
    ]);
  }

  await prisma.crmLeadActivity.create({
    data: {
      leadId: lead.id,
      actorAdminId: params.actorAdminId,
      activityType: "CONVERSION",
      summary: `Converted to PAID (Rs. ${totalAmount.toLocaleString("en-IN")} via ${params.paymentSourceName}) · ${params.segment} (${params.durationLabel})`,
      details: onboardingUrl ? `KYC + Agreement link sent.` : "Client already KYC/Agreement verified.",
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.actorAdminId,
    actorEmail: params.actorEmail,
    action: "CRM_MANUAL_PAID_CONVERSION",
    entityType: "Payment",
    entityId: payment.id,
    clientId: client.id,
    details: {
      leadId: lead.id,
      amountPaid: totalAmount,
      sourceCategory: params.paymentSourceCategory,
      sourceName: params.paymentSourceName,
      segment: params.segment,
      duration: params.durationLabel,
    },
  });

  return {
    success: true,
    clientId: client.id,
    registrationId: client.registrationId,
    paymentId: payment.id,
    subscriptionId: subscription.id,
    onboardingUrl,
  };
}
