import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { serializePackageView } from "@/lib/package-utils";
import { adminPackagePayloadSchema, derivePrimaryTierFields } from "@/lib/admin-package-schema";

export async function PATCH(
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

    const body = await req.json();

    // Quick visibility toggle support
    if (typeof body.isActive === "boolean" && Object.keys(body).length === 1) {
      const updated = await prisma.package.update({
        where: { id },
        data: { isActive: body.isActive },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: session.adminId,
        actorEmail: session.email,
        action: "PACKAGE_STATUS_TOGGLED",
        entityType: "Package",
        entityId: id,
        details: { isActive: body.isActive },
      });
      return NextResponse.json({ package: serializePackageView(updated) });
    }

    const parsed = adminPackagePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid plan fields." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const primary = derivePrimaryTierFields(d.tiers);
    if (primary.baseFee <= 0) {
      return NextResponse.json(
        { error: "At least one duration (1, 3, 6, or 12 Months) must have a price above ₹0." },
        { status: 400 }
      );
    }

    const updated = await prisma.package.update({
      where: { id },
      data: {
        name: d.name,
        segment: d.segment,
        description: d.description || null,
        badgeText: d.badgeText || null,
        imageUrl: d.imageUrl || null,
        gstRate: d.gstRate,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
        highlightsJson: JSON.stringify(d.highlights),
        ...primary,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "PACKAGE_UPDATED",
      entityType: "Package",
      entityId: id,
      details: { name: updated.name, segment: updated.segment, baseFee: updated.baseFee },
    });

    return NextResponse.json({ package: serializePackageView(updated) });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/packages/[id] error:", err);
    return NextResponse.json({ error: "Failed to update plan." }, { status: 500 });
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

    const existing = await prisma.package.findUnique({
      where: { id },
      include: {
        _count: { select: { subscriptions: true, registrations: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    if (existing._count.subscriptions > 0 || existing._count.registrations > 0) {
      await prisma.package.update({
        where: { id },
        data: { isActive: false },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: session.adminId,
        actorEmail: session.email,
        action: "PACKAGE_ARCHIVED",
        entityType: "Package",
        entityId: id,
        details: { reason: "Referenced by existing clients/registrations" },
      });
      return NextResponse.json({ archived: true, deleted: false });
    }

    await prisma.package.delete({ where: { id } });
    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "PACKAGE_DELETED",
      entityType: "Package",
      entityId: id,
      details: { code: existing.code, name: existing.name },
    });
    return NextResponse.json({ deleted: true, archived: false });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/admin/packages/[id] error:", err);
    return NextResponse.json({ error: "Failed to remove plan." }, { status: 500 });
  }
}
