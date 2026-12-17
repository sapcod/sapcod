import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { savePrivateFile, validateBannerImageBuffer } from "@/lib/storage";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin();
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Select a PNG, JPG, WebP, or GIF banner image." }, { status: 400 });
    }

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const check = validateBannerImageBuffer(buffer, file.type);
    if (!check.valid) {
      return NextResponse.json({ error: check.reason || "Invalid banner image." }, { status: 400 });
    }

    const saved = savePrivateFile("banners", file.name || "banner.png", buffer);
    const baseFileName = path.posix.basename(saved.storageKey);
    const publicUrl = `/api/affiliate/banner/${encodeURIComponent(baseFileName)}`;

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "AFFILIATE_BANNER_IMAGE_UPLOADED",
      entityType: "AffiliateAsset",
      details: {
        fileName: baseFileName,
        mimeType: check.detectedMime,
        bytes: buffer.length,
      },
    });

    return NextResponse.json(
      {
        success: true,
        fileName: baseFileName,
        storageKey: saved.storageKey,
        imageUrl: publicUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/affiliates/banner-upload error:", err);
    return NextResponse.json({ error: "Failed to upload banner creative." }, { status: 500 });
  }
}
