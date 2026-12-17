import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { readPrivateFile } from "@/lib/storage";
import { requireAdmin, requireClientPortalSession } from "@/lib/auth";

function inferChartMime(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

async function isAuthorizedViewer(): Promise<boolean> {
  try {
    await requireAdmin("VIEWER");
    return true;
  } catch {
    try {
      await requireClientPortalSession();
      return true;
    } catch {
      return false;
    }
  }
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const authorized = await isAuthorizedViewer();
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { filename } = await context.params;
  const clean = path.posix.basename(decodeURIComponent(filename || "")).trim();
  if (!clean || !/^[a-zA-Z0-9._-]+$/.test(clean)) {
    return NextResponse.json({ error: "Invalid chart filename." }, { status: 400 });
  }

  try {
    const buffer = readPrivateFile(`tip-charts/${clean}`);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": inferChartMime(clean),
        "Cache-Control": "private, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Chart image not found." }, { status: 404 });
  }
}
