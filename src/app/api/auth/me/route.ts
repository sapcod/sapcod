import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  let companyName: string | null = null;
  let designation: string | null = null;
  if (user.role === 'CLIENT') {
    const profile = await prisma.clientProfile
      .findUnique({
        where: { userId: user.id },
        select: { companyName: true, designation: true },
      })
      .catch(() => null);
    companyName = profile?.companyName ?? null;
    designation = profile?.designation ?? null;
  }

  return NextResponse.json({
    authenticated: true,
    sessionExpiresAt: user.exp ? user.exp * 1000 : Date.now() + 5 * 60 * 1000,
    user: {
      ...user,
      companyName,
      designation,
    },
  });
}
