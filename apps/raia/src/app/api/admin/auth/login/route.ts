import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  ADMIN_COOKIE_NAME,
  assertSameOrigin,
  shouldUseSecureCookie,
  signAdminSession,
  verifyPassword,
  AdminRole,
} from "@/lib/auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(150),
  password: z.string().min(1, "Password is required").max(128),
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`admin_login:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Please retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const parsed = adminLoginSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email and password are required." },
        { status: 400 }
      );
    }
    const { email, password } = parsed.data;

    const admin = await prisma.adminUser.findFirst({
      where: { email, isActive: true, deletedAt: null },
    });

    if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
      await recordAuditLog({
        actorType: "SYSTEM",
        actorEmail: email,
        action: "ADMIN_LOGIN_FAILED",
        entityType: "AdminUser",
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    resetRateLimit(`admin_login:${ip}`);

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signAdminSession({
      adminId: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      role: admin.role as AdminRole,
      staffLevel: admin.staffLevel,
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.id,
      actorEmail: admin.email,
      action: "ADMIN_LOGIN_SUCCEEDED",
      entityType: "AdminUser",
      entityId: admin.id,
      ipAddress: ip,
    });

    const res = NextResponse.json({
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: admin.role,
        staffLevel: admin.staffLevel,
      },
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
    console.error("POST /api/admin/auth/login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
