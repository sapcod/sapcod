import nodemailer from "nodemailer";
import crypto from "node:crypto";
import { prisma } from "../db";
import { resolveStoragePath } from "../storage";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { signFileToken } from "../crypto";
import {
  buildFallbackEmailHtml,
  formatInrEmail,
  renderPremiumEmail,
} from "../email-templates";
import fs from "node:fs";

export type NotificationChannel = "EMAIL" | "SMS" | "WHATSAPP" | "TELEGRAM";

export interface SendNotificationInput {
  clientId?: string | null;
  channel: NotificationChannel;
  templateKey: string;
  recipient: string;
  subject?: string;
  bodyText: string;
  bodyHtml?: string;
  attachmentStorageKey?: string | null;
  attachmentFileName?: string | null;
}

export interface SendNotificationResult {
  notificationId: string;
  status: "SENT" | "TEST_MODE" | "NOT_CONFIGURED" | "FAILED";
  providerRef: string | null;
  failureReason?: string;
}

/**
 * Dispatches Email / SMS / WhatsApp through configured providers.
 * Never claims delivery when a provider is NOT CONFIGURED; logs full receipts & failures.
 */
export async function sendNotification(
  input: SendNotificationInput
): Promise<SendNotificationResult> {
  const notification = await prisma.notification.create({
    data: {
      clientId: input.clientId ?? null,
      channel: input.channel,
      templateKey: input.templateKey,
      recipient: input.recipient,
      subject: input.subject ?? null,
      bodyPreview: input.bodyText.slice(0, 600),
      attachmentStorageKey: input.attachmentStorageKey ?? null,
      status: "QUEUED",
    },
  });

  const cfg = await getEffectiveIntegrationConfigs();

  if (input.channel === "EMAIL") {
    const provider = cfg.email.provider;

    if (provider === "none") {
      await finalizeNotification(notification.id, "NOT_CONFIGURED", "NONE", "NONE", null, "SMTP / Email provider is not configured.");
      return {
        notificationId: notification.id,
        status: "NOT_CONFIGURED",
        providerRef: null,
        failureReason: "Email provider is not configured.",
      };
    }

    if (provider === "sandbox") {
      const hasSmtpCreds = Boolean(
        cfg.email.smtpHost?.trim() &&
          cfg.email.smtpUser?.trim() &&
          cfg.email.smtpPass?.replace(/\s+/g, "")
      );
      if (!hasSmtpCreds) {
        const ref = `SBX-MAIL-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
        await finalizeNotification(notification.id, "TEST_MODE", "SANDBOX_MAIL", "SANDBOX", ref);
        return { notificationId: notification.id, status: "TEST_MODE", providerRef: ref };
      }
    }

    // Live SMTP via Nodemailer
    const host = cfg.email.smtpHost.trim();
    const user = cfg.email.smtpUser.trim();
    const pass = cfg.email.smtpPass.replace(/\s+/g, "");
    if (!host || !user || !pass) {
      await finalizeNotification(notification.id, "NOT_CONFIGURED", "SMTP", "LIVE", null, "Missing SMTP Host/User/Password.");
      return {
        notificationId: notification.id,
        status: "NOT_CONFIGURED",
        providerRef: null,
        failureReason: "Missing SMTP credentials.",
      };
    }

    try {
      const portNum = Number(cfg.email.smtpPort || 587);
      const isSecure = portNum === 465 ? true : portNum === 587 ? false : Boolean(cfg.email.smtpSecure);
      const transporter = nodemailer.createTransport({
        host,
        port: portNum,
        secure: isSecure,
        auth: { user, pass },
      });

      const attachments: Array<{ filename: string; content: Buffer }> = [];
      if (input.attachmentStorageKey) {
        const fullPath = resolveStoragePath(input.attachmentStorageKey);
        if (fs.existsSync(fullPath)) {
          attachments.push({
            filename: input.attachmentFileName || "Your_Company_Agreement.pdf",
            content: fs.readFileSync(fullPath),
          });
        }
      }

      const configuredFrom = cfg.email.fromAddress?.trim();
      const effectiveFrom =
        host.toLowerCase().includes("gmail.com") && (!configuredFrom || !configuredFrom.includes(user))
          ? `SapCod Demo <${user}>`
          : configuredFrom || `SapCod Demo <${user}>`;

      const info = await transporter.sendMail({
        from: effectiveFrom,
        to: input.recipient,
        subject: input.subject || "Your Company Notification",
        text: input.bodyText,
        html:
          input.bodyHtml ||
          buildFallbackEmailHtml(input.subject || "Your Company Notification", input.bodyText),
        attachments,
      });

      await finalizeNotification(notification.id, "SENT", "SMTP", "LIVE", info.messageId);
      return { notificationId: notification.id, status: "SENT", providerRef: info.messageId };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "SMTP send error";
      await finalizeNotification(notification.id, "FAILED", "SMTP", "LIVE", null, msg);
      return {
        notificationId: notification.id,
        status: "FAILED",
        providerRef: null,
        failureReason: msg,
      };
    }
  }

  if (input.channel === "SMS") {
    const provider = cfg.sms.provider;
    if (provider === "none") {
      await finalizeNotification(notification.id, "NOT_CONFIGURED", "NONE", "NONE", null, "SMS provider not configured.");
      return { notificationId: notification.id, status: "NOT_CONFIGURED", providerRef: null, failureReason: "SMS provider not configured." };
    }
    if (provider === "sandbox") {
      const ref = `SBX-SMS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      await finalizeNotification(notification.id, "TEST_MODE", "SANDBOX_SMS", "SANDBOX", ref);
      return { notificationId: notification.id, status: "TEST_MODE", providerRef: ref };
    }
    const apiUrl = cfg.sms.apiUrl;
    const apiKey = cfg.sms.apiKey;
    if (!apiUrl || !apiKey) {
      await finalizeNotification(notification.id, "NOT_CONFIGURED", provider.toUpperCase(), "LIVE", null, "SMS credentials missing.");
      return { notificationId: notification.id, status: "NOT_CONFIGURED", providerRef: null, failureReason: "SMS credentials missing." };
    }
    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ to: input.recipient, message: input.bodyText, senderId: cfg.sms.senderId || "YOURCO" }),
      });
      if (!res.ok) throw new Error(`SMS API HTTP ${res.status}`);
      const ref = `SMS-${Date.now()}`;
      await finalizeNotification(notification.id, "SENT", provider.toUpperCase(), "LIVE", ref);
      return { notificationId: notification.id, status: "SENT", providerRef: ref };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "SMS send error";
      await finalizeNotification(notification.id, "FAILED", provider.toUpperCase(), "LIVE", null, msg);
      return { notificationId: notification.id, status: "FAILED", providerRef: null, failureReason: msg };
    }
  }

  if (input.channel === "TELEGRAM") {
    const provider = cfg.telegram.provider;
    if (provider === "none") {
      await finalizeNotification(
        notification.id,
        "NOT_CONFIGURED",
        "NONE",
        "NONE",
        null,
        "Telegram bot provider not configured."
      );
      return {
        notificationId: notification.id,
        status: "NOT_CONFIGURED",
        providerRef: null,
        failureReason: "Telegram provider not configured.",
      };
    }
    if (provider === "sandbox") {
      const ref = `SBX-TG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      await finalizeNotification(notification.id, "TEST_MODE", "SANDBOX_TELEGRAM", "SANDBOX", ref);
      return { notificationId: notification.id, status: "TEST_MODE", providerRef: ref };
    }
    let resolvedChatId = input.recipient && input.recipient !== "default" ? input.recipient : "";
    if (!resolvedChatId && cfg.telegram.channelsJson) {
      try {
        const parsed = JSON.parse(cfg.telegram.channelsJson);
        if (Array.isArray(parsed)) {
          const active = parsed.find((c) => c && c.active !== false && c.chatId);
          if (active?.chatId) resolvedChatId = String(active.chatId).trim();
        }
      } catch {
        // ignore invalid json
      }
    }
    const targetChat = resolvedChatId || cfg.telegram.defaultChatId;
    if (!cfg.telegram.botToken || !targetChat) {
      await finalizeNotification(
        notification.id,
        "NOT_CONFIGURED",
        "TELEGRAM_BOT",
        "LIVE",
        null,
        "Telegram Bot Token or Chat ID missing."
      );
      return {
        notificationId: notification.id,
        status: "NOT_CONFIGURED",
        providerRef: null,
        failureReason: "Telegram Bot Token or Chat ID missing.",
      };
    }
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${cfg.telegram.botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            chat_id: targetChat,
            text: input.bodyText,
            disable_web_page_preview: true,
          }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number };
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.description || `Telegram HTTP ${res.status}`);
      }
      const ref = data.result?.message_id ? `TG-${data.result.message_id}` : `TG-${Date.now()}`;
      await finalizeNotification(notification.id, "SENT", "TELEGRAM_BOT", "LIVE", ref);
      return { notificationId: notification.id, status: "SENT", providerRef: ref };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Telegram send error";
      await finalizeNotification(notification.id, "FAILED", "TELEGRAM_BOT", "LIVE", null, msg);
      return { notificationId: notification.id, status: "FAILED", providerRef: null, failureReason: msg };
    }
  }

  // WHATSAPP
  const waProvider = cfg.whatsapp.provider;
  if (waProvider === "none") {
    await finalizeNotification(notification.id, "NOT_CONFIGURED", "NONE", "NONE", null, "WhatsApp provider not configured.");
    return { notificationId: notification.id, status: "NOT_CONFIGURED", providerRef: null, failureReason: "WhatsApp provider not configured." };
  }
  if (waProvider === "sandbox") {
    const ref = `SBX-WA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    await finalizeNotification(notification.id, "TEST_MODE", "SANDBOX_WHATSAPP", "SANDBOX", ref);
    return { notificationId: notification.id, status: "TEST_MODE", providerRef: ref };
  }
  const waUrl = cfg.whatsapp.apiUrl;
  const waToken = cfg.whatsapp.apiToken;
  if (!waUrl || !waToken) {
    await finalizeNotification(notification.id, "NOT_CONFIGURED", waProvider.toUpperCase(), "LIVE", null, "WhatsApp credentials missing.");
    return { notificationId: notification.id, status: "NOT_CONFIGURED", providerRef: null, failureReason: "WhatsApp credentials missing." };
  }
  try {
    const res = await fetch(waUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${waToken}` },
      body: JSON.stringify({
        to: input.recipient,
        phoneNumberId: cfg.whatsapp.phoneNumberId || undefined,
        body: input.bodyText,
      }),
    });
    if (!res.ok) throw new Error(`WhatsApp API HTTP ${res.status}`);
    const ref = `WA-${Date.now()}`;
    await finalizeNotification(notification.id, "SENT", waProvider.toUpperCase(), "LIVE", ref);
    return { notificationId: notification.id, status: "SENT", providerRef: ref };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "WhatsApp error";
    await finalizeNotification(notification.id, "FAILED", waProvider.toUpperCase(), "LIVE", null, msg);
    return { notificationId: notification.id, status: "FAILED", providerRef: null, failureReason: msg };
  }
}

async function finalizeNotification(
  notificationId: string,
  status: "SENT" | "TEST_MODE" | "NOT_CONFIGURED" | "FAILED",
  provider: string,
  mode: string,
  providerRef: string | null,
  failureReason?: string
) {
  await prisma.notification.update({
    where: { id: notificationId },
    data: { status },
  });
  await prisma.notificationLog.create({
    data: {
      notificationId,
      provider,
      mode,
      providerRef,
      deliveryStatus: status,
      failureReason: failureReason ?? null,
    },
  });
}

// ---------- Notification Template Builders (Masked PAN only; never full PAN/Aadhaar) ----------

function getAdminAlertRecipients(rawAdminEmails?: string | null): string[] {
  const raw = rawAdminEmails || "desk@yourcompany.com";
  const list = raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  return list.length > 0 ? list : ["desk@yourcompany.com"];
}

function formatReadableIso(isoOrDate: string | Date): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function notifyRegistrationConfirmation(params: {
  clientId: string;
  registrationId: string;
  fullName: string;
  email: string;
  mobile: string;
  packageName: string;
}) {
  const cfg = await getEffectiveIntegrationConfigs();
  const adminRecipients = getAdminAlertRecipients(cfg.email.adminAlertEmail);

  await sendNotification({
    clientId: params.clientId,
    channel: "EMAIL",
    templateKey: "REGISTRATION_CONFIRMATION",
    recipient: params.email,
    subject: `Registration Received (${params.registrationId}) – Your Company`,
    bodyText: `Dear ${params.fullName},\n\nThank you for registering with Your Company (SEBI RA: DEMO-RA-2026001).\nRegistration ID: ${params.registrationId}\nPackage: ${params.packageName}\nStatus: Pending Review\n\nYour secure onboarding link will be shared shortly.`,
    bodyHtml: renderPremiumEmail({
      badge: "Registration Received",
      badgeTone: "blue",
      title: "Welcome to Your Company",
      greetingName: params.fullName,
      summary:
        "Thank you for registering. Our desk is reviewing your request and will share your KYC onboarding link shortly.",
      rows: [
        { label: "Registration ID", value: params.registrationId, mono: true },
        { label: "Selected Plan", value: params.packageName },
        { label: "Status", value: "Pending Review" },
      ],
    }),
  });

  for (const recipient of adminRecipients) {
    await sendNotification({
      clientId: params.clientId,
      channel: "EMAIL",
      templateKey: "ADMIN_NEW_REGISTRATION",
      recipient,
      subject: `New Registration Alert: ${params.registrationId} – ${params.fullName}`,
      bodyText: `New client registration received:\nRegistration ID: ${params.registrationId}\nClient: ${params.fullName}\nMobile: ${params.mobile}\nEmail: ${params.email}\nPackage: ${params.packageName}`,
      bodyHtml: renderPremiumEmail({
        badge: "New Registration",
        badgeTone: "amber",
        title: `New Lead: ${params.fullName}`,
        summary: "A new client registration has been submitted and awaits admin review.",
        rows: [
          { label: "Registration ID", value: params.registrationId, mono: true },
          { label: "Client Name", value: params.fullName },
          { label: "Mobile", value: params.mobile },
          { label: "Email", value: params.email },
          { label: "Package", value: params.packageName },
        ],
      }),
    });
  }
}

export async function notifyOnboardingLink(params: {
  clientId: string;
  fullName: string;
  email: string;
  mobile: string;
  onboardingUrl: string;
  expiresAtIso: string;
}) {
  const validTill = formatReadableIso(params.expiresAtIso);
  const message = `Dear ${params.fullName}, your Your Company onboarding link is ready: ${params.onboardingUrl} (Valid until ${validTill}). Complete KYC and eSign to activate your advisory access.`;

  const emailRes = await sendNotification({
    clientId: params.clientId,
    channel: "EMAIL",
    templateKey: "ONBOARDING_LINK",
    recipient: params.email,
    subject: "Complete Your Client Onboarding & KYC – Your Company",
    bodyText: message,
    bodyHtml: renderPremiumEmail({
      badge: "Action Required",
      badgeTone: "blue",
      title: "Complete Your KYC & Digital Agreement",
      greetingName: params.fullName,
      summary:
        "Your secure onboarding portal is ready. Verify your details, complete KYC, and sign your MITC agreement online.",
      rows: [
        { label: "Link Valid Until", value: validTill },
        { label: "Steps", value: "Contact Verify · PAN · KYC · eSign" },
      ],
      ctaLabel: "Start Onboarding Now",
      ctaUrl: params.onboardingUrl,
      footnote: "Do not share this personal onboarding link with anyone.",
    }),
  });

  const smsRes = await sendNotification({
    clientId: params.clientId,
    channel: "SMS",
    templateKey: "ONBOARDING_LINK",
    recipient: params.mobile,
    bodyText: message,
  });

  const waRes = await sendNotification({
    clientId: params.clientId,
    channel: "WHATSAPP",
    templateKey: "ONBOARDING_LINK",
    recipient: params.mobile,
    bodyText: message,
  });

  try {
    await prisma.pushNotification.create({
      data: {
        title: "Complete Your KYC & Digital Agreement",
        message: `Admin has generated your secure KYC & Onboarding link (valid till ${validTill}). Open directly to complete PAN, DigiLocker/KRA KYC & eSign.`,
        category: "COMPLIANCE",
        targetAudience: "SPECIFIC_CLIENTS",
        ctaLabel: "Complete KYC Now",
        ctaUrl: params.onboardingUrl,
        priority: "HIGH",
        totalRecipients: 1,
        recipients: {
          create: {
            recipientType: "CLIENT",
            clientId: params.clientId,
          },
        },
      },
    });
  } catch (pushErr) {
    console.warn("notifyOnboardingLink portal push warning:", pushErr);
  }

  return { emailRes, smsRes, waRes };
}

export async function notifyKycUpdate(params: {
  clientId: string;
  fullName: string;
  email: string;
  kycStatusLabel: string;
  details: string;
  actionUrl?: string;
}) {
  const upper = params.kycStatusLabel.toUpperCase();
  const badgeTone =
    upper.includes("COMPLETE") || upper.includes("VERIFIED") || upper.includes("APPROVED")
      ? "emerald"
      : upper.includes("REJECT") || upper.includes("FAIL")
        ? "red"
        : "amber";

  return sendNotification({
    clientId: params.clientId,
    channel: "EMAIL",
    templateKey: "KYC_STATUS",
    recipient: params.email,
    subject: `KYC Status Update: ${params.kycStatusLabel} – Your Company`,
    bodyText: `Dear ${params.fullName},\n\nYour KYC status is now: ${params.kycStatusLabel}.\n${params.details}`,
    bodyHtml: renderPremiumEmail({
      badge: params.kycStatusLabel,
      badgeTone,
      title:
        badgeTone === "emerald"
          ? "KYC Verification Completed"
          : `KYC Update: ${params.kycStatusLabel}`,
      greetingName: params.fullName,
      summary: params.details,
      rows: [
        { label: "Client Name", value: params.fullName },
        { label: "KYC Status", value: params.kycStatusLabel },
      ],
      ctaLabel: params.actionUrl ? "Continue Onboarding" : undefined,
      ctaUrl: params.actionUrl,
    }),
  });
}

export async function notifySigningRequest(params: {
  clientId: string;
  fullName: string;
  email: string;
  agreementCode: string;
  signingUrl: string;
}) {
  try {
    await prisma.pushNotification.create({
      data: {
        title: `Agreement Ready for eSign (${params.agreementCode})`,
        message:
          "Your SEBI Research Analyst Client Agreement is ready for digital Aadhaar eSign. Open the signing link to activate your advisory access.",
        category: "COMPLIANCE",
        targetAudience: "SPECIFIC_CLIENTS",
        ctaLabel: "Sign Agreement Now",
        ctaUrl: params.signingUrl,
        priority: "HIGH",
        totalRecipients: 1,
        recipients: {
          create: {
            recipientType: "CLIENT",
            clientId: params.clientId,
          },
        },
      },
    });
  } catch (pushErr) {
    console.warn("notifySigningRequest portal push warning:", pushErr);
  }

  return sendNotification({
    clientId: params.clientId,
    channel: "EMAIL",
    templateKey: "AGREEMENT_SIGNING_REQUEST",
    recipient: params.email,
    subject: `Agreement Ready for Digital eSign (${params.agreementCode}) – Your Company`,
    bodyText: `Dear ${params.fullName},\n\nYour SEBI Research Analyst Client Agreement (${params.agreementCode}) is ready for review and digital eSign.\nSigning Link: ${params.signingUrl}`,
    bodyHtml: renderPremiumEmail({
      badge: "eSign Required",
      badgeTone: "blue",
      title: "MITC Agreement Ready for Digital eSign",
      greetingName: params.fullName,
      summary:
        "Your 12-page Research Analyst Client Agreement is ready. Please review and complete Aadhaar eSign to activate service.",
      rows: [{ label: "Agreement Code", value: params.agreementCode, mono: true }],
      ctaLabel: "Review & Sign Agreement",
      ctaUrl: params.signingUrl,
    }),
  });
}

export async function notifyPaymentTransaction(params: {
  clientId: string;
  registrationId?: string | null;
  fullName: string;
  email: string;
  direction: "IN" | "OUT";
  amount: number;
  remainingAmount?: number;
  packageName?: string | null;
  paymentStatus: string;
  paymentMode?: string | null;
  transactionReference?: string | null;
  reason?: string | null;
  transactionDate?: Date | string | null;
  notifyAdmin?: boolean;
}) {
  const isOutflow = params.direction === "OUT";
  const amountLabel = formatInrEmail(params.amount);
  const dateLabel = params.transactionDate
    ? formatReadableIso(params.transactionDate)
    : formatReadableIso(new Date());

  const subject = isOutflow
    ? `Refund / Payout Processed (${amountLabel}) – Your Company`
    : params.paymentStatus === "PARTIAL"
      ? `Partial Payment Received (${amountLabel}) – Your Company`
      : `Payment Receipt Confirmed (${amountLabel}) – Your Company`;

  const bodyText = isOutflow
    ? `Dear ${params.fullName},\n\nA refund/payout of ${amountLabel} has been recorded (${params.paymentStatus}).\nPackage: ${params.packageName || "Advisory Plan"}\nReason: ${params.reason || "Pro-rata / Settlement adjustment"}\nRef: ${params.transactionReference || "-"}\nDate: ${dateLabel}`
    : `Dear ${params.fullName},\n\nWe received your payment of ${amountLabel} (${params.paymentStatus}).\nPackage: ${params.packageName || "Advisory Plan"}\nMode: ${params.paymentMode || "Online"}\nRef: ${params.transactionReference || "-"}\nDate: ${dateLabel}`;

  const clientRows = [
    { label: isOutflow ? "Refund Amount" : "Amount Paid", value: amountLabel },
    !isOutflow && (params.remainingAmount ?? 0) > 0
      ? { label: "Balance Pending", value: formatInrEmail(params.remainingAmount || 0) }
      : { label: "Balance Pending", value: null },
    { label: "Plan", value: params.packageName || "Advisory Plan" },
    {
      label: isOutflow ? "Reason" : "Payment Mode",
      value: isOutflow
        ? params.reason || "Pro-rata refund / settlement"
        : params.paymentMode || "Online / Verified",
    },
    { label: "Reference", value: params.transactionReference || null, mono: true },
    { label: "Date", value: dateLabel },
    { label: "Status", value: params.paymentStatus },
  ];

  const clientRes = await sendNotification({
    clientId: params.clientId,
    channel: "EMAIL",
    templateKey: isOutflow ? "PAYMENT_REFUND_OUT" : "PAYMENT_RECEIPT_IN",
    recipient: params.email,
    subject,
    bodyText,
    bodyHtml: renderPremiumEmail({
      badge: isOutflow
        ? "Payment Out · Refund"
        : params.paymentStatus === "PARTIAL"
          ? "Partial Payment In"
          : "Payment Received",
      badgeTone: isOutflow ? "amber" : "emerald",
      title: isOutflow
        ? `Refund Processed: ${amountLabel}`
        : `Payment Confirmed: ${amountLabel}`,
      greetingName: params.fullName,
      summary: isOutflow
        ? "Your refund / payout entry has been processed and recorded on your account."
        : "Thank you. Your payment has been verified and recorded against your advisory subscription.",
      rows: clientRows,
    }),
  });

  if (params.notifyAdmin !== false) {
    const cfg = await getEffectiveIntegrationConfigs();
    const adminRecipients = getAdminAlertRecipients(cfg.email.adminAlertEmail);
    for (const recipient of adminRecipients) {
      await sendNotification({
        clientId: params.clientId,
        channel: "EMAIL",
        templateKey: isOutflow ? "ADMIN_PAYMENT_OUT" : "ADMIN_PAYMENT_IN",
        recipient,
        subject: `${isOutflow ? "Payment Out (Refund)" : "Payment In"}: ${amountLabel} – ${params.fullName}`,
        bodyText: `${isOutflow ? "Payment Out" : "Payment In"} | ${params.fullName} | ${amountLabel} | ${params.paymentStatus} | Ref: ${params.transactionReference || "-"}`,
        bodyHtml: renderPremiumEmail({
          badge: isOutflow ? "Outflow Recorded" : "Inflow Recorded",
          badgeTone: isOutflow ? "amber" : "emerald",
          title: `${isOutflow ? "Refund Outflow" : "Payment Inflow"}: ${amountLabel}`,
          summary: `${params.fullName}${params.registrationId ? ` (${params.registrationId})` : ""} — ${params.packageName || "Advisory Plan"}.`,
          rows: [
            { label: "Client", value: params.fullName },
            { label: "Reg. ID", value: params.registrationId || null, mono: true },
            { label: "Amount", value: amountLabel },
            { label: "Status", value: params.paymentStatus },
            { label: "Mode / Reason", value: isOutflow ? params.reason || "-" : params.paymentMode || "-" },
            { label: "Reference", value: params.transactionReference || null, mono: true },
          ],
        }),
      });
    }
  }

  return clientRes;
}

export async function notifyAgreementCompleted(params: {
  clientId: string;
  fullName: string;
  email: string;
  mobile: string;
  maskedPan: string;
  packageName: string;
  segment: string;
  durationLabel: string;
  totalPayable: number;
  amountPaid: number;
  paymentStatus: string;
  kycStatus: string;
  agreementStatus: string;
  signedStorageKey?: string | null;
  agreementCode: string;
  adminDownloadUrl?: string;
}) {
  const cfg = await getEffectiveIntegrationConfigs();
  const adminRecipients = getAdminAlertRecipients(cfg.email.adminAlertEmail);

  // Client Completion Email (exact subject required)
  const clientBodyLines = [
    `Dear ${params.fullName},`,
    "",
    "Your KYC and Digital Agreement signing process with Your Company (Your Company Advisory Desk is successfully completed.",
    "",
    `Package: ${params.packageName} (${params.segment} - ${params.durationLabel})`,
    `Payment Details: Total Payable INR ${params.totalPayable.toFixed(2)} | Amount Paid INR ${params.amountPaid.toFixed(2)} | Status: ${params.paymentStatus}`,
    `KYC Confirmation: ${params.kycStatus}`,
    `Agreement Status: ${params.agreementStatus} (${params.agreementCode})`,
    "",
    "Your signed agreement PDF is attached/archived securely.",
  ];

  const clientRes = await sendNotification({
    clientId: params.clientId,
    channel: "EMAIL",
    templateKey: "AGREEMENT_COMPLETED_CLIENT",
    recipient: params.email,
    subject: "Your KYC & Agreement Process Successfully Completed – Your Company",
    bodyText: clientBodyLines.join("\n"),
    bodyHtml: renderPremiumEmail({
      badge: "Onboarding Complete",
      badgeTone: "emerald",
      title: "KYC & Agreement Successfully Completed",
      greetingName: params.fullName,
      summary:
        "Your KYC verification and MITC digital agreement signing are complete. Your signed agreement PDF is attached for your records.",
      rows: [
        { label: "Package", value: `${params.packageName} (${params.segment})` },
        { label: "Duration", value: params.durationLabel },
        {
          label: "Payment",
          value: `${formatInrEmail(params.amountPaid)} / ${formatInrEmail(params.totalPayable)} (${params.paymentStatus})`,
        },
        { label: "KYC Status", value: params.kycStatus },
        { label: "Agreement", value: `${params.agreementStatus} · ${params.agreementCode}`, mono: true },
      ],
      footnote: "Please keep the attached signed 12-page PDF for future compliance reference.",
    }),
    attachmentStorageKey: params.signedStorageKey ?? null,
    attachmentFileName: `${params.agreementCode}_Signed.pdf`,
  });

  // Admin Completion Email (exact subject required, Masked PAN only, Signed PDF attached)
  const adminBodyLines = [
    `Client Name: ${params.fullName}`,
    `Mobile Number: ${params.mobile}`,
    `Email ID: ${params.email}`,
    `Masked PAN: ${params.maskedPan}`,
    `Package / Segment: ${params.packageName} (${params.segment})`,
    `Payment Amount: INR ${params.amountPaid.toFixed(2)} (${params.paymentStatus})`,
    `KYC Status: ${params.kycStatus}`,
    `Agreement Status: ${params.agreementStatus} (${params.agreementCode})`,
    params.adminDownloadUrl ? `Secure Admin Download Link: ${params.adminDownloadUrl}` : "",
  ].filter(Boolean);

  let adminRes: SendNotificationResult = {
    notificationId: "",
    status: "NOT_CONFIGURED",
    providerRef: null,
  };

  for (const recipient of adminRecipients) {
    adminRes = await sendNotification({
      clientId: params.clientId,
      channel: "EMAIL",
      templateKey: "AGREEMENT_COMPLETED_ADMIN",
      recipient,
      subject: `New Client Onboarding Completed – ${params.fullName}`,
      bodyText: adminBodyLines.join("\n"),
      bodyHtml: renderPremiumEmail({
        badge: "Client Signed · Active",
        badgeTone: "emerald",
        title: `Onboarding Completed – ${params.fullName}`,
        summary: "Client KYC and eSign have finished. The signed 12-page PDF is attached below.",
        rows: [
          { label: "Client Name", value: params.fullName },
          { label: "Mobile / Email", value: `${params.mobile} · ${params.email}` },
          { label: "Masked PAN", value: params.maskedPan, mono: true },
          { label: "Package", value: `${params.packageName} (${params.segment})` },
          { label: "Payment", value: `${formatInrEmail(params.amountPaid)} (${params.paymentStatus})` },
          { label: "KYC Status", value: params.kycStatus },
          { label: "Agreement", value: `${params.agreementStatus} · ${params.agreementCode}`, mono: true },
        ],
        ctaLabel: params.adminDownloadUrl ? "Download Signed PDF" : undefined,
        ctaUrl: params.adminDownloadUrl,
      }),
      attachmentStorageKey: params.signedStorageKey ?? null,
      attachmentFileName: `${params.agreementCode}_Signed.pdf`,
    });
  }

  return { clientRes, adminRes };
}

/**
 * Shared helper to dispatch Signed Agreement PDF emails to both Client & Admin
 * from current database state (used on Digio webhook completion, client activation, and Admin resend).
 */
export async function dispatchSignedAgreementEmailsForClient(clientId: string) {
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
      agreements: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          versions: { orderBy: { versionNumber: "desc" }, take: 1 },
          signingRequests: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
    },
  });

  if (!client) throw new Error("Client not found");
  const agreement = client.agreements[0];
  const latestVersion = agreement?.versions[0];
  const signedStorageKey = latestVersion?.signedStorageKey;
  if (!agreement || !signedStorageKey) {
    throw new Error("Signed agreement PDF is not available yet.");
  }

  const sub = client.subscriptions[0];
  const payment = client.payments[0];
  const kyc = client.kycRecords[0];
  const signingReq = agreement.signingRequests[0];
  const appUrl = process.env.APP_URL || "http://localhost:3002";

  const adminFileToken = signFileToken({
    storageKey: signedStorageKey,
    fileName: `${agreement.agreementCode}_Signed.pdf`,
    mimeType: "application/pdf",
    ttlSeconds: 86400,
  });

  return notifyAgreementCompleted({
    clientId: client.id,
    fullName: client.fullName,
    email: client.email,
    mobile: client.mobile,
    maskedPan: client.panMasked || "MASKED",
    packageName: sub?.packageName || "Advisory Package",
    segment: sub?.segment || "-",
    durationLabel: sub?.durationLabel || "-",
    totalPayable: sub?.totalPayable || 0,
    amountPaid: payment?.amountPaid || 0,
    paymentStatus: payment?.paymentStatus || "PENDING",
    kycStatus: kyc?.isExistingKycAcceptable
      ? `CVL KRA (${kyc.kraStatus})`
      : kyc?.newKycStatus || "Completed",
    agreementStatus: signingReq?.mode === "SANDBOX" ? "SIGNED (TEST MODE)" : "SIGNED",
    signedStorageKey,
    agreementCode: agreement.agreementCode,
    adminDownloadUrl: `${appUrl}/api/files/download?token=${encodeURIComponent(adminFileToken)}`,
  });
}
