import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { uploadStaffProfileImageFromFile } from "@/lib/client-profile-image";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdmin("VIEWER");
    const formData = await req.formData();
    const result = await uploadStaffProfileImageFromFile({
      targetAdminId: session.adminId,
      file: formData.get("file"),
      actorId: session.adminId,
      actorEmail: session.email,
      source: "STAFF_SELF",
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      profileImageUrl: result.profileImageUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/staff/profile-image error:", err);
    return NextResponse.json({ error: "Failed to upload profile image." }, { status: 500 });
  }
}
