import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { readPrivateFile } from "@/lib/storage";

function inferBannerMime(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const clean = path.posix.basename(decodeURIComponent(filename || "")).trim();
  if (!clean || !/^[a-zA-Z0-9._-]+$/.test(clean)) {
    return NextResponse.json({ error: "Invalid banner image filename." }, { status: 400 });
  }

  try {
    const buffer = readPrivateFile(`banners/${clean}`);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": inferBannerMime(clean),
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Banner creative not found." }, { status: 404 });
  }
}
