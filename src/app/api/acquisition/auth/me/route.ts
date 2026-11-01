import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const auth = await requireAcquisitionAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const user = await prisma.acquisitionUser.findUnique({
    where: { id: auth.user.userId },
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      role: true,
      phone: true,
      avatar: true,
      teamId: true,
      team: { select: { id: true, name: true } },
      lastLogin: true,
      createdAt: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, user });
}

