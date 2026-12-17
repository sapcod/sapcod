import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { encryptSensitive, generateSecureToken } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import { notifyOnboardingLink } from "@/lib/integrations/notifications";
import { resolvePublicAppUrl } from "@/lib/app-url";

const onboardingLinkSchema = z.object({
  action: z.enum(["generate", "resend", "revoke"]).default("generate"),
  expiryHours: z.coerce.number().int().min(1).max(720).optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const { id } = await context.params;
    const raw = await req.json().catch(() => ({}));
    const parsed = onboardingLinkSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid onboarding link request" },
        { status: 400 }
      );
    }
    const body = parsed.data;

    const client = await prisma.client.findFirst({
      where: { id, deletedAt: null },
      include: { subscriptions: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    if (body.action === "revoke") {
      await prisma.onboardingToken.updateMany({
        where: { clientId: id, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokeReason: body.reason || "Revoked by Admin",
        },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ONBOARDING_LINK_REVOKED",
        entityType: "OnboardingToken",
        clientId: id,
      });
      return NextResponse.json({ success: true, revoked: true });
    }

    if (client.isDraft || !client.subscriptions[0] || client.subscriptions[0].isDraft) {
      return NextResponse.json(
        {
          error:
            "Save and approve non-draft Client and Package details before generating an onboarding link.",
        },
        { status: 400 }
      );
    }

    if (client.status === "REJECTED" || client.status === "SUSPENDED") {
      return NextResponse.json(
        { error: `Cannot generate link for ${client.status} client.` },
        { status: 400 }
      );
    }

    // Revoke any previous active tokens so only the newest cryptographic token works
    const prevTokens = await prisma.onboardingToken.findMany({
      where: { clientId: id, revokedAt: null },
    });
    const priorResends = prevTokens.reduce((sum, t) => sum + t.resendCount, 0);

    if (prevTokens.length > 0) {
      await prisma.onboardingToken.updateMany({
        where: { clientId: id, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokeReason: body.action === "resend" ? "Rotated on resend" : "Replaced by new onboarding link",
        },
      });
    }

    const expiryHours = Math.min(720, Math.max(1, Number(body.expiryHours || 72)));
    const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000);
    const { rawToken, tokenHash } = generateSecureToken(32);

    const tokenRecord = await prisma.onboardingToken.create({
      data: {
        clientId: id,
        tokenHash,
        encryptedToken: encryptSensitive(rawToken),
        expiresAt,
        resendCount: body.action === "resend" ? priorResends + 1 : 0,
        lastResentAt: body.action === "resend" ? new Date() : null,
        createdByAdminId: admin.adminId,
      },
    });

    if (
      ["NEW_REGISTRATION", "PENDING_ADMIN_REVIEW", "APPROVED_BY_ADMIN"].includes(client.status)
    ) {
      await prisma.client.update({
        where: { id },
        data: { status: "ONBOARDING_LINK_SENT" },
      });
    }

    const appUrl = resolvePublicAppUrl(req);
    const onboardingUrl = `${appUrl}/client-onboarding/${rawToken}`;

    const delivery = await notifyOnboardingLink({
      clientId: id,
      fullName: client.fullName,
      email: client.email,
      mobile: client.mobile,
      onboardingUrl,
      expiresAtIso: expiresAt.toISOString(),
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: body.action === "resend" ? "ONBOARDING_LINK_RESENT" : "ONBOARDING_LINK_GENERATED",
      entityType: "OnboardingToken",
      entityId: tokenRecord.id,
      clientId: id,
      details: {
        expiresAt: expiresAt.toISOString(),
        emailStatus: delivery.emailRes.status,
        smsStatus: delivery.smsRes.status,
        whatsappStatus: delivery.waRes.status,
      },
    });

    return NextResponse.json({
      success: true,
      tokenId: tokenRecord.id,
      onboardingUrl, // Returned once to Admin for manual copy if SMS/WhatsApp not configured
      expiresAt: expiresAt.toISOString(),
      delivery: {
        email: delivery.emailRes.status,
        sms: delivery.smsRes.status,
        whatsapp: delivery.waRes.status,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/clients/[id]/onboarding-link error:", err);
    return NextResponse.json({ error: "Failed to generate onboarding link" }, { status: 500 });
  }
}
