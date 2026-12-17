import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ADMIN_COOKIE_NAME, assertSameOrigin, getAdminSession } from "@/lib/auth";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const dbUser = await prisma.adminUser.findFirst({
    where: { id: session.adminId, isActive: true, deletedAt: null },
    select: { profileImageKey: true },
  });

  return NextResponse.json({
    authenticated: true,
    admin: {
      ...session,
      profileImageUrl: signStaffProfileImageUrl(dbUser?.profileImageKey),
    },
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
