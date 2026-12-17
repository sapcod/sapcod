import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { uploadClientProfileImageFromFile } from "@/lib/client-profile-image";
import { buildStaffLeadScopeWhere, resolveStaffContext } from "@/lib/staff-workspace-auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdmin("VIEWER");
    const { staffUser, level, permissions } = await resolveStaffContext(session.adminId);
    if (!permissions.canViewAssignedClients) {
      return NextResponse.json(
        { error: `Level ${level} is not permitted to access assigned clients.` },
        { status: 403 }
      );
    }

    const { id: clientId } = await context.params;
    const scopedLead = await prisma.crmLead.findFirst({
      where: {
        clientId,
        AND: [
          buildStaffLeadScopeWhere(
            staffUser.id,
            level,
            permissions.canViewLowerLevelLeads,
            permissions.canViewUnassignedPool,
            staffUser.hierarchyRole
          ),
        ],
      },
      select: { id: true },
    });
    if (!scopedLead) {
      return NextResponse.json(
        { error: "This client is outside your assigned staff scope." },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const result = await uploadClientProfileImageFromFile({
      clientId,
      file: formData.get("file"),
      actorType: "STAFF",
      actorId: staffUser.id,
      actorEmail: staffUser.email,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, profileImageUrl: result.profileImageUrl });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/staff/clients/[id]/profile-image error:", err);
    return NextResponse.json({ error: "Failed to upload client profile image." }, { status: 500 });
  }
}
