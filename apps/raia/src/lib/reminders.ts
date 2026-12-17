import { prisma } from "./db";
import { recordAuditLog } from "./audit";
import { sendNotification } from "./integrations/notifications";
import { renderPremiumEmail } from "./email-templates";

export interface ExpiringSubscriptionView {
  subscriptionId: string;
  clientId: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  packageName: string;
  segment: string;
  endDate: string;
  daysRemaining: number;
  expiryReminderSentAt: string | null;
  expiryReminderCount: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function computeDaysRemaining(endDate: Date, now = new Date()): number {
  const endUtc = Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate());
  const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.ceil((endUtc - nowUtc) / MS_PER_DAY);
}

/**
 * Returns active client subscriptions expiring within `withinDays` (default 5 days, including today).
 */
export async function getExpiringSubscriptions(withinDays = 5): Promise<ExpiringSubscriptionView[]> {
  const now = new Date();
  const minWindow = new Date(now.getTime() - MS_PER_DAY);
  const maxWindow = new Date(now.getTime() + (withinDays + 1) * MS_PER_DAY);

  const subs = await prisma.subscription.findMany({
    where: {
      isDraft: false,
      isPaused: false,
      endDate: {
        gte: minWindow,
        lte: maxWindow,
      },
      client: {
        deletedAt: null,
        status: "ACTIVE",
      },
    },
    orderBy: { endDate: "asc" },
    include: {
      client: {
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
        },
      },
    },
  });

  return subs
    .map((s) => ({
      subscriptionId: s.id,
      clientId: s.client.id,
      registrationId: s.client.registrationId,
      fullName: s.client.fullName,
      mobile: s.client.mobile,
      email: s.client.email,
      packageName: s.packageName,
      segment: s.segment,
      endDate: s.endDate!.toISOString(),
      daysRemaining: Math.max(0, computeDaysRemaining(s.endDate!, now)),
      expiryReminderSentAt: s.expiryReminderSentAt ? s.expiryReminderSentAt.toISOString() : null,
      expiryReminderCount: s.expiryReminderCount,
    }))
    .filter((item) => item.daysRemaining <= withinDays);
}

/**
 * Sends a multi-channel renewal reminder (Email, WhatsApp, SMS) in parallel for a subscription.
 */
export async function sendExpiryReminderForSubscription(params: {
  subscriptionId: string;
  isAuto: boolean;
  adminActor?: { adminId: string; email: string };
}) {
  const sub = await prisma.subscription.findUnique({
    where: { id: params.subscriptionId },
    include: {
      client: {
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
        },
      },
    },
  });

  if (!sub || !sub.client) {
    throw new Error("Subscription not found.");
  }

  const endDateFormatted = sub.endDate
    ? sub.endDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "Shortly";
  const daysLeft = sub.endDate ? Math.max(0, computeDaysRemaining(sub.endDate)) : 0;
  const whenText =
    daysLeft === 0 ? "today" : daysLeft === 1 ? "in 1 day" : `in ${daysLeft} days`;
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

  const bodyText = [
    `Dear ${sub.client.fullName},`,
    ``,
    `Your Your Company Research Advisory plan (${sub.packageName}) is expiring ${whenText} on ${endDateFormatted}.`,
    `To continue receiving uninterrupted real-time market tips without any gap, please renew your subscription before ${endDateFormatted}.`,
    ``,
    `Registration ID: ${sub.client.registrationId}`,
    `Support / Renewal: desk@yourcompany.com | +91 9000000000`,
    `Your Company · SEBI RA DEMO-RA-2026001`,
  ].join("\n");

  const bodyHtml = renderPremiumEmail({
    badge: "Renewal Reminder",
    badgeTone: daysLeft <= 1 ? "red" : "amber",
    title: `Subscription Expiring ${daysLeft === 0 ? "Today" : whenText.replace(/^in /, "in ")}`,
    greetingName: sub.client.fullName,
    summary: `Your ${sub.packageName} research plan expires on ${endDateFormatted}. Renew before expiry for uninterrupted market insights.`,
    rows: [
      { label: "Registration ID", value: sub.client.registrationId, mono: true },
      { label: "Plan", value: sub.packageName },
      { label: "Segment", value: sub.segment },
      { label: "Expires On", value: endDateFormatted },
      { label: "Time Remaining", value: daysLeft === 0 ? "Expires Today" : `${daysLeft} day(s)` },
    ],
    ctaLabel: "Renew Subscription",
    ctaUrl: `${appUrl}/#packages`,
    footnote: "Ignore if you have already completed your renewal.",
  });

  const smsText = `Reminder: Your Your Company plan (${sub.packageName}) expires on ${endDateFormatted} (${whenText}). Renew now to continue uninterrupted market tips. -Your Company`;

  const [emailRes, waRes, smsRes] = await Promise.all([
    sendNotification({
      clientId: sub.client.id,
      channel: "EMAIL",
      templateKey: "SUBSCRIPTION_EXPIRY_REMINDER",
      recipient: sub.client.email,
      subject: `Renewal Reminder: Your Your Company Plan Expires ${whenText} (${endDateFormatted})`,
      bodyText,
      bodyHtml,
    }),
    sendNotification({
      clientId: sub.client.id,
      channel: "WHATSAPP",
      templateKey: "SUBSCRIPTION_EXPIRY_REMINDER",
      recipient: sub.client.mobile,
      bodyText,
    }),
    sendNotification({
      clientId: sub.client.id,
      channel: "SMS",
      templateKey: "SUBSCRIPTION_EXPIRY_REMINDER",
      recipient: sub.client.mobile,
      bodyText: smsText,
    }),
  ]);

  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      expiryReminderSentAt: new Date(),
      expiryReminderCount: { increment: 1 },
    },
  });

  await recordAuditLog({
    actorType: params.isAuto ? "SYSTEM" : "ADMIN",
    actorId: params.adminActor?.adminId,
    actorEmail: params.adminActor?.email,
    action: params.isAuto
      ? "AUTO_5DAY_EXPIRY_REMINDER_SENT"
      : "MANUAL_EXPIRY_REMINDER_SENT",
    entityType: "Subscription",
    entityId: sub.id,
    clientId: sub.client.id,
    details: {
      packageName: sub.packageName,
      endDate: endDateFormatted,
      daysLeft,
      channels: {
        email: emailRes.status,
        whatsapp: waRes.status,
        sms: smsRes.status,
      },
    },
  });

  return {
    subscriptionId: sub.id,
    clientId: sub.client.id,
    daysLeft,
    channels: {
      email: emailRes.status,
      whatsapp: waRes.status,
      sms: smsRes.status,
    },
  };
}

/**
 * Automatically dispatches 5-day expiry reminders for all due active subscriptions
 * that have not yet received a reminder in the current cycle.
 */
export async function runAutoFiveDayExpiryReminders(): Promise<{
  checkedCount: number;
  triggeredCount: number;
}> {
  const due = await getExpiringSubscriptions(5);
  const unsent = due.filter((d) => !d.expiryReminderSentAt);
  if (unsent.length === 0) {
    return { checkedCount: due.length, triggeredCount: 0 };
  }

  await Promise.allSettled(
    unsent.map((item) =>
      sendExpiryReminderForSubscription({
        subscriptionId: item.subscriptionId,
        isAuto: true,
      })
    )
  );

  return { checkedCount: due.length, triggeredCount: unsent.length };
}
