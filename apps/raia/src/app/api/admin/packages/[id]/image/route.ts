import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { savePrivateFile, validatePlanImageBuffer } from "@/lib/storage";
import { serializePackageView } from "@/lib/package-utils";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const { id } = await context.params;
    const existing = await prisma.package.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Upload a valid image file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const check = validatePlanImageBuffer(buffer, file.type);
    if (!check.valid) {
      return NextResponse.json({ error: check.reason || "Invalid image file." }, { status: 400 });
    }

    const stored = savePrivateFile("plans", file.name || `${existing.code}.jpg`, buffer);
    const updated = await prisma.package.update({
      where: { id },
      data: { imageStorageKey: stored.storageKey },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "PACKAGE_IMAGE_UPLOADED",
      entityType: "Package",
      entityId: id,
    });

    return NextResponse.json({ package: serializePackageView(updated) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/packages/[id]/image error:", err);
    return NextResponse.json({ error: "Failed to upload plan photo." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const { id } = await context.params;
    const updated = await prisma.package.update({
      where: { id },
      data: { imageStorageKey: null, imageUrl: null },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "PACKAGE_IMAGE_REMOVED",
      entityType: "Package",
      entityId: id,
    });

    return NextResponse.json({ package: serializePackageView(updated) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/admin/packages/[id]/image error:", err);
    return NextResponse.json({ error: "Failed to clear plan photo." }, { status: 500 });
  }
}
