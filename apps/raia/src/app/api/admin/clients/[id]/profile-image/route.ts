import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requireAdminRoleIn } from "@/lib/auth";
import { uploadClientProfileImageFromFile } from "@/lib/client-profile-image";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);
    const { id } = await context.params;
    const formData = await req.formData();

    const result = await uploadClientProfileImageFromFile({
      clientId: id,
      file: formData.get("file"),
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, profileImageUrl: result.profileImageUrl });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/clients/[id]/profile-image error:", err);
    return NextResponse.json({ error: "Failed to upload client profile image." }, { status: 500 });
  }
}
