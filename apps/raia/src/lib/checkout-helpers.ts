import crypto from "node:crypto";
import { prisma } from "./db";
import { encryptSensitive, generateSecureToken } from "./crypto";
import { recordAuditLog } from "./audit";
import {
  computeEndDateFromDuration,
  getTodayIsoDate,
} from "./subscription-utils";
import { resolveTierFeeForDuration } from "./package-utils";
import { fetchCashfreePgOrderStatus } from "./integrations/cashfree-pg";
import {
  notifyOnboardingLink,
  notifyPaymentTransaction,
} from "./integrations/notifications";
import { syncCrmLeadFromTouchpoint } from "./crm-and-compliance";
import { creditAffiliateCommissionForPayment } from "./affiliate-service";
import { trackServerConversionEvent } from "./integrations/ad-pixels";
import { scheduleInvoiceForPayment } from "./trial-and-lifecycle";
import { recordPaymentFailureOrReversal, recordPaymentTxLog } from "./payment-links";

export async function resolvePlanBasket(
  planChoices: Array<{ packageId: string; durationLabel?: string }>,
) {
  const requestedIds = Array.from(new Set(planChoices.map((c) => c.packageId)));
  const foundPackages = await prisma.package.findMany({
    where: { id: { in: requestedIds }, isActive: true },
  });
  const pkgMap = new Map(foundPackages.map((p) => [p.id, p]));

  const resolvedItems = planChoices
    .map((c) => {
      const p = pkgMap.get(c.packageId);
      if (!p) return null;
      const dur = c.durationLabel || p.durationLabel;
      const fee = resolveTierFeeForDuration(p, dur);
      const gst = Number(((fee * p.gstRate) / 100).toFixed(2));
      return { pkg: p, durationLabel: dur, fee, gst };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (resolvedItems.length === 0) return null;

  const primaryItem = resolvedItems[0];
  const agreedFee = Number(resolvedItems.reduce((sum, r) => sum + r.fee, 0).toFixed(2));
  const gstAmount = Number(resolvedItems.reduce((sum, r) => sum + r.gst, 0).toFixed(2));
  const totalPayable = Number((agreedFee + gstAmount).toFixed(2));
  const todayIso = getTodayIsoDate();
  const candidateEnds = resolvedItems
    .map((r) => computeEndDateFromDuration(todayIso, r.durationLabel))
    .filter(Boolean)
    .sort();
  const computedEndIso = candidateEnds[candidateEnds.length - 1] || "";

  return {
    resolvedItems,
    primaryItem,
    agreedFee,
    gstAmount,
    totalPayable,
    todayIso,
    computedEndIso,
    combinedPackageNames: resolvedItems.map((r) => r.pkg.name).join(" + "),
    combinedSegments: Array.from(new Set(resolvedItems.map((r) => r.pkg.segment))).join(", "),
    combinedDurations:
      resolvedItems.length === 1
        ? primaryItem.durationLabel
        : resolvedItems.map((r) => `${r.pkg.name}: ${r.durationLabel}`).join(" | "),
  };
}

export async function finalizeCashfreeOrderPayment(params: {
  orderId: string;
  appUrl: string;
  actorType: "CLIENT" | "WEBHOOK";
  webhookEventType?: string;
  failureCode?: string | null;
  failureReason?: string | null;
}) {
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [{ gatewayOrderId: params.orderId }, { paymentLinkId: params.orderId }],
    },
    include: {
      client: true,
      subscription: true,
    },
  });

  if (!payment) {
    return { ok: false as const, error: "Payment order not found.", status: 404 };
  }

  const eventUpper = (params.webhookEventType || "").toUpperCase();
  const isNegativeWebhook =
    eventUpper.includes("FAIL") ||
    eventUpper.includes("DISPUTE") ||
    eventUpper.includes("CHARGEBACK") ||
    eventUpper.includes("REVERS") ||
    eventUpper.includes("CANCEL") ||
    eventUpper.includes("EXPIRE");

  if (isNegativeWebhook) {
    const fCode = params.failureCode || eventUpper || "CASHFREE_NEGATIVE_WEBHOOK";
    const fReason =
      params.failureReason ||
      `Cashfree reported ${eventUpper || "payment failure / reversal"} for order ${params.orderId}.`;
    await recordPaymentFailureOrReversal({
      paymentId: payment.id,
      gateway: "CASHFREE",
      failureCode: fCode,
      failureReason: fReason,
      actorType: params.actorType,
      actorLabel: params.actorType === "WEBHOOK" ? "Cashfree Webhook" : payment.client.email,
      forcePostSuccess: payment.paymentStatus === "PAID",
      meta: { webhookEventType: params.webhookEventType, orderId: params.orderId },
    });
    return {
      ok: false as const,
      error: fReason,
      orderStatus: "FAILED" as const,
      status: 402,
    };
  }

  // Already settled — return existing onboarding URL/state idempotently unless negative status above triggered
  if (payment.paymentStatus === "PAID") {
    return {
      ok: true as const,
      alreadyPaid: true,
      orderStatus: "PAID" as const,
      paymentId: payment.id,
      clientId: payment.clientId,
      registrationId: payment.client.registrationId,
      amountPaid: payment.amountPaid,
      onboardingUrl: null as string | null,
      clientStatus: payment.client.status,
    };
  }

  const expectedAmount = payment.subscription?.totalPayable || payment.remainingAmount;
  const cfStatus = await fetchCashfreePgOrderStatus(
    payment.gatewayOrderId || params.orderId,
    expectedAmount
  );

  if (!cfStatus.ok || cfStatus.orderStatus !== "PAID") {
    if (["EXPIRED", "TERMINATED", "FAILED"].includes(cfStatus.orderStatus)) {
      await recordPaymentFailureOrReversal({
        paymentId: payment.id,
        gateway: "CASHFREE",
        failureCode: params.failureCode || `CF_${cfStatus.orderStatus}`,
        failureReason:
          params.failureReason ||
          cfStatus.error ||
          `Cashfree order status: ${cfStatus.orderStatus}`,
        actorType: params.actorType,
        actorLabel: params.actorType === "WEBHOOK" ? "Cashfree Webhook" : payment.client.email,
      });
    }
    return {
      ok: false as const,
      error: cfStatus.error || `Payment is currently ${cfStatus.orderStatus}.`,
      orderStatus: cfStatus.orderStatus,
      status: 402,
    };
  }

  const paidAmount = cfStatus.orderAmount > 0 ? cfStatus.orderAmount : expectedAmount;
  const txRef =
    cfStatus.cfPaymentId ||
    cfStatus.bankReference ||
    `CF_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const settledPaymentDate = cfStatus.paymentTime ? new Date(cfStatus.paymentTime) : new Date();
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      paymentStatus: "PAID",
      paymentLinkStatus: "PAID",
      amountPaid: paidAmount,
      remainingAmount: 0,
      paymentDate: settledPaymentDate,
      paymentMode: cfStatus.paymentMethod || "Cashfree PG",
      paymentSourceCategory: "COMPANY",
      paymentSourceName: "Cashfree",
      transactionReference: txRef,
      gatewayProvider: "CASHFREE",
      gatewayFee: cfStatus.gatewayFee ?? 0,
      failureCode: null,
      failureReason: null,
      postSuccessFailed: false,
      isCashMode: false,
      notes: `Verified via Cashfree ${cfStatus.mode} (${cfStatus.orderId})`,
    },
  });

  await recordPaymentTxLog({
    clientId: payment.clientId,
    paymentId: payment.id,
    eventType: "PAYMENT_SUCCESS",
    gateway: "CASHFREE",
    status: "PAID",
    amount: paidAmount,
    orderId: payment.gatewayOrderId || params.orderId,
    gatewayRef: txRef,
    paymentUrl: payment.paymentLinkUrl,
    actorType: params.actorType,
    actorLabel: params.actorType === "WEBHOOK" ? "Cashfree Webhook" : payment.client.email,
    meta: { mode: cfStatus.mode, gatewayFee: cfStatus.gatewayFee ?? 0 },
  });

  await scheduleInvoiceForPayment({
    clientId: payment.clientId,
    paymentId: payment.id,
    paymentDate: settledPaymentDate,
    totalAmount: paidAmount,
    paymentSource: "Company: Cashfree",
  }).catch(() => null);

  if (payment.subscriptionId) {
    await prisma.subscription.update({
      where: { id: payment.subscriptionId },
      data: {
        isDraft: false,
        approvedAt: new Date(),
      },
    });
  }

  await prisma.clientRegistration.updateMany({
    where: { clientId: payment.clientId, reviewDecision: "PENDING" },
    data: {
      reviewDecision: "APPROVED",
      reviewedAt: new Date(),
    reviewNotes: `Auto-approved upon Cashfree payment (${params.orderId}) + MITC consent.`,
    },
  });

  if (payment.client.email) {
    await notifyPaymentTransaction({
      clientId: payment.clientId,
      registrationId: payment.client.registrationId,
      fullName: payment.client.fullName,
      email: payment.client.email,
      direction: "IN",
      amount: paidAmount,
      remainingAmount: 0,
      packageName: payment.subscription?.packageName || "Advisory Plan",
      paymentStatus: "PAID",
      paymentMode: cfStatus.paymentMethod || "Cashfree PG",
      transactionReference: txRef,
      transactionDate: cfStatus.paymentTime || new Date(),
    }).catch(() => null);
  }

  // Advance client into PAN/KYC onboarding if not already active
  const shouldSendOnboarding = !payment.client.agreementSigned || !payment.client.kycCompleted;
  let onboardingUrl: string | null = null;

  const nextClientStatus = payment.client.agreementSigned && payment.client.kycCompleted
    ? payment.client.status
    : "ONBOARDING_LINK_SENT";

  await prisma.client.update({
    where: { id: payment.clientId },
    data: {
      packageConfirmedAt: payment.client.packageConfirmedAt ?? new Date(),
      status: nextClientStatus,
      blockedReason: null,
    },
  });

  if (shouldSendOnboarding) {
    await prisma.onboardingToken.updateMany({
      where: { clientId: payment.clientId, revokedAt: null },
      data: { revokedAt: new Date(), revokeReason: "Replaced after Cashfree payment" },
    });

    const { rawToken, tokenHash } = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 72 * 3600 * 1000);
    await prisma.onboardingToken.create({
      data: {
        clientId: payment.clientId,
        tokenHash,
        encryptedToken: encryptSensitive(rawToken),
        expiresAt,
      },
    });

    onboardingUrl = `${params.appUrl}/client-onboarding/${rawToken}`;

    await notifyOnboardingLink({
      clientId: payment.clientId,
      fullName: payment.client.fullName,
      email: payment.client.email,
      mobile: payment.client.mobile,
      onboardingUrl,
      expiresAtIso: expiresAt.toISOString(),
    });
  }

  await syncCrmLeadFromTouchpoint({
    fullName: payment.client.fullName,
    mobile: payment.client.mobile,
    email: payment.client.email,
    source: "CHECKOUT",
    status: "CONVERTED",
    priority: "HIGH",
    interestedPackageId: payment.subscription?.packageId ?? null,
    interestedPackageName: payment.subscription?.packageName ?? null,
    preferredDuration: payment.subscription?.durationLabel ?? null,
    expectedValue: paidAmount,
    clientId: payment.clientId,
    activitySummary: `Payment ₹${paidAmount.toLocaleString("en-IN")} completed via Cashfree (${params.orderId}).`,
  });

  await creditAffiliateCommissionForPayment({
    clientId: payment.clientId,
    paymentId: payment.id,
    grossAmount: paidAmount,
    packageName: payment.subscription?.packageName ?? null,
  }).catch(() => null);

  await recordAuditLog({
    actorType: params.actorType,
    actorId: payment.clientId,
    actorEmail: payment.client.email,
    action: "CASHFREE_PAYMENT_PAID",
    entityType: "Payment",
    entityId: payment.id,
    clientId: payment.clientId,
    details: {
      orderId: params.orderId,
      amountPaid: paidAmount,
      gatewayFee: cfStatus.gatewayFee ?? 0,
      txRef,
      mode: cfStatus.mode,
    },
  });

  const pixelEventId = `purchase_${params.orderId}`;
  await trackServerConversionEvent({
    eventName: "Purchase",
    eventId: pixelEventId,
    email: payment.client.email,
    mobile: payment.client.mobile,
    fullName: payment.client.fullName,
    valueInr: paidAmount,
    contentName: payment.subscription?.packageName || "Your Company Advisory Plan",
    sourceUrl: "/register",
  });

  return {
    ok: true as const,
    alreadyPaid: false,
    orderStatus: "PAID" as const,
    paymentId: payment.id,
    clientId: payment.clientId,
    registrationId: payment.client.registrationId,
    amountPaid: paidAmount,
    onboardingUrl,
    clientStatus: nextClientStatus,
    pixelEventId,
  };
}
