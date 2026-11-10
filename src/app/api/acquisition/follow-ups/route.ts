import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const where: any = {};
    if (caller.role === 'SALES_EXECUTIVE') {
      where.userId = caller.userId;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const [overdue, today, upcoming, completed] = await Promise.all([
      // Overdue
      prisma.acquisitionFollowUp.findMany({
        where: {
          ...where,
          status: 'PENDING',
          scheduledDate: { lt: startOfToday },
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          lead: { select: { id: true, leadCustomId: true, name: true, companyOrChannel: true, phone: true, email: true, serviceInterest: true } },
          user: { select: { id: true, fullName: true } },
        },
      }),
      // Today
      prisma.acquisitionFollowUp.findMany({
        where: {
          ...where,
          status: 'PENDING',
          scheduledDate: { gte: startOfToday, lte: endOfToday },
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          lead: { select: { id: true, leadCustomId: true, name: true, companyOrChannel: true, phone: true, email: true, serviceInterest: true } },
          user: { select: { id: true, fullName: true } },
        },
      }),
      // Upcoming
      prisma.acquisitionFollowUp.findMany({
        where: {
          ...where,
          status: 'PENDING',
          scheduledDate: { gt: endOfToday },
        },
        orderBy: { scheduledDate: 'asc' },
        take: 30,
        include: {
          lead: { select: { id: true, leadCustomId: true, name: true, companyOrChannel: true, phone: true, email: true, serviceInterest: true } },
          user: { select: { id: true, fullName: true } },
        },
      }),
      // Completed recently
      prisma.acquisitionFollowUp.findMany({
        where: {
          ...where,
          status: 'COMPLETED',
        },
        orderBy: { completedAt: 'desc' },
        take: 20,
        include: {
          lead: { select: { id: true, leadCustomId: true, name: true, companyOrChannel: true } },
          user: { select: { id: true, fullName: true } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      overdue,
      today,
      upcoming,
      completed,
    });
  } catch (err: unknown) {
    console.error('Error fetching follow-ups:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    if (caller.role === 'VIEWER') {
      return NextResponse.json({ error: 'Viewers cannot create follow-ups' }, { status: 403 });
    }

    const body = await req.json();
    const { leadId, scheduledDate, notes, priority } = body;

    if (!leadId || !scheduledDate) {
      return NextResponse.json({ error: 'leadId and scheduledDate are required' }, { status: 400 });
    }

    let resolvedUserId: string | null = body.userId || caller.userId;
    if (resolvedUserId && String(resolvedUserId).endsWith('-master')) {
      const dbCaller = await prisma.acquisitionUser.findFirst({
        where: { OR: [{ username: caller.username }, { email: caller.email }] },
        select: { id: true },
      });
      resolvedUserId = dbCaller?.id || null;
    }

    const followUp = await prisma.acquisitionFollowUp.create({
      data: {
        leadId,
        userId: resolvedUserId,
        scheduledDate: new Date(scheduledDate),
        notes: notes?.trim() || null,
        priority: priority || 'MEDIUM',
        status: 'PENDING',
      },
    });

    // Update lead's nextFollowUp field
    await prisma.acquisitionLead.update({
      where: { id: leadId },
      data: { nextFollowUp: new Date(scheduledDate) },
    });

    return NextResponse.json({ success: true, followUp });
  } catch (err: unknown) {
    console.error('Error creating follow-up:', err);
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
      return NextResponse.json({ error: 'Viewers cannot edit follow-ups' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, notes, scheduledDate, logActivity } = body;

    if (!id) {
      return NextResponse.json({ error: 'Follow-up ID is required' }, { status: 400 });
    }

    const updated = await prisma.acquisitionFollowUp.update({
      where: { id },
      data: {
        status: status || undefined,
        notes: notes !== undefined ? notes : undefined,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
        completedAt: status === 'COMPLETED' ? new Date() : undefined,
      },
      include: { lead: true },
    });

    if (logActivity && status === 'COMPLETED') {
      await prisma.acquisitionLeadActivity.create({
        data: {
          leadId: updated.leadId,
          userId: caller.userId,
          type: 'FOLLOWUP_COMPLETED',
          title: 'Follow-up Completed',
          description: notes || 'Scheduled follow-up marked as completed.',
        },
      });
    }

    return NextResponse.json({ success: true, followUp: updated });
  } catch (err: unknown) {
    console.error('Error updating follow-up:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

