import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { hashPartnerPassword } from '@/lib/partner-auth';
import { sendBrandedEmail } from '@/lib/email';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPasswordFingerprint, verifyPasswordResetToken } from '@/lib/password-reset';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`partner-reset:${ip}`, { limit: 15, windowMs: 15 * 60 * 1000 });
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

    const payload = verifyPasswordResetToken(token, 'partner');
    if (!payload) {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const partner = await withDbRetry(() =>
      prisma.partner.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, fullName: true, status: true, passwordHash: true },
      })
    );

    if (!partner || partner.status === 'SUSPENDED') {
      return NextResponse.json(
        { error: 'This partner account is unavailable. Please contact support.' },
        { status: 400 }
      );
    }

    if (getPasswordFingerprint(partner.passwordHash) !== payload.fp) {
      return NextResponse.json(
        { error: 'This reset link has already been used. Please request a new one.' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPartnerPassword(newPassword);
    await withDbRetry(() =>
      prisma.partner.update({
        where: { id: partner.id },
        data: { passwordHash },
      })
    );

    await sendBrandedEmail({
      to: partner.email,
      subject: 'Your SapCod Partner Password Was Updated',
      badge: 'Security Alert',
      html: `
        <h2>Partner Password Updated</h2>
        <p>Dear <strong>${partner.fullName}</strong>,</p>
        <p>Your SapCod Partner &amp; Affiliate Portal password was just changed. You can now sign in with your new password.</p>
      `,
    }).catch(() => null);

    return NextResponse.json({
      success: true,
      message: 'Your partner password has been updated. Redirecting to login...',
    });
  } catch (err: unknown) {
    console.error('Partner reset password error:', err);
    return NextResponse.json({ error: 'Failed to reset password.' }, { status: 500 });
  }
}
