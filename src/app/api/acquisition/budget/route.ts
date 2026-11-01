import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const now = new Date();
    const month = parseInt(searchParams.get('month') || String(now.getMonth() + 1), 10);
    const year = parseInt(searchParams.get('year') || String(now.getFullYear()), 10);

    const items = await prisma.acquisitionBudget.findMany({
      where: { month, year },
      orderBy: { plannedAmount: 'desc' },
    });

    const totalPlanned = items.reduce((acc, i) => acc + i.plannedAmount, 0) || 5000;
    const totalActual = items.reduce((acc, i) => acc + i.actualAmount, 0);
    const remaining = Math.max(0, totalPlanned - totalActual);
    const spendCap = 5000;
    const isExceeded = totalActual > spendCap;

    return NextResponse.json({
      success: true,
      month,
      year,
      spendCap,
      totalPlanned,
      totalActual,
      remaining,
      isExceeded,
      items,
    });
  } catch (err: unknown) {
    console.error('Error fetching budget:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    if (caller.role !== 'SUPER_ADMIN' && caller.role !== 'ACQUISITION_ADMIN' && caller.role !== 'SALES_MANAGER') {
      return NextResponse.json({ error: 'Only managers and admins can edit budget items' }, { status: 403 });
    }

    const body = await req.json();
    const { id, actualAmount, plannedAmount, notes, purpose } = body;

    if (!id) {
      return NextResponse.json({ error: 'Budget item ID is required' }, { status: 400 });
    }

    const updated = await prisma.acquisitionBudget.update({
      where: { id },
      data: {
        actualAmount: actualAmount !== undefined ? parseFloat(actualAmount) : undefined,
        plannedAmount: plannedAmount !== undefined ? parseFloat(plannedAmount) : undefined,
        notes: notes !== undefined ? notes.trim() : undefined,
        purpose: purpose !== undefined ? purpose.trim() : undefined,
      },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'UPDATE_BUDGET',
      entity: 'BUDGET',
      entityId: id,
      details: `Updated ${updated.category}: actual=${updated.actualAmount}`,
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (err: unknown) {
    console.error('Error updating budget:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

