import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { saveWhatsappAvatarImageFromFile } from "@/lib/client-profile-image";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const formData = await req.formData();
    const agentId = String(formData.get("agentId") || "header").trim();

    const result = await saveWhatsappAvatarImageFromFile({
      file: formData.get("file"),
      agentId,
      actorId: admin.adminId,
      actorEmail: admin.email,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      success: true,
      avatarUrl: result.avatarUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/website/whatsapp-avatar error:", err);
    return NextResponse.json({ error: "Failed to upload WhatsApp profile image." }, { status: 500 });
  }
}
