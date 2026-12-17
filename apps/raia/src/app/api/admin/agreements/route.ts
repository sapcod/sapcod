import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, requireAdminRoleIn } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);

    const agreements = await prisma.agreement.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        client: {
          select: {
            id: true,
            registrationId: true,
            fullName: true,
            email: true,
            mobile: true,
            panMasked: true,
            status: true,
            subscriptions: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { packageName: true, segment: true },
            },
          },
        },
        template: { select: { name: true, version: true } },
        versions: { orderBy: { versionNumber: "desc" } },
        signingRequests: { orderBy: { createdAt: "desc" } },
        signingEvents: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    return NextResponse.json({ agreements });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load agreements" }, { status: 500 });
  }
}
