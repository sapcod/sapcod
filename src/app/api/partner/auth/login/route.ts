import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import {
  comparePartnerPassword,
  PARTNER_TOKEN_COOKIE,
  signPartnerToken,
} from '@/lib/partner-auth';

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const partner = await withDbRetry(() => prisma.partner.findUnique({ where: { email } }));
    if (!partner) {
      return NextResponse.json({ error: 'No partner account found with this email.' }, { status: 401 });
    }

    if (partner.status === 'SUSPENDED') {
      return NextResponse.json(
        { error: 'Your partner account has been suspended. Please contact support.' },
        { status: 403 }
      );
    }

    const valid = await comparePartnerPassword(password, partner.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
    }

    await prisma.partner
      .update({ where: { id: partner.id }, data: { lastLogin: new Date() } })
      .catch(() => null);

    const token = signPartnerToken({
      partnerId: partner.id,
      email: partner.email,
      fullName: partner.fullName,
      partnerCode: partner.partnerCode,
    });

    const res = NextResponse.json({
      success: true,
      partner: {
        id: partner.id,
        fullName: partner.fullName,
        email: partner.email,
        partnerCode: partner.partnerCode,
        commissionRate: partner.commissionRate,
        status: partner.status,
      },
    });

    res.cookies.set(PARTNER_TOKEN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 14,
      secure: process.env.NODE_ENV === 'production',
    });

    return res;
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Partner login failed.' },
      { status: 500 }
    );
  }
}
