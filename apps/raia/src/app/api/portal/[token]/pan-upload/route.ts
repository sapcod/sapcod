import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { maskPan, signFileToken } from "@/lib/crypto";
import {
  savePrivateFile,
  scanUploadedBuffer,
  validatePanFileBuffer,
} from "@/lib/storage";
import { extractPanDetails } from "@/lib/integrations/pan-ocr";
import { recordAuditLog } from "@/lib/audit";
import { PortalError, requireVerifiedPortalContext } from "@/lib/portal-auth";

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

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a PAN card image or PDF." }, { status: 400 });
    }

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    const validation = validatePanFileBuffer(buffer, file.type);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.reason }, { status: 400 });
    }

    const scanResult = await scanUploadedBuffer(buffer);
    if (scanResult.status === "INFECTED") {
      return NextResponse.json(
        { error: "Uploaded file failed security scan." },
        { status: 400 }
      );
    }

    const saved = savePrivateFile("uploads", file.name || "pan_card", buffer);
    const ocr = await extractPanDetails(buffer, file.type);

    const panDoc = await prisma.panDocument.create({
      data: {
        clientId: client.id,
        storageKey: saved.storageKey,
        originalFileName: file.name || "pan_card",
        mimeType: file.type,
        sizeBytes: buffer.length,
        sha256: saved.sha256,
        scanStatus: scanResult.status,
        ocrStatus: ocr.status,
        ocrProvider: ocr.provider,
        ocrConfidence: ocr.confidence,
        extractedPanMasked: ocr.extractedPan ? maskPan(ocr.extractedPan) : null,
        extractedName: ocr.extractedName,
        extractedDob: ocr.extractedDob,
        flaggedForReview: ocr.status !== "SUCCEEDED",
      },
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: client.email,
      action: "PAN_DOCUMENT_UPLOADED_AND_SCANNED",
      entityType: "PanDocument",
      entityId: panDoc.id,
      clientId: client.id,
      details: {
        ocrStatus: ocr.status,
        ocrProvider: ocr.provider,
        scanStatus: scanResult.status,
      },
    });

    const previewToken = signFileToken({
      storageKey: saved.storageKey,
      fileName: file.name || "pan_card",
      mimeType: file.type,
      ttlSeconds: 300,
      subjectId: client.id,
    });

    return NextResponse.json({
      success: true,
      panDocumentId: panDoc.id,
      previewUrl: `/api/files/download?token=${encodeURIComponent(previewToken)}&inline=1`,
      ocr: {
        status: ocr.status,
        provider: ocr.provider,
        confidence: ocr.confidence,
        // Return extracted values to the authenticated customer for confirmation/correction
        extractedPan: ocr.extractedPan,
        extractedName: ocr.extractedName,
        extractedDob: ocr.extractedDob,
        warnings: ocr.warnings,
      },
    });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/portal/[token]/pan-upload error:", err);
    return NextResponse.json({ error: "PAN upload failed" }, { status: 500 });
  }
}
