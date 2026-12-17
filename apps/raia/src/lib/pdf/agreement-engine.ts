import { execFile } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { promisify } from "node:util";
import { prisma } from "../db";
import { decryptSensitive } from "../crypto";
import { generateAgreementCode } from "../id-generator";
import { resolveStoragePath } from "../storage";
import { DEFAULT_DELIVERY_CHANNEL } from "../subscription-utils";
import { recordAuditLog } from "../audit";
import { generateAgreementWithPdfLib } from "./pdf-lib-fallback";

const execFileAsync = promisify(execFile);

export interface AgreementAcceptanceReport {
  passed: boolean;
  page_count: number;
  checks: Record<string, boolean>;
  found_forbidden: string[];
  missing_anchors: string[];
  missing_values: string[];
  overflow_warnings: string[];
}

export interface GenerateAgreementResult {
  agreementId: string;
  agreementCode: string;
  versionNumber: number;
  unsignedStorageKey: string;
  acceptanceReport: AgreementAcceptanceReport;
  needsAdminReview: boolean;
  skippedDuplicate: boolean;
}

function formatDateDisplay(date: Date | string | null | undefined): string {
  if (!date) return "To be confirmed";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function formatInr(amount: number): string {
  return `INR ${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Generates (or returns existing unchanged) 12-page customer-specific unsigned Agreement PDF
 * from the untouched master NEW_AGREMENT_MASTER_v1.pdf template.
 * Prevents duplicate versions unless customer/subscription data changed or Admin requests regeneration.
 */
export async function generateClientAgreementPdf(params: {
  clientId: string;
  agreementDate?: Date;
  forceNewVersion?: boolean;
  raSignatureAuthorized?: boolean;
  actorType: "ADMIN" | "CLIENT" | "SYSTEM";
  actorId?: string;
}): Promise<GenerateAgreementResult> {
  const client = await prisma.client.findUnique({
    where: { id: params.clientId },
    include: {
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
      agreements: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
      },
    },
  });

  if (!client) throw new Error("Client not found");
  const sub = client.subscriptions[0];
  if (!sub || sub.isDraft) {
    throw new Error("Admin-approved non-draft subscription details are required before generating an agreement.");
  }

  const payment = client.payments[0];
  const kyc = client.kycRecords[0];

  if (!client.panEncrypted || !client.dobEncrypted) {
    throw new Error("Verified PAN and DOB are required before generating an agreement.");
  }

  const panPlain = decryptSensitive(client.panEncrypted);
  const dobPlain = decryptSensitive(client.dobEncrypted);

  const template = await prisma.agreementTemplate.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });
  if (!template) {
    throw new Error("Active Agreement Template not found. Run database seed first.");
  }

  const masterPdfPath = resolveStoragePath(template.storageKey);
  const effectiveAgreementDate = params.agreementDate ?? new Date();
  const agreementDateStr = formatDateDisplay(effectiveAgreementDate);

  const paymentModeParts = [
    payment?.paymentMode || "Online Non-Cash Mode",
    payment?.transactionReference ? `Ref: ${payment.transactionReference}` : null,
    payment?.paymentStatus ? `Status: ${payment.paymentStatus}` : null,
  ].filter(Boolean);

  const kycRefParts = [
    kyc?.isExistingKycAcceptable ? `KRA: ${kyc.kraStatus}` : `New KYC: ${kyc?.newKycStatus || "Completed"}`,
    kyc?.kraReference || kyc?.newKycReference || null,
  ].filter(Boolean);

  const deliveryChannel = sub.deliveryChannel || DEFAULT_DELIVERY_CHANNEL;
  const deliveryContact = sub.deliveryContact
    ? `${deliveryChannel} (${sub.deliveryContact})`
    : `${deliveryChannel} (${client.mobile})`;

  const pdfDataPayload = {
    agreement_date: agreementDateStr,
    client_full_name: client.fullName,
    pan_number: panPlain,
    dob: formatDateDisplay(dobPlain),
    address: client.address?.trim() || "As per KYC records",
    mobile: client.mobile,
    email: client.email,
    kyc_reference: kycRefParts.join(" | "),
    client_category: client.clientCategory || "Individual",
    package_name: `${sub.packageName} (${sub.segment})`,
    commencement_date: formatDateDisplay(sub.commencementDate),
    end_date: formatDateDisplay(sub.endDate),
    subscription_period: sub.durationLabel,
    agreed_fee: formatInr(sub.agreedFee),
    gst_amount: sub.gstAmount > 0 ? formatInr(sub.gstAmount) : "Nil / Inclusive",
    total_payable: formatInr(sub.totalPayable),
    payment_mode_ref: paymentModeParts.join(" | "),
    delivery_channel_contact: deliveryContact,
  };

  const dataHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(pdfDataPayload))
    .digest("hex");

  const existingAgreement = client.agreements[0];

  // Prevent accidental duplicate generation if latest version already matches dataHash
  if (
    existingAgreement &&
    !params.forceNewVersion &&
    existingAgreement.dataHash === dataHash &&
    existingAgreement.versions[0]?.acceptancePassed &&
    existingAgreement.status !== "CANCELLED"
  ) {
    return {
      agreementId: existingAgreement.id,
      agreementCode: existingAgreement.agreementCode,
      versionNumber: existingAgreement.currentVersion,
      unsignedStorageKey: existingAgreement.versions[0].unsignedStorageKey,
      acceptanceReport: JSON.parse(existingAgreement.versions[0].acceptanceReportJson),
      needsAdminReview: existingAgreement.needsAdminReview,
      skippedDuplicate: true,
    };
  }

  // Never silently alter an already signed agreement
  if (existingAgreement?.status === "SIGNED" && !params.forceNewVersion) {
    throw new Error(
      "Agreement is already SIGNED. Create a controlled new agreement version explicitly if terms changed."
    );
  }

  const agreementCode = existingAgreement?.agreementCode ?? (await generateAgreementCode());
  const nextVersion = existingAgreement ? existingAgreement.currentVersion + 1 : 1;

  const generatedDir = path.resolve(process.cwd(), "storage", "generated");
  fs.mkdirSync(generatedDir, { recursive: true });
  const outputFileName = `${agreementCode}_v${nextVersion}_unsigned_${Date.now()}.pdf`;
  const outputPdfPath = path.join(generatedDir, outputFileName);
  const unsignedStorageKey = path.posix.join("generated", outputFileName);

  const raSignatureAuthorized =
    params.raSignatureAuthorized ??
    existingAgreement?.raSignatureAuthorized ??
    (process.env.RA_SIGNATURE_DEFAULT_AUTHORIZED === "true");

  const pythonBin = process.env.PDF_PYTHON_BIN || ".venv/bin/python";
  const scriptPath = path.resolve(process.cwd(), "scripts", "pdf_engine.py");

  const enginePayload = JSON.stringify({
    mode: "generate_agreement",
    master_pdf: masterPdfPath,
    output_pdf: outputPdfPath,
    data: pdfDataPayload,
    ra_signature_authorized: raSignatureAuthorized,
    ra_signature_image_path: process.env.RA_SIGNATURE_IMAGE_PATH || null,
  });

  let engineResult: {
    output_sha256: string;
    overflow_warnings: string[];
    acceptance_report: AgreementAcceptanceReport;
  };

  try {
    const { stdout } = await execFileAsync(pythonBin, [scriptPath, enginePayload], {
      timeout: 45000,
      maxBuffer: 4 * 1024 * 1024,
    });
    engineResult = JSON.parse(stdout);
  } catch (pyErr) {
    console.warn(
      "[agreement-engine] Python PyMuPDF unavailable, falling back to pure-JS pdf-lib:",
      pyErr instanceof Error ? pyErr.message : String(pyErr)
    );
    engineResult = await generateAgreementWithPdfLib({
      masterPdfPath,
      outputPdfPath,
      data: pdfDataPayload,
      raSignatureAuthorized: raSignatureAuthorized,
    });
  }

  const report = engineResult.acceptance_report;
  const needsAdminReview = !report.passed || (engineResult.overflow_warnings?.length ?? 0) > 0;
  const agreementStatus = report.passed ? "GENERATED" : "FAILED";

  const createAgreementWithRetry = async () => {
    let codeToUse = agreementCode;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await prisma.agreement.create({
          data: {
            agreementCode: codeToUse,
            clientId: client.id,
            templateId: template.id,
            currentVersion: nextVersion,
            agreementDate: effectiveAgreementDate,
            status: agreementStatus,
            raSignatureAuthorized,
            dataHash,
            needsAdminReview,
            failureReason: report.passed
              ? null
              : `PDF acceptance checks failed: ${JSON.stringify(report.checks)}`,
          },
        });
      } catch (err: unknown) {
        const isUnique =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: string }).code === "P2002";
        if (!isUnique || attempt === 4) throw err;
        codeToUse = `${agreementCode}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      }
    }
    throw new Error("Unable to allocate unique agreement code.");
  };

  const agreementRecord = existingAgreement
    ? await prisma.agreement.update({
        where: { id: existingAgreement.id },
        data: {
          currentVersion: nextVersion,
          agreementDate: effectiveAgreementDate,
          status: agreementStatus,
          dataHash,
          needsAdminReview,
          failureReason: report.passed
            ? null
            : `PDF acceptance checks failed: ${JSON.stringify(report.checks)}`,
        },
      })
    : await createAgreementWithRetry();

  await prisma.agreementVersion.create({
    data: {
      agreementId: agreementRecord.id,
      versionNumber: nextVersion,
      unsignedStorageKey,
      unsignedSha256: engineResult.output_sha256,
      acceptancePassed: report.passed,
      acceptanceReportJson: JSON.stringify(report),
      overflowWarningsJson: JSON.stringify(engineResult.overflow_warnings ?? []),
      dataSnapshotJson: JSON.stringify({
        ...pdfDataPayload,
        pan_number: client.panMasked || "MASKED",
      }),
    },
  });

  await prisma.agreementSigningEvent.create({
    data: {
      agreementId: agreementRecord.id,
      eventType: report.passed ? "AGREEMENT_GENERATED" : "AGREEMENT_ACCEPTANCE_FAILED",
      source: params.actorType,
      status: agreementStatus,
      detailsJson: JSON.stringify({ versionNumber: nextVersion, report }),
    },
  });

  await prisma.client.update({
    where: { id: client.id },
    data: {
      agreementSigned: false,
      agreementSignedAt: null,
      activatedAt: null,
      status: report.passed ? "AGREEMENT_GENERATED" : "FAILED",
      blockedReason: report.passed
        ? null
        : "Generated agreement failed acceptance validation checks.",
    },
  });

  await recordAuditLog({
    actorType: params.actorType,
    actorId: params.actorId,
    action: "AGREEMENT_PDF_GENERATED",
    entityType: "Agreement",
    entityId: agreementRecord.id,
    clientId: client.id,
    details: {
      agreementCode,
      versionNumber: nextVersion,
      acceptancePassed: report.passed,
      needsAdminReview,
    },
  });

  return {
    agreementId: agreementRecord.id,
    agreementCode,
    versionNumber: nextVersion,
    unsignedStorageKey,
    acceptanceReport: report,
    needsAdminReview,
    skippedDuplicate: false,
  };
}
