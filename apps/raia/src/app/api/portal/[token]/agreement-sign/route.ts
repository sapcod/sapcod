import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { createDigioSigningRequest } from "@/lib/integrations/digio-esign";
import { defaultDigioService } from "@/lib/integrations/digio-service";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { notifySigningRequest } from "@/lib/integrations/notifications";
import { recordAuditLog } from "@/lib/audit";
import { PortalError, requireVerifiedPortalContext } from "@/lib/portal-auth";
import { resolvePublicAppUrl } from "@/lib/app-url";
import { computeFiveYearRetentionDate, extractClientIp } from "@/lib/pii-mask";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { token } = await context.params;
    const { client } = await requireVerifiedPortalContext(token);

    if (!client.panVerified || !client.kycCompleted) {
      return NextResponse.json(
        { error: "PAN verification and KYC must be completed before signing the agreement." },
        { status: 409 }
      );
    }

    const body = (await req.json()) as { consentAccepted?: boolean; regenerate?: boolean };
    if (!body.consentAccepted) {
      return NextResponse.json(
        { error: "Please read and accept the Terms & Conditions and Client Consent before proceeding to eSign." },
        { status: 400 }
      );
    }

    // Ensure generated PDF exists and passes all 12-page acceptance checks
    const genResult = await generateClientAgreementPdf({
      clientId: client.id,
      forceNewVersion: Boolean(body.regenerate),
      actorType: "CLIENT",
      actorId: client.id,
    });

    if (!genResult.acceptanceReport.passed) {
      return NextResponse.json(
        {
          error:
            "Your agreement PDF failed automated quality validation and has been flagged for Admin review. Signing is paused until resolved.",
          report: genResult.acceptanceReport,
        },
        { status: 422 }
      );
    }

    const appUrl = resolvePublicAppUrl(req);
    const callbackUrl = `${appUrl}/digio-callback?token=${encodeURIComponent(token)}&type=esign`;
    const cfg = await getEffectiveIntegrationConfigs();
    const expectedMode = cfg.digio_esign.provider === "sandbox" ? "SANDBOX" : "LIVE";
    const expectedGatewayHost =
      cfg.digio_esign.environment === "production" ? "app.digio.in" : "ext.digio.in";

    const existingReq = await prisma.agreementSigningRequest.findFirst({
      where: {
        agreementId: genResult.agreementId,
        versionNumber: genResult.versionNumber,
        status: { in: ["SENT", "VIEWED"] },
      },
      orderBy: { createdAt: "desc" },
    });

    const isExistingReusable = (() => {
      if (!existingReq?.signingUrl) return false;
      if (existingReq.mode !== expectedMode) return false;
      if (existingReq.expiresAt && existingReq.expiresAt <= new Date()) return false;
      if (expectedMode === "LIVE") {
        return (
          existingReq.signingUrl.includes(expectedGatewayHost) &&
          existingReq.signingUrl.includes("/digio-callback")
        );
      }
      return existingReq.signingUrl.startsWith(appUrl) && existingReq.signingUrl.includes("/esign-sandbox/");
    })();

    if (isExistingReusable && existingReq) {
      return NextResponse.json({
        success: true,
        signingUrl: existingReq.signingUrl,
        mode: existingReq.mode,
        digioDocumentId: existingReq.digioDocumentId,
      });
    }

    if (existingReq) {
      if (existingReq.mode === "LIVE" && existingReq.digioDocumentId) {
        await defaultDigioService.cancelDocumentSigning(existingReq.digioDocumentId).catch(() => null);
      }
      await prisma.agreementSigningRequest.update({
        where: { id: existingReq.id },
        data: { status: "CANCELLED", failureReason: "Superseded by refreshed signing URL" },
      });
    }

    const clientIp = extractClientIp(req);
    const consentTimestamp = new Date();
    const retentionUntil = computeFiveYearRetentionDate(consentTimestamp);

    const idempotencyKey = `portal_digio_${genResult.agreementId}_v${genResult.versionNumber}_${crypto.randomBytes(4).toString("hex")}`;
    const digioRes = await createDigioSigningRequest({
      agreementId: genResult.agreementId,
      agreementCode: genResult.agreementCode,
      versionNumber: genResult.versionNumber,
      unsignedStorageKey: genResult.unsignedStorageKey,
      signerName: client.fullName,
      signerEmail: client.email,
      signerMobile: client.mobile,
      idempotencyKey,
      portalToken: token,
      callbackUrl,
    });

    const signingReq = await prisma.agreementSigningRequest.create({
      data: {
        agreementId: genResult.agreementId,
        versionNumber: genResult.versionNumber,
        provider: digioRes.provider,
        mode: digioRes.mode === "SANDBOX" ? "SANDBOX" : "LIVE",
        digioDocumentId: digioRes.digioDocumentId,
        signerName: client.fullName,
        signerEmail: client.email,
        signerMobile: client.mobile,
        signingUrl: digioRes.signingUrl,
        auditTrailUrl: digioRes.auditTrailUrl ?? null,
        clientIp,
        consentTimestamp,
        retentionUntil,
        status: digioRes.status === "SENT" ? "SENT" : "FAILED",
        idempotencyKey,
        expiresAt: digioRes.expiresAt,
        failureReason: digioRes.failureReason ?? null,
      },
    });

    await prisma.agreementSigningEvent.create({
      data: {
        signingRequestId: signingReq.id,
        agreementId: genResult.agreementId,
        eventType: digioRes.status === "SENT" ? "CLIENT_ACCEPTED_CONSENT_AND_ESIGN_STARTED" : "ESIGN_INIT_FAILED",
        source: "CLIENT",
        status: signingReq.status,
        detailsJson: JSON.stringify({ mode: digioRes.mode, digioDocumentId: digioRes.digioDocumentId }),
      },
    });

    if (digioRes.status !== "SENT" || !digioRes.signingUrl) {
      return NextResponse.json(
        { error: digioRes.failureReason || "Unable to initiate eSign session." },
        { status: 502 }
      );
    }

    await prisma.agreement.update({
      where: { id: genResult.agreementId },
      data: { status: "SENT_FOR_SIGNING" },
    });

    await prisma.client.update({
      where: { id: client.id },
      data: { status: "AGREEMENT_SENT_FOR_SIGNING" },
    });

    await notifySigningRequest({
      clientId: client.id,
      fullName: client.fullName,
      email: client.email,
      agreementCode: genResult.agreementCode,
      signingUrl: digioRes.signingUrl,
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: client.email,
      action: "CLIENT_INITIATED_ESIGN",
      entityType: "AgreementSigningRequest",
      entityId: signingReq.id,
      clientId: client.id,
      ipAddress: clientIp,
      userAgent: req.headers.get("user-agent"),
      details: {
        digioDocumentId: digioRes.digioDocumentId,
        auditTrailUrl: digioRes.auditTrailUrl ?? null,
        consentTimestamp: consentTimestamp.toISOString(),
        retentionUntil: retentionUntil.toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      signingUrl: digioRes.signingUrl,
      mode: digioRes.mode,
      digioDocumentId: digioRes.digioDocumentId,
    });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/portal/[token]/agreement-sign error:", err);
    return NextResponse.json({ error: "Failed to initiate agreement signing" }, { status: 500 });
  }
}
