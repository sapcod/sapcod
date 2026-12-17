import { prisma } from "@/lib/db";
import {
  fetchOrBuildSignedPdf,
  verifyDigioWebhookSignatureAsync,
} from "@/lib/integrations/digio-esign";
import { defaultDigioService } from "@/lib/integrations/digio-service";
import {
  archiveDigioKycMediaArtifacts,
  hasAadhaarDigiLockerSuccess,
} from "@/lib/integrations/digio-sync";
import { notifyAgreementCompleted, notifyKycUpdate } from "@/lib/integrations/notifications";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { tryActivateClient } from "@/lib/workflow";
import { recordAuditLog } from "@/lib/audit";
import { signFileToken } from "@/lib/crypto";
import { resolvePublicAppUrl } from "@/lib/app-url";
import {
  computeFiveYearRetentionDate,
  logDigioAudit,
  maskSensitivePayload,
} from "@/lib/pii-mask";

interface DigioWebhookBody {
  event?: string;
  event_id?: string;
  document_id?: string;
  kyc_request_id?: string;
  id?: string;
  reference_id?: string;
  status?: string;
  audit_trail_url?: string;
  failure_reason?: string;
  mode?: "LIVE" | "SANDBOX";
}

/**
 * Shared processor for Digio Webhooks (supports BOTH Digio DigiSign eSign AND Digio DigiKYC events).
 * Always verifies HMAC-SHA256 signature, prevents replay via WebhookEvent idempotencyKey,
 * masks PII in logs, and persists 5-year SEBI retention audit trail fields.
 */
export async function processDigioWebhookPayload(params: {
  rawBody: string;
  signatureHeader: string | null;
  clientIp?: string | null;
}) {
  let payload: DigioWebhookBody;

  try {
    payload = JSON.parse(params.rawBody);
  } catch {
    logDigioAudit("warn", "DIGIO_WEBHOOK_INVALID_JSON", { clientIp: params.clientIp });
    return { status: 400, body: { error: "Invalid JSON payload" } };
  }

  const maskedPayloadJson = JSON.stringify(maskSensitivePayload(payload));
  const eventName = (payload.event || "").toLowerCase();
  const isKycEvent =
    !payload.document_id &&
    Boolean(payload.kyc_request_id || payload.id || payload.reference_id || eventName.includes("kyc"));

  // Branch 1: Async Digio DigiKYC / DigiLocker Completion Events
  if (isKycEvent) {
    const kycRef = payload.kyc_request_id || payload.id || payload.reference_id;
    if (!kycRef) {
      return { status: 400, body: { error: "Missing kyc_request_id or document_id" } };
    }

    const kycRecord = await prisma.kycRecord.findFirst({
      where: {
        OR: [{ digioRequestId: kycRef }, { newKycReference: kycRef }],
      },
      include: { client: true },
      orderBy: { createdAt: "desc" },
    });

    if (!kycRecord) {
      return { status: 404, body: { error: "Digio KYC record not found" } };
    }

    const reqMode: "LIVE" | "SANDBOX" = kycRef.startsWith("KID_SBX_") ? "SANDBOX" : "LIVE";
    const sigValid = await verifyDigioWebhookSignatureAsync(
      params.rawBody,
      params.signatureHeader,
      reqMode
    );

    const eventId = payload.event_id || `kyc_${kycRef}_${payload.status || "event"}`;
    const idempotencyKey = `digio:${eventId}`;

    const existingWebhook = await prisma.webhookEvent.findUnique({ where: { idempotencyKey } });
    if (existingWebhook) {
      await prisma.webhookEvent.update({
        where: { id: existingWebhook.id },
        data: { status: "DUPLICATE" },
      });
      return { status: 200, body: { ok: true, duplicate: true } };
    }

    const webhookRow = await prisma.webhookEvent.create({
      data: {
        provider: "DIGIO_KYC",
        eventId,
        idempotencyKey,
        signatureValid: sigValid,
        payloadJson: maskedPayloadJson,
        status: sigValid ? "RECEIVED" : "REJECTED",
        errorMessage: sigValid ? null : "Invalid Digio KYC webhook HMAC signature",
      },
    });

    if (!sigValid) {
      logDigioAudit("warn", "DIGIO_KYC_WEBHOOK_INVALID_SIG", {
        kycRef,
        clientIp: params.clientIp,
      });
      return { status: 401, body: { error: "Invalid webhook signature" } };
    }

    const statusUpper = (payload.status || "").toUpperCase();
    let ok = ["APPROVED", "COMPLETED", "VERIFIED", "SUCCESS"].includes(statusUpper);
    const now = new Date();
    const retentionUntil = computeFiveYearRetentionDate(now);

    let kycDetailSummary: Record<string, unknown> | null = null;
    if (reqMode === "LIVE") {
      try {
        const detailRes = await defaultDigioService.getDigiKycDetails(kycRef);
        if (detailRes.ok && detailRes.data) {
          const detailRaw = detailRes.data as Record<string, unknown>;
          kycDetailSummary = maskSensitivePayload(detailRaw) as Record<string, unknown>;
          if (!ok && statusUpper === "APPROVAL_PENDING" && hasAadhaarDigiLockerSuccess(detailRaw)) {
            await defaultDigioService.manageDigiKycApproval(kycRef, "approved").catch(() => null);
            ok = true;
          }
          if (ok) {
            await archiveDigioKycMediaArtifacts({
              kycRecordId: kycRecord.id,
              clientId: kycRecord.clientId,
              digioRequestId: kycRef,
              detailData: detailRaw,
              mode: "LIVE",
            });
          }
        }
      } catch (err) {
        logDigioAudit("warn", "DIGIO_KYC_DETAIL_SYNC_FAILED", {
          kycRef,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    }

    await prisma.kycRecord.update({
      where: { id: kycRecord.id },
      data: {
        newKycStatus: ok ? "COMPLETED" : "FAILED",
        digioRequestId: kycRecord.digioRequestId ?? kycRef,
        auditTrailUrl: payload.audit_trail_url || kycRecord.auditTrailUrl,
        clientIp: params.clientIp || kycRecord.clientIp,
        retentionUntil,
        failureReason: ok ? null : payload.failure_reason || `Digio KYC reported ${statusUpper || "FAILED"}`,
        completedAt: ok ? now : null,
      },
    });

    await prisma.kycProviderLog.create({
      data: {
        kycRecordId: kycRecord.id,
        clientId: kycRecord.clientId,
        provider: "DIGIO_KYC",
        mode: reqMode,
        action: "DIGIO_KYC_WEBHOOK",
        providerRef: kycRef,
        idempotencyKey,
        status: ok ? "COMPLETED" : "FAILED",
        rawStatusCode: statusUpper || "UNKNOWN",
        failureReason: ok ? null : payload.failure_reason || null,
        payloadMetaJson: kycDetailSummary
          ? JSON.stringify({ webhook: JSON.parse(maskedPayloadJson), detail: kycDetailSummary })
          : maskedPayloadJson,
      },
    });

    if (ok) {
      await prisma.client.update({
        where: { id: kycRecord.clientId },
        data: {
          kycCompleted: true,
          kycCompletedAt: now,
          status: "KYC_COMPLETED",
          blockedReason: null,
        },
      });
      await generateClientAgreementPdf({ clientId: kycRecord.clientId, actorType: "SYSTEM" });
      await notifyKycUpdate({
        clientId: kycRecord.clientId,
        fullName: kycRecord.client.fullName,
        email: kycRecord.client.email,
        kycStatusLabel: "Digio DigiLocker KYC Completed",
        details: `Digio KYC Request ${kycRef} verified. Your 12-page MITC Agreement is now ready for Aadhaar eSign.`,
      });
    } else {
      await prisma.client.update({
        where: { id: kycRecord.clientId },
        data: {
          status: "FAILED",
          blockedReason: payload.failure_reason || "Digio KYC verification failed",
        },
      });
    }

    await prisma.webhookEvent.update({
      where: { id: webhookRow.id },
      data: { status: "PROCESSED", processedAt: now },
    });

    await recordAuditLog({
      actorType: "WEBHOOK",
      action: ok ? "DIGIO_KYC_WEBHOOK_COMPLETED" : "DIGIO_KYC_WEBHOOK_FAILED",
      entityType: "KycRecord",
      entityId: kycRecord.id,
      clientId: kycRecord.clientId,
      ipAddress: params.clientIp ?? null,
      details: { kycRef, status: statusUpper, retentionUntil: retentionUntil.toISOString() },
    });

    return { status: 200, body: { ok: true, kycCompleted: ok, digioRequestId: kycRef } };
  }

  // Branch 2: Async Digio DigiSign eSign Events
  const documentId = payload.document_id;
  if (!documentId) {
    return { status: 400, body: { error: "Missing document_id" } };
  }

  const signingReq = await prisma.agreementSigningRequest.findUnique({
    where: { digioDocumentId: documentId },
    include: {
      agreement: {
        include: {
          client: {
            include: {
              subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
              payments: { orderBy: { createdAt: "desc" }, take: 1 },
              kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
            },
          },
          versions: { orderBy: { versionNumber: "desc" }, take: 1 },
        },
      },
    },
  });

  if (!signingReq) {
    return { status: 404, body: { error: "Signing request not found" } };
  }

  const reqMode = signingReq.mode === "SANDBOX" ? "SANDBOX" : "LIVE";
  const sigValid = await verifyDigioWebhookSignatureAsync(
    params.rawBody,
    params.signatureHeader,
    reqMode
  );

  const eventId = payload.event_id || `${documentId}_${payload.status || "event"}`;
  const idempotencyKey = `digio:${eventId}`;

  // Idempotent duplicate check
  const existingWebhook = await prisma.webhookEvent.findUnique({
    where: { idempotencyKey },
  });
  if (existingWebhook) {
    await prisma.webhookEvent.update({
      where: { id: existingWebhook.id },
      data: { status: "DUPLICATE" },
    });
    return { status: 200, body: { ok: true, duplicate: true } };
  }

  const webhookRow = await prisma.webhookEvent.create({
    data: {
      provider: "DIGIO",
      eventId,
      idempotencyKey,
      signatureValid: sigValid,
      payloadJson: maskedPayloadJson,
      status: sigValid ? "RECEIVED" : "REJECTED",
      errorMessage: sigValid ? null : "Invalid webhook HMAC signature",
    },
  });

  if (!sigValid) {
    logDigioAudit("warn", "DIGIO_ESIGN_WEBHOOK_INVALID_SIG", {
      documentId,
      clientIp: params.clientIp,
    });
    return { status: 401, body: { error: "Invalid webhook signature" } };
  }

  const statusUpper = (payload.status || "").toUpperCase();
  const agreement = signingReq.agreement;
  const client = agreement.client;
  const latestVersion =
    agreement.versions.find((v) => v.versionNumber === signingReq.versionNumber) ||
    agreement.versions[0];

  if (statusUpper === "SIGNED" || statusUpper === "COMPLETED") {
    if (!latestVersion) {
      return { status: 500, body: { error: "Agreement version record missing" } };
    }

    const now = new Date();
    const signedAtIso = now.toISOString();
    const retentionUntil = computeFiveYearRetentionDate(now);

    // Per Digio DigiSign docs: query Detail API after webhook to capture Aadhaar signatory metadata
    let signatorySummary: Record<string, unknown> | null = null;
    if (reqMode === "LIVE") {
      try {
        const detailRes = await defaultDigioService.getDocumentDetails(documentId);
        if (detailRes.ok && detailRes.data) {
          signatorySummary = maskSensitivePayload({
            agreement_status: detailRes.data.agreement_status,
            signing_parties: detailRes.data.signing_parties,
            sign_request_details: detailRes.data.sign_request_details,
          }) as Record<string, unknown>;
        }
      } catch (err) {
        logDigioAudit("warn", "DIGIO_SIGN_DETAIL_SYNC_FAILED", {
          documentId,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    }

    const signedPdf = await fetchOrBuildSignedPdf({
      mode: reqMode,
      digioDocumentId: documentId,
      unsignedStorageKey: latestVersion.unsignedStorageKey,
      agreementCode: agreement.agreementCode,
      versionNumber: latestVersion.versionNumber,
      signerName: client.fullName,
      signerEmail: client.email,
      signedAtIso,
    });

    const finalAuditTrailUrl =
      payload.audit_trail_url || signedPdf.auditTrailUrl || signingReq.auditTrailUrl;

    await prisma.agreementVersion.update({
      where: { id: latestVersion.id },
      data: {
        signedStorageKey: signedPdf.storageKey,
        signedSha256: signedPdf.sha256,
      },
    });

    await prisma.agreementSigningRequest.update({
      where: { id: signingReq.id },
      data: {
        status: "SIGNED",
        completedAt: now,
        auditTrailUrl: finalAuditTrailUrl,
        retentionUntil,
      },
    });

    // Also mirror signed Digio document ID & 5-year archival trail onto latest KycRecord for SEBI reporting
    if (client.kycRecords[0]) {
      await prisma.kycRecord.update({
        where: { id: client.kycRecords[0].id },
        data: {
          digioDocumentId: documentId,
          auditTrailUrl: finalAuditTrailUrl || client.kycRecords[0].auditTrailUrl,
          retentionUntil: client.kycRecords[0].retentionUntil || retentionUntil,
        },
      });
    }

    await prisma.agreement.update({
      where: { id: agreement.id },
      data: {
        status: "SIGNED",
        failureReason: null,
      },
    });

    await prisma.client.update({
      where: { id: client.id },
      data: {
        agreementSigned: true,
        agreementSignedAt: now,
        status: "AGREEMENT_SIGNED",
        blockedReason: null,
      },
    });

    await prisma.agreementSigningEvent.create({
      data: {
        signingRequestId: signingReq.id,
        agreementId: agreement.id,
        eventType: reqMode === "SANDBOX" ? "SANDBOX_ESIGN_COMPLETED" : "DIGIO_ESIGN_COMPLETED",
        source: "WEBHOOK",
        status: "SIGNED",
        detailsJson: JSON.stringify({
          documentId,
          signedSha256: signedPdf.sha256,
          auditTrailUrl: finalAuditTrailUrl,
          retentionUntil: retentionUntil.toISOString(),
          ...(signatorySummary ? { digioDetail: signatorySummary } : {}),
        }),
      },
    });

    const activation = await tryActivateClient(client.id, { actorType: "WEBHOOK" });

    const sub = client.subscriptions[0];
    const payment = client.payments[0];
    const kyc = client.kycRecords[0];
    const appUrl = resolvePublicAppUrl();
    const adminFileToken = signFileToken({
      storageKey: signedPdf.storageKey,
      fileName: `${agreement.agreementCode}_Signed.pdf`,
      mimeType: "application/pdf",
      ttlSeconds: 86400,
    });

    await notifyAgreementCompleted({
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
      agreementStatus: reqMode === "SANDBOX" ? "SIGNED (TEST MODE)" : "SIGNED",
      signedStorageKey: signedPdf.storageKey,
      agreementCode: agreement.agreementCode,
      adminDownloadUrl: `${appUrl}/api/files/download?token=${encodeURIComponent(adminFileToken)}`,
    });

    await prisma.webhookEvent.update({
      where: { id: webhookRow.id },
      data: { status: "PROCESSED", processedAt: now },
    });

    await recordAuditLog({
      actorType: "WEBHOOK",
      action: "DIGIO_WEBHOOK_SIGNED_PROCESSED",
      entityType: "Agreement",
      entityId: agreement.id,
      clientId: client.id,
      ipAddress: params.clientIp ?? null,
      details: {
        documentId,
        mode: reqMode,
        activated: activation.activated,
        auditTrailUrl: finalAuditTrailUrl,
        retentionUntil: retentionUntil.toISOString(),
      },
    });

    logDigioAudit("info", "DIGIO_ESIGN_WEBHOOK_PROCESSED", {
      documentId,
      mode: reqMode,
      activated: activation.activated,
      clientId: client.id,
    });

    return {
      status: 200,
      body: {
        ok: true,
        signed: true,
        activated: activation.activated,
        readiness: activation.readiness,
        auditTrailUrl: finalAuditTrailUrl,
        retentionUntil: retentionUntil.toISOString(),
      },
    };
  }

  // Handle FAILED / EXPIRED
  const failStatus = statusUpper === "EXPIRED" ? "EXPIRED" : "FAILED";
  await prisma.agreementSigningRequest.update({
    where: { id: signingReq.id },
    data: {
      status: failStatus,
      failureReason: payload.failure_reason || `Digio reported ${failStatus}`,
    },
  });
  await prisma.agreement.update({
    where: { id: agreement.id },
    data: {
      status: "FAILED",
      failureReason: payload.failure_reason || `Signing ${failStatus}`,
    },
  });
  await prisma.agreementSigningEvent.create({
    data: {
      signingRequestId: signingReq.id,
      agreementId: agreement.id,
      eventType: `DIGIO_ESIGN_${failStatus}`,
      source: "WEBHOOK",
      status: failStatus,
      detailsJson: JSON.stringify({ failure_reason: payload.failure_reason }),
    },
  });
  await prisma.webhookEvent.update({
    where: { id: webhookRow.id },
    data: { status: "PROCESSED", processedAt: new Date() },
  });

  await recordAuditLog({
    actorType: "WEBHOOK",
    action: `DIGIO_WEBHOOK_ESIGN_${failStatus}`,
    entityType: "Agreement",
    entityId: agreement.id,
    clientId: client.id,
    ipAddress: params.clientIp ?? null,
    details: { documentId, failureReason: payload.failure_reason || failStatus },
  });

  return { status: 200, body: { ok: true, status: failStatus } };
}
