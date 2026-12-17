import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readPrivateFile } from "@/lib/storage";

function inferMimeFromKey(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const pkg = await prisma.package.findUnique({
      where: { id },
      select: { imageStorageKey: true },
    });

    if (!pkg?.imageStorageKey) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const buf = readPrivateFile(pkg.imageStorageKey);
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": inferMimeFromKey(pkg.imageStorageKey),
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
