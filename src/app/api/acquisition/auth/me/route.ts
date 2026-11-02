import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    if (auth.user.userId === 'superadmin-master') {
      return NextResponse.json({
        success: true,
        user: {
          id: 'superadmin-master',
          username: auth.user.username,
          email: auth.user.email,
          fullName: auth.user.fullName || 'SapCod Super Administrator',
          role: 'SUPER_ADMIN',
          phone: '+91-9999999999',
          avatar: null,
          teamId: null,
          team: null,
          lastLogin: new Date(),
          createdAt: new Date(),
        },
      });
    }

    let user = null;
    try {
      user = await prisma.acquisitionUser.findUnique({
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
    } catch {
      // fallback if db had issue
    }

    if (!user) {
      // If token is valid and user is Super Admin, return token payload
      if (auth.user.role === 'SUPER_ADMIN') {
        return NextResponse.json({
          success: true,
          user: {
            id: auth.user.userId,
            username: auth.user.username,
            email: auth.user.email,
            fullName: auth.user.fullName || 'SapCod Super Administrator',
            role: 'SUPER_ADMIN',
            phone: null,
            avatar: null,
            teamId: null,
            team: null,
            lastLogin: new Date(),
            createdAt: new Date(),
          },
        });
      }
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Authentication error' }, { status: 500 });
  }
}
