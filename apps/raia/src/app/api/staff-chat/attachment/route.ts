import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { validateAndSaveAttachment } from "@/lib/chat-attachments";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    await requireAdmin("VIEWER");
    const formData = await req.formData();
    const result = await validateAndSaveAttachment(formData.get("file"), "chat-attachments");

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, attachment: result.attachment });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/staff-chat/attachment error:", err);
    return NextResponse.json({ error: "Failed to upload chat attachment." }, { status: 500 });
  }
}
