import { prisma } from "./db";
import { recordAuditLog } from "./audit";
import { sendServiceLifecycleEmail } from "./trial-and-lifecycle";

export const CLIENT_STATUSES = [
  "NEW_REGISTRATION",
  "PENDING_ADMIN_REVIEW",
  "APPROVED_BY_ADMIN",
  "ONBOARDING_LINK_SENT",
  "CUSTOMER_VERIFIED",
  "PACKAGE_CONFIRMED",
  "PAN_PENDING",
  "PAN_VERIFICATION_PENDING",
  "PAN_VERIFIED",
  "KYC_PENDING",
  "KYC_EXISTING_FOUND",
  "NEW_KYC_IN_PROGRESS",
  "KYC_COMPLETED",
  "AGREEMENT_GENERATION_PENDING",
  "AGREEMENT_GENERATED",
  "AGREEMENT_SENT_FOR_SIGNING",
  "AGREEMENT_SIGNED",
  "ACTIVATION_PENDING",
  "ACTIVE",
  "REJECTED",
  "FAILED",
  "EXPIRED",
  "SUSPENDED",
] as const;

export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export interface ActivationRules {
  requirePaymentPaid: boolean;
  requirePanVerified: boolean;
  requireKycCompleted: boolean;
  requireAgreementSigned: boolean;
  allowSandboxForActivation: boolean;
}

export const DEFAULT_ACTIVATION_RULES: ActivationRules = {
  requirePaymentPaid: true,
  requirePanVerified: true,
  requireKycCompleted: true,
  requireAgreementSigned: true,
  allowSandboxForActivation: false,
};

export async function getActivationRules(): Promise<ActivationRules> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: "activation_rules" },
  });
  if (!row) return DEFAULT_ACTIVATION_RULES;
  try {
    return { ...DEFAULT_ACTIVATION_RULES, ...JSON.parse(row.valueJson) };
  } catch {
    return DEFAULT_ACTIVATION_RULES;
  }
}

export interface ActivationReadiness {
  ready: boolean;
  reasons: string[];
  checks: {
    adminApproved: boolean;
    paymentSatisfied: boolean;
    panVerified: boolean;
    kycCompleted: boolean;
    agreementSigned: boolean;
    sandboxBlocked: boolean;
  };
}

/**
 * Evaluates all mandatory business & compliance gates before CLIENT STATUS = ACTIVE.
 * Prevents premature activation or sandbox-only completion in production mode.
 */
export async function evaluateActivationReadiness(
  clientId: string
): Promise<ActivationReadiness> {
  const rules = await getActivationRules();
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      panVerificationLogs: { orderBy: { createdAt: "desc" }, take: 1 },
      kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
      agreements: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          signingRequests: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
    },
  });

  if (!client) {
    return {
      ready: false,
      reasons: ["Client record not found."],
      checks: {
        adminApproved: false,
        paymentSatisfied: false,
        panVerified: false,
        kycCompleted: false,
        agreementSigned: false,
        sandboxBlocked: false,
      },
    };
  }

  const reasons: string[] = [];
  const latestSub = client.subscriptions[0];
  const latestPayment = client.payments[0];
  const latestPanLog = client.panVerificationLogs[0];
  const latestKyc = client.kycRecords[0];
  const latestAgreement = client.agreements[0];
  const latestSigningReq = latestAgreement?.signingRequests[0];

  const adminApproved =
    !client.isDraft &&
    client.status !== "NEW_REGISTRATION" &&
    client.status !== "PENDING_ADMIN_REVIEW" &&
    client.status !== "REJECTED" &&
    client.status !== "SUSPENDED" &&
    !!latestSub &&
    !latestSub.isDraft;

  if (!adminApproved) {
    reasons.push("Admin review and approved non-draft package schedule are required.");
  }

  const paymentSatisfied =
    !rules.requirePaymentPaid || latestPayment?.paymentStatus === "PAID";
  if (!paymentSatisfied) {
    reasons.push(
      `Payment status is ${latestPayment?.paymentStatus ?? "PENDING"}; PAID is required.`
    );
  }

  const panVerified = !rules.requirePanVerified || client.panVerified;
  if (!panVerified) {
    reasons.push("Authorized PAN verification has not been completed.");
  }

  const kycCompleted =
    !rules.requireKycCompleted ||
    (client.kycCompleted &&
      Boolean(latestKyc?.kraCheckedAt) &&
      (latestKyc?.isExistingKycAcceptable || latestKyc?.newKycStatus === "COMPLETED"));
  if (!kycCompleted) {
    reasons.push("Compulsory CVL KRA check / KYC process is not completed.");
  }

  const agreementSigned =
    !rules.requireAgreementSigned ||
    (client.agreementSigned && latestAgreement?.status === "SIGNED");
  if (!agreementSigned) {
    reasons.push("Customer eSign on the 12-page agreement is not completed.");
  }

  // Never allow sandbox/test-mode provider results to activate a production client unless explicitly enabled
  let sandboxBlocked = false;
  if (!rules.allowSandboxForActivation) {
    const usedSandbox =
      latestPanLog?.mode === "SANDBOX" ||
      latestSigningReq?.mode === "SANDBOX" ||
      latestKyc?.kraProvider === "SANDBOX";
    if (usedSandbox) {
      sandboxBlocked = true;
      reasons.push(
        "Verification or eSign was completed in TEST/SANDBOX mode. Configure live provider credentials or enable sandbox activation in System Settings."
      );
    }
  }

  return {
    ready: reasons.length === 0,
    reasons,
    checks: {
      adminApproved,
      paymentSatisfied,
      panVerified,
      kycCompleted,
      agreementSigned,
      sandboxBlocked,
    },
  };
}

/**
 * Attempts to transition a client to ACTIVE if and only if all activation checks pass.
 * Otherwise sets status to ACTIVATION_PENDING with clear blockedReason.
 */
export async function tryActivateClient(
  clientId: string,
  actor: { actorType: "ADMIN" | "SYSTEM" | "WEBHOOK"; actorId?: string }
): Promise<{ activated: boolean; readiness: ActivationReadiness }> {
  const readiness = await evaluateActivationReadiness(clientId);

  if (readiness.ready) {
    await prisma.client.update({
      where: { id: clientId },
      data: {
        status: "ACTIVE",
        blockedReason: null,
        activatedAt: new Date(),
      },
    });
    await recordAuditLog({
      actorType: actor.actorType,
      actorId: actor.actorId,
      action: "CLIENT_ACTIVATED",
      entityType: "Client",
      entityId: clientId,
      clientId,
      details: { readiness },
    });
    const latestSub = await prisma.subscription.findFirst({
      where: { clientId },
      orderBy: { createdAt: "desc" },
      select: { serviceActiveEmailSentAt: true },
    });
    if (!latestSub?.serviceActiveEmailSentAt) {
      await sendServiceLifecycleEmail({ clientId, event: "ACTIVATED" }).catch(() => null);
    }
    return { activated: true, readiness };
  }

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: { status: true },
  });

  if (client && client.status === "AGREEMENT_SIGNED") {
    await prisma.client.update({
      where: { id: clientId },
      data: {
        status: "ACTIVATION_PENDING",
        blockedReason: readiness.reasons.join(" | "),
      },
    });
  }

  return { activated: false, readiness };
}
