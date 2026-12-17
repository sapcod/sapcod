import { prisma } from "@/lib/db";
import { signFileToken } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import { tryActivateClient } from "@/lib/workflow";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { notifyAgreementCompleted, notifyKycUpdate } from "./notifications";
import { defaultDigioService, saveLiveDigioSignedPdf } from "./digio-service";
import { resolvePublicAppUrl } from "../app-url";
import { savePrivateFile } from "../storage";
import {
  computeFiveYearRetentionDate,
  logDigioAudit,
  maskSensitivePayload,
} from "../pii-mask";

export interface DigioSigningSyncResult {
  checked: boolean;
  updated: boolean;
  signed: boolean;
  activated?: boolean;
  digioStatus?: string;
  failureReason?: string;
  detail?: unknown;
}

export interface DigioKycSyncResult {
  checked: boolean;
  updated: boolean;
  kycCompleted: boolean;
  digioStatus?: string;
  agreementCode?: string;
  detail?: unknown;
}

/**
 * Queries Digio's GET /v2/client/document/{document_id} Detail API for a pending LIVE
 * signing request and completes signing + 5-year archival when Aadhaar eSign is done.
 * Works on both localhost (no webhook required) and production.
 */
export async function syncLiveDigioSigningForClient(params: {
  clientId: string;
  actorType?: "ADMIN" | "CLIENT" | "SYSTEM" | "WEBHOOK";
  actorId?: string;
}): Promise<DigioSigningSyncResult> {
  const actorType = params.actorType ?? "SYSTEM";
  const client = await prisma.client.findUnique({
    where: { id: params.clientId },
    include: {
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
      agreements: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          versions: { orderBy: { versionNumber: "desc" } },
          signingRequests: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
    },
  });

  const agreement = client?.agreements[0];
  const latestReq = agreement?.signingRequests[0];

  if (!client || !agreement || !latestReq?.digioDocumentId) {
    return { checked: false, updated: false, signed: false };
  }

  if (latestReq.status === "SIGNED") {
    return { checked: false, updated: false, signed: true, digioStatus: "completed" };
  }

  if (latestReq.mode !== "LIVE" || latestReq.digioDocumentId.startsWith("SBX_")) {
    return {
      checked: false,
      updated: false,
      signed: false,
      digioStatus: latestReq.status,
    };
  }

  const docId = latestReq.digioDocumentId;
  const detailRes = await defaultDigioService.getDocumentDetails(docId);
  if (!detailRes.ok || !detailRes.data) {
    return {
      checked: true,
      updated: false,
      signed: false,
      failureReason: `Digio Detail API returned HTTP ${detailRes.status}`,
      detail: detailRes.data,
    };
  }

  const rawStatus = String(detailRes.data.agreement_status || "").toLowerCase();
  const allPartiesSigned =
    Array.isArray(detailRes.data.signing_parties) &&
    detailRes.data.signing_parties.length > 0 &&
    detailRes.data.signing_parties.every(
      (p) => String(p.status || "").toLowerCase() === "signed"
    );
  const isCompleted = rawStatus === "completed" || rawStatus === "signed" || allPartiesSigned;
  const maskedDetail = maskSensitivePayload(detailRes.data);

  if (isCompleted) {
    const latestVersion =
      agreement.versions.find((v) => v.versionNumber === latestReq.versionNumber) ||
      agreement.versions[0];
    if (!latestVersion) {
      return {
        checked: true,
        updated: false,
        signed: false,
        failureReason: "Agreement version missing",
      };
    }

    const now = new Date();
    const retentionUntil = computeFiveYearRetentionDate(now);
    let storageKey = latestVersion.signedStorageKey;
    let signedSha256 = latestVersion.signedSha256;
    let auditTrailUrl = latestReq.auditTrailUrl;

    if (!storageKey) {
      const saved = await saveLiveDigioSignedPdf({
        digioDocumentId: docId,
        agreementCode: agreement.agreementCode,
        versionNumber: latestVersion.versionNumber,
      });
      storageKey = saved.storageKey;
      signedSha256 = saved.sha256;
      auditTrailUrl = saved.auditTrailUrl;

      await prisma.agreementVersion.update({
        where: { id: latestVersion.id },
        data: { signedStorageKey: storageKey, signedSha256 },
      });
    }

    await prisma.agreementSigningRequest.update({
      where: { id: latestReq.id },
      data: {
        status: "SIGNED",
        completedAt: now,
        auditTrailUrl,
        retentionUntil,
      },
    });

    if (client.kycRecords[0]) {
      await prisma.kycRecord.update({
        where: { id: client.kycRecords[0].id },
        data: {
          digioDocumentId: docId,
          auditTrailUrl: auditTrailUrl || client.kycRecords[0].auditTrailUrl,
          retentionUntil: client.kycRecords[0].retentionUntil || retentionUntil,
        },
      });
    }

    await prisma.agreement.update({
      where: { id: agreement.id },
      data: { status: "SIGNED", failureReason: null },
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
        signingRequestId: latestReq.id,
        agreementId: agreement.id,
        eventType: "DIGIO_ESIGN_COMPLETED",
        source: actorType,
        status: "SIGNED",
        detailsJson: JSON.stringify({
          documentId: docId,
          signedSha256,
          auditTrailUrl,
          retentionUntil: retentionUntil.toISOString(),
          digioDetail: maskedDetail,
        }),
      },
    });

    const activation = await tryActivateClient(client.id, {
      actorType: actorType === "CLIENT" ? "SYSTEM" : actorType,
      actorId: params.actorId,
    });

    const sub = client.subscriptions[0];
    const payment = client.payments[0];
    const kyc = client.kycRecords[0];
    const appUrl = resolvePublicAppUrl();
    const adminFileToken = signFileToken({
      storageKey,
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
      agreementStatus: "SIGNED",
      signedStorageKey: storageKey,
      agreementCode: agreement.agreementCode,
      adminDownloadUrl: `${appUrl}/api/files/download?token=${encodeURIComponent(adminFileToken)}`,
    });

    await recordAuditLog({
      actorType,
      actorId: params.actorId,
      action: "DIGIO_ESIGN_SYNC_COMPLETED",
      entityType: "Agreement",
      entityId: agreement.id,
      clientId: client.id,
      details: {
        documentId: docId,
        activated: activation.activated,
        auditTrailUrl,
      },
    });

    logDigioAudit("info", "DIGIO_ESIGN_SYNC_COMPLETED", {
      documentId: docId,
      clientId: client.id,
      activated: activation.activated,
    });

    return {
      checked: true,
      updated: true,
      signed: true,
      activated: activation.activated,
      digioStatus: rawStatus || "signed",
      detail: maskedDetail,
    };
  }

  if (["expired", "failed", "cancelled"].includes(rawStatus)) {
    const mappedStatus = rawStatus.toUpperCase();
    const changed = latestReq.status !== mappedStatus;
    if (changed) {
      await prisma.agreementSigningRequest.update({
        where: { id: latestReq.id },
        data: { status: mappedStatus, failureReason: `Digio reported ${mappedStatus}` },
      });
      await prisma.agreement.update({
        where: { id: agreement.id },
        data: { status: mappedStatus === "CANCELLED" ? "GENERATED" : "FAILED" },
      });
      await prisma.agreementSigningEvent.create({
        data: {
          signingRequestId: latestReq.id,
          agreementId: agreement.id,
          eventType: `DIGIO_ESIGN_${mappedStatus}`,
          source: actorType,
          status: mappedStatus,
          detailsJson: JSON.stringify(maskedDetail),
        },
      });
    }
    return {
      checked: true,
      updated: changed,
      signed: false,
      digioStatus: rawStatus,
      detail: maskedDetail,
    };
  }

  return {
    checked: true,
    updated: false,
    signed: false,
    digioStatus: rawStatus || "requested",
    detail: maskedDetail,
  };
}

export interface ArchivedKycMediaItem {
  actionType: string;
  fileId: string;
  storageKey: string;
  fileName: string;
  mimeType: string;
  sha256: string;
  geo?: { latitude?: number | string; longitude?: number | string; address?: string } | null;
}

export function extractAddressFromDigioKyc(detailData: Record<string, unknown>): string | null {
  const formatAddrObj = (obj: Record<string, unknown>): string => {
    if (typeof obj.combined === "string" && obj.combined.trim()) return obj.combined.trim();
    if (typeof obj.full_address === "string" && obj.full_address.trim()) return obj.full_address.trim();
    if (typeof obj.address === "string" && obj.address.trim()) return obj.address.trim();
    const parts = [
      obj.house,
      obj.street,
      obj.lm,
      obj.loc,
      obj.vtc,
      obj.subdist,
      obj.dist,
      obj.state,
      obj.pc || obj.pincode,
    ]
      .filter((p) => typeof p === "string" && p.trim().length > 0)
      .map((p) => String(p).trim());
    return parts.join(", ");
  };

  const actions = Array.isArray(detailData.actions)
    ? (detailData.actions as Array<Record<string, unknown>>)
    : [];

  for (const act of actions) {
    const det =
      act.details && typeof act.details === "object" && !Array.isArray(act.details)
        ? (act.details as Record<string, unknown>)
        : {};
    const aadhaar =
      det.aadhaar && typeof det.aadhaar === "object" && !Array.isArray(det.aadhaar)
        ? (det.aadhaar as Record<string, unknown>)
        : {};

    const candidates: unknown[] = [
      aadhaar.current_address_details,
      aadhaar.permanent_address_details,
      aadhaar.current_address,
      aadhaar.permanent_address,
      aadhaar.address,
      det.current_address,
      det.permanent_address,
      det.address,
      act.address,
    ];
    for (const c of candidates) {
      if (typeof c === "string" && c.trim().length >= 5) {
        return c.trim().slice(0, 400);
      }
      if (c && typeof c === "object" && !Array.isArray(c)) {
        const formatted = formatAddrObj(c as Record<string, unknown>);
        if (formatted.length >= 5) return formatted.slice(0, 400);
      }
    }
  }
  return null;
}

export function hasAadhaarDigiLockerSuccess(detailData: Record<string, unknown>): boolean {
  const actions = Array.isArray(detailData.actions)
    ? (detailData.actions as Array<Record<string, unknown>>)
    : [];
  for (const act of actions) {
    const t = String(act.type || act.action_ref || "").toLowerCase();
    if (!t.includes("digilocker") && !t.includes("aadhaar")) continue;
    const st = String(act.status || "").toUpperCase();
    const det =
      act.details && typeof act.details === "object" && !Array.isArray(act.details)
        ? (act.details as Record<string, unknown>)
        : {};
    const hasAadhaarDetails =
      typeof det.aadhaar === "string"
        ? det.aadhaar.trim().length > 0
        : Boolean(
            det.aadhaar &&
              typeof det.aadhaar === "object" &&
              Object.keys(det.aadhaar as Record<string, unknown>).length > 0
          );
    const hasAadhaarSubAction = Array.isArray(act.sub_actions)
      ? (act.sub_actions as Array<Record<string, unknown>>).some((sa) => {
          const saType = String(sa.type || sa.action_ref || "").toUpperCase();
          const saStatus = String(sa.status || "").toUpperCase();
          return (
            saType.includes("AADHAAR") &&
            ["APPROVED", "COMPLETED", "VERIFIED", "SUCCESS"].includes(saStatus)
          );
        })
      : false;
    if (
      ["APPROVED", "COMPLETED", "VERIFIED", "SUCCESS"].includes(st) ||
      hasAadhaarDetails ||
      hasAadhaarSubAction
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts Aadhaar / KYC media `file_id` & `execution_request_id` (`RID...`) from Digio
 * `POST /client/kyc/v2/{KID}/response` actions and downloads Aadhaar document into `storage/kyc/`.
 */
export async function archiveDigioKycMediaArtifacts(params: {
  kycRecordId: string;
  clientId: string;
  digioRequestId: string;
  detailData: Record<string, unknown>;
  mode: "LIVE" | "SANDBOX";
}): Promise<ArchivedKycMediaItem[]> {
  const archived: ArchivedKycMediaItem[] = [];
  const actions = Array.isArray(params.detailData.actions)
    ? (params.detailData.actions as Array<Record<string, unknown>>)
    : [];

  for (const act of actions) {
    const actionType = String(act.type || act.action_ref || "KYC_MEDIA").toUpperCase();
    const isDigiLockerOrAadhaar =
      actionType.includes("AADHAAR") || actionType.includes("DIGILOCKER");
    const detailsObj =
      act.details && typeof act.details === "object" && !Array.isArray(act.details)
        ? (act.details as Record<string, unknown>)
        : {};
    const geoRaw =
      act.geo_location ||
      act.location ||
      detailsObj.geo_location ||
      detailsObj.location ||
      (act.latitude || detailsObj.latitude
        ? {
            latitude: act.latitude || detailsObj.latitude,
            longitude: act.longitude || detailsObj.longitude,
          }
        : null);
    const geo =
      geoRaw && typeof geoRaw === "object"
        ? (geoRaw as { latitude?: number | string; longitude?: number | string; address?: string })
        : null;

    const candidateFileIds = new Set<string>();
    if (typeof act.file_id === "string" && act.file_id.trim()) {
      candidateFileIds.add(act.file_id.trim());
    }
    // Digio DigiLocker stores Aadhaar media under execution_request_id (`RID...`) per Postman spec
    if (
      isDigiLockerOrAadhaar &&
      typeof act.execution_request_id === "string" &&
      act.execution_request_id.trim()
    ) {
      candidateFileIds.add(act.execution_request_id.trim());
    }
    for (const [k, v] of Object.entries(detailsObj)) {
      const kLower = k.toLowerCase();
      if (
        isDigiLockerOrAadhaar &&
        (kLower.includes("pan") || kLower.includes("driving") || kLower === "dl" || kLower.startsWith("dl_"))
      ) {
        continue;
      }
      if (typeof v === "string" && /^(FIL|RID)[A-Z0-9]+$/i.test(v.trim())) {
        candidateFileIds.add(v.trim());
      } else if (v && typeof v === "object" && !Array.isArray(v)) {
        const nested = v as Record<string, unknown>;
        if (typeof nested.file_id === "string" && nested.file_id.trim()) {
          candidateFileIds.add(nested.file_id.trim());
        }
      }
    }
    if (Array.isArray(act.sub_actions)) {
      for (const sa of act.sub_actions as Array<Record<string, unknown>>) {
        const saType = String(sa.type || sa.action_ref || "").toUpperCase();
        if (
          isDigiLockerOrAadhaar &&
          (saType.includes("PAN") || saType.includes("DRIVING") || saType === "DL")
        ) {
          continue;
        }
        if (typeof sa.file_id === "string" && sa.file_id.trim()) {
          candidateFileIds.add(sa.file_id.trim());
        }
      }
    }

    for (const fileId of candidateFileIds) {
      const idem = `digio_media_${params.kycRecordId}_${fileId}`;
      const existing = await prisma.kycProviderLog.findUnique({
        where: { idempotencyKey: idem },
      });
      if (existing) continue;

      try {
        let dl = await defaultDigioService.downloadDigiKycMedia(
          fileId,
          isDigiLockerOrAadhaar ? { docType: "AADHAAR", xml: false } : undefined
        );
        const dlCt = String(dl.contentType || "").toLowerCase();
        if (
          (!dl.ok || !dl.buffer || dl.buffer.byteLength === 0 || dlCt.includes("application/json")) &&
          isDigiLockerOrAadhaar
        ) {
          dl = await defaultDigioService.downloadDigiKycMedia(fileId, {
            docType: "AADHAAR",
            xml: true,
          });
        }
        if (dl.ok && dl.buffer && dl.buffer.byteLength > 0) {
          const ct = String(dl.contentType || "application/octet-stream").toLowerCase();
          if (ct.includes("application/json")) {
            continue;
          }
          const ext = ct.includes("pdf")
            ? "pdf"
            : ct.includes("png")
              ? "png"
              : ct.includes("jpeg") || ct.includes("jpg")
                ? "jpg"
                : ct.includes("xml")
                  ? "xml"
                  : ct.includes("json")
                    ? "json"
                    : "bin";
          const fileName = `${actionType}_${fileId}.${ext}`;
          const saved = savePrivateFile("kyc", fileName, dl.buffer);
          const item: ArchivedKycMediaItem = {
            actionType,
            fileId,
            storageKey: saved.storageKey,
            fileName,
            mimeType: dl.contentType || "application/octet-stream",
            sha256: saved.sha256,
            geo,
          };
          archived.push(item);

          await prisma.kycProviderLog.create({
            data: {
              kycRecordId: params.kycRecordId,
              clientId: params.clientId,
              provider: "DIGIO_KYC",
              mode: params.mode,
              action: "DIGIO_KYC_MEDIA_DOWNLOADED",
              providerRef: fileId,
              idempotencyKey: idem,
              status: "COMPLETED",
              rawStatusCode: actionType,
              payloadMetaJson: JSON.stringify(item),
            },
          });
        }
      } catch (err) {
        logDigioAudit("warn", "DIGIO_KYC_MEDIA_ARCHIVE_ERR", {
          fileId,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    }
  }

  return archived;
}

/**
 * Queries Digio's POST /client/kyc/v2/{KID}/response Detail API for a pending LIVE
 * DigiKYC session and transitions client to KYC_COMPLETED + Agreement generation.
 */
export async function syncLiveDigioKycForClient(params: {
  clientId: string;
  actorType?: "ADMIN" | "CLIENT" | "SYSTEM" | "WEBHOOK";
  actorId?: string;
}): Promise<DigioKycSyncResult> {
  const actorType = params.actorType ?? "SYSTEM";
  const client = await prisma.client.findUnique({
    where: { id: params.clientId },
    include: { kycRecords: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const kycRecord = client?.kycRecords[0];
  const kid = kycRecord?.digioRequestId || kycRecord?.newKycReference;

  if (!client || !kycRecord || client.kycCompleted || !kid || kid.startsWith("KID_SBX_") || kid.startsWith("SBX-")) {
    return { checked: false, updated: false, kycCompleted: Boolean(client?.kycCompleted) };
  }

  if (kycRecord.newKycMethod !== "DIGIO_KYC" && !kid.startsWith("KID")) {
    return { checked: false, updated: false, kycCompleted: false };
  }

  const detailRes = await defaultDigioService.getDigiKycDetails(kid);
  if (!detailRes.ok || !detailRes.data) {
    return {
      checked: true,
      updated: false,
      kycCompleted: false,
      digioStatus: `HTTP_${detailRes.status}`,
      detail: detailRes.data,
    };
  }

  const data = detailRes.data as Record<string, unknown>;
  const statusUpper = String(data.status || data.kyc_status || "").toUpperCase();
  const aadhaarActionOk = hasAadhaarDigiLockerSuccess(data);
  const terminalApproved = ["APPROVED", "COMPLETED", "VERIFIED", "SUCCESS"].includes(statusUpper);
  const canInspectPendingForAadhaar = ["REQUESTED", "APPROVAL_PENDING"].includes(statusUpper);

  let archivedMedia: ArchivedKycMediaItem[] = [];
  if (terminalApproved || canInspectPendingForAadhaar) {
    archivedMedia = await archiveDigioKycMediaArtifacts({
      kycRecordId: kycRecord.id,
      clientId: client.id,
      digioRequestId: kid,
      detailData: data,
      mode: "LIVE",
    });
  }

  let hasAadhaarMedia = archivedMedia.length > 0;
  if (canInspectPendingForAadhaar && !aadhaarActionOk && !hasAadhaarMedia) {
    const prevMediaCount = await prisma.kycProviderLog.count({
      where: {
        kycRecordId: kycRecord.id,
        action: "DIGIO_KYC_MEDIA_DOWNLOADED",
        status: "COMPLETED",
      },
    });
    hasAadhaarMedia = prevMediaCount > 0;
  }

  const aadhaarCompletedInSession =
    canInspectPendingForAadhaar && (aadhaarActionOk || hasAadhaarMedia);
  const maskedDetail = maskSensitivePayload(data);

  if (terminalApproved || aadhaarCompletedInSession) {
    if (aadhaarCompletedInSession) {
      await defaultDigioService.manageDigiKycApproval(kid, "approved").catch(() => null);
    }
    const now = new Date();
    const retentionUntil = computeFiveYearRetentionDate(now);

    await prisma.kycRecord.update({
      where: { id: kycRecord.id },
      data: {
        newKycStatus: "COMPLETED",
        currentStep: "KYC_STATUS_CONFIRMATION",
        retentionUntil,
        failureReason: null,
        completedAt: now,
      },
    });

    await prisma.kycProviderLog.create({
      data: {
        kycRecordId: kycRecord.id,
        clientId: client.id,
        provider: "DIGIO_KYC",
        mode: "LIVE",
        action: "DIGIO_KYC_SYNC_COMPLETED",
        providerRef: kid,
        idempotencyKey: `digio_kyc_sync_${kid}_${Date.now()}`,
        status: "COMPLETED",
        rawStatusCode: statusUpper,
        payloadMetaJson: JSON.stringify({
          detail: maskedDetail,
          archivedMediaCount: archivedMedia.length,
        }),
      },
    });

    const extractedAddress = extractAddressFromDigioKyc(data);
    await prisma.client.update({
      where: { id: client.id },
      data: {
        kycCompleted: true,
        kycCompletedAt: now,
        status: "KYC_COMPLETED",
        blockedReason: null,
        ...(extractedAddress ? { address: extractedAddress } : {}),
      },
    });

    const agreement = await generateClientAgreementPdf({
      clientId: client.id,
      actorType: "SYSTEM",
    });

    await notifyKycUpdate({
      clientId: client.id,
      fullName: client.fullName,
      email: client.email,
      kycStatusLabel: "Digio DigiLocker KYC Completed",
      details: `Digio KYC Request ${kid} verified. Your 12-page MITC Agreement (${agreement.agreementCode}) is ready for Aadhaar eSign.`,
    });

    await recordAuditLog({
      actorType,
      actorId: params.actorId,
      action: "DIGIO_KYC_SYNC_COMPLETED",
      entityType: "KycRecord",
      entityId: kycRecord.id,
      clientId: client.id,
      details: { kycRequestId: kid, status: statusUpper, agreementCode: agreement.agreementCode },
    });

    return {
      checked: true,
      updated: true,
      kycCompleted: true,
      digioStatus: statusUpper,
      agreementCode: agreement.agreementCode,
      detail: maskedDetail,
    };
  }

  return {
    checked: true,
    updated: false,
    kycCompleted: false,
    digioStatus: statusUpper || "REQUESTED",
    detail: maskedDetail,
  };
}

/**
 * Synchronizes both pending LIVE Digio KYC and pending LIVE Digio eSign state
 * safely (never throws so portal/admin renders continue cleanly if network blips).
 */
export async function syncClientDigioProgress(
  clientId: string,
  actorType: "ADMIN" | "CLIENT" | "SYSTEM" = "SYSTEM",
  actorId?: string
): Promise<{ updated: boolean }> {
  let updated = false;
  try {
    const kycSync = await syncLiveDigioKycForClient({ clientId, actorType, actorId });
    if (kycSync.updated) updated = true;
  } catch (err) {
    logDigioAudit("warn", "DIGIO_KYC_AUTO_SYNC_ERROR", {
      clientId,
      error: err instanceof Error ? err.message : "unknown",
    });
  }
  try {
    const signSync = await syncLiveDigioSigningForClient({ clientId, actorType, actorId });
    if (signSync.updated) updated = true;
  } catch (err) {
    logDigioAudit("warn", "DIGIO_ESIGN_AUTO_SYNC_ERROR", {
      clientId,
      error: err instanceof Error ? err.message : "unknown",
    });
  }
  return { updated };
}
