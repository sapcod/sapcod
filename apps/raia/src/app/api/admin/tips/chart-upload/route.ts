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
    const admin = await requireAdmin("ADMIN");
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Select a PNG, JPG, WebP, or GIF chart image." },
        { status: 400 }
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const check = validateBannerImageBuffer(buffer, file.type);
    if (!check.valid) {
      return NextResponse.json({ error: check.reason || "Invalid chart image." }, { status: 400 });
    }

    const saved = savePrivateFile("tip-charts", file.name || "chart.png", buffer);
    const baseFileName = path.posix.basename(saved.storageKey);
    const chartUrl = `/api/tips/chart/${encodeURIComponent(baseFileName)}`;

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "MARKET_TIP_CHART_UPLOADED",
      entityType: "MarketTip",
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
        chartImageUrl: chartUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/tips/chart-upload error:", err);
    return NextResponse.json({ error: "Failed to upload tip chart image." }, { status: 500 });
  }
}
