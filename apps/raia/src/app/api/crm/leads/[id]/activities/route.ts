import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, requireAdmin } from "@/lib/auth";
import { getStaffLevelPermissions, normalizeStaffLevel } from "@/lib/staff-levels";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAdmin("VIEWER");
    const { id } = await context.params;

    const lead = await prisma.crmLead.findUnique({
      where: { id },
      include: {
        assignedToAdmin: {
          select: { id: true, fullName: true, email: true, staffLevel: true, department: true },
        },
        client: {
          select: {
            id: true,
            registrationId: true,
            status: true,
            panMasked: true,
          },
        },
        activities: {
          orderBy: { createdAt: "desc" },
          include: {
            actorAdmin: {
              select: { id: true, fullName: true, staffLevel: true, department: true },
            },
          },
        },
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const isManager =
      user.role === "SUPER_ADMIN" ||
      user.role === "ADMIN" ||
      user.role === "COMPLIANCE_OFFICER";

    if (!isManager) {
      const dbStaff = await prisma.adminUser.findUnique({
        where: { id: user.adminId, isActive: true, deletedAt: null },
        select: { id: true, staffLevel: true },
      });
      if (!dbStaff) {
        return NextResponse.json({ error: "Staff account not active" }, { status: 403 });
      }
      const level = normalizeStaffLevel(dbStaff.staffLevel ?? user.staffLevel ?? 1);
      const permMap = await getStaffLevelPermissions();
      const perms = permMap[level];
      if (!perms.loginEnabled) {
        return NextResponse.json({ error: `Level ${level} access is disabled` }, { status: 403 });
      }

      const inScope =
        level >= 4 ||
        lead.assignedToAdminId === user.adminId ||
        (perms.canViewLowerLevelLeads && lead.assignedLevel < level) ||
        (perms.canViewUnassignedPool && !lead.assignedToAdminId && lead.assignedLevel === level);

      if (!inScope) {
        return NextResponse.json(
          { error: "Lead is outside your staff level scope" },
          { status: 403 }
        );
      }
    }

    const breakdown = {
      totalCount: lead.activities.length,
      callCount: 0,
      whatsappCount: 0,
      emailCount: 0,
      meetingCount: 0,
      stageChangeCount: 0,
      noteCount: 0,
      firstActivityAt:
        lead.activities.length > 0
          ? lead.activities[lead.activities.length - 1].createdAt.toISOString()
          : null,
      latestActivityAt:
        lead.activities.length > 0 ? lead.activities[0].createdAt.toISOString() : null,
    };

    for (const act of lead.activities) {
      const t = act.activityType.toUpperCase();
      if (t === "CALL") breakdown.callCount += 1;
      else if (t === "WHATSAPP") breakdown.whatsappCount += 1;
      else if (t === "EMAIL") breakdown.emailCount += 1;
      else if (t === "MEET" || t === "MEETING") breakdown.meetingCount += 1;
      else if (t === "STAGE_CHANGE" || t === "ASSIGNMENT" || t === "CONVERSION") {
        breakdown.stageChangeCount += 1;
      } else {
        breakdown.noteCount += 1;
      }
    }

    return NextResponse.json({
      lead: {
        id: lead.id,
        leadCode: lead.leadCode,
        fullName: lead.fullName,
        mobile: lead.mobile,
        email: lead.email,
        source: lead.source,
        status: lead.status,
        priority: lead.priority,
        leadTemperature: lead.leadTemperature,
        leadScore: lead.leadScore,
        segmentInterest: lead.segmentInterest,
        interestedPackageName: lead.interestedPackageName,
        preferredDuration: lead.preferredDuration,
        expectedValue: lead.expectedValue,
        expectedCloseDate: lead.expectedCloseDate,
        nextFollowUpAt: lead.nextFollowUpAt,
        assignedLevel: lead.assignedLevel,
        assignedToAdmin: lead.assignedToAdmin,
        client: lead.client,
        notes: lead.notes,
        createdAt: lead.createdAt,
      },
      activities: lead.activities,
      breakdown,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/crm/leads/[id]/activities error:", err);
    return NextResponse.json({ error: "Failed to load follow-up history" }, { status: 500 });
  }
}
