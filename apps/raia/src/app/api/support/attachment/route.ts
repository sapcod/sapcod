import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, getAdminSession, getClientPortalSession } from "@/lib/auth";
import { validateAndSaveAttachment } from "@/lib/chat-attachments";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await getAdminSession();
    const client = admin ? null : await getClientPortalSession();
    if (!admin && !client) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const formData = await req.formData();
    const result = await validateAndSaveAttachment(formData.get("file"), "support-attachments");

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, attachment: result.attachment });
  } catch (err) {
    console.error("POST /api/support/attachment error:", err);
    return NextResponse.json({ error: "Failed to upload support attachment." }, { status: 500 });
  }
}
