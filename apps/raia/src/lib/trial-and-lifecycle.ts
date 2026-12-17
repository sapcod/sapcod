import fs from "node:fs";
import crypto from "node:crypto";
import { PDFDocument, PageSizes, StandardFonts, rgb } from "pdf-lib";
import * as XLSX from "xlsx";
import { prisma } from "./db";
import { savePrivateFile } from "./storage";
import { recordAuditLog } from "./audit";
import { sendNotification } from "./integrations/notifications";
import { formatInrEmail, renderPremiumEmail } from "./email-templates";
import { getTodayIsoDate } from "./subscription-utils";
import {
  detectDuplicateNumberHistory,
  notifyDuplicateTrialOwners,
  type DuplicateHistoryMatch,
} from "./crm-auto-assign";

export const CRM_EMAIL_TEMPLATES_KEY = "crm_email_templates";

export interface CrmEmailTemplateConfig {
  trialActivationSubject: string;
  trialActivationIntro: string;
  trialDisclaimer: string;
  dailyWorkReportIntro: string;
  serviceActivatedIntro: string;
  servicePausedIntro: string;
  serviceExpiredIntro: string;
  servicePreReminderIntro: string;
  serviceExtendedIntro: string;
}

export const DEFAULT_CRM_EMAIL_TEMPLATES: CrmEmailTemplateConfig = {
  trialActivationSubject:
    "Your trial is activated in {{segment}} from {{startDate}} to {{endDate}}",
  trialActivationIntro:
    "Dear {{name}}, your 5-working-day Research Advisory Trial in {{segment}} has been activated from {{startDate}} to {{endDate}}.",
  trialDisclaimer:
    "Registration granted by SEBI and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors. Investment in securities market are subject to market risks. Read all the related documents carefully before investing. SEBI Reg. No: DEMO-RA-2026001 (Your Company Demo Desk)",
  dailyWorkReportIntro:
    "{{ordinal}} day work report of trial in {{segment}}. Remaining trial days: {{remainingDays}} working day(s).",
  serviceActivatedIntro:
    "Your paid advisory subscription has been approved and activated. Welcome aboard!",
  servicePausedIntro:
    "Your advisory subscription has been temporarily paused and your remaining validity days remain safely preserved.",
  serviceExpiredIntro:
    "Your advisory subscription term has expired. Renew your plan to continue receiving live market research calls.",
  servicePreReminderIntro:
    "Reminder: Your scheduled Your Company advisory service milestone is 4–5 days away.",
  serviceExtendedIntro:
    "Your active advisory subscription duration has been extended smoothly with updated validity dates below.",
};

export async function getCrmEmailTemplates(): Promise<CrmEmailTemplateConfig> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: CRM_EMAIL_TEMPLATES_KEY },
  });
  if (!row?.valueJson) return DEFAULT_CRM_EMAIL_TEMPLATES;
  try {
    return {
      ...DEFAULT_CRM_EMAIL_TEMPLATES,
      ...(JSON.parse(row.valueJson) as Partial<CrmEmailTemplateConfig>),
    };
  } catch {
    return DEFAULT_CRM_EMAIL_TEMPLATES;
  }
}

export function formatDdMmYyyy(date: Date): string {
  const iso = date.toISOString().slice(0, 10);
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

export function formatOrdinalDay(dayNum: number): string {
  if (dayNum === 1) return "1st";
  if (dayNum === 2) return "2nd";
  if (dayNum === 3) return "3rd";
  return `${dayNum}th`;
}

/**
 * Returns inclusive 5-working-day trial dates (skipping Sat/Sun) starting from `startIso` (YYYY-MM-DD).
 */
export function computeWorkingDayWindow(
  startIso: string,
  workingDays = 5
): {
  startDate: Date;
  endDate: Date;
  workingDatesIso: string[];
} {
  const [y, m, d] = startIso.split("-").map(Number);
  const cursor = new Date(Date.UTC(y, m - 1, d));
  const dates: string[] = [];

  while (dates.length < Math.max(1, workingDays)) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    startDate: new Date(`${dates[0]}T00:00:00.000Z`),
    endDate: new Date(`${dates[dates.length - 1]}T23:59:59.999Z`),
    workingDatesIso: dates,
  };
}

function interpolateTemplate(tpl: string, vars: Record<string, string>): string {
  let out = tpl;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{{${k}}}`, v);
  }
  return out;
}

export type TrialActivationResponse =
  | {
      ok: true;
      trial: {
        id: string;
        leadId: string;
        segment: string;
        startDate: Date;
        endDate: Date;
        status: string;
      };
      emailStatus: string;
    }
  | {
      ok: false;
      requiresDuplicateConfirm: true;
      duplicateInfo: DuplicateHistoryMatch;
    };

/**
 * Activates a 5-working-day trial for a CRM lead, handles cross-team duplicate checks & alerts,
 * and dispatches the formatted Trial Activation email with Disclaimer.
 */
export async function activateClientTrial(params: {
  leadId: string;
  actorAdminId: string;
  actorName: string;
  actorEmail: string;
  segment: string;
  capitalAmount?: string | null;
  startDateIso?: string;
  confirmDuplicate?: boolean;
}): Promise<TrialActivationResponse> {
  const lead = await prisma.crmLead.findUnique({ where: { id: params.leadId } });
  if (!lead) {
    throw new Error("Lead not found.");
  }

  const dupCheck = await detectDuplicateNumberHistory({
    mobile: lead.mobile,
    actorAdminId: params.actorAdminId,
    excludeLeadId: lead.id,
  });

  const existingTrialsForLead = await prisma.clientTrial.count({
    where: { leadId: lead.id },
  });
  const isCrossStaffOrRepeat =
    dupCheck.hasHistory ||
    existingTrialsForLead > 0 ||
    (lead.assignedToAdminId !== null && lead.assignedToAdminId !== params.actorAdminId);

  if (isCrossStaffOrRepeat && !params.confirmDuplicate) {
    const mergedWarning: DuplicateHistoryMatch = {
      ...dupCheck,
      hasHistory: true,
      warningMessage:
        "History of this client – Do you really want to add him again? or Leave it",
    };
    return {
      ok: false,
      requiresDuplicateConfirm: true,
      duplicateInfo: mergedWarning,
    };
  }

  const startIso =
    params.startDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.startDateIso)
      ? params.startDateIso
      : getTodayIsoDate();
  const win = computeWorkingDayWindow(startIso, 5);
  const seg = params.segment.trim() || lead.segmentInterest || "Nifty Options";

  const actorUser = await prisma.adminUser.findUnique({
    where: { id: params.actorAdminId },
    select: { id: true, teamLeaderId: true, hierarchyRole: true },
  });
  const resolvedTlId =
    actorUser?.hierarchyRole === "TEAM_LEADER"
      ? actorUser.id
      : actorUser?.teamLeaderId ?? lead.teamLeaderId ?? null;

  const trial = await prisma.clientTrial.create({
    data: {
      leadId: lead.id,
      clientId: lead.clientId ?? null,
      activatedById: params.actorAdminId,
      teamLeaderId: resolvedTlId,
      segment: seg,
      capitalAmount: params.capitalAmount ?? lead.capitalAmount ?? null,
      startDate: win.startDate,
      endDate: win.endDate,
      workingDaysTotal: 5,
      workingDaysSent: 0,
      status: "RUNNING",
    },
  });

  await prisma.crmLead.update({
    where: { id: lead.id },
    data: {
      status: "TRIAL_ACTIVE",
      callStatus: "INTERESTED",
      segmentInterest: seg,
      capitalAmount: params.capitalAmount ?? lead.capitalAmount ?? null,
      expectedCloseDate: win.endDate,
      leadScore: Math.max(lead.leadScore, 75),
      leadTemperature: "HOT",
    },
  });

  if (isCrossStaffOrRepeat) {
    const ownerIds = [...dupCheck.previousOwnerIds];
    if (lead.assignedToAdminId) ownerIds.push(lead.assignedToAdminId);
    if (lead.teamLeaderId) ownerIds.push(lead.teamLeaderId);
    await notifyDuplicateTrialOwners({
      leadId: lead.id,
      mobile: lead.mobile,
      clientName: lead.fullName,
      actorAdminId: params.actorAdminId,
      actorName: params.actorName,
      recipientOwnerIds: ownerIds,
    });
  }

  const startFmt = formatDdMmYyyy(win.startDate);
  const endFmt = formatDdMmYyyy(win.endDate);
  const tpl = await getCrmEmailTemplates();
  const subject = interpolateTemplate(tpl.trialActivationSubject, {
    segment: seg,
    startDate: startFmt,
    endDate: endFmt,
    name: lead.fullName,
  });
  const intro = interpolateTemplate(tpl.trialActivationIntro, {
    segment: seg,
    startDate: startFmt,
    endDate: endFmt,
    name: lead.fullName,
  });

  let emailStatus = "SKIPPED";
  if (lead.email) {
    const mailRes = await sendNotification({
      clientId: lead.clientId ?? null,
      channel: "EMAIL",
      templateKey: "TRIAL_ACTIVATED",
      recipient: lead.email,
      subject,
      bodyText: `${intro}\n\nDisclaimer: ${tpl.trialDisclaimer}`,
      bodyHtml: renderPremiumEmail({
        badge: "Trial Activated",
        badgeTone: "emerald",
        title: `Trial Activated (${seg})`,
        greetingName: lead.fullName,
        summary: intro,
        rows: [
          { label: "Segment", value: seg },
          { label: "Start Date", value: startFmt },
          { label: "End Date", value: endFmt },
          { label: "Duration", value: "5 Working Days" },
          ...(trial.capitalAmount ? [{ label: "Capital", value: trial.capitalAmount }] : []),
        ],
        footnote: tpl.trialDisclaimer,
      }),
    });
    emailStatus = mailRes.status;
    await prisma.clientTrial.update({
      where: { id: trial.id },
      data: { activationEmailSentAt: new Date() },
    });
  }

  await prisma.crmLeadActivity.create({
    data: {
      leadId: lead.id,
      actorAdminId: params.actorAdminId,
      activityType: "STATUS_CHANGE",
      summary: `Activated 5-Working-Day Trial in ${seg} (${startFmt} to ${endFmt}).`,
      details: `Email status: ${emailStatus}`,
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.actorAdminId,
    actorEmail: params.actorEmail,
    action: "CLIENT_TRIAL_ACTIVATED",
    entityType: "ClientTrial",
    entityId: trial.id,
    clientId: lead.clientId ?? undefined,
    details: { leadId: lead.id, segment: seg, startDate: startFmt, endDate: endFmt },
  });

  return { ok: true, trial, emailStatus };
}

/**
 * Dispatches one working-day report (Day 1..5) for a trial if not already sent.
 */
export async function sendTrialDayReport(params: {
  trialId: string;
  dayNumber: number;
  customSummary?: string;
  actorAdminId?: string;
}) {
  const trial = await prisma.clientTrial.findUnique({
    where: { id: params.trialId },
    include: {
      lead: true,
      dailyReports: true,
    },
  });
  if (!trial) throw new Error("Trial not found.");

  const dayNum = Math.min(5, Math.max(1, Math.floor(params.dayNumber)));
  const alreadySent = trial.dailyReports.find((r) => r.dayNumber === dayNum);
  if (alreadySent) {
    return { alreadySent: true as const, report: alreadySent };
  }

  const remainingDays = Math.max(0, trial.workingDaysTotal - dayNum);
  const ordinal = formatOrdinalDay(dayNum);
  const tpl = await getCrmEmailTemplates();
  const reportDate = new Date();

  const recentTips = await prisma.marketTip.findMany({
    where: {
      dispatchedAt: {
        gte: new Date(Date.now() - 36 * 60 * 60 * 1000),
      },
    },
    orderBy: { dispatchedAt: "desc" },
    take: 5,
    select: { symbol: true, action: true, outcomeStatus: true, entryPrice: true },
  });

  const tipsLine =
    recentTips.length > 0
      ? recentTips.map((t) => `${t.action} ${t.symbol} @ ${t.entryPrice} (${t.outcomeStatus})`).join(" | ")
      : `Daily research desk update for ${trial.segment}.`;

  const summaryText = params.customSummary?.trim() || tipsLine;
  const intro = interpolateTemplate(tpl.dailyWorkReportIntro, {
    ordinal,
    segment: trial.segment,
    remainingDays: String(remainingDays),
    name: trial.lead.fullName,
  });

  let emailStatus = "SKIPPED";
  if (trial.lead.email) {
    const mailRes = await sendNotification({
      clientId: trial.clientId ?? null,
      channel: "EMAIL",
      templateKey: `TRIAL_DAY_${dayNum}_REPORT`,
      recipient: trial.lead.email,
      subject: `${ordinal} day work report of trial — ${trial.segment} (${remainingDays} day(s) remaining)`,
      bodyText: `${intro}\n\nWork Report:\n${summaryText}\n\nDisclaimer: ${tpl.trialDisclaimer}`,
      bodyHtml: renderPremiumEmail({
        badge: `${ordinal} Day Trial Report`,
        badgeTone: "blue",
        title: `${ordinal} day work report of trial`,
        greetingName: trial.lead.fullName,
        summary: intro,
        rows: [
          { label: "Segment", value: trial.segment },
          { label: "Report Day", value: `${ordinal} day work report of trial (${dayNum}/5)` },
          { label: "Remaining Trial Days", value: `${remainingDays} working day(s)` },
          { label: "Work Summary", value: summaryText },
        ],
        footnote: tpl.trialDisclaimer,
      }),
    });
    emailStatus = mailRes.status;
  }

  const created = await prisma.trialDailyReport.create({
    data: {
      trialId: trial.id,
      dayNumber: dayNum,
      reportDate,
      remainingDays,
      summaryText,
      emailStatus,
    },
  });

  await prisma.clientTrial.update({
    where: { id: trial.id },
    data: {
      workingDaysSent: Math.max(trial.workingDaysSent, dayNum),
      lastReportSentAt: new Date(),
    },
  });

  await prisma.crmLeadActivity.create({
    data: {
      leadId: trial.leadId,
      actorAdminId: params.actorAdminId ?? trial.activatedById,
      activityType: "NOTE",
      summary: `Sent ${ordinal} day work report of trial (Remaining: ${remainingDays} days).`,
      details: summaryText,
    },
  });

  return { alreadySent: false as const, report: created };
}

/**
 * Auto-expires finished trials (`Trial Running -> Trial Expired`) and dispatches due
 * working-day trial reports for active trials cleanly without duplicating days.
 */
export async function processDueTrialDailyReportsAndExpiries(): Promise<{
  expiredCount: number;
  reportsSentCount: number;
}> {
  const todayIso = getTodayIsoDate();
  const todayStart = new Date(`${todayIso}T00:00:00.000Z`);

  const runningTrials = await prisma.clientTrial.findMany({
    where: { status: "RUNNING" },
    include: {
      lead: { select: { id: true, status: true } },
      dailyReports: { select: { dayNumber: true } },
    },
  });

  let expiredCount = 0;
  let reportsSentCount = 0;

  for (const trial of runningTrials) {
    const endIso = trial.endDate.toISOString().slice(0, 10);
    if (endIso < todayIso || trial.endDate < todayStart) {
      await prisma.clientTrial.update({
        where: { id: trial.id },
        data: { status: "EXPIRED" },
      });
      if (trial.lead.status === "TRIAL_ACTIVE") {
        await prisma.crmLead.update({
          where: { id: trial.leadId },
          data: { status: "FOLLOW_UP" },
        });
      }
      expiredCount += 1;
      continue;
    }

    const win = computeWorkingDayWindow(trial.startDate.toISOString().slice(0, 10), trial.workingDaysTotal);
    const workingIdx = win.workingDatesIso.indexOf(todayIso);
    if (workingIdx >= 0) {
      const dueDayNum = workingIdx + 1;
      const sentSet = new Set(trial.dailyReports.map((r) => r.dayNumber));
      if (!sentSet.has(dueDayNum)) {
        const res = await sendTrialDayReport({ trialId: trial.id, dayNumber: dueDayNum }).catch(() => null);
        if (res && !res.alreadySent) reportsSentCount += 1;
      }
    }
  }

  return { expiredCount, reportsSentCount };
}

export type ServiceLifecycleEventType =
  | "ACTIVATED"
  | "PAUSED"
  | "EXPIRED"
  | "PRE_ACTIVATION_REMINDER"
  | "EXTENDED";

/**
 * Dispatches all 5 Service Lifecycle automatic emails using existing sendNotification().
 */
export async function sendServiceLifecycleEmail(params: {
  clientId: string;
  event: ServiceLifecycleEventType;
  reason?: string;
  extraDays?: number;
}) {
  const client = await prisma.client.findUnique({
    where: { id: params.clientId },
    include: {
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!client || !client.email) return null;

  const sub = client.subscriptions[0];
  const tpl = await getCrmEmailTemplates();
  const planName = sub?.packageName || "Research Advisory Plan";
  const segment = sub?.segment || "Advisory";
  const startStr = sub?.commencementDate ? formatDdMmYyyy(sub.commencementDate) : "—";
  const endStr = sub?.endDate ? formatDdMmYyyy(sub.endDate) : "—";

  const metaMap: Record<
    ServiceLifecycleEventType,
    { badge: string; tone: "emerald" | "amber" | "red" | "blue"; subject: string; title: string; summary: string }
  > = {
    ACTIVATED: {
      badge: "Service Activated",
      tone: "emerald",
      subject: `Service Activated — ${planName} (${client.registrationId})`,
      title: "Your Advisory Service Is Now Active",
      summary: tpl.serviceActivatedIntro,
    },
    PAUSED: {
      badge: "Service Paused",
      tone: "amber",
      subject: `Service Paused — ${planName} (${client.registrationId})`,
      title: "Your Advisory Service Has Been Paused",
      summary: tpl.servicePausedIntro,
    },
    EXPIRED: {
      badge: "Service Expired",
      tone: "red",
      subject: `Service Expired — ${planName} (${client.registrationId})`,
      title: "Your Advisory Service Term Has Expired",
      summary: tpl.serviceExpiredIntro,
    },
    PRE_ACTIVATION_REMINDER: {
      badge: "Upcoming Service Reminder",
      tone: "blue",
      subject: `Reminder (4–5 Days Ahead) — ${planName} (${client.registrationId})`,
      title: "Upcoming Service Activation / Renewal Reminder",
      summary: tpl.servicePreReminderIntro,
    },
    EXTENDED: {
      badge: "Service Extended",
      tone: "emerald",
      subject: `Service Extended — ${planName} Valid Till ${endStr}`,
      title: "Your Advisory Service Duration Has Been Extended",
      summary: tpl.serviceExtendedIntro,
    },
  };

  const m = metaMap[params.event];
  const res = await sendNotification({
    clientId: client.id,
    channel: "EMAIL",
    templateKey: `SERVICE_${params.event}`,
    recipient: client.email,
    subject: m.subject,
    bodyText: `${m.summary}\nPlan: ${planName}\nSegment: ${segment}\nStart: ${startStr}\nEnd: ${endStr}${params.reason ? `\nNote: ${params.reason}` : ""}\n\n${tpl.trialDisclaimer}`,
    bodyHtml: renderPremiumEmail({
      badge: m.badge,
      badgeTone: m.tone,
      title: m.title,
      greetingName: client.fullName,
      summary: m.summary,
      rows: [
        { label: "Registration ID", value: client.registrationId, mono: true },
        { label: "Plan", value: planName },
        { label: "Segment", value: segment },
        { label: "Start Date", value: startStr },
        { label: "End Date", value: endStr },
        ...(params.extraDays ? [{ label: "Extended By", value: `${params.extraDays} day(s)` }] : []),
        ...(params.reason ? [{ label: "Details", value: params.reason }] : []),
      ],
      footnote: tpl.trialDisclaimer,
    }),
  });

  if (sub) {
    if (params.event === "ACTIVATED" && !sub.serviceActiveEmailSentAt) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { serviceActiveEmailSentAt: new Date() },
      });
    } else if (params.event === "EXPIRED" && !sub.serviceExpiredEmailSentAt) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { serviceExpiredEmailSentAt: new Date() },
      });
    } else if (params.event === "PRE_ACTIVATION_REMINDER" && !sub.preActivationReminderSentAt) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { preActivationReminderSentAt: new Date() },
      });
    }
  }

  return res;
}

/**
 * Sweeps overdue active subscriptions (sending Expired email) and upcoming 4-5 day
 * pre-activation/renewal windows.
 */
export async function processSubscriptionLifecycleSweeps(): Promise<{
  expiredEmailsSent: number;
  preRemindersSent: number;
}> {
  const todayIso = getTodayIsoDate();
  const todayStart = new Date(`${todayIso}T00:00:00.000Z`);
  const in4Days = new Date(todayStart.getTime() + 4 * 24 * 60 * 60 * 1000);
  const in5DaysEnd = new Date(todayStart.getTime() + 5 * 24 * 60 * 60 * 1000 + 86399000);

  let expiredEmailsSent = 0;
  let preRemindersSent = 0;

  const overdueSubs = await prisma.subscription.findMany({
    where: {
      isDraft: false,
      isPaused: false,
      serviceExpiredEmailSentAt: null,
      endDate: { lt: todayStart },
      client: { deletedAt: null, status: "ACTIVE" },
    },
    select: { id: true, clientId: true },
  });

  for (const sub of overdueSubs) {
    await prisma.client.update({
      where: { id: sub.clientId },
      data: { status: "EXPIRED" },
    });
    const res = await sendServiceLifecycleEmail({
      clientId: sub.clientId,
      event: "EXPIRED",
    }).catch(() => null);
    if (res) expiredEmailsSent += 1;
  }

  const preWindowSubs = await prisma.subscription.findMany({
    where: {
      isDraft: false,
      preActivationReminderSentAt: null,
      OR: [
        { commencementDate: { gte: in4Days, lte: in5DaysEnd } },
        { endDate: { gte: in4Days, lte: in5DaysEnd } },
      ],
      client: { deletedAt: null, status: { notIn: ["REJECTED", "EXPIRED", "SUSPENDED"] } },
    },
    select: { id: true, clientId: true },
  });

  for (const sub of preWindowSubs) {
    const res = await sendServiceLifecycleEmail({
      clientId: sub.clientId,
      event: "PRE_ACTIVATION_REMINDER",
    }).catch(() => null);
    if (res) preRemindersSent += 1;
  }

  return { expiredEmailsSent, preRemindersSent };
}

/**
 * Schedules a serial tax invoice (eligible 2-3 days after paymentDate) when a payment is PAID.
 */
export async function scheduleInvoiceForPayment(params: {
  clientId: string;
  paymentId: string;
  paymentDate: Date;
  totalAmount: number;
  paymentSource?: string | null;
}) {
  const existing = await prisma.clientInvoice.findUnique({
    where: { paymentId: params.paymentId },
  });
  if (existing) return existing;

  const eligibleAt = new Date(params.paymentDate.getTime() + 2 * 24 * 60 * 60 * 1000);
  const total = Math.max(0, Number(params.totalAmount || 0));
  const base = Number((total / 1.18).toFixed(2));
  const gst = Number((total - base).toFixed(2));

  // Provisional code until serial generation runs by paymentDate order
  const tempCode = `PEND-${params.paymentDate.toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  return prisma.clientInvoice.create({
    data: {
      invoiceNumber: tempCode,
      clientId: params.clientId,
      paymentId: params.paymentId,
      paymentDate: params.paymentDate,
      eligibleAt,
      status: "SCHEDULED",
      baseAmount: base,
      gstAmount: gst,
      totalAmount: total,
      paymentSource: params.paymentSource || null,
    },
  });
}

export type InvoiceTemplateKey = "CLASSIC" | "EMERALD" | "MINIMAL";

export interface InvoiceLineItem {
  description: string;
  sac: string;
  qty: string;
  amount: number;
}

export interface InvoiceEditableMeta {
  clientName?: string;
  registrationId?: string;
  clientEmail?: string;
  clientMobile?: string;
  billingAddress?: string;
  clientGstin?: string;
  placeOfSupply?: string;
  sacCode?: string;
  packageName?: string;
  durationLabel?: string;
  paymentMode?: string;
  paymentSource?: string;
  transactionRef?: string;
  discountAmount?: number;
  notes?: string;
  lineItems?: InvoiceLineItem[];
}

export function parseInvoiceMetadata(rawJson?: string | null): InvoiceEditableMeta {
  if (!rawJson) return {};
  try {
    const parsed = JSON.parse(rawJson);
    return parsed && typeof parsed === "object" ? (parsed as InvoiceEditableMeta) : {};
  } catch {
    return {};
  }
}

export async function nextSerialInvoiceNumberForYear(year: number): Promise<string> {
  const rows = await prisma.clientInvoice.findMany({
    where: { invoiceNumber: { startsWith: `INV-YC-${year}-` } },
    select: { invoiceNumber: true },
  });
  let maxSeq = 0;
  for (const row of rows) {
    const m = row.invoiceNumber.match(/^INV-YC-\d{4}-(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  return `INV-YC-${year}-${String(maxSeq + 1).padStart(4, "0")}`;
}

function pdfAsciiSafe(v: unknown): string {
  return String(v ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/[^\x20-\x7E]/g, " ")
    .trim();
}

export async function buildTaxInvoicePdfBuffer(params: {
  invoiceNumber: string;
  templateKey?: InvoiceTemplateKey | string | null;
  clientName: string;
  registrationId: string;
  clientEmail: string;
  clientMobile: string;
  clientAddress: string | null;
  clientGstin?: string | null;
  placeOfSupply?: string | null;
  sacCode?: string | null;
  packageName: string;
  durationLabel?: string | null;
  paymentDate: Date;
  paymentMode?: string | null;
  paymentSource: string | null;
  transactionRef?: string | null;
  baseAmount: number;
  gstAmount: number;
  discountAmount?: number;
  totalAmount: number;
  notes?: string | null;
  lineItems?: InvoiceLineItem[];
}): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage(PageSizes.A4);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  const tpl = String(params.templateKey || "CLASSIC").toUpperCase();
  const drawLogoAt = (x: number, y: number, w: number, h: number) => {
    const halfW = w / 2;
    page.drawRectangle({ x, y, width: halfW, height: h, color: rgb(0.043, 0.365, 0.420) });
    page.drawRectangle({ x: x + halfW, y, width: halfW, height: h, color: rgb(0.271, 0.769, 0.839) });
    page.drawRectangle({
      x: x + 4,
      y: y + 4,
      width: w - 8,
      height: h - 8,
      color: rgb(0.957, 0.980, 0.984),
    });
    page.drawText("YC", {
      x: x + w * 0.28,
      y: y + h * 0.44,
      size: 13,
      font: bold,
      color: rgb(0.059, 0.09, 0.165),
    });
    page.drawText("YOUR COMPANY", {
      x: x + 8,
      y: y + h * 0.18,
      size: 6.5,
      font: bold,
      color: rgb(0.043, 0.365, 0.420),
    });
  };

  const sac = pdfAsciiSafe(params.sacCode || "997158");
  const pos = pdfAsciiSafe(params.placeOfSupply || "Uttar Pradesh (09)");
  const dateFmt = formatDdMmYyyy(params.paymentDate);
  const items: InvoiceLineItem[] =
    params.lineItems && params.lineItems.length > 0
      ? params.lineItems
      : [
          {
            description: `${params.packageName}${params.durationLabel ? ` (${params.durationLabel})` : ""}`,
            sac,
            qty: "1",
            amount: params.baseAmount,
          },
        ];

  if (tpl === "EMERALD") {
    // Template 2: Flat Coastal Teal & Mint Header
    page.drawRectangle({ x: 0, y: 742, width: 595.3, height: 100, color: rgb(0.902, 0.969, 0.980) });
    page.drawRectangle({ x: 0, y: 838, width: 298, height: 4, color: rgb(0.043, 0.365, 0.420) });
    page.drawRectangle({ x: 298, y: 838, width: 298, height: 4, color: rgb(0.271, 0.769, 0.839) });
    drawLogoAt(38, 760, 108, 60);
    page.drawText("YOUR COMPANY (ADVISORY DESK)", {
      x: 162,
      y: 800,
      size: 13.5,
      font: bold,
      color: rgb(0.059, 0.09, 0.165),
    });
    page.drawText("Research & Client Onboarding Portal | yourcompany.com | Noida, UP", {
      x: 162,
      y: 782,
      size: 8.5,
      font: reg,
      color: rgb(0.278, 0.333, 0.412),
    });
    page.drawText(`TAX INVOICE  #${pdfAsciiSafe(params.invoiceNumber)}`, {
      x: 162,
      y: 760,
      size: 11,
      font: bold,
      color: rgb(0.043, 0.365, 0.420),
    });
  } else if (tpl === "MINIMAL") {
    // Template 3: Minimalist Modern Tax Receipt
    drawLogoAt(38, 762, 118, 52);
    page.drawText("TAX INVOICE", {
      x: 430,
      y: 794,
      size: 18,
      font: bold,
      color: rgb(0.059, 0.09, 0.165),
    });
    page.drawText(`#${pdfAsciiSafe(params.invoiceNumber)}`, {
      x: 430,
      y: 775,
      size: 10,
      font: bold,
      color: rgb(0.043, 0.365, 0.420),
    });
    page.drawText("Your Company · Research & Advisory Desk (yourcompany.com) · Noida, UP", {
      x: 38,
      y: 744,
      size: 8.5,
      font: reg,
      color: rgb(0.392, 0.455, 0.545),
    });
    page.drawLine({
      start: { x: 38, y: 734 },
      end: { x: 298, y: 734 },
      thickness: 2,
      color: rgb(0.043, 0.365, 0.420),
    });
    page.drawLine({
      start: { x: 298, y: 734 },
      end: { x: 557, y: 734 },
      thickness: 2,
      color: rgb(0.271, 0.769, 0.839),
    });
  } else {
    // Template 1: CLASSIC Corporate Ledger
    page.drawRectangle({
      x: 34,
      y: 742,
      width: 527,
      height: 76,
      borderColor: rgb(0.043, 0.365, 0.420),
      borderWidth: 1.2,
      color: rgb(0.957, 0.980, 0.984),
    });
    drawLogoAt(44, 754, 112, 52);
    page.drawText("TAX INVOICE", {
      x: 440,
      y: 792,
      size: 15,
      font: bold,
      color: rgb(0.043, 0.365, 0.420),
    });
    page.drawText("YOUR COMPANY", {
      x: 170,
      y: 794,
      size: 11.5,
      font: bold,
      color: rgb(0.059, 0.09, 0.165),
    });
    page.drawText("Research & Advisory Portal (yourcompany.com) · Noida, Uttar Pradesh", {
      x: 170,
      y: 776,
      size: 8.2,
      font: reg,
      color: rgb(0.278, 0.333, 0.412),
    });
    page.drawText(`Invoice No: ${pdfAsciiSafe(params.invoiceNumber)}  |  Date: ${dateFmt}`, {
      x: 170,
      y: 758,
      size: 8.8,
      font: bold,
      color: rgb(0.043, 0.365, 0.420),
    });
  }

  // Billed To + Metadata Grid
  const metaY = 710;
  page.drawRectangle({
    x: 34,
    y: metaY - 102,
    width: 527,
    height: 106,
    borderColor: rgb(0.886, 0.925, 0.937),
    borderWidth: 0.8,
  });
  page.drawText("BILLED TO (CLIENT DETAILS):", {
    x: 44,
    y: metaY - 12,
    size: 8.5,
    font: bold,
    color: rgb(0.043, 0.365, 0.420),
  });
  page.drawText(pdfAsciiSafe(params.clientName), { x: 44, y: metaY - 28, size: 10.5, font: bold });
  page.drawText(
    `Reg ID: ${pdfAsciiSafe(params.registrationId)}  |  Mobile: ${pdfAsciiSafe(params.clientMobile)}`,
    { x: 44, y: metaY - 43, size: 8.5, font: reg }
  );
  page.drawText(`Email: ${pdfAsciiSafe(params.clientEmail)}`, { x: 44, y: metaY - 56, size: 8.5, font: reg });

  const addrSafe = pdfAsciiSafe(params.clientAddress || "India");
  page.drawText(`Address: ${addrSafe.slice(0, 62)}`, { x: 44, y: metaY - 70, size: 8.5, font: reg });
  if (addrSafe.length > 62) {
    page.drawText(addrSafe.slice(62, 124), { x: 44, y: metaY - 82, size: 8.5, font: reg });
  }
  if (params.clientGstin) {
    page.drawText(`Client GSTIN: ${pdfAsciiSafe(params.clientGstin)}`, {
      x: 44,
      y: metaY - 94,
      size: 8.5,
      font: bold,
    });
  }

  page.drawText("INVOICE DETAILS:", {
    x: 360,
    y: metaY - 12,
    size: 8.5,
    font: bold,
    color: rgb(0.043, 0.365, 0.420),
  });
  page.drawText(`Invoice Date: ${dateFmt}`, { x: 360, y: metaY - 28, size: 8.5, font: reg });
  page.drawText(`Place of Supply: ${pos}`, { x: 360, y: metaY - 42, size: 8.5, font: reg });
  page.drawText(`SAC Code: ${sac}`, { x: 360, y: metaY - 56, size: 8.5, font: reg });
  page.drawText(
    `Mode: ${pdfAsciiSafe(params.paymentMode || params.paymentSource || "Online")}`,
    { x: 360, y: metaY - 70, size: 8.5, font: reg }
  );
  if (params.transactionRef || params.paymentSource) {
    page.drawText(
      `Ref/Src: ${pdfAsciiSafe(params.transactionRef || params.paymentSource || "").slice(0, 26)}`,
      { x: 360, y: metaY - 84, size: 8.5, font: reg }
    );
  }

  // Line Items Table
  let ty = 582;
  page.drawRectangle({ x: 34, y: ty - 4, width: 527, height: 22, color: rgb(0.043, 0.365, 0.420) });
  page.drawText("Description of Advisory Service", { x: 42, y: ty + 3, size: 8.5, font: bold, color: rgb(1, 1, 1) });
  page.drawText("SAC", { x: 348, y: ty + 3, size: 8.5, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Qty", { x: 405, y: ty + 3, size: 8.5, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Taxable (INR)", { x: 465, y: ty + 3, size: 8.5, font: bold, color: rgb(1, 1, 1) });

  ty -= 24;
  for (const item of items.slice(0, 8)) {
    page.drawRectangle({
      x: 34,
      y: ty - 6,
      width: 527,
      height: 22,
      borderColor: rgb(0.88, 0.9, 0.94),
      borderWidth: 0.6,
    });
    page.drawText(pdfAsciiSafe(item.description).slice(0, 52), { x: 42, y: ty + 1, size: 8.8, font: reg });
    page.drawText(pdfAsciiSafe(item.sac || sac), { x: 348, y: ty + 1, size: 8.5, font: reg });
    page.drawText(pdfAsciiSafe(item.qty || "1"), { x: 405, y: ty + 1, size: 8.5, font: reg });
    page.drawText(
      `Rs. ${Number(item.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      { x: 465, y: ty + 1, size: 8.8, font: bold }
    );
    ty -= 22;
  }

  // Totals Summary Box
  ty -= 14;
  const cgst = Number((params.gstAmount / 2).toFixed(2));
  const sgst = Number((params.gstAmount - cgst).toFixed(2));
  const summaryRows: Array<[string, string, boolean]> = [
    ["Taxable Base Fee", `Rs. ${params.baseAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, false],
    ...(params.discountAmount && params.discountAmount > 0
      ? ([["Discount", `- Rs. ${params.discountAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, false]] as Array<[string, string, boolean]>)
      : []),
    ["CGST (9%)", `Rs. ${cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, false],
    ["SGST (9%)", `Rs. ${sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, false],
    ["Total GST (18%)", `Rs. ${params.gstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, false],
    ["Grand Total (INR)", `Rs. ${params.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, true],
  ];

  for (const [label, val, isTotal] of summaryRows) {
    if (isTotal) {
      page.drawRectangle({ x: 330, y: ty - 6, width: 231, height: 24, color: rgb(0.925, 0.992, 0.961) });
    }
    page.drawText(label, {
      x: 338,
      y: ty + 1,
      size: isTotal ? 10 : 8.8,
      font: isTotal ? bold : reg,
      color: isTotal ? rgb(0.020, 0.588, 0.412) : rgb(0.278, 0.333, 0.412),
    });
    page.drawText(val, {
      x: 465,
      y: ty + 1,
      size: isTotal ? 10 : 8.8,
      font: bold,
      color: isTotal ? rgb(0.020, 0.588, 0.412) : rgb(0.059, 0.090, 0.165),
    });
    ty -= 22;
  }

  if (params.notes) {
    page.drawText(`Notes: ${pdfAsciiSafe(params.notes).slice(0, 92)}`, {
      x: 38,
      y: 120,
      size: 8.2,
      font: reg,
      color: rgb(0.28, 0.32, 0.38),
    });
  }

  page.drawText("For Your Company (Your Company Research Desk", {
    x: 340,
    y: 92,
    size: 8.5,
    font: bold,
    color: rgb(0.15, 0.2, 0.25),
  });
  page.drawText("Authorized Signatory (Admin Verified Tax Invoice)", {
    x: 340,
    y: 78,
    size: 8,
    font: reg,
    color: rgb(0.4, 0.45, 0.5),
  });
  page.drawText(
    "Subject to Noida jurisdiction. Investment in securities market are subject to market risks.",
    { x: 38, y: 42, size: 7.5, font: reg, color: rgb(0.45, 0.48, 0.54) }
  );

  const bytes = await doc.save();
  return Buffer.from(bytes);
}

export async function renderAndSaveInvoicePdf(invoiceId: string): Promise<{
  storageKey: string;
  sha256: string;
}> {
  const inv = await prisma.clientInvoice.findUnique({
    where: { id: invoiceId },
    include: {
      client: { include: { subscriptions: { orderBy: { createdAt: "desc" }, take: 1 } } },
      payment: true,
    },
  });
  if (!inv) throw new Error("Invoice not found");

  const meta = parseInvoiceMetadata(inv.metadataJson);
  const pkgName = meta.packageName || inv.client.subscriptions[0]?.packageName || "Advisory Service";
  const pdfBuf = await buildTaxInvoicePdfBuffer({
    invoiceNumber: inv.invoiceNumber,
    templateKey: inv.templateKey,
    clientName: meta.clientName || inv.client.fullName,
    registrationId: meta.registrationId || inv.client.registrationId,
    clientEmail: meta.clientEmail || inv.client.email,
    clientMobile: meta.clientMobile || inv.client.mobile,
    clientAddress: meta.billingAddress ?? inv.client.address,
    clientGstin: meta.clientGstin,
    placeOfSupply: meta.placeOfSupply,
    sacCode: meta.sacCode,
    packageName: pkgName,
    durationLabel: meta.durationLabel || inv.client.subscriptions[0]?.durationLabel || null,
    paymentDate: inv.paymentDate,
    paymentMode: meta.paymentMode || inv.payment?.paymentMode || "Online",
    paymentSource: meta.paymentSource || inv.paymentSource || inv.payment?.paymentSourceName || null,
    transactionRef: meta.transactionRef || inv.payment?.transactionReference || null,
    baseAmount: inv.baseAmount,
    gstAmount: inv.gstAmount,
    discountAmount: meta.discountAmount || 0,
    totalAmount: inv.totalAmount,
    notes: meta.notes,
    lineItems: meta.lineItems,
  });

  const saved = savePrivateFile("generated", `${inv.invoiceNumber}.pdf`, pdfBuf);
  await prisma.clientInvoice.update({
    where: { id: inv.id },
    data: {
      storageKey: saved.storageKey,
      sha256: saved.sha256,
      generatedAt: inv.generatedAt || new Date(),
    },
  });
  return { storageKey: saved.storageKey, sha256: saved.sha256 };
}

export function buildInvoiceExcelBuffer(
  invoices: Array<{
    invoiceNumber: string;
    paymentDate: Date | string;
    status: string;
    templateKey?: string | null;
    baseAmount: number;
    gstAmount: number;
    totalAmount: number;
    paymentSource?: string | null;
    metadataJson?: string | null;
    verifiedAt?: Date | string | null;
    sentAt?: Date | string | null;
    client: {
      registrationId: string;
      fullName: string;
      mobile: string;
      email: string;
      address?: string | null;
    };
  }>
): Buffer {
  const wb = XLSX.utils.book_new();
  const rows = invoices.map((inv) => {
    const meta = parseInvoiceMetadata(inv.metadataJson);
    const pDate =
      typeof inv.paymentDate === "string"
        ? inv.paymentDate.slice(0, 10)
        : inv.paymentDate.toISOString().slice(0, 10);
    return {
      Invoice_No: inv.invoiceNumber,
      Payment_Date: pDate,
      Status: inv.status,
      Template: inv.templateKey || "CLASSIC",
      Registration_ID: meta.registrationId || inv.client.registrationId,
      Client_Name: meta.clientName || inv.client.fullName,
      Mobile: meta.clientMobile || inv.client.mobile,
      Email: meta.clientEmail || inv.client.email,
      Billing_Address: meta.billingAddress ?? inv.client.address ?? "",
      Client_GSTIN: meta.clientGstin || "",
      Place_of_Supply: meta.placeOfSupply || "Uttar Pradesh (09)",
      SAC_Code: meta.sacCode || "997158",
      Service_Description: meta.packageName || "Advisory Service",
      Duration: meta.durationLabel || "",
      Base_Amount_INR: inv.baseAmount,
      CGST_9_INR: Number((inv.gstAmount / 2).toFixed(2)),
      SGST_9_INR: Number((inv.gstAmount - inv.gstAmount / 2).toFixed(2)),
      Total_GST_INR: inv.gstAmount,
      Discount_INR: meta.discountAmount || 0,
      Total_Payable_INR: inv.totalAmount,
      Payment_Mode: meta.paymentMode || "",
      Payment_Source: meta.paymentSource || inv.paymentSource || "",
      Transaction_Ref: meta.transactionRef || "",
      Verified_At: inv.verifiedAt ? new Date(inv.verifiedAt).toISOString().slice(0, 10) : "PENDING",
      Sent_At: inv.sentAt ? new Date(inv.sentAt).toISOString().slice(0, 10) : "NOT_SENT",
    };
  });
  const ws = XLSX.utils.json_to_sheet(
    rows.length > 0 ? rows : [{ Notice: "No invoices selected" }]
  );
  XLSX.utils.book_append_sheet(wb, ws, "GST_Invoices");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function sendVerifiedInvoiceToClient(params: {
  invoiceId: string;
  actorAdminId: string;
  actorEmail: string;
}): Promise<{ status: string; invoiceNumber: string }> {
  const inv = await prisma.clientInvoice.findUnique({
    where: { id: params.invoiceId },
    include: {
      client: { include: { subscriptions: { orderBy: { createdAt: "desc" }, take: 1 } } },
      payment: true,
    },
  });
  if (!inv) throw new Error("Invoice not found");

  const meta = parseInvoiceMetadata(inv.metadataJson);
  const recipientEmail = (meta.clientEmail || inv.client.email || "").trim();
  if (!recipientEmail || !recipientEmail.includes("@")) {
    throw new Error("Client email address is missing on invoice");
  }

  const saved = await renderAndSaveInvoicePdf(inv.id);
  const clientName = meta.clientName || inv.client.fullName;
  const pkgName = meta.packageName || inv.client.subscriptions[0]?.packageName || "Advisory Service";

  const mailRes = await sendNotification({
    clientId: inv.clientId,
    channel: "EMAIL",
    templateKey: "CLIENT_TAX_INVOICE",
    recipient: recipientEmail,
    subject: `GST Tax Invoice ${inv.invoiceNumber} — Your Company (${pkgName})`,
    bodyText: `Dear ${clientName}, please find attached your verified GST Tax Invoice ${inv.invoiceNumber} dated ${formatDdMmYyyy(inv.paymentDate)} for ${formatInrEmail(inv.totalAmount)}.`,
    bodyHtml: renderPremiumEmail({
      badge: "Verified GST Invoice",
      badgeTone: "emerald",
      title: `Tax Invoice ${inv.invoiceNumber}`,
      greetingName: clientName,
      summary: `Your official Admin-verified GST Tax Invoice is ready and attached for your payment dated ${formatDdMmYyyy(inv.paymentDate)}.`,
      rows: [
        { label: "Invoice No", value: inv.invoiceNumber, mono: true },
        { label: "Payment Date", value: formatDdMmYyyy(inv.paymentDate) },
        { label: "Plan / Service", value: pkgName },
        { label: "Total Paid (incl. GST)", value: formatInrEmail(inv.totalAmount) },
      ],
    }),
    attachmentStorageKey: saved.storageKey,
    attachmentFileName: `${inv.invoiceNumber}.pdf`,
  });

  const isSent = mailRes.status === "SENT" || mailRes.status === "TEST_MODE";
  await prisma.clientInvoice.update({
    where: { id: inv.id },
    data: {
      status: isSent ? "SENT" : "VERIFIED",
      verifiedAt: inv.verifiedAt || new Date(),
      verifiedById: params.actorAdminId,
      ...(isSent ? { sentAt: new Date() } : {}),
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.actorAdminId,
    actorEmail: params.actorEmail,
    action: "CLIENT_INVOICE_VERIFIED_AND_SENT",
    entityType: "ClientInvoice",
    entityId: inv.id,
    clientId: inv.clientId,
    details: { invoiceNumber: inv.invoiceNumber, emailStatus: mailRes.status },
  });

  return { status: mailRes.status, invoiceNumber: inv.invoiceNumber };
}

/**
 * Generates PDFs and assigns sequential serial invoice numbers strictly ordered by `paymentDate` ASC
 * for all scheduled invoices whose 2-3 day delay window has elapsed (or all scheduled when `forceAll` is true).
 */
export async function generateDueClientInvoices(params?: {
  forceAll?: boolean;
  actorAdminId?: string;
}): Promise<{ generatedCount: number; invoices: Array<{ id: string; invoiceNumber: string }> }> {
  const now = new Date();
  const dueInvoices = await prisma.clientInvoice.findMany({
    where: {
      status: "SCHEDULED",
      ...(params?.forceAll ? {} : { eligibleAt: { lte: now } }),
    },
    orderBy: [{ paymentDate: "asc" }, { createdAt: "asc" }],
    include: {
      client: {
        include: {
          subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
      payment: true,
    },
  });

  if (dueInvoices.length === 0) {
    return { generatedCount: 0, invoices: [] };
  }

  // Determine highest existing sequential number per payment year across ALL invoices
  const existingSerials = await prisma.clientInvoice.findMany({
    select: { invoiceNumber: true },
  });
  const usedNumbers = new Set(existingSerials.map((r) => r.invoiceNumber));
  const maxByYear = new Map<number, number>();
  for (const row of existingSerials) {
    const m = row.invoiceNumber.match(/^INV-YC-(\d{4})-(\d+)$/);
    if (m) {
      const yr = Number(m[1]);
      const seq = Number(m[2]);
      maxByYear.set(yr, Math.max(maxByYear.get(yr) || 0, seq));
    }
  }

  const generated: Array<{ id: string; invoiceNumber: string }> = [];

  for (const inv of dueInvoices) {
    const yr = inv.paymentDate.getUTCFullYear();
    let nextSeq = (maxByYear.get(yr) || 0) + 1;
    let serialNo = `INV-YC-${yr}-${String(nextSeq).padStart(4, "0")}`;
    while (usedNumbers.has(serialNo)) {
      nextSeq += 1;
      serialNo = `INV-YC-${yr}-${String(nextSeq).padStart(4, "0")}`;
    }
    maxByYear.set(yr, nextSeq);
    usedNumbers.add(serialNo);
    const pkgName = inv.client.subscriptions[0]?.packageName || "Advisory Service";
    const pdfBuf = await buildTaxInvoicePdfBuffer({
      invoiceNumber: serialNo,
      clientName: inv.client.fullName,
      registrationId: inv.client.registrationId,
      clientEmail: inv.client.email,
      clientMobile: inv.client.mobile,
      clientAddress: inv.client.address,
      packageName: pkgName,
      paymentDate: inv.paymentDate,
      paymentSource: inv.paymentSource || inv.payment?.paymentSourceName || inv.payment?.paymentMode || "Online",
      baseAmount: inv.baseAmount,
      gstAmount: inv.gstAmount,
      totalAmount: inv.totalAmount,
    });

    const saved = savePrivateFile("generated", `${serialNo}.pdf`, pdfBuf);
    // Invoices stay GENERATED (pending Admin verification) and NEVER auto-email customers directly.
    await prisma.clientInvoice.update({
      where: { id: inv.id },
      data: {
        invoiceNumber: serialNo,
        status: "GENERATED",
        storageKey: saved.storageKey,
        sha256: saved.sha256,
        generatedAt: new Date(),
      },
    });

    await recordAuditLog({
      actorType: params?.actorAdminId ? "ADMIN" : "SYSTEM",
      actorId: params?.actorAdminId,
      action: "CLIENT_INVOICE_GENERATED",
      entityType: "ClientInvoice",
      entityId: inv.id,
      clientId: inv.clientId,
      details: { invoiceNumber: serialNo, paymentDate: inv.paymentDate.toISOString(), status: "GENERATED" },
    });

    generated.push({ id: inv.id, invoiceNumber: serialNo });
  }

  return { generatedCount: generated.length, invoices: generated };
}

/** Keep existing unused fs import silenced only when needed */
export function ensureInvoiceFileExists(storageKey?: string | null): boolean {
  if (!storageKey) return false;
  try {
    return fs.existsSync(storageKey);
  } catch {
    return false;
  }
}
