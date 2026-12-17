import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import {
  getStaffLevelPermissions,
  saveStaffLevelPermissions,
  STAFF_LEVEL_META,
  StaffLevelPermissionsMap,
} from "@/lib/staff-levels";

const levelPermSchema = z.object({
  loginEnabled: z.boolean(),
  canViewUnassignedPool: z.boolean(),
  canViewLowerLevelLeads: z.boolean(),
  canReassignLeads: z.boolean(),
  canViewAssignedClients: z.boolean(),
  canManageRenewals: z.boolean(),
  canExportOwnLeads: z.boolean(),
  canEscalateLevel: z.boolean(),
  canAccessGoogleDrive: z.boolean().default(false),
  canUseGmail: z.boolean().default(true),
  canScheduleGoogleMeet: z.boolean().default(false),
  canUseGoogleNotes: z.boolean().default(true),
});

const putSchema = z.object({
  permissions: z.object({
    "1": levelPermSchema,
    "2": levelPermSchema,
    "3": levelPermSchema,
    "4": levelPermSchema,
  }),
});

export async function GET() {
  try {
    await requireAdmin("ADMIN");

    const [permissions, staffCounts, leadCounts, recentLogins] = await Promise.all([
      getStaffLevelPermissions(),
      prisma.adminUser.groupBy({
        by: ["staffLevel", "isActive"],
        where: { deletedAt: null },
        _count: { id: true },
      }),
      prisma.crmLead.groupBy({
        by: ["assignedLevel"],
        _count: { id: true },
      }),
      prisma.auditLog.findMany({
        where: {
          action: {
            in: [
              "STAFF_LOGIN_SUCCEEDED",
              "STAFF_LOGIN_FAILED",
              "STAFF_LOGIN_LEVEL_MISMATCH",
              "STAFF_LOGIN_BLOCKED_BY_LEVEL_LOCK",
              "ADMIN_LOGIN_SUCCEEDED",
              "TEAM_MEMBER_CREATED",
              "TEAM_MEMBER_UPDATED",
              "STAFF_LEVEL_PERMISSIONS_UPDATED",
            ],
          },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          actorEmail: true,
          action: true,
          entityId: true,
          ipAddress: true,
          detailsJson: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      levelMeta: STAFF_LEVEL_META,
      permissions,
      staffCounts,
      leadCounts,
      recentLogins,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/staff-levels error:", err);
    return NextResponse.json({ error: "Failed to load level controls" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = putSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid level permissions matrix" },
        { status: 400 }
      );
    }

    const mapped: StaffLevelPermissionsMap = {
      1: parsed.data.permissions["1"],
      2: parsed.data.permissions["2"],
      3: parsed.data.permissions["3"],
      4: parsed.data.permissions["4"],
    };
    const saved = await saveStaffLevelPermissions(mapped, {
      adminId: admin.adminId,
      email: admin.email,
    });

    return NextResponse.json({ success: true, permissions: saved });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PUT /api/admin/staff-levels error:", err);
    return NextResponse.json({ error: "Failed to save level permissions" }, { status: 500 });
  }
}
