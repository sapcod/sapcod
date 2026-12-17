import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPortalSession } from "@/lib/auth";
import { signFileToken } from "@/lib/crypto";
import { PortalError, resolveValidOnboardingToken } from "@/lib/portal-auth";
import { getAdminIntegrationViews } from "@/lib/integrations/runtime-config";
import { syncClientDigioProgress } from "@/lib/integrations/digio-sync";
import { getKycWorkflowRules } from "@/lib/integrations/kyc-helpers";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    let tokenRecord = await resolveValidOnboardingToken(token);
    let client = tokenRecord.client;

    const policySetting = await prisma.systemSetting.findUnique({
      where: { key: "onboarding_link_policy" },
    });
    let policy = { requireOtpOnVerification: false, maxVerificationAttempts: 5, lockoutMinutes: 15 };
    if (policySetting) {
      try {
        policy = { ...policy, ...JSON.parse(policySetting.valueJson) };
      } catch {
        // default
      }
    }

    const session = await getPortalSession(client.id);
    if (!session || session.tokenId !== tokenRecord.id) {
      // Do NOT expose any PII before mobile & email verification
      return NextResponse.json({
        tokenValid: true,
        verified: false,
        otpRequired: policy.requireOtpOnVerification,
        expiresAt: tokenRecord.expiresAt,
      });
    }

    if (req.nextUrl.searchParams.get("sync") === "1") {
      const syncRes = await syncClientDigioProgress(client.id, "CLIENT", client.id);
      if (syncRes.updated) {
        tokenRecord = await resolveValidOnboardingToken(token);
        client = tokenRecord.client;
      }
    }

    const sub = client.subscriptions[0] ?? null;
    const payment = client.payments[0] ?? null;
    const panDoc = client.panDocuments[0] ?? null;
    const panLog = client.panVerificationLogs[0] ?? null;
    const kyc = client.kycRecords[0] ?? null;
    const kycLogs = kyc
      ? await prisma.kycProviderLog.findMany({
          where: { kycRecordId: kyc.id },
          orderBy: { createdAt: "desc" },
        })
      : [];
    const latestKycInitLog = kycLogs.find((l) => l.action === "NEW_KYC_INITIATED") ?? null;
    let kycAuthorizationUrl: string | null = null;
    if (latestKycInitLog?.payloadMetaJson) {
      try {
        const meta = JSON.parse(latestKycInitLog.payloadMetaJson) as { authorizationUrl?: string | null };
        kycAuthorizationUrl = meta.authorizationUrl || null;
      } catch {
        // ignore parse failure
      }
    }

    let kraDocument: {
      fileName: string;
      kraAgency: string;
      kraStatus: string | null;
      kraReference: string | null;
      downloadUrl: string;
    } | null = null;
    const latestKraDocLog = kycLogs.find((l) => l.action === "KRA_DOCUMENT_DOWNLOADED");
    if (latestKraDocLog?.payloadMetaJson) {
      try {
        const meta = JSON.parse(latestKraDocLog.payloadMetaJson) as {
          storageKey?: string;
          fileName?: string;
          mimeType?: string;
          kraAgency?: string;
          kraStatusCode?: string;
          kraReference?: string | null;
        };
        if (meta.storageKey && meta.fileName) {
          const ft = signFileToken({
            storageKey: meta.storageKey,
            fileName: meta.fileName,
            mimeType: meta.mimeType || "application/pdf",
            ttlSeconds: 600,
            subjectId: client.id,
          });
          kraDocument = {
            fileName: meta.fileName,
            kraAgency: meta.kraAgency || "CVL",
            kraStatus: meta.kraStatusCode || kyc?.kraStatus || null,
            kraReference: meta.kraReference ?? kyc?.kraReference ?? null,
            downloadUrl: `/api/files/download?token=${encodeURIComponent(ft)}`,
          };
        }
      } catch {
        // ignore parse error
      }
    }

    const kycArtifacts: Array<{
      actionType: string;
      fileName: string;
      mimeType: string;
      downloadUrl: string;
      geo?: { latitude?: number | string; longitude?: number | string; address?: string } | null;
    }> = [];
    for (const log of kycLogs) {
      if (
        (log.action === "DIGIO_KYC_MEDIA_DOWNLOADED" || log.action === "SANDBOX_SELFIE_GEO_CAPTURED") &&
        log.payloadMetaJson
      ) {
        try {
          const meta = JSON.parse(log.payloadMetaJson) as {
            actionType?: string;
            storageKey?: string;
            fileName?: string;
            mimeType?: string;
            geo?: { latitude?: number | string; longitude?: number | string; address?: string } | null;
          };
          if (meta.storageKey && meta.fileName) {
            const ft = signFileToken({
              storageKey: meta.storageKey,
              fileName: meta.fileName,
              mimeType: meta.mimeType || "application/octet-stream",
              ttlSeconds: 600,
              subjectId: client.id,
            });
            kycArtifacts.push({
              actionType: meta.actionType || log.rawStatusCode || "KYC_MEDIA",
              fileName: meta.fileName,
              mimeType: meta.mimeType || "application/octet-stream",
              downloadUrl: `/api/files/download?token=${encodeURIComponent(ft)}`,
              geo: meta.geo || null,
            });
          }
        } catch {
          // ignore
        }
      }
    }

    const workflowPolicy = await getKycWorkflowRules();
    const agreement = client.agreements[0] ?? null;
    const agreementVersion = agreement?.versions[0] ?? null;
    const signingReq = agreement?.signingRequests[0] ?? null;

    let agreementPreviewUrl: string | null = null;
    if (agreementVersion?.unsignedStorageKey) {
      const ft = signFileToken({
        storageKey: agreementVersion.unsignedStorageKey,
        fileName: `${agreement?.agreementCode || "Agreement"}_Preview.pdf`,
        mimeType: "application/pdf",
        ttlSeconds: 600,
        subjectId: client.id,
      });
      agreementPreviewUrl = `/api/files/download?token=${encodeURIComponent(ft)}&inline=1`;
    }

    let signedDownloadUrl: string | null = null;
    if (agreementVersion?.signedStorageKey) {
      const ft = signFileToken({
        storageKey: agreementVersion.signedStorageKey,
        fileName: `${agreement?.agreementCode || "Agreement"}_Signed.pdf`,
        mimeType: "application/pdf",
        ttlSeconds: 600,
        subjectId: client.id,
      });
      signedDownloadUrl = `/api/files/download?token=${encodeURIComponent(ft)}`;
    }

    const integrations = await getAdminIntegrationViews();
    const digioMode = integrations.find((i) => i.key === "digio_esign")?.mode ?? "NOT_CONFIGURED";
    const panMode = integrations.find((i) => i.key === "pan_verification")?.mode ?? "NOT_CONFIGURED";
    const kraMode = integrations.find((i) => i.key === "cvl_kra")?.mode ?? "NOT_CONFIGURED";
    const newKycMode = integrations.find((i) => i.key === "new_kyc")?.mode ?? "NOT_CONFIGURED";

    const telegramInviteRow = await prisma.systemSetting.findUnique({
      where: { key: "telegram_channel_invite_url" },
      select: { valueJson: true },
    });
    let telegramChannelJoinUrl = process.env.TELEGRAM_CHANNEL_INVITE_URL || "";
    if (telegramInviteRow?.valueJson) {
      try {
        const parsed = JSON.parse(telegramInviteRow.valueJson) as { url?: string };
        if (parsed.url) telegramChannelJoinUrl = parsed.url;
      } catch {
        // ignore
      }
    }

    return NextResponse.json({
      tokenValid: true,
      verified: true,
      expiresAt: tokenRecord.expiresAt,
      modes: { digioMode, panMode, kraMode, newKycMode },
      workflowPolicy,
      telegramChannelJoinUrl: telegramChannelJoinUrl || null,
      kraDocument,
      kycArtifacts,
      client: {
        id: client.id,
        registrationId: client.registrationId,
        fullName: client.fullName,
        mobile: client.mobile,
        email: client.email,
        address: client.address,
        clientCategory: client.clientCategory,
        status: client.status,
        blockedReason: client.blockedReason,
        contactVerifiedAt: client.contactVerifiedAt,
        packageConfirmedAt: client.packageConfirmedAt,
        panVerified: client.panVerified,
        panMasked: client.panMasked,
        kycCompleted: client.kycCompleted,
        agreementSigned: client.agreementSigned,
        activatedAt: client.activatedAt,
      },
      subscription: sub,
      payment,
      panDocument: panDoc
        ? {
            id: panDoc.id,
            originalFileName: panDoc.originalFileName,
            ocrStatus: panDoc.ocrStatus,
            ocrConfidence: panDoc.ocrConfidence,
            extractedPanMasked: panDoc.extractedPanMasked,
            extractedName: panDoc.extractedName,
            extractedDob: panDoc.extractedDob,
            confirmedPanMasked: panDoc.confirmedPanMasked,
            confirmedName: panDoc.confirmedName,
            confirmedDob: panDoc.confirmedDob,
            manualCorrectionFlag: panDoc.manualCorrectionFlag,
          }
        : null,
      panVerification: panLog
        ? {
            status: panLog.status,
            mode: panLog.mode,
            provider: panLog.provider,
            providerRef: panLog.providerRef,
            failureReason: panLog.failureReason,
          }
        : null,
      kycRecord: kyc
        ? {
            id: kyc.id,
            kraStatus: kyc.kraStatus,
            kraReference: kyc.kraReference,
            isExistingKycAcceptable: kyc.isExistingKycAcceptable,
            newKycRequired: kyc.newKycRequired,
            newKycMethod: kyc.newKycMethod,
            newKycStatus: kyc.newKycStatus,
            newKycReference: kyc.newKycReference,
            authorizationUrl: kycAuthorizationUrl,
            digioRequestId: kyc.digioRequestId,
            digioDocumentId: kyc.digioDocumentId,
            consentTimestamp: kyc.consentTimestamp,
            auditTrailUrl: kyc.auditTrailUrl,
            retentionUntil: kyc.retentionUntil,
            currentStep: kyc.currentStep,
            completedSteps: kyc.completedStepsJson ? JSON.parse(kyc.completedStepsJson) : [],
            failureReason: kyc.failureReason,
          }
        : null,
      agreement: agreement
        ? {
            id: agreement.id,
            agreementCode: agreement.agreementCode,
            status: agreement.status,
            currentVersion: agreement.currentVersion,
            agreementDate: agreement.agreementDate,
            needsAdminReview: agreement.needsAdminReview,
            acceptancePassed: agreementVersion?.acceptancePassed ?? false,
            acceptanceReport: agreementVersion?.acceptanceReportJson
              ? JSON.parse(agreementVersion.acceptanceReportJson)
              : null,
            previewUrl: agreementPreviewUrl,
            signedDownloadUrl,
            signingRequest: signingReq
              ? {
                  id: signingReq.id,
                  mode: signingReq.mode,
                  status: signingReq.status,
                  signingUrl: signingReq.signingUrl,
                  digioDocumentId: signingReq.digioDocumentId,
                  auditTrailUrl: signingReq.auditTrailUrl,
                  consentTimestamp: signingReq.consentTimestamp,
                  retentionUntil: signingReq.retentionUntil,
                  failureReason: signingReq.failureReason,
                }
              : null,
          }
        : null,
    });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("GET /api/portal/[token] error:", err);
    return NextResponse.json({ error: "Failed to load onboarding session" }, { status: 500 });
  }
}
