import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { createDigioSigningRequest } from "@/lib/integrations/digio-esign";
import { defaultDigioService } from "@/lib/integrations/digio-service";
import { syncLiveDigioSigningForClient } from "@/lib/integrations/digio-sync";
import { notifySigningRequest } from "@/lib/integrations/notifications";
import { recordAuditLog } from "@/lib/audit";

const agreementActionSchema = z.object({
  action: z.enum([
    "generate",
    "regenerate",
    "send_signing",
    "resend_signing",
    "authorize_ra_signature",
    "cancel_signing",
    "sync_signing_status",
  ]),
  agreementDate: z.string().trim().optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ clientId: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const { clientId } = await context.params;
    const parsed = agreementActionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid agreement action" },
        { status: 400 }
      );
    }
    const body = parsed.data;

    const client = await prisma.client.findFirst({
      where: { id: clientId, deletedAt: null },
      include: {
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

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    if (body.action === "generate" || body.action === "regenerate") {
      const result = await generateClientAgreementPdf({
        clientId,
        agreementDate: body.agreementDate ? new Date(body.agreementDate) : undefined,
        forceNewVersion: body.action === "regenerate",
        actorType: "ADMIN",
        actorId: admin.adminId,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (body.action === "authorize_ra_signature") {
      const agreement = client.agreements[0];
      if (agreement) {
        await prisma.agreement.update({
          where: { id: agreement.id },
          data: {
            raSignatureAuthorized: true,
            raSignedByAdminId: admin.adminId,
            raSignedAt: new Date(),
          },
        });
      }
      const result = await generateClientAgreementPdf({
        clientId,
        forceNewVersion: true,
        raSignatureAuthorized: true,
        actorType: "ADMIN",
        actorId: admin.adminId,
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "RA_SIGNATURE_AUTHORIZED",
        entityType: "Agreement",
        entityId: result.agreementId,
        clientId,
      });
      return NextResponse.json({ success: true, ...result });
    }

    const agreement = client.agreements[0];
    if (!agreement) {
      return NextResponse.json(
        { error: "Generate the agreement PDF before managing signing requests." },
        { status: 400 }
      );
    }

    if (body.action === "cancel_signing") {
      const activeReqs = await prisma.agreementSigningRequest.findMany({
        where: { agreementId: agreement.id, status: { in: ["CREATED", "SENT", "VIEWED"] } },
      });

      const digioCancelResponses: Array<{ docId: string; ok: boolean; status: number }> = [];
      for (const sr of activeReqs) {
        if (sr.mode === "LIVE" && sr.digioDocumentId && !sr.digioDocumentId.startsWith("SBX_")) {
          const cancelRes = await defaultDigioService.cancelDocumentSigning(sr.digioDocumentId);
          digioCancelResponses.push({
            docId: sr.digioDocumentId,
            ok: cancelRes.ok,
            status: cancelRes.status,
          });
        }
      }

      await prisma.agreementSigningRequest.updateMany({
        where: { agreementId: agreement.id, status: { in: ["CREATED", "SENT", "VIEWED"] } },
        data: { status: "CANCELLED", failureReason: body.reason || "Cancelled by Admin" },
      });
      await prisma.agreement.update({
        where: { id: agreement.id },
        data: { status: "GENERATED" },
      });
      await prisma.agreementSigningEvent.create({
        data: {
          agreementId: agreement.id,
          eventType: "SIGNING_REQUEST_CANCELLED",
          source: "ADMIN",
          status: "CANCELLED",
          detailsJson: JSON.stringify({
            reason: body.reason || "Cancelled by Admin",
            adminId: admin.adminId,
            digioCancelResponses,
          }),
        },
      });
      return NextResponse.json({ success: true, digioCancelResponses });
    }

    if (body.action === "sync_signing_status") {
      const latestReq = agreement.signingRequests[0];
      if (!latestReq?.digioDocumentId) {
        return NextResponse.json(
          { error: "No Digio document ID found on latest signing request." },
          { status: 400 }
        );
      }

      if (latestReq.mode === "SANDBOX" || latestReq.digioDocumentId.startsWith("SBX_")) {
        return NextResponse.json({
          success: true,
          mode: "SANDBOX",
          status: latestReq.status,
          message: `Sandbox signing request ${latestReq.digioDocumentId} is currently ${latestReq.status}. Complete via Sandbox URL or webhook simulator.`,
        });
      }

      const syncRes = await syncLiveDigioSigningForClient({
        clientId,
        actorType: "ADMIN",
        actorId: admin.adminId,
      });

      if (syncRes.failureReason && !syncRes.signed) {
        return NextResponse.json(
          { error: syncRes.failureReason, detail: syncRes.detail },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        digioStatus: syncRes.digioStatus || "requested",
        signed: syncRes.signed,
        activated: syncRes.activated ?? false,
        detail: syncRes.detail,
      });
    }

    if (body.action === "send_signing" || body.action === "resend_signing") {
      const latestVersion = agreement.versions[0];
      if (!latestVersion || !latestVersion.acceptancePassed) {
        return NextResponse.json(
          {
            error:
              "Agreement failed acceptance tests or is missing. Regenerate and resolve issues before sending for signing.",
          },
          { status: 400 }
        );
      }

      if (agreement.status === "SIGNED") {
        return NextResponse.json(
          { error: "Agreement is already signed. Create a controlled new version if re-signing is required." },
          { status: 409 }
        );
      }

      const idempotencyKey = `digio_${agreement.id}_v${latestVersion.versionNumber}_${crypto.randomBytes(6).toString("hex")}`;
      const digioRes = await createDigioSigningRequest({
        agreementId: agreement.id,
        agreementCode: agreement.agreementCode,
        versionNumber: latestVersion.versionNumber,
        unsignedStorageKey: latestVersion.unsignedStorageKey,
        signerName: client.fullName,
        signerEmail: client.email,
        signerMobile: client.mobile,
        idempotencyKey,
      });

      const signingReq = await prisma.agreementSigningRequest.create({
        data: {
          agreementId: agreement.id,
          versionNumber: latestVersion.versionNumber,
          provider: digioRes.provider,
          mode: digioRes.mode === "SANDBOX" ? "SANDBOX" : "LIVE",
          digioDocumentId: digioRes.digioDocumentId,
          signerName: client.fullName,
          signerEmail: client.email,
          signerMobile: client.mobile,
          signingUrl: digioRes.signingUrl,
          status: digioRes.status === "SENT" ? "SENT" : "FAILED",
          idempotencyKey,
          expiresAt: digioRes.expiresAt,
          failureReason: digioRes.failureReason ?? null,
        },
      });

      await prisma.agreementSigningEvent.create({
        data: {
          signingRequestId: signingReq.id,
          agreementId: agreement.id,
          eventType:
            digioRes.status === "SENT"
              ? body.action === "resend_signing"
                ? "SIGNING_LINK_RESENT"
                : "SIGNING_REQUEST_SENT"
              : "SIGNING_REQUEST_FAILED",
          source: "ADMIN",
          status: signingReq.status,
          detailsJson: JSON.stringify({
            provider: digioRes.provider,
            mode: digioRes.mode,
            digioDocumentId: digioRes.digioDocumentId,
            failureReason: digioRes.failureReason,
          }),
        },
      });

      if (digioRes.status !== "SENT" || !digioRes.signingUrl) {
        return NextResponse.json(
          { error: digioRes.failureReason || "Signing request failed", signingRequest: signingReq },
          { status: 502 }
        );
      }

      await prisma.agreement.update({
        where: { id: agreement.id },
        data: { status: "SENT_FOR_SIGNING", failureReason: null },
      });

      await prisma.client.update({
        where: { id: clientId },
        data: { status: "AGREEMENT_SENT_FOR_SIGNING", blockedReason: null },
      });

      await notifySigningRequest({
        clientId,
        fullName: client.fullName,
        email: client.email,
        agreementCode: agreement.agreementCode,
        signingUrl: digioRes.signingUrl,
      });

      return NextResponse.json({
        success: true,
        signingRequest: signingReq,
      });
    }

    return NextResponse.json({ error: "Unsupported agreement action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/agreements/[clientId]/actions error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Agreement action failed" },
      { status: 500 }
    );
  }
}
