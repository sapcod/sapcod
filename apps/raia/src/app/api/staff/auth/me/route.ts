import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ADMIN_COOKIE_NAME, assertSameOrigin, getAdminSession } from "@/lib/auth";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";
import {
  getLevelMeta,
  getStaffLevelPermissions,
  normalizeStaffLevel,
} from "@/lib/staff-levels";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const user = await prisma.adminUser.findFirst({
    where: { id: session.adminId, isActive: true, deletedAt: null },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      staffLevel: true,
      department: true,
      nismCertNumber: true,
      nismValidTill: true,
      nismStatus: true,
      profileImageKey: true,
      lastLoginAt: true,
    },
  });

  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const level = normalizeStaffLevel(user.staffLevel);
  const allPerms = await getStaffLevelPermissions();
  const permissions = allPerms[level];

  if (!permissions.loginEnabled) {
    return NextResponse.json(
      { authenticated: false, error: `Level ${level} workspace is locked by Admin.` },
      { status: 403 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    staff: {
      ...user,
      profileImageUrl: signStaffProfileImageUrl(user.profileImageKey),
      staffLevel: level,
      nismValidTill: user.nismValidTill ? user.nismValidTill.toISOString().slice(0, 10) : null,
    },
    levelMeta: getLevelMeta(level),
    permissions,
  });
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
