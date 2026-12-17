import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { encryptSensitive, generateSecureToken } from "@/lib/crypto";
import { buildActiveOnboardingLink } from "@/lib/portal-links";
import { creditAffiliateCommissionForPayment } from "@/lib/affiliate-service";
import { scheduleInvoiceForPayment } from "@/lib/trial-and-lifecycle";
import { createCashfreePaymentLink } from "@/lib/integrations/cashfree-pg";
import { createPineLabsPaymentLink } from "@/lib/integrations/pinelabs-pg";
import {
  notifyOnboardingLink,
  notifyPaymentTransaction,
  sendNotification,
} from "@/lib/integrations/notifications";
import { formatInrEmail, renderPremiumEmail } from "@/lib/email-templates";

export type SupportedPaymentGateway = "CASHFREE" | "PINELABS" | "BANK_WIRE";

export interface CompanyBankWireDetails {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
  upiId: string;
  instructions: string;
}

export interface CompanyPaymentPolicy {
  autoSendPaymentLinkOnSave: boolean;
  autoIncludeKycWithPaymentLink: boolean;
  defaultGateway: SupportedPaymentGateway;
  bankWire: CompanyBankWireDetails;
}

export const COMPANY_PAYMENT_POLICY_KEY = "company_bank_wire_and_payment_policy";

export const DEFAULT_COMPANY_PAYMENT_POLICY: CompanyPaymentPolicy = {
  autoSendPaymentLinkOnSave: true,
  autoIncludeKycWithPaymentLink: true,
  defaultGateway: "CASHFREE",
  bankWire: {
    accountName: "S N SHARMA RESEARCH DESK",
    bankName: "HDFC Bank / Axis Bank (Update in Payment Settings)",
    accountNumber: "",
    ifscCode: "",
    branchName: "",
    upiId: "",
    instructions:
      "Transfer exact fee via NEFT / RTGS / IMPS / UPI and submit the 12-digit UTR reference inside your Client Portal so Compliance can issue your GST tax invoice.",
  },
};

export async function getCompanyPaymentPolicy(): Promise<CompanyPaymentPolicy> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: COMPANY_PAYMENT_POLICY_KEY },
    select: { valueJson: true },
  });
  if (!row?.valueJson) return DEFAULT_COMPANY_PAYMENT_POLICY;
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<CompanyPaymentPolicy>;
    return {
      autoSendPaymentLinkOnSave:
        parsed.autoSendPaymentLinkOnSave ??
        DEFAULT_COMPANY_PAYMENT_POLICY.autoSendPaymentLinkOnSave,
      autoIncludeKycWithPaymentLink:
        parsed.autoIncludeKycWithPaymentLink ??
        DEFAULT_COMPANY_PAYMENT_POLICY.autoIncludeKycWithPaymentLink,
      defaultGateway:
        parsed.defaultGateway === "PINELABS" || parsed.defaultGateway === "BANK_WIRE"
          ? parsed.defaultGateway
          : "CASHFREE",
      bankWire: {
        ...DEFAULT_COMPANY_PAYMENT_POLICY.bankWire,
        ...(parsed.bankWire || {}),
      },
    };
  } catch {
    return DEFAULT_COMPANY_PAYMENT_POLICY;
  }
}

export async function saveCompanyPaymentPolicy(params: {
  policy: Partial<CompanyPaymentPolicy>;
  adminId: string;
  adminEmail: string;
}): Promise<CompanyPaymentPolicy> {
  const prev = await getCompanyPaymentPolicy();
  const next: CompanyPaymentPolicy = {
    autoSendPaymentLinkOnSave:
      params.policy.autoSendPaymentLinkOnSave ?? prev.autoSendPaymentLinkOnSave,
    autoIncludeKycWithPaymentLink:
      params.policy.autoIncludeKycWithPaymentLink ?? prev.autoIncludeKycWithPaymentLink,
    defaultGateway: params.policy.defaultGateway ?? prev.defaultGateway,
    bankWire: {
      ...prev.bankWire,
      ...(params.policy.bankWire || {}),
    },
  };

  await prisma.systemSetting.upsert({
    where: { key: COMPANY_PAYMENT_POLICY_KEY },
    update: {
      valueJson: JSON.stringify(next),
      updatedByAdminId: params.adminId,
    },
    create: {
      key: COMPANY_PAYMENT_POLICY_KEY,
      category: "PAYMENTS",
      description:
        "Auto-send payment link policy and Admin Company Bank Wire account configuration",
      valueJson: JSON.stringify(next),
      updatedByAdminId: params.adminId,
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.adminId,
    actorEmail: params.adminEmail,
    action: "COMPANY_PAYMENT_POLICY_UPDATED",
    entityType: "SystemSetting",
    entityId: COMPANY_PAYMENT_POLICY_KEY,
    details: next as unknown as Record<string, unknown>,
  });

  return next;
}

export async function recordPaymentTxLog(params: {
  clientId: string;
  paymentId?: string | null;
  eventType: string;
  gateway: string;
  status: string;
  amount: number;
  orderId?: string | null;
  gatewayRef?: string | null;
  paymentUrl?: string | null;
  failureCode?: string | null;
  failureReason?: string | null;
  wasPreviouslyPaid?: boolean;
  actorType: "ADMIN" | "CLIENT" | "WEBHOOK" | "SYSTEM";
  actorLabel?: string | null;
  meta?: Record<string, unknown> | null;
}) {
  return prisma.paymentTransactionLog.create({
    data: {
      clientId: params.clientId,
      paymentId: params.paymentId ?? null,
      eventType: params.eventType,
      gateway: params.gateway,
      status: params.status,
      amount: Number((params.amount || 0).toFixed(2)),
      orderId: params.orderId ?? null,
      gatewayRef: params.gatewayRef ?? null,
      paymentUrl: params.paymentUrl ?? null,
      failureCode: params.failureCode ?? null,
      failureReason: params.failureReason ?? null,
      wasPreviouslyPaid: Boolean(params.wasPreviouslyPaid),
      actorType: params.actorType,
      actorLabel: params.actorLabel ?? null,
      metaJson: params.meta ? JSON.stringify(params.meta) : null,
    },
  });
}

async function createTargetedClientPush(params: {
  clientId: string;
  title: string;
  message: string;
  category: string;
  ctaLabel: string;
  ctaUrl: string;
  priority?: "NORMAL" | "HIGH" | "URGENT";
  adminId?: string | null;
}) {
  try {
    await prisma.pushNotification.create({
      data: {
        title: params.title,
        message: params.message,
        category: params.category,
        targetAudience: "SPECIFIC_CLIENTS",
        ctaLabel: params.ctaLabel,
        ctaUrl: params.ctaUrl,
        priority: params.priority || "HIGH",
        totalRecipients: 1,
        sentByAdminId: params.adminId ?? null,
        recipients: {
          create: {
            recipientType: "CLIENT",
            clientId: params.clientId,
          },
        },
      },
    });
  } catch (err) {
    console.warn("createTargetedClientPush non-fatal warning:", err);
  }
}

async function notifyAdminsPaymentAlert(title: string, message: string) {
  try {
    const admins = await prisma.adminUser.findMany({
      where: { isActive: true, deletedAt: null, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
      select: { id: true },
      take: 10,
    });
    if (admins.length > 0) {
      await prisma.staffNotification.createMany({
        data: admins.map((a) => ({
          recipientAdminId: a.id,
          title: title.slice(0, 140),
          message: message.slice(0, 400),
        })),
      });
    }
  } catch {
    // non-fatal alert
  }
}

export async function ensureActiveOnboardingLinkForClient(params: {
  clientId: string;
  fullName: string;
  email: string;
  mobile: string;
  adminId: string;
  appUrl: string;
  forceNew?: boolean;
}) {
  if (!params.forceNew) {
    const existing = await prisma.onboardingToken.findFirst({
      where: {
        clientId: params.clientId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
    const rebuilt = buildActiveOnboardingLink(existing);
    if (rebuilt) {
      return {
        onboardingUrl: `${params.appUrl.replace(/\/$/, "")}${rebuilt.path}`,
        expiresAt: rebuilt.expiresAt,
        reused: true,
      };
    }
  }

  await prisma.onboardingToken.updateMany({
    where: { clientId: params.clientId, revokedAt: null },
    data: { revokedAt: new Date(), revokeReason: "Replaced alongside payment link dispatch" },
  });

  const { rawToken, tokenHash } = generateSecureToken(32);
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000);
  await prisma.onboardingToken.create({
    data: {
      clientId: params.clientId,
      tokenHash,
      encryptedToken: encryptSensitive(rawToken),
      expiresAt,
      createdByAdminId: params.adminId,
    },
  });

  const onboardingUrl = `${params.appUrl.replace(/\/$/, "")}/client-onboarding/${rawToken}`;
  await notifyOnboardingLink({
    clientId: params.clientId,
    fullName: params.fullName,
    email: params.email,
    mobile: params.mobile,
    onboardingUrl,
    expiresAtIso: expiresAt.toISOString(),
  }).catch(() => null);

  return { onboardingUrl, expiresAt: expiresAt.toISOString(), reused: false };
}

export async function dispatchClientPaymentLink(params: {
  clientId: string;
  gateway: SupportedPaymentGateway;
  amount?: number;
  wireOverride?: Partial<CompanyBankWireDetails> | null;
  includeKycLink?: boolean;
  isAuto?: boolean;
  isUpdate?: boolean;
  appUrl: string;
  actorAdmin: { adminId: string; email: string };
}) {
  const cleanAppUrl = params.appUrl.replace(/\/$/, "");
  const [client, policy] = await Promise.all([
    prisma.client.findFirst({
      where: { id: params.clientId, deletedAt: null },
      include: {
        subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    getCompanyPaymentPolicy(),
  ]);

  if (!client) {
    return { ok: false as const, status: 404, error: "Client not found." };
  }

  const latestSub = client.subscriptions[0] || null;
  let payment = client.payments[0] || null;

  const fallbackRemaining =
    payment && payment.remainingAmount > 0
      ? payment.remainingAmount
      : latestSub
        ? Math.max(0, latestSub.totalPayable - (payment?.amountPaid || 0))
        : 0;
  const amountToCollect = Number((params.amount ?? fallbackRemaining).toFixed(2));
  if (!Number.isFinite(amountToCollect) || amountToCollect <= 0) {
    return {
      ok: false as const,
      status: 400,
      error: "Payable amount must be greater than ₹0 to send a payment link.",
    };
  }

  if (!payment) {
    payment = await prisma.payment.create({
      data: {
        clientId: client.id,
        subscriptionId: latestSub?.id ?? null,
        amountPaid: 0,
        remainingAmount: amountToCollect,
        paymentStatus: "PENDING",
        recordedByAdminId: params.actorAdmin.adminId,
      },
    });
  }

  const orderId = `PAY_${Date.now()}_${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const hostedPayUrl = `${cleanAppUrl}/pay/${orderId}`;
  const returnUrl = `${cleanAppUrl}/pay/${orderId}?status=completed`;
  const packageLabel = latestSub?.packageName || "Your Company Advisory Plan";

  let paymentUrl = hostedPayUrl;
  let paymentLinkId = orderId;
  let gatewayMode: "LIVE" | "SANDBOX" | "WIRE" = "SANDBOX";
  let nextLinkStatus = "ACTIVE";
  let nextModeLabel = "Cashfree Payment Link";
  let wireDetailsJson: string | null = null;

  if (params.gateway === "CASHFREE") {
    const cf = await createCashfreePaymentLink({
      linkId: orderId,
      amount: amountToCollect,
      customerName: client.fullName,
      customerEmail: client.email,
      customerPhone: client.mobile,
      purpose: `${packageLabel} (${client.registrationId})`,
      returnUrl,
      notifyUrl: `${cleanAppUrl}/api/webhooks/cashfree`,
      hostedPayUrl,
    });
    if (!cf.ok || !cf.paymentUrl) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          failureCode: cf.errorCode || "CASHFREE_LINK_FAILED",
          failureReason: cf.error || "Cashfree payment link generation failed.",
        },
      });
      await recordPaymentTxLog({
        clientId: client.id,
        paymentId: payment.id,
        eventType: "PAYMENT_FAILED",
        gateway: "CASHFREE",
        status: "FAILED",
        amount: amountToCollect,
        orderId,
        failureCode: cf.errorCode || "CASHFREE_LINK_FAILED",
        failureReason: cf.error || "Cashfree payment link generation failed.",
        actorType: "ADMIN",
        actorLabel: params.actorAdmin.email,
      });
      return {
        ok: false as const,
        status: 502,
        error: cf.error || "Failed to generate Cashfree payment link.",
      };
    }
    paymentUrl = cf.paymentUrl;
    paymentLinkId = cf.cfLinkId || cf.linkId;
    gatewayMode = cf.mode;
    nextModeLabel = `Cashfree Payment Link (${cf.mode})`;
  } else if (params.gateway === "PINELABS") {
    const pl = await createPineLabsPaymentLink({
      orderId,
      amount: amountToCollect,
      customerName: client.fullName,
      customerEmail: client.email,
      customerPhone: client.mobile,
      description: `${packageLabel} (${client.registrationId})`,
      returnUrl,
      notifyUrl: `${cleanAppUrl}/api/webhooks/pinelabs`,
      hostedPayUrl,
    });
    if (!pl.ok || !pl.paymentUrl) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          failureCode: pl.errorCode || "PINELABS_LINK_FAILED",
          failureReason: pl.error || "PineLabs payment link generation failed.",
        },
      });
      await recordPaymentTxLog({
        clientId: client.id,
        paymentId: payment.id,
        eventType: "PAYMENT_FAILED",
        gateway: "PINELABS",
        status: "FAILED",
        amount: amountToCollect,
        orderId,
        failureCode: pl.errorCode || "PINELABS_LINK_FAILED",
        failureReason: pl.error || "PineLabs payment link generation failed.",
        actorType: "ADMIN",
        actorLabel: params.actorAdmin.email,
      });
      return {
        ok: false as const,
        status: 502,
        error: pl.error || "Failed to generate PineLabs payment link.",
      };
    }
    paymentUrl = pl.paymentUrl;
    paymentLinkId = pl.gatewayLinkId || orderId;
    gatewayMode = pl.mode;
    nextModeLabel = `PineLabs Plural (${pl.mode})`;
  } else {
    const resolvedWire: CompanyBankWireDetails = {
      ...policy.bankWire,
      ...(params.wireOverride || {}),
    };
    if (!resolvedWire.accountNumber && !resolvedWire.upiId) {
      return {
        ok: false as const,
        status: 400,
        error:
          "Please configure your Company Bank Account Number/IFSC or UPI ID for Bank Wire Transfer first.",
      };
    }
    wireDetailsJson = JSON.stringify(resolvedWire);
    paymentUrl = hostedPayUrl;
    paymentLinkId = orderId;
    gatewayMode = "WIRE";
    nextLinkStatus = "WIRE_AWAITING";
    nextModeLabel = "Bank Wire Transfer (NEFT/RTGS/IMPS)";
  }

  const nextPaymentStatus =
    payment.amountPaid > 0 ? "PARTIAL" : "PENDING";

  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      remainingAmount: amountToCollect,
      paymentStatus: nextPaymentStatus,
      paymentMode: nextModeLabel,
      paymentSourceCategory: "COMPANY",
      paymentSourceName:
        params.gateway === "PINELABS"
          ? "PineLabs"
          : params.gateway === "BANK_WIRE"
            ? "Company Bank Wire"
            : "Cashfree",
      gatewayProvider: params.gateway,
      gatewayOrderId: orderId,
      paymentLinkId,
      paymentLinkUrl: paymentUrl,
      paymentLinkStatus: nextLinkStatus,
      wireDetailsJson,
      failureCode: null,
      failureReason: null,
      postSuccessFailed: false,
      autoSentAt: new Date(),
      recordedByAdminId: params.actorAdmin.adminId,
    },
  });

  const eventType = params.isUpdate
    ? "LINK_UPDATED"
    : params.isAuto
      ? "LINK_SENT_AUTO"
      : params.gateway === "BANK_WIRE"
        ? "WIRE_INSTRUCTIONS_SENT"
        : "LINK_CREATED";

  await recordPaymentTxLog({
    clientId: client.id,
    paymentId: updatedPayment.id,
    eventType,
    gateway: params.gateway,
    status: nextLinkStatus,
    amount: amountToCollect,
    orderId,
    gatewayRef: paymentLinkId,
    paymentUrl,
    actorType: "ADMIN",
    actorLabel: params.actorAdmin.email,
    meta: {
      mode: gatewayMode,
      isAuto: Boolean(params.isAuto),
      isUpdate: Boolean(params.isUpdate),
      packageName: packageLabel,
    },
  });

  let kycLinkResult: { onboardingUrl: string; expiresAt: string; reused: boolean } | null = null;
  if (params.includeKycLink && (!client.kycCompleted || !client.agreementSigned)) {
    kycLinkResult = await ensureActiveOnboardingLinkForClient({
      clientId: client.id,
      fullName: client.fullName,
      email: client.email,
      mobile: client.mobile,
      adminId: params.actorAdmin.adminId,
      appUrl: cleanAppUrl,
    }).catch(() => null);
  }

  const amountText = `₹${amountToCollect.toLocaleString("en-IN")}`;
  const wireDetailsParsed = wireDetailsJson
    ? (JSON.parse(wireDetailsJson) as CompanyBankWireDetails)
    : null;

  const smsText =
    params.gateway === "BANK_WIRE" && wireDetailsParsed
      ? `Dear ${client.fullName}, pay advisory fee ${amountText} for ${packageLabel} via Bank Wire (${wireDetailsParsed.bankName || "Company Bank"}, A/C ${wireDetailsParsed.accountNumber}, IFSC ${wireDetailsParsed.ifscCode}) & submit UTR here: ${paymentUrl}`
      : `Dear ${client.fullName}, your payment link for ${packageLabel} (${amountText} via ${params.gateway}) is ready: ${paymentUrl}${kycLinkResult ? ` · KYC Portal: ${kycLinkResult.onboardingUrl}` : ""}`;

  await Promise.allSettled([
    client.email
      ? sendNotification({
          clientId: client.id,
          channel: "EMAIL",
          templateKey: params.gateway === "BANK_WIRE" ? "WIRE_TRANSFER_INSTRUCTIONS" : "PAYMENT_LINK_SENT",
          recipient: client.email,
          subject: `${params.isUpdate ? "Updated " : ""}Advisory Fee Payment ${params.gateway === "BANK_WIRE" ? "Instructions" : "Link"} (${amountText}) — Your Company`,
          bodyText: smsText,
          bodyHtml: renderPremiumEmail({
            badge: params.gateway === "BANK_WIRE" ? "Bank Wire Transfer" : `${params.gateway} Payment Link`,
            badgeTone: "emerald",
            title:
              params.gateway === "BANK_WIRE"
                ? "Company Bank Wire Transfer Details"
                : `${params.isUpdate ? "Updated " : ""}Complete Your Advisory Payment`,
            greetingName: client.fullName,
            summary:
              params.gateway === "BANK_WIRE"
                ? "Transfer your advisory fee using NEFT / RTGS / IMPS / UPI below and submit your UTR inside your Client Portal."
                : "Click the secure payment button below to complete your fee payment, or pay directly from your Client Portal.",
            rows: [
              { label: "Client ID", value: client.registrationId, mono: true },
              { label: "Plan", value: packageLabel },
              { label: "Payable Amount", value: formatInrEmail(amountToCollect) },
              { label: "Payment Method", value: nextModeLabel },
              ...(wireDetailsParsed?.bankName
                ? [{ label: "Bank", value: wireDetailsParsed.bankName }]
                : []),
              ...(wireDetailsParsed?.accountNumber
                ? [{ label: "Account No", value: wireDetailsParsed.accountNumber, mono: true }]
                : []),
              ...(wireDetailsParsed?.ifscCode
                ? [{ label: "IFSC Code", value: wireDetailsParsed.ifscCode, mono: true }]
                : []),
              ...(wireDetailsParsed?.upiId
                ? [{ label: "UPI ID", value: wireDetailsParsed.upiId, mono: true }]
                : []),
            ],
            ctaLabel: params.gateway === "BANK_WIRE" ? "View Wire Details & Submit UTR" : "Pay Fee Securely Now",
            ctaUrl: paymentUrl,
          }),
        })
      : Promise.resolve(),
    sendNotification({
      clientId: client.id,
      channel: "WHATSAPP",
      templateKey: "PAYMENT_LINK_SENT",
      recipient: client.mobile,
      bodyText: smsText,
    }),
    sendNotification({
      clientId: client.id,
      channel: "SMS",
      templateKey: "PAYMENT_LINK_SENT",
      recipient: client.mobile,
      bodyText: smsText,
    }),
    createTargetedClientPush({
      clientId: client.id,
      adminId: params.actorAdmin.adminId,
      title:
        params.gateway === "BANK_WIRE"
          ? `Bank Wire Instructions Ready (${amountText})`
          : `${params.isUpdate ? "Updated " : ""}${params.gateway} Payment Link (${amountText})`,
      message: smsText,
      category: "PAYMENT",
      ctaLabel: params.gateway === "BANK_WIRE" ? "Open Bank Wire & Submit UTR" : "Pay Now",
      ctaUrl: paymentUrl,
      priority: "HIGH",
    }),
  ]);

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.actorAdmin.adminId,
    actorEmail: params.actorAdmin.email,
    action: params.isUpdate ? "ADMIN_UPDATED_PAYMENT_LINK" : "ADMIN_SENT_PAYMENT_LINK",
    entityType: "Payment",
    entityId: updatedPayment.id,
    clientId: client.id,
    details: {
      gateway: params.gateway,
      amount: amountToCollect,
      orderId,
      paymentUrl,
      includeKycLink: Boolean(params.includeKycLink),
    },
  });

  return {
    ok: true as const,
    paymentId: updatedPayment.id,
    orderId,
    gateway: params.gateway,
    mode: gatewayMode,
    amount: amountToCollect,
    paymentUrl,
    kycOnboardingUrl: kycLinkResult?.onboardingUrl || null,
  };
}

export async function settlePaymentAsPaid(params: {
  paymentId: string;
  paidAmount: number;
  gateway: string;
  paymentMode: string;
  txRef: string;
  gatewayFee?: number;
  actorType: "ADMIN" | "CLIENT" | "WEBHOOK" | "SYSTEM";
  actorLabel: string;
  notes?: string;
  meta?: Record<string, unknown>;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: params.paymentId },
    include: { client: true, subscription: true },
  });
  if (!payment) {
    return { ok: false as const, error: "Payment record not found." };
  }

  const settledAt = new Date();
  const totalFee = payment.subscription?.totalPayable || params.paidAmount;
  const totalPaidNow = Number(params.paidAmount.toFixed(2));
  const remaining = Math.max(0, Number((totalFee - totalPaidNow).toFixed(2)));
  const finalStatus = remaining > 0 && totalPaidNow < totalFee ? "PARTIAL" : "PAID";

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: finalStatus,
      paymentLinkStatus: finalStatus === "PAID" ? "PAID" : "ACTIVE",
      amountPaid: totalPaidNow,
      remainingAmount: remaining,
      paymentDate: settledAt,
      paymentMode: params.paymentMode,
      paymentSourceCategory: "COMPANY",
      paymentSourceName:
        params.gateway === "PINELABS"
          ? "PineLabs"
          : params.gateway === "BANK_WIRE"
            ? "Company Bank Wire"
            : "Cashfree",
      transactionReference: params.txRef,
      gatewayProvider: params.gateway,
      gatewayFee: params.gatewayFee ?? 0,
      failureCode: null,
      failureReason: null,
      postSuccessFailed: false,
      notes: params.notes || `Settled via ${params.paymentMode} (Ref: ${params.txRef})`,
    },
  });

  await recordPaymentTxLog({
    clientId: payment.clientId,
    paymentId: payment.id,
    eventType: "PAYMENT_SUCCESS",
    gateway: params.gateway,
    status: finalStatus,
    amount: totalPaidNow,
    orderId: payment.gatewayOrderId,
    gatewayRef: params.txRef,
    paymentUrl: payment.paymentLinkUrl,
    actorType: params.actorType,
    actorLabel: params.actorLabel,
    meta: params.meta || null,
  });

  if (finalStatus === "PAID" && payment.subscriptionId) {
    await prisma.subscription.update({
      where: { id: payment.subscriptionId },
      data: { isDraft: false, approvedAt: payment.subscription?.approvedAt || settledAt },
    });
  }

  if (totalPaidNow > 0) {
    await Promise.allSettled([
      scheduleInvoiceForPayment({
        clientId: payment.clientId,
        paymentId: payment.id,
        paymentDate: settledAt,
        totalAmount: totalPaidNow,
        paymentSource: `Company: ${params.gateway}`,
      }),
      creditAffiliateCommissionForPayment({
        clientId: payment.clientId,
        paymentId: payment.id,
        grossAmount: totalPaidNow,
        packageName: payment.subscription?.packageName ?? null,
      }),
      payment.client.email
        ? notifyPaymentTransaction({
            clientId: payment.clientId,
            registrationId: payment.client.registrationId,
            fullName: payment.client.fullName,
            email: payment.client.email,
            direction: "IN",
            amount: totalPaidNow,
            remainingAmount: remaining,
            packageName: payment.subscription?.packageName || "Advisory Plan",
            paymentStatus: finalStatus,
            paymentMode: params.paymentMode,
            transactionReference: params.txRef,
            transactionDate: settledAt,
          })
        : Promise.resolve(),
      createTargetedClientPush({
        clientId: payment.clientId,
        title: `Payment Confirmed: ₹${totalPaidNow.toLocaleString("en-IN")}`,
        message: `Your payment via ${params.paymentMode} (Ref: ${params.txRef}) is verified. GST tax invoice will be available in Billing.`,
        category: "PAYMENT",
        ctaLabel: "Open Billing & Invoices",
        ctaUrl: "/client?tab=billing",
        priority: "HIGH",
      }),
    ]);
  }

  await recordAuditLog({
    actorType: params.actorType,
    actorId: payment.clientId,
    actorEmail: params.actorLabel,
    action: `${params.gateway}_PAYMENT_${finalStatus}`,
    entityType: "Payment",
    entityId: payment.id,
    clientId: payment.clientId,
    details: { txRef: params.txRef, amountPaid: totalPaidNow, remainingAmount: remaining },
  }).catch(() => null);

  return { ok: true as const, paymentId: payment.id, status: finalStatus, amountPaid: totalPaidNow };
}

export async function recordPaymentFailureOrReversal(params: {
  paymentId: string;
  failureCode: string;
  failureReason: string;
  gateway?: string;
  gatewayRef?: string | null;
  actorType: "ADMIN" | "CLIENT" | "WEBHOOK" | "SYSTEM";
  actorLabel: string;
  forcePostSuccess?: boolean;
  meta?: Record<string, unknown>;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: params.paymentId },
    include: { client: true, subscription: true },
  });
  if (!payment) {
    return { ok: false as const, error: "Payment record not found." };
  }

  const wasPreviouslyPaid =
    Boolean(params.forcePostSuccess) ||
    payment.paymentStatus === "PAID" ||
    payment.postSuccessFailed ||
    payment.amountPaid > 0;

  const expectedTotal =
    payment.subscription?.totalPayable ||
    payment.remainingAmount ||
    payment.amountPaid ||
    0;

  const eventType = wasPreviouslyPaid ? "POST_SUCCESS_FAILURE" : "PAYMENT_FAILED";
  const nextLinkStatus = wasPreviouslyPaid ? "POST_SUCCESS_FAILED" : "FAILED";
  const resolvedGateway = params.gateway || payment.gatewayProvider || "CASHFREE";

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "FAILED",
      paymentLinkStatus: nextLinkStatus,
      amountPaid: wasPreviouslyPaid ? 0 : payment.amountPaid,
      remainingAmount: expectedTotal > 0 ? expectedTotal : payment.remainingAmount,
      failureCode: params.failureCode,
      failureReason: params.failureReason,
      postSuccessFailed: wasPreviouslyPaid,
      notes: wasPreviouslyPaid
        ? `[POST-SUCCESS FAILURE] ${params.failureCode}: ${params.failureReason}`
        : `[PAYMENT FAILED] ${params.failureCode}: ${params.failureReason}`,
    },
  });

  await recordPaymentTxLog({
    clientId: payment.clientId,
    paymentId: payment.id,
    eventType,
    gateway: resolvedGateway,
    status: nextLinkStatus,
    amount: expectedTotal,
    orderId: payment.gatewayOrderId,
    gatewayRef: params.gatewayRef || payment.transactionReference || payment.paymentLinkId,
    paymentUrl: payment.paymentLinkUrl,
    failureCode: params.failureCode,
    failureReason: params.failureReason,
    wasPreviouslyPaid,
    actorType: params.actorType,
    actorLabel: params.actorLabel,
    meta: {
      previousStatus: payment.paymentStatus,
      previousAmountPaid: payment.amountPaid,
      ...(params.meta || {}),
    },
  });

  const headline = wasPreviouslyPaid
    ? `Post-Success Payment Failure / Reversal Alert (${payment.client.registrationId})`
    : `Payment Failed (${payment.client.registrationId})`;
  const detailText = `${wasPreviouslyPaid ? "Payment previously marked PAID failed/reversed" : "Payment attempt failed"} (${resolvedGateway}): ${params.failureCode} — ${params.failureReason}`;

  await Promise.allSettled([
    notifyAdminsPaymentAlert(headline, `${payment.client.fullName}: ${detailText}`),
    createTargetedClientPush({
      clientId: payment.clientId,
      title: wasPreviouslyPaid
        ? "Important: Payment Reversed / Failed After Initial Success"
        : "Payment Attempt Failed",
      message: `${detailText}. You can review the full failure log and retry payment inside Billing.`,
      category: "PAYMENT",
      ctaLabel: "Open Billing & Retry",
      ctaUrl: "/client?tab=billing",
      priority: "URGENT",
    }),
    payment.client.email
      ? sendNotification({
          clientId: payment.clientId,
          channel: "EMAIL",
          templateKey: wasPreviouslyPaid ? "POST_SUCCESS_PAYMENT_FAILURE" : "PAYMENT_FAILED",
          recipient: payment.client.email,
          subject: `${wasPreviouslyPaid ? "Urgent: Payment Reversed / Failed After Settlement" : "Payment Failed"} — Your Company`,
          bodyText: `Dear ${payment.client.fullName},\n\n${detailText}\n\nPlease visit your Client Portal -> Billing to check full transaction logs and retry payment.`,
          bodyHtml: renderPremiumEmail({
            badge: wasPreviouslyPaid ? "Post-Success Reversal" : "Payment Failed",
            badgeTone: "red",
            title: wasPreviouslyPaid
              ? "Payment Failed After Initial Confirmation"
              : "Advisory Payment Could Not Be Completed",
            greetingName: payment.client.fullName,
            summary: detailText,
            rows: [
              { label: "Registration ID", value: payment.client.registrationId, mono: true },
              { label: "Gateway", value: resolvedGateway },
              { label: "Failure Code", value: params.failureCode, mono: true },
              { label: "Reason", value: params.failureReason },
              { label: "Amount Due", value: formatInrEmail(expectedTotal) },
            ],
            ctaLabel: "Open Client Billing",
            ctaUrl: "/client?tab=billing",
          }),
        })
      : Promise.resolve(),
  ]);

  await recordAuditLog({
    actorType: params.actorType,
    actorId: payment.clientId,
    actorEmail: params.actorLabel,
    action: eventType,
    entityType: "Payment",
    entityId: payment.id,
    clientId: payment.clientId,
    details: {
      failureCode: params.failureCode,
      failureReason: params.failureReason,
      wasPreviouslyPaid,
      gateway: resolvedGateway,
    },
  }).catch(() => null);

  return {
    ok: true as const,
    paymentId: payment.id,
    eventType,
    wasPreviouslyPaid,
  };
}
