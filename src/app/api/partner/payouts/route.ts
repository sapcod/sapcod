import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { getCurrentPartner, hashPartnerPassword } from '@/lib/partner-auth';

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const partner = await getCurrentPartner();
    if (!partner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    if (body.action === 'update_profile') {
      const updateData: Record<string, any> = {
        fullName: body.fullName ? String(body.fullName).trim() : partner.fullName,
        payoutMethod: String(body.payoutMethod || partner.payoutMethod),
        payoutDetails: body.payoutDetails !== undefined ? String(body.payoutDetails).trim() : partner.payoutDetails,
        website: body.website !== undefined ? String(body.website).trim() : partner.website,
        companyName: body.companyName !== undefined ? String(body.companyName).trim() : partner.companyName,
        phone: body.phone !== undefined ? String(body.phone).trim() : partner.phone,
      };
      if (body.newPassword && String(body.newPassword).length >= 6) {
        updateData.passwordHash = await hashPartnerPassword(String(body.newPassword));
      }
      const updated = await prisma.partner.update({
        where: { id: partner.id },
        data: updateData,
      });
      const { passwordHash: _ph, ...safe } = updated;
      return NextResponse.json({ success: true, partner: safe });
    }

    const amount = Number(body.amount || 0);
    if (amount <= 0 || amount > partner.pendingPayout) {
      return NextResponse.json(
        { error: 'Invalid payout amount or insufficient pending balance.' },
        { status: 400 }
      );
    }

    const payout = await prisma.partnerPayout.create({
      data: {
        partnerId: partner.id,
        amount,
        status: 'REQUESTED',
        method: String(body.method || partner.payoutMethod || 'UPI'),
        payoutDetails: String(body.payoutDetails || partner.payoutDetails || ''),
      },
    });

    await prisma.partner.update({
      where: { id: partner.id },
      data: {
        pendingPayout: { decrement: amount },
      },
    });

    return NextResponse.json({ success: true, payout });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payout request failed.' },
      { status: 500 }
    );
  }
}
