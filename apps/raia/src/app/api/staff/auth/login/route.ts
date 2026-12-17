import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  ADMIN_COOKIE_NAME,
  AdminRole,
  assertSameOrigin,
  shouldUseSecureCookie,
  signAdminSession,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import {
  getLevelMeta,
  getStaffLevelPermissions,
  normalizeStaffLevel,
} from "@/lib/staff-levels";

const staffLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid staff email").max(150),
  password: z.string().min(1, "Password is required").max(128),
  selectedLevel: z.coerce.number().int().min(1).max(4).default(1),
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`staff_login:${ip}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const parsed = staffLoginSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email, password, and level are required." },
        { status: 400 }
      );
    }
    const { email, password } = parsed.data;
    const selectedLevel = normalizeStaffLevel(parsed.data.selectedLevel);

    const user = await prisma.adminUser.findFirst({
      where: { email, deletedAt: null },
    });

    if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
      await recordAuditLog({
        actorType: "SYSTEM",
        actorEmail: email,
        action: "STAFF_LOGIN_FAILED",
        entityType: "AdminUser",
        ipAddress: ip,
        details: {
          selectedLevel,
          reason: !user ? "NOT_FOUND" : !user.isActive ? "SUSPENDED_BY_ADMIN" : "INVALID_PASSWORD",
        },
      });
      if (user && !user.isActive) {
        return NextResponse.json(
          { error: "Your staff login is currently suspended by Admin. Contact Principal Officer." },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "Invalid staff email or password." },
        { status: 401 }
      );
    }

    const rawActualLevel = normalizeStaffLevel(user.staffLevel);
    const actualLevel =
      user.role === "SUPER_ADMIN" && selectedLevel >= 3 ? selectedLevel : rawActualLevel;
    if (actualLevel !== selectedLevel) {
      await recordAuditLog({
        actorType: "SYSTEM",
        actorId: user.id,
        actorEmail: user.email,
        action: "STAFF_LOGIN_LEVEL_MISMATCH",
        entityType: "AdminUser",
        entityId: user.id,
        ipAddress: ip,
        details: { selectedLevel, actualLevel },
      });
      return NextResponse.json(
        {
          error: `Access denied for Level ${selectedLevel}. Your Admin-assigned level is Level ${actualLevel} (${getLevelMeta(actualLevel).shortTitle}).`,
          assignedLevel: actualLevel,
        },
        { status: 403 }
      );
    }

    const allPermissions = await getStaffLevelPermissions();
    const levelPermissions = allPermissions[actualLevel];
    if (!levelPermissions.loginEnabled) {
      await recordAuditLog({
        actorType: "SYSTEM",
        actorId: user.id,
        actorEmail: user.email,
        action: "STAFF_LOGIN_BLOCKED_BY_LEVEL_LOCK",
        entityType: "AdminUser",
        entityId: user.id,
        ipAddress: ip,
        details: { actualLevel },
      });
      return NextResponse.json(
        { error: `Level ${actualLevel} login is currently locked by Admin.` },
        { status: 403 }
      );
    }

    resetRateLimit(`staff_login:${ip}`);

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signAdminSession({
      adminId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role as AdminRole,
      staffLevel: actualLevel,
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: user.id,
      actorEmail: user.email,
      action: "STAFF_LOGIN_SUCCEEDED",
      entityType: "AdminUser",
      entityId: user.id,
      ipAddress: ip,
      details: { level: actualLevel, department: user.department, role: user.role },
    });

    const res = NextResponse.json({
      staff: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        staffLevel: actualLevel,
        department: user.department,
      },
      levelMeta: getLevelMeta(actualLevel),
      permissions: levelPermissions,
    });

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: shouldUseSecureCookie(req),
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err) {
    console.error("POST /api/staff/auth/login error:", err);
    return NextResponse.json({ error: "Staff authentication failed." }, { status: 500 });
  }
}
