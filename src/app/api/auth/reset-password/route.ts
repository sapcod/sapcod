import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { sendBrandedEmail } from '@/lib/email';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

function getResetSecret(): string {
  return process.env.JWT_SECRET || 'sapcod-enterprise-jwt-dev-secret-minimum-32-chars-long';
}

export async function POST(req: NextRequest) {
  try {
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

    let payload: { purpose?: string; userId?: string; email?: string };
    try {
      payload = jwt.verify(token, getResetSecret()) as any;
    } catch {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    if (payload.purpose !== 'reset-password' || !payload.userId) {
      return NextResponse.json({ error: 'Invalid reset token.' }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);
    const updatedUser = await prisma.user.update({
      where: { id: payload.userId },
      data: { passwordHash },
      select: { email: true, fullName: true },
    });

    await sendBrandedEmail({
      to: updatedUser.email,
      subject: 'Your SapCod Portal Password Was Updated',
      badge: 'Security Alert',
      html: `
        <h2>Password Updated Successfully</h2>
        <p>Dear <strong>${updatedUser.fullName}</strong>,</p>
        <p>Your SapCod Portal password was just changed. You can now sign in with your new password.</p>
      `,
    });

    return NextResponse.json({
      success: true,
      message: 'Your password has been updated. Redirecting to login...',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Failed to reset password.' }, { status: 500 });
  }
}
