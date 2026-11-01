import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const leadId = searchParams.get('leadId') || null;

    const items = await prisma.acquisitionOnboarding.findMany({
      where: { leadId },
      orderBy: { stepOrder: 'asc' },
    });

    const totalCount = items.length;
    const completedCount = items.filter((i) => i.isDone).length;
    const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return NextResponse.json({
      success: true,
      items,
      metrics: {
        totalCount,
        completedCount,
        completionPct,
      },
    });
  } catch (err: unknown) {
    console.error('Error fetching onboarding checklist:', err);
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
      return NextResponse.json({ error: 'Viewers cannot modify onboarding checklist' }, { status: 403 });
    }

    const body = await req.json();
    const { id, isDone, clientAnswer, notes, assignedStaff } = body;

    if (!id) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 });
    }

    const updated = await prisma.acquisitionOnboarding.update({
      where: { id },
      data: {
        isDone: isDone !== undefined ? isDone : undefined,
        clientAnswer: clientAnswer !== undefined ? clientAnswer.trim() : undefined,
        notes: notes !== undefined ? notes.trim() : undefined,
        assignedStaff: assignedStaff !== undefined ? assignedStaff.trim() : undefined,
        completedAt: isDone ? new Date() : null,
      },
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (err: unknown) {
    console.error('Error updating onboarding item:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

