import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { sendPasswordResetEmail } from '@/lib/email';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPasswordResetOrigin, signPasswordResetToken } from '@/lib/password-reset';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`partner-forgot:${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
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

    const partner = await withDbRetry(() =>
      prisma.partner.findUnique({
        where: { email },
        select: { id: true, email: true, fullName: true, status: true, passwordHash: true },
      })
    );

    if (partner && partner.status !== 'SUSPENDED') {
      const token = signPasswordResetToken({
        scope: 'partner',
        userId: partner.id,
        email: partner.email,
        currentPasswordHash: partner.passwordHash,
      });

      const origin = getPasswordResetOrigin(req);
      const resetUrl = `${origin}/partner/reset-password?token=${encodeURIComponent(token)}`;

      const emailResult = await sendPasswordResetEmail({
        to: partner.email,
        fullName: partner.fullName,
        resetUrl,
        portalName: 'SapCod Partner & Affiliate Portal',
      });

      if (emailResult && 'success' in emailResult && !emailResult.success) {
        console.error(`❌ [Partner Reset Email Failed] For ${partner.email}:`, emailResult.error);
      } else {
        console.log(`🔑 [Partner Password Reset Link Generated] For ${partner.email}: ${resetUrl}`);
      }
    }

    return NextResponse.json({
      success: true,
      message:
        'If a partner account exists with this email address, a password reset link has been sent to your inbox.',
    });
  } catch (err: unknown) {
    console.error('Partner forgot password error:', err);
    return NextResponse.json(
      { error: 'Unable to process password reset right now. Please try again.' },
      { status: 500 }
    );
  }
}
