import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";
import { resolveStoragePath } from "../storage";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { defaultDigioService, saveLiveDigioSignedPdf } from "./digio-service";
import { stampSandboxEsignWithPdfLib } from "../pdf/pdf-lib-fallback";
import { resolvePublicAppUrl } from "../app-url";

const execFileAsync = promisify(execFile);

export interface CreateDigioSigningInput {
  agreementId: string;
  agreementCode: string;
  versionNumber: number;
  unsignedStorageKey: string;
  signerName: string;
  signerEmail: string;
  signerMobile: string;
  idempotencyKey: string;
  portalToken?: string;
  callbackUrl?: string;
}

export interface CreateDigioSigningResult {
  provider: string;
  mode: "LIVE" | "SANDBOX" | "NONE";
  status: "SENT" | "FAILED" | "NOT_CONFIGURED";
  digioDocumentId: string | null;
  signingUrl: string | null;
  auditTrailUrl?: string | null;
  expiresAt: Date | null;
  accessToken?: string | null;
  failureReason?: string;
}

export async function createDigioSigningRequest(
  input: CreateDigioSigningInput
): Promise<CreateDigioSigningResult> {
  return defaultDigioService.createDocumentSigningRequest(input);
}

/**
 * Verifies inbound Digio webhook HMAC-SHA256 signature.
 */
export function verifyDigioWebhookSignature(
  rawBody: string,
  receivedSignature: string | null,
  mode: "LIVE" | "SANDBOX",
  overrideSecret?: string
): boolean {
  return defaultDigioService.verifyWebhookSignature(rawBody, receivedSignature, mode, overrideSecret);
}

export async function verifyDigioWebhookSignatureAsync(
  rawBody: string,
  receivedSignature: string | null,
  mode: "LIVE" | "SANDBOX"
): Promise<boolean> {
  const cfg = await getEffectiveIntegrationConfigs();
  return defaultDigioService.verifyWebhookSignature(
    rawBody,
    receivedSignature,
    mode,
    cfg.digio_esign.webhookSecret || undefined
  );
}

/**
 * Retrieves the final signed PDF + audit trail URL from Digio
 * (or stamps a TEST MODE sandbox audit footer in sandbox mode).
 */
export async function fetchOrBuildSignedPdf(params: {
  mode: "LIVE" | "SANDBOX";
  digioDocumentId: string;
  unsignedStorageKey: string;
  agreementCode: string;
  versionNumber: number;
  signerName: string;
  signerEmail: string;
  signedAtIso: string;
}): Promise<{ storageKey: string; sha256: string; auditTrailUrl: string | null }> {
  if (params.mode === "LIVE") {
    return saveLiveDigioSignedPdf({
      digioDocumentId: params.digioDocumentId,
      agreementCode: params.agreementCode,
      versionNumber: params.versionNumber,
    });
  }

  const signedDir = path.resolve(process.cwd(), "storage", "signed");
  fs.mkdirSync(signedDir, { recursive: true });
  const fileName = `${params.agreementCode}_v${params.versionNumber}_signed_${Date.now()}.pdf`;
  const outPath = path.join(signedDir, fileName);
  const storageKey = path.posix.join("signed", fileName);

  // SANDBOX TEST MODE: clearly label as TEST MODE (never claim real legal Aadhaar eSign)
  const unsignedPath = resolveStoragePath(params.unsignedStorageKey);
  const pythonBin = process.env.PDF_PYTHON_BIN || ".venv/bin/python";
  const scriptPath = path.resolve(process.cwd(), "scripts", "pdf_engine.py");
  const stampMeta = JSON.stringify({
    mode: "stamp_sandbox_esign",
    input_pdf: unsignedPath,
    output_pdf: outPath,
    signer_name: params.signerName,
    signer_email: params.signerEmail,
    digio_document_id: params.digioDocumentId,
    signed_at: params.signedAtIso,
  });

  try {
    await execFileAsync(pythonBin, [scriptPath, stampMeta], { timeout: 30000 });
  } catch (pyErr) {
    console.warn(
      "[digio-esign] Python PyMuPDF unavailable, falling back to pure-JS pdf-lib:",
      pyErr instanceof Error ? pyErr.message : String(pyErr)
    );
    await stampSandboxEsignWithPdfLib({
      inputPdfPath: unsignedPath,
      outputPdfPath: outPath,
      signerName: params.signerName,
      signerEmail: params.signerEmail,
      digioDocumentId: params.digioDocumentId,
      signedAtIso: params.signedAtIso,
    });
  }
  const buf = fs.readFileSync(outPath);
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const appUrl = resolvePublicAppUrl();
  return {
    storageKey,
    sha256,
    auditTrailUrl: `${appUrl}/esign-sandbox/${encodeURIComponent(params.digioDocumentId)}?audit=1`,
  };
}
