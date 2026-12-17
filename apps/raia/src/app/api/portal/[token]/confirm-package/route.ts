import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { PortalError, requireVerifiedPortalContext } from "@/lib/portal-auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { token } = await context.params;
    const { client } = await requireVerifiedPortalContext(token);

    const nextStatus = ["CUSTOMER_VERIFIED", "ONBOARDING_LINK_SENT", "APPROVED_BY_ADMIN"].includes(
      client.status
    )
      ? "PAN_PENDING"
      : client.status;

    await prisma.client.update({
      where: { id: client.id },
      data: {
        packageConfirmedAt: new Date(),
        status: nextStatus,
      },
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: client.email,
      action: "CLIENT_CONFIRMED_PACKAGE_DETAILS",
      entityType: "Client",
      entityId: client.id,
      clientId: client.id,
    });

    return NextResponse.json({ success: true, status: nextStatus });
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to confirm package" }, { status: 500 });
  }
}
