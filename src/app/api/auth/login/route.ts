import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { comparePassword, signToken, getAuthCookieName } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { staffProfile: true, clientProfile: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const passwordMatch = await comparePassword(password, user.passwordHash);
    if (!passwordMatch) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      department: user.staffProfile?.department,
      escalationLevel: user.staffProfile?.escalationLevel,
    });

    // Determine redirect destination based on role
    let redirectUrl = '/portal/client';
    if (user.role === 'SUPER_ADMIN') {
      redirectUrl = '/portal/super-admin';
    } else if (user.role === 'MANAGER') {
      redirectUrl = '/portal/manager';
    } else if (user.role === 'STAFF') {
      redirectUrl = '/portal/staff';
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        department: user.staffProfile?.department,
      },
      redirectUrl,
    });

    response.cookies.set(getAuthCookieName(), token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('Login error:', msg);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
