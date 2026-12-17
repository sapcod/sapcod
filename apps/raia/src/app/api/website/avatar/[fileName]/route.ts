import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { readPrivateFile } from "@/lib/storage";

const ALLOWED_WA_AVATAR_RE = /^[0-9]+_[0-9a-f]+_wa_[a-zA-Z0-9._-]+\.(jpg|png|webp)$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ fileName: string }> }
) {
  const { fileName } = await context.params;
  const safeBase = path.basename(fileName || "");
  if (!ALLOWED_WA_AVATAR_RE.test(safeBase)) {
    return NextResponse.json({ error: "Invalid avatar asset." }, { status: 400 });
  }

  try {
    const buf = readPrivateFile(path.posix.join("avatars", safeBase));
    const lower = safeBase.toLowerCase();
    const contentType = lower.endsWith(".png")
      ? "image/png"
      : lower.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Avatar not found" }, { status: 404 });
  }
}
