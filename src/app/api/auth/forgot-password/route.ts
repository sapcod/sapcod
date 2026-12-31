import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/email';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPasswordResetOrigin, signPasswordResetToken } from '@/lib/password-reset';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`portal-forgot:${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many password reset requests. Please wait a few minutes and try again.' },
        { status: 429 }
      );
    }

    await ensureCoreDatabaseReady();
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, fullName: true, role: true, isActive: true, passwordHash: true },
    });

    if (user && user.isActive) {
      const token = signPasswordResetToken({
        scope: 'portal',
        userId: user.id,
        email: user.email,
        currentPasswordHash: user.passwordHash,
      });

      const origin = getPasswordResetOrigin(req);
      const resetUrl = `${origin}/portal/reset-password?token=${encodeURIComponent(token)}`;

      const emailResult = await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl,
        portalName: 'SapCod Client & Team Portal',
      });

      if (emailResult && 'success' in emailResult && !emailResult.success) {
        console.error(`❌ [Password Reset Email Failed] For ${user.email}:`, emailResult.error);
      } else {
        console.log(`🔑 [Password Reset Link Generated] (${user.role}) ${user.email}: ${resetUrl}`);
      }
    }

    return NextResponse.json({
      success: true,
      message:
        'If an active account exists with this email address, a password reset link has been sent to your inbox.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Unable to process password reset right now. Please try again.' },
      { status: 500 }
    );
  }
}
