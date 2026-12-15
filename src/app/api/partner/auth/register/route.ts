import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import {
  generatePartnerCode,
  hashPartnerPassword,
  PARTNER_TOKEN_COOKIE,
  signPartnerToken,
} from '@/lib/partner-auth';
import { sendAdminLeadAlert, sendBrandedEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const body = await req.json();

    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim() || null;
    const companyName = String(body.companyName || '').trim() || null;
    const website = String(body.website || '').trim() || null;
    const password = String(body.password || '');
    const payoutMethod = String(body.payoutMethod || 'UPI').trim();
    const payoutDetails = String(body.payoutDetails || '').trim() || null;

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: 'Full name, email, and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const existing = await withDbRetry(() =>
      prisma.partner.findUnique({ where: { email } })
    );
    if (existing) {
      return NextResponse.json(
        { error: 'A partner account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    let partnerCode = generatePartnerCode(fullName);
    for (let i = 0; i < 5; i++) {
      const codeExists = await prisma.partner.findUnique({
        where: { partnerCode },
        select: { id: true },
      });
      if (!codeExists) break;
      partnerCode = generatePartnerCode(fullName);
    }

    const passwordHash = await hashPartnerPassword(password);

    const partner = await withDbRetry(() =>
      prisma.partner.create({
        data: {
          fullName,
          email,
          phone,
          companyName,
          website,
          passwordHash,
          partnerCode,
          status: 'ACTIVE',
          commissionRate: 15,
          payoutMethod,
          payoutDetails,
          lastLogin: new Date(),
        },
      })
    );

    const token = signPartnerToken({
      partnerId: partner.id,
      email: partner.email,
      fullName: partner.fullName,
      partnerCode: partner.partnerCode,
    });

    await Promise.allSettled([
      sendBrandedEmail({
        to: email,
        subject: `Welcome to SapCod Partner Program — Code: ${partner.partnerCode}`,
        badge: 'Partner Account Activated',
        html: `
          <h2>Welcome to SapCod Partner &amp; Affiliate Program</h2>
          <p>Dear <strong>${fullName}</strong>,</p>
          <p>Your partner account is active! Share your unique referral link and earn <strong>${partner.commissionRate}% commission</strong> on every qualified conversion.</p>
          <p><strong>Partner Code:</strong> ${partner.partnerCode}</p>
        `,
      }),
      sendAdminLeadAlert({
        type: 'New Partner Registered',
        senderName: fullName,
        senderEmail: email,
        senderPhone: phone || '',
        details: `Partner Code: ${partner.partnerCode}\nCompany: ${companyName || 'Individual'}\nWebsite: ${website || 'N/A'}`,
      }),
    ]);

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
      { error: err instanceof Error ? err.message : 'Partner registration failed.' },
      { status: 500 }
    );
  }
}
