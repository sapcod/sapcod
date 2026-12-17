import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertSameOrigin, requireAdminRoleIn } from "@/lib/auth";
import { signFileToken } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";

const signUrlSchema = z.object({
  storageKey: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine(
      (k) => !k.includes("..") && !k.startsWith("/") && !k.startsWith("\\"),
      "Invalid storage key path"
    ),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().max(120).optional(),
  clientId: z.string().trim().max(100).optional(),
  inline: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);
    const parsed = signUrlSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "storageKey and fileName are required" },
        { status: 400 }
      );
    }
    const body = parsed.data;

    const token = signFileToken({
      storageKey: body.storageKey,
      fileName: body.fileName,
      mimeType: body.mimeType || "application/pdf",
      ttlSeconds: 300,
      subjectId: admin.adminId,
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "PRIVATE_FILE_URL_SIGNED",
      entityType: "PrivateFile",
      entityId: body.storageKey,
      clientId: body.clientId ?? null,
    });

    const url = `/api/files/download?token=${encodeURIComponent(token)}${body.inline ? "&inline=1" : ""}`;
    return NextResponse.json({ url, expiresInSeconds: 300 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to sign file URL" }, { status: 500 });
  }
}
