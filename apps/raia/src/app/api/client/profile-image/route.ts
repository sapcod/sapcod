import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, requireClientPortalSession, AuthError } from "@/lib/auth";
import { uploadClientProfileImageFromFile } from "@/lib/client-profile-image";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireClientPortalSession();
    const formData = await req.formData();
    const result = await uploadClientProfileImageFromFile({
      clientId: session.clientId,
      file: formData.get("file"),
      actorType: "CLIENT",
      actorId: session.clientId,
      actorEmail: session.email,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, profileImageUrl: result.profileImageUrl });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/client/profile-image error:", err);
    return NextResponse.json({ error: "Failed to upload profile image." }, { status: 500 });
  }
}
