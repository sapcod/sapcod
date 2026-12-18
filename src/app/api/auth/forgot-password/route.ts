import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/email';
import { getSiteUrl } from '@/lib/site-url';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

function getResetSecret(): string {
  return process.env.JWT_SECRET || 'sapcod-enterprise-jwt-dev-secret-minimum-32-chars-long';
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, fullName: true, isActive: true },
    });

    if (user && user.isActive) {
      const token = jwt.sign(
        { purpose: 'reset-password', userId: user.id, email: user.email },
        getResetSecret(),
        { expiresIn: '30m' }
      );

      const reqOrigin = req.headers.get('origin') || '';
      const origin =
        reqOrigin && !reqOrigin.includes('localhost') && !reqOrigin.includes('127.0.0.1')
          ? reqOrigin
          : getSiteUrl();
      const resetUrl = `${origin.replace(/\/$/, '')}/portal/reset-password?token=${encodeURIComponent(token)}`;

      await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl,
      });

      console.log(`🔑 [Password Reset Link Generated] For ${user.email}: ${resetUrl}`);
    }

    return NextResponse.json({
      success: true,
      message:
        'If an account exists with this email address, a password reset link has been sent to your inbox.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Unable to process password reset right now. Please try again.' },
      { status: 500 }
    );
  }
}
