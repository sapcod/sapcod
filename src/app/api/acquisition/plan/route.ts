import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const plan = await prisma.acquisitionPlan.findMany({
      orderBy: { day: 'asc' },
      include: {
        assignedUser: { select: { id: true, fullName: true, username: true } },
      },
    });

    const totalDays = plan.length;
    const completedDays = plan.filter((p) => p.status === 'DONE').length;
    const inProgressDays = plan.filter((p) => p.status === 'IN_PROGRESS').length;
    const notStartedDays = plan.filter((p) => p.status === 'NOT_STARTED').length;
    const progressPct = Math.round((completedDays / totalDays) * 100);

    return NextResponse.json({
      success: true,
      plan,
      metrics: {
        totalDays,
        completedDays,
        inProgressDays,
        notStartedDays,
        progressPct,
      },
    });
  } catch (err: unknown) {
    console.error('Error fetching plan:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    if (caller.role === 'VIEWER') {
      return NextResponse.json({ error: 'Viewers cannot modify the 30-day plan' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, notes, assignedUserId } = body;

    if (!id) {
      return NextResponse.json({ error: 'Plan item ID is required' }, { status: 400 });
    }

    const updated = await prisma.acquisitionPlan.update({
      where: { id },
      data: {
        status: status || undefined,
        notes: notes !== undefined ? notes.trim() : undefined,
        assignedUserId: assignedUserId || undefined,
        completedDate: status === 'DONE' ? new Date() : status === 'IN_PROGRESS' || status === 'NOT_STARTED' ? null : undefined,
      },
      include: {
        assignedUser: { select: { id: true, fullName: true } },
      },
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (err: unknown) {
    console.error('Error updating plan:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

