import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
    return null;
  }
  return user;
}

export async function GET() {
  try {
    await ensureCoreDatabaseReady();
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const [partners, events, materials, payouts] = await Promise.all([
      prisma.partner.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          companyName: true,
          website: true,
          partnerCode: true,
          status: true,
          commissionRate: true,
          payoutMethod: true,
          payoutDetails: true,
          totalEarnings: true,
          pendingPayout: true,
          paidOut: true,
          lastLogin: true,
          createdAt: true,
        },
      }),
      prisma.partnerEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 300,
        include: {
          partner: { select: { fullName: true, partnerCode: true } },
        },
      }),
      prisma.partnerPromoMaterial.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.partnerPayout.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          partner: { select: { fullName: true, email: true, partnerCode: true } },
        },
      }),
    ]);

    const partnersWithStats = partners.map((p) => {
      const pEvents = events.filter((e) => e.partnerId === p.id);
      return {
        ...p,
        impressions: pEvents.filter((e) => e.eventType === 'IMPRESSION').length,
        clicks: pEvents.filter((e) => e.eventType === 'CLICK').length,
        conversions: pEvents.filter((e) => e.eventType === 'CONVERSION').length,
      };
    });

    return NextResponse.json({
      success: true,
      partners: partnersWithStats,
      recentEvents: events.slice(0, 120),
      materials,
      payouts,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load partners.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();

    if (body.action === 'update_partner') {
      const updated = await prisma.partner.update({
        where: { id: body.partnerId },
        data: {
          ...(body.fullName ? { fullName: String(body.fullName).trim() } : {}),
          ...(body.phone !== undefined ? { phone: String(body.phone).trim() || null } : {}),
          ...(body.companyName !== undefined ? { companyName: String(body.companyName).trim() || null } : {}),
          ...(body.website !== undefined ? { website: String(body.website).trim() || null } : {}),
          ...(body.partnerCode ? { partnerCode: String(body.partnerCode).trim().toUpperCase() } : {}),
          ...(body.payoutMethod ? { payoutMethod: String(body.payoutMethod) } : {}),
          ...(body.payoutDetails !== undefined ? { payoutDetails: String(body.payoutDetails).trim() || null } : {}),
          ...(body.status ? { status: String(body.status) } : {}),
          ...(body.commissionRate !== undefined ? { commissionRate: Number(body.commissionRate) } : {}),
          ...(body.addCommissionAmount ? {
            totalEarnings: { increment: Number(body.addCommissionAmount) },
            pendingPayout: { increment: Number(body.addCommissionAmount) },
          } : {}),
        },
      });
      return NextResponse.json({ success: true, partner: updated });
    }

    if (body.action === 'update_payout') {
      const payout = await prisma.partnerPayout.update({
        where: { id: body.payoutId },
        data: {
          status: String(body.status),
          referenceNote: body.referenceNote ? String(body.referenceNote) : undefined,
        },
      });
      if (body.status === 'PAID') {
        await prisma.partner.update({
          where: { id: payout.partnerId },
          data: { paidOut: { increment: payout.amount } },
        });
      } else if (body.status === 'REJECTED') {
        await prisma.partner.update({
          where: { id: payout.partnerId },
          data: { pendingPayout: { increment: payout.amount } },
        });
      }
      return NextResponse.json({ success: true, payout });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const id = body.id ? String(body.id) : '';
    const data = {
      title: String(body.title || '').trim(),
      description: String(body.description || '').trim() || null,
      category: String(body.category || 'General').trim(),
      sizeLabel: String(body.sizeLabel || '1200x628').trim(),
      imageUrl: String(body.imageUrl || '/assets/sapcod_logo.png').trim(),
      targetPath: String(body.targetPath || '/').trim(),
      ctaText: String(body.ctaText || 'Explore SapCod').trim(),
      isActive: body.isActive !== false,
    };

    if (!data.title) {
      return NextResponse.json({ error: 'Material title is required.' }, { status: 400 });
    }

    const material = id
      ? await prisma.partnerPromoMaterial.update({ where: { id }, data })
      : await prisma.partnerPromoMaterial.create({ data });

    return NextResponse.json({ success: true, material });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Save material failed.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const materialId = searchParams.get('materialId');
    if (materialId) {
      await prisma.partnerPromoMaterial.delete({ where: { id: materialId } });
      return NextResponse.json({ success: true });
    }

    const partnerId = searchParams.get('partnerId');
    if (partnerId) {
      await prisma.partner.delete({ where: { id: partnerId } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'materialId or partnerId required.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Delete failed.' },
      { status: 500 }
    );
  }
}
