import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureAcquisitionSystemReady } from '@/lib/acquisition-bootstrap';
import { recordAcquisitionAudit } from '@/lib/acquisition-auth';
import { sendPasswordResetEmail } from '@/lib/email';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getPasswordResetOrigin, signPasswordResetToken } from '@/lib/password-reset';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`acq-forgot:${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
    if (!rate.success) {
      return NextResponse.json(
        { error: 'Too many password reset requests. Please wait a few minutes and try again.' },
        { status: 429 }
      );
    }

    await ensureAcquisitionSystemReady().catch(() => null);
    const body = await req.json().catch(() => ({}));
    const identifier = String(body?.identifier || body?.email || body?.username || '')
      .trim()
      .toLowerCase();

    if (!identifier) {
      return NextResponse.json(
        { error: 'Please enter your registered email address or username.' },
        { status: 400 }
      );
    }

    const user = await prisma.acquisitionUser.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (user && user.isActive) {
      const token = signPasswordResetToken({
        scope: 'acquisition',
        userId: user.id,
        email: user.email,
        currentPasswordHash: user.passwordHash,
      });

      const origin = getPasswordResetOrigin(req);
      const resetUrl = `${origin}/acquisition/reset-password?token=${encodeURIComponent(token)}`;

      const emailResult = await sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetUrl,
        portalName: 'SapCod Acquisition Master Console',
      });

      await recordAcquisitionAudit({
        userId: user.id,
        userEmail: user.email,
        action: 'PASSWORD_RESET_REQUESTED',
        entity: 'USER',
        entityId: user.id,
        details: `Password reset link sent to ${user.email}`,
        ipAddress: ip,
      }).catch(() => null);

      if (emailResult && 'success' in emailResult && !emailResult.success) {
        console.error(`❌ [Acquisition Reset Email Failed] For ${user.email}:`, emailResult.error);
      } else {
        console.log(`🔑 [Acquisition Password Reset Link Generated] (${user.role}) ${user.email}: ${resetUrl}`);
      }
    }

    return NextResponse.json({
      success: true,
      message:
        'If an active Acquisition account matches that email or username, a password reset link has been sent to the registered email inbox.',
    });
  } catch (err: unknown) {
    console.error('Acquisition forgot password error:', err);
    return NextResponse.json(
      { error: 'Unable to process password reset right now. Please try again.' },
      { status: 500 }
    );
  }
}
