import { prisma } from "@/lib/db";
import { signFileToken } from "@/lib/crypto";
import type { CvlKraCheckResult } from "./cvl-kra";
import type { KraAgencyChoice } from "./digio-service";

export interface KycWorkflowRules {
  alwaysRequireEndToEndKyc: boolean;
  defaultKraAgency: KraAgencyChoice;
}

export async function getKycWorkflowRules(): Promise<KycWorkflowRules> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: "activation_rules" },
  });
  if (!row) {
    return { alwaysRequireEndToEndKyc: true, defaultKraAgency: "AUTO" };
  }
  try {
    const parsed = JSON.parse(row.valueJson) as Record<string, unknown>;
    const agencyRaw = String(parsed.defaultKraAgency || "AUTO").toUpperCase();
    const defaultKraAgency: KraAgencyChoice =
      agencyRaw === "CVL" || agencyRaw === "NDML" || agencyRaw === "CAMS"
        ? agencyRaw
        : "AUTO";
    return {
      alwaysRequireEndToEndKyc:
        parsed.alwaysRequireEndToEndKyc === undefined
          ? true
          : Boolean(parsed.alwaysRequireEndToEndKyc),
      defaultKraAgency,
    };
  } catch {
    return { alwaysRequireEndToEndKyc: true, defaultKraAgency: "AUTO" };
  }
}

/**
 * Records a downloaded KRA document artifact in `KycProviderLog` (avoiding schema churn)
 * and returns a signed private download URL for the client portal / admin compliance view.
 */
export async function recordKraDocumentArtifact(params: {
  kycRecordId: string;
  clientId: string;
  kraRes: CvlKraCheckResult;
  idempotencyKey: string;
}): Promise<{ downloadUrl: string | null; fileName: string | null }> {
  const { kraRes } = params;
  if (!kraRes.kraDocumentStorageKey || !kraRes.kraDocumentFileName) {
    return { downloadUrl: null, fileName: null };
  }

  await prisma.kycProviderLog.create({
    data: {
      kycRecordId: params.kycRecordId,
      clientId: params.clientId,
      provider: kraRes.provider,
      mode: kraRes.mode,
      action: "KRA_DOCUMENT_DOWNLOADED",
      providerRef: kraRes.kraReference,
      idempotencyKey: `${params.idempotencyKey}_doc`,
      status: "COMPLETED",
      rawStatusCode: kraRes.kraStatusCode,
      payloadMetaJson: JSON.stringify({
        storageKey: kraRes.kraDocumentStorageKey,
        fileName: kraRes.kraDocumentFileName,
        mimeType: kraRes.kraDocumentMimeType || "application/pdf",
        sha256: kraRes.kraDocumentSha256 || null,
        kraAgency: kraRes.kraAgency || "CVL",
        kraStatusCode: kraRes.kraStatusCode,
        kraReference: kraRes.kraReference,
      }),
    },
  });

  const ft = signFileToken({
    storageKey: kraRes.kraDocumentStorageKey,
    fileName: kraRes.kraDocumentFileName,
    mimeType: kraRes.kraDocumentMimeType || "application/pdf",
    ttlSeconds: 600,
    subjectId: params.clientId,
  });

  return {
    downloadUrl: `/api/files/download?token=${encodeURIComponent(ft)}`,
    fileName: kraRes.kraDocumentFileName,
  };
}
