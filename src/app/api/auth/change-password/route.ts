import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { comparePassword, getCurrentUser, hashPassword } from '@/lib/auth';
import { sendBrandedEmail } from '@/lib/email';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || 'change-password');

    if (action === 'update-profile') {
      const fullName = String(body?.fullName || '').trim();
      const phone = String(body?.phone || '').trim();
      const companyName = String(body?.companyName || '').trim();

      if (!fullName) {
        return NextResponse.json({ error: 'Full name is required.' }, { status: 400 });
      }

      await prisma.user.update({
        where: { id: session.id },
        data: {
          fullName,
          phone: phone || null,
          ...(companyName
            ? {
                clientProfile: {
                  upsert: {
                    create: { companyName },
                    update: { companyName },
                  },
                },
              }
            : {}),
        },
      });

      return NextResponse.json({ success: true, message: 'Profile updated successfully.' });
    }

    const currentPassword = String(body?.currentPassword || '');
    const newPassword = String(body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required.' },
        { status: 400 }
      );
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, email: true, fullName: true, passwordHash: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    }

    const valid = await comparePassword(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { passwordHash },
    });

    await sendBrandedEmail({
      to: dbUser.email,
      subject: 'Password Changed — SapCod Portal',
      badge: 'Security Update',
      html: `
        <h2>Password Changed</h2>
        <p>Dear <strong>${dbUser.fullName}</strong>,</p>
        <p>Your account password was changed from your Portal Profile settings. If this was not you, please reset your password immediately.</p>
      `,
    });

    return NextResponse.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'Failed to update password.' }, { status: 500 });
  }
}
