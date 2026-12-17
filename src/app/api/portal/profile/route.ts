import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { sanitizePhone, sanitizeText } from '@/lib/sanitize';

export async function GET() {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        clientProfile: true,
      },
    });

    return NextResponse.json({ success: true, profile: fullUser });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load profile.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const fullName = sanitizeText(body.fullName || '', 120);
    const phone = sanitizePhone(body.phone || '');
    const companyName = sanitizeText(body.companyName || '', 150);
    const designation = sanitizeText(body.designation || '', 100);
    const gstin = sanitizeText(body.gstin || '', 20).toUpperCase();
    const panNumber = sanitizeText(body.panNumber || '', 15).toUpperCase();
    const billingAddress = sanitizeText(body.billingAddress || '', 300);
    const billingCity = sanitizeText(body.billingCity || '', 80);
    const billingState = sanitizeText(body.billingState || '', 80);
    const billingPincode = sanitizeText(body.billingPincode || '', 20);
    const country = sanitizeText(body.country || 'India', 80);
    const websiteUrl = sanitizeText(body.websiteUrl || '', 200);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(fullName ? { fullName } : {}),
        phone: phone || null,
      },
    });

    await prisma.clientProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        companyName: companyName || null,
        designation: designation || null,
        gstin: gstin || null,
        panNumber: panNumber || null,
        billingAddress: billingAddress || null,
        billingCity: billingCity || null,
        billingState: billingState || null,
        billingPincode: billingPincode || null,
        country: country || 'India',
        websiteUrl: websiteUrl || null,
      },
      update: {
        companyName: companyName || null,
        designation: designation || null,
        gstin: gstin || null,
        panNumber: panNumber || null,
        billingAddress: billingAddress || null,
        billingCity: billingCity || null,
        billingState: billingState || null,
        billingPincode: billingPincode || null,
        country: country || 'India',
        websiteUrl: websiteUrl || null,
      },
    });

    const updated = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        clientProfile: true,
      },
    });

    return NextResponse.json({ success: true, profile: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
