import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { encryptSensitive, hashPan, maskPan } from "@/lib/crypto";
import { panConfirmSchema } from "@/lib/validation";
import { verifyPanWithProvider } from "@/lib/integrations/pan-verification";
import { computeNameSimilarity, normalizeDobToIso } from "@/lib/integrations/pan-matching";
import { checkExistingKycCvlKra } from "@/lib/integrations/cvl-kra";
import { getKycWorkflowRules, recordKraDocumentArtifact } from "@/lib/integrations/kyc-helpers";
import { startNewKycSession, NEW_KYC_STEPS } from "@/lib/integrations/new-kyc";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { notifyKycUpdate } from "@/lib/integrations/notifications";
import { recordAuditLog } from "@/lib/audit";
import {
  PortalError,
  normalizeLegalName,
  requireVerifiedPortalContext,
  syncClientLegalNameEverywhere,
} from "@/lib/portal-auth";
import { resolvePublicAppUrl } from "@/lib/app-url";
import {
  computeFiveYearRetentionDate,
  extractClientIp,
  maskSensitivePayload,
} from "@/lib/pii-mask";

const updatePortalNameSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or less.")
    .refine(
      (v) => /[A-Za-z]{2}/.test(v),
      "Please enter a valid full name containing alphabetic characters."
    ),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { token } = await context.params;
    const { client } = await requireVerifiedPortalContext(token);

    if (client.panVerified || client.agreementSigned) {
      return NextResponse.json(
        { error: "Name cannot be changed after PAN verification or Agreement signing." },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = updatePortalNameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter a valid full name." },
        { status: 400 }
      );
    }

    const clientIp = extractClientIp(req);
    const updatedName = await syncClientLegalNameEverywhere({
      clientId: client.id,
      userId: client.userId,
      previousName: client.fullName,
      newName: parsed.data.fullName,
      clearBlockedMismatch: true,
      actorEmail: client.email,
      ipAddress: clientIp,
      userAgent: req.headers.get("user-agent"),
      reason: "CLIENT_EDITED_NAME_BEFORE_PAN_VERIFICATION",
    });

    return NextResponse.json({
      success: true,
      fullName: updatedName,
      message: `Name saved as "${updatedName}" across your client profile.`,
    });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("PATCH /api/portal/[token]/pan-verify error:", err);
    return NextResponse.json({ error: "Failed to save updated client name" }, { status: 500 });
  }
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

    const body = await req.json();
    const parsed = panConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid PAN details" },
        { status: 400 }
      );
    }

    const { panNumber, printedName, dob, manualCorrectionFlag, panDocumentId } = parsed.data;
    const normalizedDobIso = normalizeDobToIso(dob);
    if (!normalizedDobIso) {
      return NextResponse.json(
        { error: "Please enter a valid Date of Birth (YYYY-MM-DD)." },
        { status: 422 }
      );
    }
    const dobDate = new Date(`${normalizedDobIso}T00:00:00.000Z`);
    const today = new Date();
    const ageYears =
      (today.getTime() - dobDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(dobDate.getTime()) || dobDate > today || ageYears < 18 || ageYears > 110) {
      return NextResponse.json(
        { error: "Please enter a valid Date of Birth (applicant must be 18+ years old)." },
        { status: 422 }
      );
    }

    const clientIp = extractClientIp(req);
    const consentTimestamp = new Date();
    const retentionUntil = computeFiveYearRetentionDate(consentTimestamp);
    const panHashVal = hashPan(panNumber);
    const panMaskedVal = maskPan(panNumber);

    // Prevent duplicate PAN across different active clients
    const duplicatePanClient = await prisma.client.findFirst({
      where: {
        id: { not: client.id },
        deletedAt: null,
        status: { notIn: ["REJECTED", "EXPIRED"] },
        panHash: panHashVal,
      },
      select: { registrationId: true },
    });
    if (duplicatePanClient) {
      return NextResponse.json(
        {
          error: `This PAN is already associated with another active onboarding record (${duplicatePanClient.registrationId}). Contact Admin if this is unexpected.`,
        },
        { status: 409 }
      );
    }

    // Encrypt PAN and DOB before storing
    const panEncrypted = encryptSensitive(panNumber);
    const dobEncrypted = encryptSensitive(dob);

    await prisma.client.update({
      where: { id: client.id },
      data: {
        panEncrypted,
        panHash: panHashVal,
        panMasked: panMaskedVal,
        dobEncrypted,
        status: "PAN_VERIFICATION_PENDING",
      },
    });

    if (panDocumentId) {
      const uploadedPanDoc = await prisma.panDocument.findFirst({
        where: { id: panDocumentId, clientId: client.id },
      });
      if (uploadedPanDoc && !manualCorrectionFlag) {
        if (
          uploadedPanDoc.extractedPanMasked &&
          uploadedPanDoc.extractedPanMasked !== panMaskedVal
        ) {
          return NextResponse.json(
            {
              error: `Entered PAN (${panMaskedVal}) does not match OCR extracted PAN (${uploadedPanDoc.extractedPanMasked}) from your uploaded card. Re-upload the correct PAN card or tick manual correction.`,
            },
            { status: 422 }
          );
        }
        const ocrDobIso = normalizeDobToIso(uploadedPanDoc.extractedDob);
        if (ocrDobIso && ocrDobIso !== normalizedDobIso) {
          return NextResponse.json(
            {
              error: `Entered Date of Birth (${normalizedDobIso}) does not match the DOB extracted from your uploaded PAN card (${ocrDobIso}). Re-upload or verify your DOB.`,
            },
            { status: 422 }
          );
        }
        if (
          uploadedPanDoc.extractedName &&
          computeNameSimilarity(uploadedPanDoc.extractedName, printedName) < 0.6
        ) {
          return NextResponse.json(
            {
              error: `Entered Printed Name ("${printedName}") does not match the name on your uploaded PAN card ("${uploadedPanDoc.extractedName}").`,
            },
            { status: 422 }
          );
        }
      }

      await prisma.panDocument.updateMany({
        where: { id: panDocumentId, clientId: client.id },
        data: {
          confirmedPanMasked: panMaskedVal,
          confirmedName: printedName,
          confirmedDob: dob,
          manualCorrectionFlag,
          flaggedForReview: manualCorrectionFlag,
        },
      });
    }

    // 1. Authorized PAN & DOB Verification
    const panIdemKey = `pan_${client.id}_${panHashVal}_${dob}_${Date.now()}`;
    const panVerifyRes = await verifyPanWithProvider({
      panNumber,
      dob,
      fullName: printedName,
      idempotencyKey: panIdemKey,
    });

    await prisma.panVerificationLog.create({
      data: {
        clientId: client.id,
        provider: panVerifyRes.provider,
        mode: panVerifyRes.mode,
        providerRef: panVerifyRes.providerRef,
        idempotencyKey: panIdemKey,
        status: panVerifyRes.status,
        panMatch: panVerifyRes.panMatch,
        dobMatch: panVerifyRes.dobMatch,
        nameMatchScore: panVerifyRes.nameMatchScore,
        failureReason: panVerifyRes.failureReason ?? null,
        responseMetaJson: JSON.stringify(panVerifyRes.meta),
      },
    });

    const panOk = panVerifyRes.status === "VERIFIED" || panVerifyRes.status === "TEST_VERIFIED";
    const ownerNameMismatch =
      panOk && computeNameSimilarity(printedName, client.fullName) < 0.6;

    if (!panOk || ownerNameMismatch) {
      const failureMsg = ownerNameMismatch
        ? `Printed Name on PAN ("${printedName}") does not match your registered name ("${client.fullName}"). First click "Change Name" above and click "Save Name" to update your profile to your PAN name, then verify PAN.`
        : panVerifyRes.failureReason || "PAN and Date of Birth verification failed.";
      await prisma.client.update({
        where: { id: client.id },
        data: {
          panVerified: false,
          status: "PAN_PENDING",
          blockedReason: failureMsg,
        },
      });
      return NextResponse.json(
        {
          error: failureMsg,
          status: ownerNameMismatch ? "MISMATCH" : panVerifyRes.status,
        },
        { status: 422 }
      );
    }

    await prisma.client.update({
      where: { id: client.id },
      data: {
        panVerified: true,
        panVerifiedAt: new Date(),
        status: "PAN_VERIFIED",
        blockedReason: null,
      },
    });

    const normalizedVerifiedPanName = normalizeLegalName(printedName);
    const effectiveVerifiedName =
      normalizedVerifiedPanName.length >= 2
        ? await syncClientLegalNameEverywhere({
            clientId: client.id,
            userId: client.userId,
            previousName: client.fullName,
            newName: normalizedVerifiedPanName,
            actorEmail: client.email,
            ipAddress: clientIp,
            userAgent: req.headers.get("user-agent"),
            reason: "SYNCED_TO_VERIFIED_PAN_NAME",
          })
        : client.fullName;

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: client.email,
      action: "PAN_VERIFIED",
      entityType: "Client",
      entityId: client.id,
      clientId: client.id,
      ipAddress: clientIp,
      userAgent: req.headers.get("user-agent"),
      details: {
        panStatus: panVerifyRes.status,
        mode: panVerifyRes.mode,
        consentTimestamp: consentTimestamp.toISOString(),
        retentionUntil: retentionUntil.toISOString(),
      },
    });

    // 2. KRA [CVL / NDML / CAMS] Search + Document Fetch & Download
    const workflowRules = await getKycWorkflowRules();
    const kraIdemKey = `kra_${client.id}_${panHashVal}_${Date.now()}`;
    const kraRes = await checkExistingKycCvlKra({
      panNumber,
      dob,
      idempotencyKey: kraIdemKey,
      kraAgency: parsed.data.kraAgency || workflowRules.defaultKraAgency,
      fullName: effectiveVerifiedName,
      mobile: client.mobile,
    });

    const mustRunEndToEndKyc = !kraRes.isAcceptable || workflowRules.alwaysRequireEndToEndKyc;

    const kycRecord = await prisma.kycRecord.create({
      data: {
        clientId: client.id,
        panVerificationStatus: panVerifyRes.status,
        kraProvider: kraRes.kraAgency ? `${kraRes.provider}:${kraRes.kraAgency}` : kraRes.provider,
        kraStatus: kraRes.kraStatusCode,
        kraReference: kraRes.kraReference,
        kraCheckedAt: new Date(),
        digioRequestId: kraRes.digioRequestId ?? null,
        clientIp,
        consentTimestamp,
        retentionUntil,
        isExistingKycAcceptable: kraRes.isAcceptable,
        newKycRequired: mustRunEndToEndKyc,
        newKycStatus: mustRunEndToEndKyc ? "IN_PROGRESS" : "NOT_STARTED",
      },
    });

    await prisma.kycProviderLog.create({
      data: {
        kycRecordId: kycRecord.id,
        clientId: client.id,
        provider: kraRes.provider,
        mode: kraRes.mode,
        action: kraRes.provider.startsWith("DIGIO") ? "DIGIO_KRA_CHECK" : "CVL_KRA_CHECK",
        providerRef: kraRes.kraReference,
        idempotencyKey: kraIdemKey,
        status: kraRes.outcome,
        rawStatusCode: kraRes.kraStatusCode,
        failureReason: kraRes.failureReason ?? null,
        payloadMetaJson: JSON.stringify(maskSensitivePayload(kraRes.meta)),
      },
    });

    const kraDoc = await recordKraDocumentArtifact({
      kycRecordId: kycRecord.id,
      clientId: client.id,
      kraRes,
      idempotencyKey: kraIdemKey,
    });

    // Branch A: KRA Validated + Document Downloaded & End-to-End KYC not forced -> Generate Consent Agreement
    if (kraRes.outcome === "KYC_EXISTING_FOUND" && kraRes.isAcceptable && !workflowRules.alwaysRequireEndToEndKyc) {
      await prisma.kycRecord.update({
        where: { id: kycRecord.id },
        data: { completedAt: new Date() },
      });

      await prisma.client.update({
        where: { id: client.id },
        data: {
          kycCompleted: true,
          kycCompletedAt: new Date(),
          status: "KYC_COMPLETED",
          blockedReason: null,
        },
      });

      await notifyKycUpdate({
        clientId: client.id,
        fullName: effectiveVerifiedName,
        email: client.email,
        kycStatusLabel: `Existing KYC Verified via ${kraRes.kraAgency || "CVL"} KRA (${kraRes.kraStatusCode})`,
        details: `Reference: ${kraRes.kraReference || "N/A"}. KRA document downloaded. Proceeding to Consent Agreement signature.`,
      });

      const agreement = await generateClientAgreementPdf({
        clientId: client.id,
        actorType: "SYSTEM",
      });

      return NextResponse.json({
        success: true,
        panStatus: panVerifyRes.status,
        kycBranch: "EXISTING_KYC_FOUND",
        kraAgency: kraRes.kraAgency || "CVL",
        kraStatus: kraRes.kraStatusCode,
        kraReference: kraRes.kraReference,
        kraDocumentDownloadUrl: kraDoc.downloadUrl,
        kraDocumentFileName: kraDoc.fileName,
        agreementGenerated: agreement.acceptanceReport.passed,
        agreementCode: agreement.agreementCode,
      });
    }

    // Branch B1/B2: Missing/Incomplete OR KRA API unavailable -> Initiate End-to-End KYC (or manual review if disabled)
    const kraWasUnavailable =
      kraRes.outcome === "API_UNAVAILABLE" || kraRes.outcome === "NOT_CONFIGURED";
    const newKycIdem = `newkyc_${client.id}_${crypto.randomBytes(5).toString("hex")}`;
    const appUrl = resolvePublicAppUrl(req);
    const newKycSession = await startNewKycSession({
      clientId: client.id,
      fullName: effectiveVerifiedName,
      email: client.email,
      mobile: client.mobile,
      idempotencyKey: newKycIdem,
      callbackUrl: `${appUrl}/digio-callback?token=${encodeURIComponent(token)}&type=kyc`,
    });

    if (kraWasUnavailable && newKycSession.status === "PENDING_MANUAL_VERIFICATION") {
      await prisma.kycRecord.update({
        where: { id: kycRecord.id },
        data: {
          newKycStatus: "PENDING_MANUAL_VERIFICATION",
          failureReason: kraRes.failureReason,
        },
      });
      await prisma.client.update({
        where: { id: client.id },
        data: {
          status: "KYC_PENDING",
          blockedReason: kraRes.failureReason || "KRA check unavailable.",
        },
      });
      return NextResponse.json({
        success: true,
        panStatus: panVerifyRes.status,
        kycBranch: "KRA_UNAVAILABLE",
        kraAgency: kraRes.kraAgency || null,
        kraStatus: kraRes.kraStatusCode,
        message: kraRes.failureReason,
      });
    }

    await prisma.kycRecord.update({
      where: { id: kycRecord.id },
      data: {
        newKycMethod:
          newKycSession.status === "PENDING_MANUAL_VERIFICATION"
            ? "MANUAL_REVIEW"
            : newKycSession.provider.startsWith("DIGIO")
              ? "DIGIO_KYC"
              : "DIGILOCKER",
        newKycStatus: newKycSession.status,
        newKycReference: newKycSession.providerRef,
        digioRequestId:
          newKycSession.provider.startsWith("DIGIO")
            ? newKycSession.providerRef
            : kycRecord.digioRequestId,
        currentStep: NEW_KYC_STEPS[1],
        completedStepsJson: JSON.stringify(["PAN_VERIFICATION"]),
        failureReason:
          newKycSession.status === "PENDING_MANUAL_VERIFICATION" ? newKycSession.message : null,
      },
    });

    await prisma.kycProviderLog.create({
      data: {
        kycRecordId: kycRecord.id,
        clientId: client.id,
        provider: newKycSession.provider,
        mode: newKycSession.mode === "SANDBOX" ? "SANDBOX" : "LIVE",
        action: "NEW_KYC_INITIATED",
        providerRef: newKycSession.providerRef,
        idempotencyKey: newKycIdem,
        status: newKycSession.status,
        payloadMetaJson: JSON.stringify({
          message: newKycSession.message,
          authorizationUrl: newKycSession.authorizationUrl ?? null,
        }),
      },
    });

    await prisma.client.update({
      where: { id: client.id },
      data: {
        status: "NEW_KYC_IN_PROGRESS",
        blockedReason:
          newKycSession.status === "PENDING_MANUAL_VERIFICATION" ? newKycSession.message : null,
      },
    });

    await notifyKycUpdate({
      clientId: client.id,
      fullName: effectiveVerifiedName,
      email: client.email,
      kycStatusLabel: "New KYC Required",
      details: `Existing KRA status (${kraRes.kraStatusCode}) requires completing the New KYC workflow.`,
    });

    return NextResponse.json({
      success: true,
      panStatus: panVerifyRes.status,
      kycBranch: "NEW_KYC_REQUIRED",
      kraStatus: kraRes.kraStatusCode,
      newKycStatus: newKycSession.status,
      authorizationUrl: newKycSession.authorizationUrl,
      message: newKycSession.message,
    });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/portal/[token]/pan-verify error:", err);
    return NextResponse.json({ error: "PAN & KYC verification failed" }, { status: 500 });
  }
}
