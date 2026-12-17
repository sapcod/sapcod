import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, hashPassword, requireAdmin, requireAdminRoleIn } from "@/lib/auth";
import { computeNismStatus } from "@/lib/crm-and-compliance";
import { getActiveLeaveStaffIds, normalizeHierarchyRole } from "@/lib/crm-auto-assign";
import { recordAuditLog } from "@/lib/audit";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";

const HIERARCHY_ROLE_ENUM = z.enum([
  "RESEARCH_ANALYST",
  "MANAGER",
  "TEAM_LEADER",
  "TEAM_MEMBER",
]);

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  password: z.string().min(6).max(100),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER", "STAFF", "VIEWER"]).default("STAFF"),
  staffLevel: z.coerce.number().int().min(1).max(4).default(1),
  hierarchyRole: HIERARCHY_ROLE_ENUM.optional(),
  teamLeaderId: z.string().optional().nullable(),
  department: z.enum(["SALES", "ADVISORY", "COMPLIANCE", "MANAGEMENT"]).default("SALES"),
  nismCertNumber: z.string().trim().max(60).optional().or(z.literal("")),
  nismValidTill: z.string().trim().optional().or(z.literal("")),
});

const updateStaffSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER", "STAFF", "VIEWER"]).optional(),
  staffLevel: z.coerce.number().int().min(1).max(4).optional(),
  hierarchyRole: HIERARCHY_ROLE_ENUM.optional(),
  teamLeaderId: z.string().optional().nullable(),
  department: z.enum(["SALES", "ADVISORY", "COMPLIANCE", "MANAGEMENT"]).optional(),
  isActive: z.boolean().optional(),
  nismCertNumber: z.string().trim().max(60).optional().nullable(),
  nismValidTill: z.string().trim().optional().nullable(),
  newPassword: z.string().min(6).max(100).optional(),
});

export async function GET() {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);

    const [members, onLeaveIds] = await Promise.all([
      prisma.adminUser.findMany({
        where: { deletedAt: null },
        orderBy: [{ staffLevel: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          staffLevel: true,
          hierarchyRole: true,
          teamLeaderId: true,
          teamLeader: { select: { id: true, fullName: true } },
          department: true,
          nismCertNumber: true,
          nismValidTill: true,
          profileImageKey: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          assignedLeads: {
            select: { id: true, status: true, clientId: true },
          },
        },
      }),
      getActiveLeaveStaffIds(),
    ]);

    const formatted = members.map((m) => {
      const nismStatus = computeNismStatus(m.nismValidTill);
      const totalAssigned = m.assignedLeads.length;
      const converted = m.assignedLeads.filter((l) => l.status === "CONVERTED").length;
      const openLeads = m.assignedLeads.filter(
        (l) => !["CONVERTED", "LOST"].includes(l.status),
      ).length;
      const assignedClients = m.assignedLeads.filter((l) => l.clientId !== null).length;
      const resolvedHierarchy = normalizeHierarchyRole(m);
      return {
        id: m.id,
        email: m.email,
        fullName: m.fullName,
        phone: m.phone,
        role: m.role,
        staffLevel: m.staffLevel,
        hierarchyRole: resolvedHierarchy,
        teamLeaderId: m.teamLeaderId,
        teamLeaderName: m.teamLeader?.fullName ?? null,
        onLeaveToday: onLeaveIds.has(m.id) || (m.teamLeaderId ? onLeaveIds.has(m.teamLeaderId) : false),
        personalLeaveToday: onLeaveIds.has(m.id),
        department: m.department,
        nismCertNumber: m.nismCertNumber,
        nismValidTill: m.nismValidTill ? m.nismValidTill.toISOString().slice(0, 10) : "",
        nismStatus,
        profileImageUrl: signStaffProfileImageUrl(m.profileImageKey),
        isActive: m.isActive,
        lastLoginAt: m.lastLoginAt,
        createdAt: m.createdAt,
        totalAssigned,
        openLeads,
        converted,
        assignedClients,
      };
    });

    return NextResponse.json({ members: formatted });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/team error:", err);
    return NextResponse.json({ error: "Failed to load team" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = createStaffSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff details" },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const existing = await prisma.adminUser.findUnique({ where: { email: d.email } });
    if (existing) {
      return NextResponse.json({ error: "Email already exists for a staff user." }, { status: 409 });
    }

    const resolvedHierarchy = normalizeHierarchyRole({
      hierarchyRole: d.hierarchyRole,
      role: d.role,
      staffLevel: d.staffLevel,
    });
    const validTillDate = d.nismValidTill ? new Date(`${d.nismValidTill}T00:00:00.000Z`) : null;
    const created = await prisma.adminUser.create({
      data: {
        fullName: d.fullName,
        email: d.email,
        phone: d.phone || null,
        passwordHash: await hashPassword(d.password),
        role: d.role,
        staffLevel: d.staffLevel,
        hierarchyRole: resolvedHierarchy,
        teamLeaderId: resolvedHierarchy === "TEAM_MEMBER" ? d.teamLeaderId || null : null,
        department: d.department,
        nismCertNumber: d.nismCertNumber || null,
        nismValidTill: validTillDate,
        nismStatus: computeNismStatus(validTillDate),
        isActive: true,
      },
      select: { id: true, email: true, fullName: true, role: true, staffLevel: true, hierarchyRole: true },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "TEAM_MEMBER_CREATED",
      entityType: "AdminUser",
      entityId: created.id,
      details: { staffLevel: d.staffLevel, role: d.role, department: d.department },
    });

    return NextResponse.json({ success: true, member: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/team error:", err);
    return NextResponse.json({ error: "Failed to create team member" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = updateStaffSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const data: Record<string, unknown> = {};
    if (d.fullName !== undefined) data.fullName = d.fullName;
    if (d.phone !== undefined) data.phone = d.phone || null;
    if (d.role !== undefined) data.role = d.role;
    if (d.staffLevel !== undefined) data.staffLevel = d.staffLevel;
    if (d.hierarchyRole !== undefined) {
      data.hierarchyRole = d.hierarchyRole;
      if (d.hierarchyRole !== "TEAM_MEMBER") data.teamLeaderId = null;
    }
    if (d.teamLeaderId !== undefined) data.teamLeaderId = d.teamLeaderId || null;
    if (d.department !== undefined) data.department = d.department;
    if (d.isActive !== undefined) data.isActive = d.isActive;
    if (d.nismCertNumber !== undefined) data.nismCertNumber = d.nismCertNumber || null;
    if (d.nismValidTill !== undefined) {
      const dt = d.nismValidTill ? new Date(`${d.nismValidTill}T00:00:00.000Z`) : null;
      data.nismValidTill = dt;
      data.nismStatus = computeNismStatus(dt);
    }
    if (d.newPassword) {
      data.passwordHash = await hashPassword(d.newPassword);
    }

    const updated = await prisma.adminUser.update({
      where: { id: d.id },
      data,
      select: { id: true, fullName: true, email: true, staffLevel: true, role: true, isActive: true },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "TEAM_MEMBER_UPDATED",
      entityType: "AdminUser",
      entityId: updated.id,
      details: { updatedFields: Object.keys(data) },
    });

    return NextResponse.json({ success: true, member: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/team error:", err);
    return NextResponse.json({ error: "Failed to update team member" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json({ error: "Staff ID is required." }, { status: 400 });
    }
    if (id === admin.adminId) {
      return NextResponse.json({ error: "Cannot delete your own active account." }, { status: 400 });
    }

    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target || target.deletedAt) {
      return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
    }
    if (target.role === "SUPER_ADMIN") {
      const activeSupers = await prisma.adminUser.count({
        where: { role: "SUPER_ADMIN", isActive: true, deletedAt: null },
      });
      if (activeSupers <= 1) {
        return NextResponse.json(
          { error: "Cannot remove the last active Super Admin account." },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction([
      prisma.crmLead.updateMany({
        where: { assignedToAdminId: id },
        data: { assignedToAdminId: null },
      }),
      prisma.adminUser.update({
        where: { id },
        data: { isActive: false, deletedAt: new Date() },
      }),
    ]);

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "TEAM_MEMBER_REMOVED",
      entityType: "AdminUser",
      entityId: id,
      details: { removedEmail: target.email, staffLevel: target.staffLevel },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/admin/team error:", err);
    return NextResponse.json({ error: "Failed to remove staff member" }, { status: 500 });
  }
}
