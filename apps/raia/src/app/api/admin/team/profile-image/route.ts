import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { uploadStaffProfileImageFromFile } from "@/lib/client-profile-image";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const formData = await req.formData();
    const staffId = String(formData.get("staffId") || "").trim();
    if (!staffId) {
      return NextResponse.json({ error: "Staff ID is required." }, { status: 400 });
    }

    const result = await uploadStaffProfileImageFromFile({
      targetAdminId: staffId,
      file: formData.get("file"),
      actorId: admin.adminId,
      actorEmail: admin.email,
      source: "ADMIN_TEAM",
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      staffId,
      profileImageUrl: result.profileImageUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/team/profile-image error:", err);
    return NextResponse.json({ error: "Failed to update staff photo." }, { status: 500 });
  }
}
