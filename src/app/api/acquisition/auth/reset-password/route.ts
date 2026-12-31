import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { ensureAcquisitionSystemReady } from '@/lib/acquisition-bootstrap';
import { recordAcquisitionAudit } from '@/lib/acquisition-auth';
import { sendBrandedEmail } from '@/lib/email';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPasswordFingerprint, verifyPasswordResetToken } from '@/lib/password-reset';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`acq-reset:${ip}`, { limit: 15, windowMs: 15 * 60 * 1000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many reset attempts. Please wait a few minutes and try again.' },
        { status: 429 }
      );
    }

    await ensureAcquisitionSystemReady().catch(() => null);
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

    const payload = verifyPasswordResetToken(token, 'acquisition');
    if (!payload) {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const user = await prisma.acquisitionUser.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, fullName: true, isActive: true, passwordHash: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: 'This account is no longer active. Please contact your administrator.' },
        { status: 400 }
      );
    }

    if (getPasswordFingerprint(user.passwordHash) !== payload.fp) {
      return NextResponse.json(
        { error: 'This reset link has already been used. Please request a new one.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.acquisitionUser.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await recordAcquisitionAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'PASSWORD_RESET_COMPLETED',
      entity: 'USER',
      entityId: user.id,
      details: 'Password updated via self-service reset link',
      ipAddress: ip,
    }).catch(() => null);

    await sendBrandedEmail({
      to: user.email,
      subject: 'Your Acquisition Console Password Was Updated',
      badge: 'Security Alert',
      html: `
        <h2>Password Updated Successfully</h2>
        <p>Dear <strong>${user.fullName}</strong>,</p>
        <p>Your SapCod Acquisition Master Console password was just changed. You can now sign in with your new password.</p>
      `,
    }).catch(() => null);

    return NextResponse.json({
      success: true,
      message: 'Your password has been updated. Redirecting to login...',
    });
  } catch (err: unknown) {
    console.error('Acquisition reset password error:', err);
    return NextResponse.json({ error: 'Failed to reset password.' }, { status: 500 });
  }
}
