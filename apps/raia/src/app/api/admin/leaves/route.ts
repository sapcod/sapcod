import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { canManageLeaves, normalizeHierarchyRole } from "@/lib/crm-auto-assign";
import { recordAuditLog } from "@/lib/audit";

const createLeaveSchema = z.object({
  staffId: z.string().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid From Date (YYYY-MM-DD) required"),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid To Date (YYYY-MM-DD) required"),
  reason: z.string().trim().max(400).optional().or(z.literal("")),
  autoApprove: z.boolean().optional(),
});

const patchLeaveSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED", "CANCELLED"]),
  reviewNotes: z.string().trim().max(400).optional(),
});

export async function GET() {
  try {
    const session = await requireAdmin("VIEWER");
    const actor = await prisma.adminUser.findUnique({
      where: { id: session.adminId },
      select: {
        id: true,
        role: true,
        staffLevel: true,
        hierarchyRole: true,
        teamLeaderId: true,
      },
    });
    if (!actor) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isManager = canManageLeaves(actor);
    const actorHierarchy = normalizeHierarchyRole(actor);

    const whereClause = isManager
      ? {}
      : actorHierarchy === "TEAM_LEADER"
        ? {
            OR: [
              { staffId: actor.id },
              { staff: { teamLeaderId: actor.id } },
            ],
          }
        : { staffId: actor.id };

    const leaves = await prisma.staffLeave.findMany({
      where: whereClause,
      orderBy: [{ fromDate: "desc" }, { createdAt: "desc" }],
      take: 200,
      include: {
        staff: {
          select: {
            id: true,
            fullName: true,
            email: true,
            staffLevel: true,
            hierarchyRole: true,
            teamLeaderId: true,
          },
        },
        appliedBy: { select: { id: true, fullName: true } },
        approvedBy: { select: { id: true, fullName: true } },
      },
    });

    return NextResponse.json({
      leaves,
      canApprove: isManager,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/leaves error:", err);
    return NextResponse.json({ error: "Failed to load leaves" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdmin("VIEWER");
    const actor = await prisma.adminUser.findUnique({
      where: { id: session.adminId },
      select: { id: true, email: true, fullName: true, role: true, staffLevel: true, hierarchyRole: true },
    });
    if (!actor) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const parsed = createLeaveSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid leave dates" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isManager = canManageLeaves(actor);
    const targetStaffId = d.staffId && isManager ? d.staffId : actor.id;

    const fromDt = new Date(`${d.fromDate}T00:00:00.000Z`);
    const toDt = new Date(`${d.toDate}T23:59:59.999Z`);
    if (toDt < fromDt) {
      return NextResponse.json(
        { error: "To Date cannot be earlier than From Date." },
        { status: 400 }
      );
    }

    const targetStaff = await prisma.adminUser.findUnique({
      where: { id: targetStaffId },
      select: { id: true, fullName: true, hierarchyRole: true, teamLeaderId: true },
    });
    if (!targetStaff) {
      return NextResponse.json({ error: "Target staff not found" }, { status: 404 });
    }

    const approveNow = isManager && d.autoApprove !== false;
    const leave = await prisma.staffLeave.create({
      data: {
        staffId: targetStaffId,
        appliedById: actor.id,
        approvedById: approveNow ? actor.id : null,
        fromDate: fromDt,
        toDate: toDt,
        reason: d.reason || null,
        status: approveNow ? "APPROVED" : "PENDING",
      },
      include: {
        staff: { select: { id: true, fullName: true, hierarchyRole: true } },
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: actor.id,
      actorEmail: actor.email,
      action: approveNow ? "STAFF_LEAVE_APPLIED_AND_APPROVED" : "STAFF_LEAVE_REQUESTED",
      entityType: "StaffLeave",
      entityId: leave.id,
      details: {
        targetStaffId,
        targetName: targetStaff.fullName,
        fromDate: d.fromDate,
        toDate: d.toDate,
        status: leave.status,
      },
    });

    return NextResponse.json({ leave, success: true }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/leaves error:", err);
    return NextResponse.json({ error: "Failed to apply leave" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdmin("VIEWER");
    const actor = await prisma.adminUser.findUnique({
      where: { id: session.adminId },
      select: { id: true, email: true, fullName: true, role: true, staffLevel: true, hierarchyRole: true },
    });
    if (!actor) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const parsed = patchLeaveSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid leave update" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.staffLeave.findUnique({
      where: { id: d.id },
      include: { staff: { select: { id: true, fullName: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Leave record not found" }, { status: 404 });
    }

    const isManager = canManageLeaves(actor);
    const isSelfCancel = d.status === "CANCELLED" && existing.staffId === actor.id;
    if (!isManager && !isSelfCancel) {
      return NextResponse.json(
        { error: "Only Manager or Research Analyst can approve or reject leave requests." },
        { status: 403 }
      );
    }

    const updated = await prisma.staffLeave.update({
      where: { id: d.id },
      data: {
        status: d.status,
        approvedById: d.status === "APPROVED" || d.status === "REJECTED" ? actor.id : existing.approvedById,
        reviewNotes: d.reviewNotes ?? existing.reviewNotes,
      },
    });

    if (existing.staffId !== actor.id) {
      await prisma.staffNotification.create({
        data: {
          recipientAdminId: existing.staffId,
          senderAdminId: actor.id,
          title: `Leave Request ${d.status}`,
          message: `Your leave (${existing.fromDate.toISOString().slice(0, 10)} to ${existing.toDate.toISOString().slice(0, 10)}) was marked ${d.status} by ${actor.fullName}.`,
        },
      });
    }

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: actor.id,
      actorEmail: actor.email,
      action: `STAFF_LEAVE_${d.status}`,
      entityType: "StaffLeave",
      entityId: existing.id,
      details: { targetStaffId: existing.staffId, targetName: existing.staff.fullName },
    });

    return NextResponse.json({ leave: updated, success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/leaves error:", err);
    return NextResponse.json({ error: "Failed to update leave status" }, { status: 500 });
  }
}
