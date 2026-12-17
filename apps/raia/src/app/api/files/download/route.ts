import { NextRequest, NextResponse } from "next/server";
import { verifyFileToken } from "@/lib/crypto";
import { readPrivateFile } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const inline = req.nextUrl.searchParams.get("inline") === "1";

  if (!token) {
    return NextResponse.json({ error: "Missing download token" }, { status: 400 });
  }

  const verified = verifyFileToken(token);
  if (!verified) {
    return NextResponse.json(
      { error: "Download link is invalid or expired." },
      { status: 403 }
    );
  }

  try {
    const buf = readPrivateFile(verified.storageKey);
    const disposition = inline ? "inline" : "attachment";
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": verified.mimeType,
        "Content-Disposition": `${disposition}; filename="${verified.fileName.replace(/"/g, "")}"`,
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
