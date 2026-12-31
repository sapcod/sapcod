import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { sendBrandedEmail } from '@/lib/email';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPasswordFingerprint, verifyPasswordResetToken } from '@/lib/password-reset';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`portal-reset:${ip}`, { limit: 15, windowMs: 15 * 60 * 1000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many reset attempts. Please wait a few minutes and try again.' },
        { status: 429 }
      );
    }

    await ensureCoreDatabaseReady();
    const body = await req.json().catch(() => ({}));
    const token = String(body?.token || '').trim();
    const newPassword = String(body?.newPassword || '').trim();

    if (!token) {
      return NextResponse.json({ error: 'Reset token is missing.' }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const payload = verifyPasswordResetToken(token, 'portal');
    if (!payload) {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, fullName: true, isActive: true, passwordHash: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: 'This account is no longer active. Please contact support.' },
        { status: 400 }
      );
    }

    // Ensure token has not already been used (single-use check)
    if (getPasswordFingerprint(user.passwordHash) !== payload.fp) {
      return NextResponse.json(
        { error: 'This reset link has already been used. Please request a new one.' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await sendBrandedEmail({
      to: user.email,
      subject: 'Your SapCod Portal Password Was Updated',
      badge: 'Security Alert',
      html: `
        <h2>Password Updated Successfully</h2>
        <p>Dear <strong>${user.fullName}</strong>,</p>
        <p>Your SapCod Portal password was just changed. You can now sign in with your new password.</p>
      `,
    }).catch(() => null);

    return NextResponse.json({
      success: true,
      message: 'Your password has been updated. Redirecting to login...',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Failed to reset password.' }, { status: 500 });
  }
}
