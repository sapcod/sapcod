import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { serializePackageView } from "@/lib/package-utils";
import {
  adminPackagePayloadSchema,
  derivePrimaryTierFields,
} from "@/lib/admin-package-schema";

function buildNormalizedCode(rawCode: string | null | undefined, name: string): string {
  const base = (rawCode || name)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28);
  return `${base || "PLAN"}_${Date.now().toString().slice(-4)}`;
}

export async function GET() {
  try {
    await requireAdmin("VIEWER");
    const raw = await prisma.package.findMany({
      orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
      include: {
        _count: {
          select: { subscriptions: true, registrations: true },
        },
      },
    });
    const packages = raw.map((pkg) => ({
      ...serializePackageView(pkg),
      subscriptionCount: pkg._count.subscriptions,
      registrationCount: pkg._count.registrations,
    }));
    return NextResponse.json({ packages });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/packages error:", err);
    return NextResponse.json({ error: "Failed to load plans." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const body = await req.json();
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

    const requestedCode = (d.code || "")
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, "_")
      .replace(/^_+|_+$/g, "");
    const existingByCode = requestedCode
      ? await prisma.package.findUnique({ where: { code: requestedCode } })
      : null;
    const finalCode =
      requestedCode && !existingByCode ? requestedCode : buildNormalizedCode(requestedCode, d.name);

    const created = await prisma.package.create({
      data: {
        code: finalCode,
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
      action: "PACKAGE_CREATED",
      entityType: "Package",
      entityId: created.id,
      details: { code: created.code, name: created.name, segment: created.segment },
    });

    return NextResponse.json({ package: serializePackageView(created) }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/packages error:", err);
    return NextResponse.json({ error: "Failed to create plan." }, { status: 500 });
  }
}
