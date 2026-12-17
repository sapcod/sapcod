import { prisma } from "./db";
import { hashToken } from "./crypto";
import { getPortalSession } from "./auth";
import { recordAuditLog } from "./audit";

export class PortalError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "PORTAL_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function resolveValidOnboardingToken(rawToken: string) {
  if (!rawToken || rawToken.length < 16) {
    throw new PortalError("Invalid onboarding link.", 404, "TOKEN_INVALID");
  }
  const tokenHash = hashToken(rawToken);
  const tokenRecord = await prisma.onboardingToken.findUnique({
    where: { tokenHash },
    include: {
      client: {
        include: {
          subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
          panDocuments: { orderBy: { createdAt: "desc" }, take: 1 },
          panVerificationLogs: { orderBy: { createdAt: "desc" }, take: 1 },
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
      },
    },
  });

  if (!tokenRecord || tokenRecord.client.deletedAt) {
    throw new PortalError("This onboarding link is invalid or no longer exists.", 404, "TOKEN_NOT_FOUND");
  }
  if (tokenRecord.revokedAt) {
    throw new PortalError(
      `This onboarding link has been revoked (${tokenRecord.revokeReason || "replaced"}). Please request a new link from Your Company.`,
      410,
      "TOKEN_REVOKED"
    );
  }
  if (tokenRecord.expiresAt.getTime() < Date.now()) {
    if (
      tokenRecord.client.status !== "ACTIVE" &&
      tokenRecord.client.status !== "AGREEMENT_SIGNED"
    ) {
      await prisma.client.update({
        where: { id: tokenRecord.clientId },
        data: { status: "EXPIRED", blockedReason: "Onboarding link expired." },
      });
    }
    throw new PortalError(
      "This onboarding link has expired. Please contact Your Company Admin to resend a fresh link.",
      410,
      "TOKEN_EXPIRED"
    );
  }
  if (["REJECTED", "SUSPENDED"].includes(tokenRecord.client.status)) {
    throw new PortalError(
      `Your onboarding cannot proceed (${tokenRecord.client.status}). ${tokenRecord.client.rejectedReason || ""}`.trim(),
      403,
      "CLIENT_BLOCKED"
    );
  }

  return tokenRecord;
}

export async function requireVerifiedPortalContext(rawToken: string) {
  const tokenRecord = await resolveValidOnboardingToken(rawToken);
  const session = await getPortalSession(tokenRecord.clientId);
  if (!session || session.tokenId !== tokenRecord.id) {
    throw new PortalError(
      "Please verify your registered mobile number and email address first.",
      401,
      "PORTAL_UNVERIFIED"
    );
  }
  return { tokenRecord, client: tokenRecord.client, session };
}

export function normalizeLegalName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Propagates a client's legal name change across Client, User, linked CRM Lead,
 * PlanSubscriber, and draft invoices so the Client page and all subsequent steps use it.
 */
export async function syncClientLegalNameEverywhere(params: {
  clientId: string;
  userId?: string | null;
  previousName: string;
  newName: string;
  clearBlockedMismatch?: boolean;
  actorEmail: string;
  ipAddress?: string | null;
  userAgent: string | null;
  reason: string;
}): Promise<string> {
  const cleanName = normalizeLegalName(params.newName);

  await prisma.client.update({
    where: { id: params.clientId },
    data: {
      fullName: cleanName,
      ...(params.clearBlockedMismatch ? { blockedReason: null } : {}),
    },
  });

  if (params.userId) {
    await prisma.user.updateMany({
      where: { id: params.userId },
      data: { fullName: cleanName },
    });
  }

  await prisma.crmLead.updateMany({
    where: { clientId: params.clientId },
    data: { fullName: cleanName },
  });

  await prisma.planSubscriber.updateMany({
    where: { clientId: params.clientId },
    data: { fullName: cleanName },
  });

  const draftInvoices = await prisma.clientInvoice.findMany({
    where: {
      clientId: params.clientId,
      status: { in: ["SCHEDULED", "DRAFT", "GENERATED"] },
    },
    select: { id: true, metadataJson: true },
  });
  for (const inv of draftInvoices) {
    if (!inv.metadataJson) continue;
    try {
      const meta = JSON.parse(inv.metadataJson) as Record<string, unknown>;
      if (meta && typeof meta === "object") {
        meta.clientName = cleanName;
        await prisma.clientInvoice.update({
          where: { id: inv.id },
          data: { metadataJson: JSON.stringify(meta) },
        });
      }
    } catch {
      // ignore invalid JSON metadata
    }
  }

  if (cleanName !== params.previousName) {
    await recordAuditLog({
      actorType: "CLIENT",
      actorId: params.clientId,
      actorEmail: params.actorEmail,
      action: "CLIENT_NAME_UPDATED_ON_PAN",
      entityType: "Client",
      entityId: params.clientId,
      clientId: params.clientId,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      details: {
        previousName: params.previousName,
        updatedName: cleanName,
        reason: params.reason,
      },
    });
  }

  return cleanName;
}
