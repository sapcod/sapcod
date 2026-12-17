import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { decryptSensitive } from "@/lib/crypto";
import { checkExistingKycCvlKra } from "@/lib/integrations/cvl-kra";
import { NEW_KYC_STEPS, startNewKycSession } from "@/lib/integrations/new-kyc";
import { syncLiveDigioKycForClient } from "@/lib/integrations/digio-sync";
import { defaultDigioService, type KraAgencyChoice } from "@/lib/integrations/digio-service";
import { getKycWorkflowRules, recordKraDocumentArtifact } from "@/lib/integrations/kyc-helpers";
import { savePrivateFile } from "@/lib/storage";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { notifyKycUpdate } from "@/lib/integrations/notifications";
import { recordAuditLog } from "@/lib/audit";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { PortalError, requireVerifiedPortalContext } from "@/lib/portal-auth";
import { resolvePublicAppUrl } from "@/lib/app-url";

async function finalizeSandboxKyc(params: {
  kycRecordId: string;
  kycReference: string | null;
  clientId: string;
  fullName: string;
  email: string;
  address?: string | null;
}) {
  await prisma.kycRecord.update({
    where: { id: params.kycRecordId },
    data: {
      newKycStatus: "COMPLETED",
      currentStep: "KYC_STATUS_CONFIRMATION",
      completedStepsJson: JSON.stringify([...NEW_KYC_STEPS]),
      completedAt: new Date(),
    },
  });

  await prisma.kycProviderLog.create({
    data: {
      kycRecordId: params.kycRecordId,
      clientId: params.clientId,
      provider: "SANDBOX_DIGILOCKER",
      mode: "SANDBOX",
      action: "NEW_KYC_SANDBOX_COMPLETED",
      providerRef: params.kycReference,
      idempotencyKey: `sbx_kyc_done_${params.kycRecordId}_${Date.now()}`,
      status: "COMPLETED",
    },
  });

  await prisma.client.update({
    where: { id: params.clientId },
    data: {
      kycCompleted: true,
      kycCompletedAt: new Date(),
      status: "KYC_COMPLETED",
      blockedReason: null,
      ...(params.address && params.address.trim() ? { address: params.address.trim().slice(0, 400) } : {}),
    },
  });

  await recordAuditLog({
    actorType: "CLIENT",
    actorId: params.clientId,
    action: "NEW_KYC_SANDBOX_COMPLETED",
    entityType: "KycRecord",
    entityId: params.kycRecordId,
    clientId: params.clientId,
  });

  await notifyKycUpdate({
    clientId: params.clientId,
    fullName: params.fullName,
    email: params.email,
    kycStatusLabel: "New KYC Completed (TEST MODE)",
    details: "Your sandbox KYC workflow finished. Generating your 12-page Agreement PDF.",
  });

  const agreement = await generateClientAgreementPdf({
    clientId: params.clientId,
    actorType: "SYSTEM",
  });

  return NextResponse.json({
    success: true,
    kycCompleted: true,
    agreementCode: agreement.agreementCode,
    acceptancePassed: agreement.acceptanceReport.passed,
  });
}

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

    const body = (await req.json()) as {
      action:
        | "retry_kra"
        | "start_new_kyc"
        | "sync_digio_kyc"
        | "regenerate_digio_token"
        | "cancel_esign"
        | "advance_sandbox_step"
        | "submit_sandbox_e2e_kyc"
        | "complete_sandbox_kyc"
        | "save_kyc_address";
      step?: string;
      address?: string;
      kraAgency?: KraAgencyChoice;
      aadhaarLast4?: string;
      selfieDataUrl?: string;
      geoLat?: number;
      geoLng?: number;
      geoAccuracy?: number;
    };

    if (body.action === "save_kyc_address") {
      const cleanAddr = (body.address || "").trim().slice(0, 400);
      if (cleanAddr.length < 5) {
        return NextResponse.json(
          { error: "Please enter a valid billing / KYC address." },
          { status: 400 }
        );
      }
      await prisma.client.update({
        where: { id: client.id },
        data: { address: cleanAddr },
      });
      return NextResponse.json({ success: true, address: cleanAddr });
    }

    const kycRecord = await prisma.kycRecord.findFirst({
      where: { clientId: client.id },
      orderBy: { createdAt: "desc" },
    });
    if (!kycRecord) {
      return NextResponse.json({ error: "KYC record not found" }, { status: 404 });
    }

    if (body.action === "retry_kra") {
      if (!client.panEncrypted || !client.dobEncrypted) {
        return NextResponse.json({ error: "PAN & DOB missing" }, { status: 400 });
      }
      const workflowRules = await getKycWorkflowRules();
      const panNumber = decryptSensitive(client.panEncrypted);
      const dob = decryptSensitive(client.dobEncrypted);
      const kraIdemKey = `kra_retry_${client.id}_${Date.now()}`;
      const kraRes = await checkExistingKycCvlKra({
        panNumber,
        dob,
        idempotencyKey: kraIdemKey,
        kraAgency: body.kraAgency || workflowRules.defaultKraAgency,
        fullName: client.fullName,
        mobile: client.mobile,
      });

      await prisma.kycProviderLog.create({
        data: {
          kycRecordId: kycRecord.id,
          clientId: client.id,
          provider: kraRes.provider,
          mode: kraRes.mode,
          action: "CVL_KRA_RETRY",
          providerRef: kraRes.kraReference,
          idempotencyKey: kraIdemKey,
          status: kraRes.outcome,
          rawStatusCode: kraRes.kraStatusCode,
          failureReason: kraRes.failureReason ?? null,
          payloadMetaJson: JSON.stringify(kraRes.meta),
        },
      });

      const kraDoc = await recordKraDocumentArtifact({
        kycRecordId: kycRecord.id,
        clientId: client.id,
        kraRes,
        idempotencyKey: kraIdemKey,
      });

      if (kraRes.outcome === "KYC_EXISTING_FOUND" && kraRes.isAcceptable) {
        const mustRunE2E = workflowRules.alwaysRequireEndToEndKyc;
        await prisma.kycRecord.update({
          where: { id: kycRecord.id },
          data: {
            kraProvider: kraRes.kraAgency
              ? `${kraRes.provider}:${kraRes.kraAgency}`
              : kraRes.provider,
            kraStatus: kraRes.kraStatusCode,
            kraReference: kraRes.kraReference,
            kraCheckedAt: new Date(),
            isExistingKycAcceptable: true,
            newKycRequired: mustRunE2E,
            newKycStatus: mustRunE2E ? "IN_PROGRESS" : "NOT_STARTED",
            failureReason: null,
            ...(mustRunE2E ? {} : { completedAt: new Date() }),
          },
        });
        if (!mustRunE2E) {
          const kraAddrRaw =
            (kraRes.meta?.corAddress as string | undefined) ||
            (kraRes.meta?.permAddress as string | undefined) ||
            (kraRes.meta?.address as string | undefined) ||
            null;
          await prisma.client.update({
            where: { id: client.id },
            data: {
              kycCompleted: true,
              kycCompletedAt: new Date(),
              status: "KYC_COMPLETED",
              blockedReason: null,
              ...(kraAddrRaw && kraAddrRaw.trim() ? { address: kraAddrRaw.trim().slice(0, 400) } : {}),
            },
          });
          const ag = await generateClientAgreementPdf({ clientId: client.id, actorType: "SYSTEM" });
          return NextResponse.json({
            success: true,
            kycCompleted: true,
            kraAgency: kraRes.kraAgency || "CVL",
            kraDocumentDownloadUrl: kraDoc.downloadUrl,
            agreementCode: ag.agreementCode,
          });
        }
        return NextResponse.json({
          success: true,
          kycCompleted: false,
          kraAgency: kraRes.kraAgency || "CVL",
          kraStatus: kraRes.kraStatusCode,
          kraDocumentDownloadUrl: kraDoc.downloadUrl,
          message: "KRA Document fetched & downloaded! Complete End-to-End KYC (Aadhaar + PAN + Selfie w/ Geo) below.",
        });
      }

      return NextResponse.json({
        success: true,
        kycCompleted: false,
        kraAgency: kraRes.kraAgency || null,
        kraStatus: kraRes.kraStatusCode,
        message: kraRes.failureReason || "KRA check did not return an acceptable existing KYC.",
      });
    }

    if (body.action === "start_new_kyc") {
      const newKycIdem = `newkyc_${client.id}_${crypto.randomBytes(5).toString("hex")}`;
      const appUrl = resolvePublicAppUrl(req);
      const session = await startNewKycSession({
        clientId: client.id,
        fullName: client.fullName,
        email: client.email,
        mobile: client.mobile,
        idempotencyKey: newKycIdem,
        callbackUrl: `${appUrl}/digio-callback?token=${encodeURIComponent(token)}&type=kyc`,
      });

      const method =
        session.status === "PENDING_MANUAL_VERIFICATION"
          ? "MANUAL_REVIEW"
          : session.provider.startsWith("DIGIO")
            ? "DIGIO_KYC"
            : "DIGILOCKER";

      await prisma.kycRecord.update({
        where: { id: kycRecord.id },
        data: {
          newKycRequired: true,
          newKycMethod: method,
          newKycStatus: session.status,
          newKycReference: session.providerRef,
          digioRequestId: session.provider.startsWith("DIGIO")
            ? session.providerRef
            : kycRecord.digioRequestId,
          currentStep: NEW_KYC_STEPS[1],
          completedStepsJson: kycRecord.completedStepsJson || JSON.stringify(["PAN_VERIFICATION"]),
          failureReason:
            session.status === "PENDING_MANUAL_VERIFICATION" ? session.message : null,
        },
      });

      await prisma.kycProviderLog.create({
        data: {
          kycRecordId: kycRecord.id,
          clientId: client.id,
          provider: session.provider,
          mode: session.mode === "SANDBOX" ? "SANDBOX" : "LIVE",
          action: "NEW_KYC_INITIATED",
          providerRef: session.providerRef,
          idempotencyKey: newKycIdem,
          status: session.status,
          payloadMetaJson: JSON.stringify({
            message: session.message,
            authorizationUrl: session.authorizationUrl ?? null,
          }),
        },
      });

      await prisma.client.update({
        where: { id: client.id },
        data: {
          status:
            session.status === "PENDING_MANUAL_VERIFICATION"
              ? "KYC_PENDING"
              : "NEW_KYC_IN_PROGRESS",
          blockedReason:
            session.status === "PENDING_MANUAL_VERIFICATION" ? session.message : null,
        },
      });

      if (session.mode === "LIVE" && !session.authorizationUrl) {
        return NextResponse.json(
          {
            error:
              session.message ||
              "Unable to create Digio DigiLocker KYC link. Check Digio KYC Template Name in Admin -> Integrations.",
            newKycStatus: session.status,
          },
          { status: 422 }
        );
      }

      return NextResponse.json({
        success: true,
        newKycMethod: method,
        newKycStatus: session.status,
        digioRequestId: session.providerRef,
        authorizationUrl: session.authorizationUrl,
        message: session.message,
      });
    }

    if (body.action === "sync_digio_kyc") {
      const syncRes = await syncLiveDigioKycForClient({
        clientId: client.id,
        actorType: "CLIENT",
        actorId: client.id,
      });
      return NextResponse.json({
        success: true,
        ...syncRes,
        message: syncRes.kycCompleted
          ? "Digio KYC verified and 12-page Agreement generated!"
          : `Digio KYC status: ${syncRes.digioStatus || "IN_PROGRESS"}`,
      });
    }

    if (body.action === "regenerate_digio_token") {
      const kid = kycRecord.digioRequestId || kycRecord.newKycReference;
      if (!kid || kid.startsWith("KID_SBX_") || kid.startsWith("SBX-")) {
        return NextResponse.json(
          { error: "No active Live Digio KYC session found to refresh." },
          { status: 400 }
        );
      }
      const creds = await defaultDigioService.getCredentials();
      const tokRes = await defaultDigioService.regenerateDigioToken(kid, true);
      if (!tokRes.ok || !tokRes.data?.id) {
        return NextResponse.json(
          { error: "Failed to regenerate Digio KYC session token." },
          { status: 502 }
        );
      }
      const gatewayHost =
        creds.environment === "production" ? "https://app.digio.in" : "https://ext.digio.in";
      const appUrl = resolvePublicAppUrl(req);
      const callbackUrl = `${appUrl}/digio-callback?token=${encodeURIComponent(token)}&type=kyc`;
      const customerIdentifier = (client.mobile || client.email).trim();
      const refId = kycRecord.newKycReference || kid;
      const authorizationUrl = `${gatewayHost}/#/gateway/login/${encodeURIComponent(kid)}/${encodeURIComponent(refId)}/${encodeURIComponent(customerIdentifier)}?redirect_url=${encodeURIComponent(callbackUrl)}&token_id=${encodeURIComponent(tokRes.data.id)}`;
      return NextResponse.json({
        success: true,
        authorizationUrl,
        message: "Digio KYC session token refreshed.",
      });
    }

    if (body.action === "cancel_esign") {
      const latestAgreement = await prisma.agreement.findFirst({
        where: { clientId: client.id },
        orderBy: { createdAt: "desc" },
        include: {
          signingRequests: {
            where: { status: { in: ["SENT", "VIEWED"] } },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });
      const pendingReq = latestAgreement?.signingRequests[0];
      if (!latestAgreement || !pendingReq) {
        return NextResponse.json(
          { error: "No pending eSign session found to cancel." },
          { status: 404 }
        );
      }
      if (pendingReq.mode === "LIVE" && pendingReq.digioDocumentId) {
        await defaultDigioService.cancelDocumentSigning(pendingReq.digioDocumentId);
      }
      await prisma.agreementSigningRequest.update({
        where: { id: pendingReq.id },
        data: { status: "CANCELLED", failureReason: "Cancelled by user to re-initiate signing." },
      });
      await prisma.agreement.update({
        where: { id: latestAgreement.id },
        data: { status: "GENERATED" },
      });
      await prisma.agreementSigningEvent.create({
        data: {
          signingRequestId: pendingReq.id,
          agreementId: latestAgreement.id,
          eventType: "ESIGN_CANCELLED",
          source: "CLIENT",
          status: "CANCELLED",
          detailsJson: JSON.stringify({ digioDocumentId: pendingReq.digioDocumentId }),
        },
      });
      return NextResponse.json({
        success: true,
        message: "Previous eSign request cancelled. You can now start a fresh Aadhaar OTP eSign session.",
      });
    }

    // Never allow fake New KYC completion if NEW_KYC_PROVIDER is NOT CONFIGURED
    const cfg = await getEffectiveIntegrationConfigs();
    const newKycProvider = cfg.new_kyc.provider;
    if (newKycProvider !== "sandbox") {
      return NextResponse.json(
        {
          error:
            "Interactive sandbox New KYC steps are disabled when NEW_KYC_PROVIDER is not in sandbox mode. Complete verification via the authorized KYC provider callback or Admin manual review.",
        },
        { status: 403 }
      );
    }

    const completed: string[] = kycRecord.completedStepsJson
      ? JSON.parse(kycRecord.completedStepsJson)
      : ["PAN_VERIFICATION"];

    if (body.action === "advance_sandbox_step" && body.step) {
      if (!completed.includes(body.step)) completed.push(body.step);
      const nextIndex = Math.min(NEW_KYC_STEPS.length - 1, completed.length);
      await prisma.kycRecord.update({
        where: { id: kycRecord.id },
        data: {
          currentStep: NEW_KYC_STEPS[nextIndex],
          completedStepsJson: JSON.stringify(completed),
        },
      });
      return NextResponse.json({ success: true, completedSteps: completed });
    }

    if (body.action === "submit_sandbox_e2e_kyc") {
      const geoLat = typeof body.geoLat === "number" ? body.geoLat : 19.076;
      const geoLng = typeof body.geoLng === "number" ? body.geoLng : 72.8777;
      const aadhaarLast4 = (body.aadhaarLast4 || "1234").replace(/\D/g, "").slice(-4) || "1234";

      let selfieBuffer: Buffer;
      let selfieExt = "png";
      let selfieMime = "image/png";
      const rawDataUrl = typeof body.selfieDataUrl === "string" ? body.selfieDataUrl : "";
      const b64Match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(rawDataUrl);
      if (b64Match) {
        selfieMime = b64Match[1].toLowerCase();
        selfieExt = selfieMime.includes("jpeg") || selfieMime.includes("jpg") ? "jpg" : selfieMime.includes("webp") ? "webp" : "png";
        selfieBuffer = Buffer.from(b64Match[2], "base64");
        if (selfieBuffer.byteLength > 5 * 1024 * 1024) {
          return NextResponse.json({ error: "Selfie image exceeds 5 MB limit." }, { status: 400 });
        }
      } else {
        // Minimal valid 1x1 PNG placeholder when camera isn't attached during automated/localhost test
        selfieBuffer = Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
          "base64"
        );
      }

      const selfieName = `SELFIE_GEO_${client.registrationId}.${selfieExt}`;
      const savedSelfie = savePrivateFile("kyc", selfieName, selfieBuffer);

      await prisma.kycProviderLog.create({
        data: {
          kycRecordId: kycRecord.id,
          clientId: client.id,
          provider: "SANDBOX_DIGIO_E2E",
          mode: "SANDBOX",
          action: "SANDBOX_SELFIE_GEO_CAPTURED",
          providerRef: kycRecord.newKycReference,
          idempotencyKey: `sbx_e2e_${kycRecord.id}_${Date.now()}`,
          status: "COMPLETED",
          rawStatusCode: "SELFIE_GEO_AADHAAR_VERIFIED",
          payloadMetaJson: JSON.stringify({
            actionType: "SELFIE_WITH_GEO",
            storageKey: savedSelfie.storageKey,
            fileName: selfieName,
            mimeType: selfieMime,
            sha256: savedSelfie.sha256,
            aadhaarLast4,
            geo: {
              latitude: geoLat,
              longitude: geoLng,
              accuracyMeters: body.geoAccuracy ?? null,
              capturedAt: new Date().toISOString(),
            },
          }),
        },
      });

      return finalizeSandboxKyc({
        kycRecordId: kycRecord.id,
        kycReference: kycRecord.newKycReference,
        clientId: client.id,
        fullName: client.fullName,
        email: client.email,
        address: body.address || null,
      });
    }

    if (body.action === "complete_sandbox_kyc") {
      return finalizeSandboxKyc({
        kycRecordId: kycRecord.id,
        kycReference: kycRecord.newKycReference,
        clientId: client.id,
        fullName: client.fullName,
        email: client.email,
        address: body.address || null,
      });
    }

    return NextResponse.json({ error: "Invalid KYC action" }, { status: 400 });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/portal/[token]/kyc-step error:", err);
    return NextResponse.json({ error: "KYC step update failed" }, { status: 500 });
  }
}
