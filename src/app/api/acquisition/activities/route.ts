import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const { searchParams } = new URL(req.url);
    const targetUserId = searchParams.get('userId') || (caller.role === 'SALES_EXECUTIVE' ? caller.userId : undefined);

    const where: any = {};
    if (targetUserId) {
      where.userId = targetUserId;
    }

    const activities = await prisma.acquisitionDailyActivity.findMany({
      where,
      orderBy: { date: 'desc' },
      take: 60,
      include: {
        user: { select: { id: true, fullName: true, username: true } },
      },
    });

    // Calculate aggregated totals
    const totals = activities.reduce(
      (acc, item) => {
        acc.prospectsResearched += item.prospectsResearched;
        acc.personalizedMessages += item.personalizedMessages;
        acc.followUps += item.followUps;
        acc.replies += item.replies;
        acc.qualifiedConversations += item.qualifiedConversations;
        acc.callsMeetings += item.callsMeetings;
        acc.proposalsSent += item.proposalsSent;
        acc.demosContentTasks += item.demosContentTasks;
        acc.hoursSpent += item.hoursSpent;
        return acc;
      },
      {
        prospectsResearched: 0,
        personalizedMessages: 0,
        followUps: 0,
        replies: 0,
        qualifiedConversations: 0,
        callsMeetings: 0,
        proposalsSent: 0,
        demosContentTasks: 0,
        hoursSpent: 0,
      }
    );

    return NextResponse.json({
      success: true,
      activities,
      totals,
      baseline: {
        prospectsResearched: 20,
        personalizedMessages: 10,
        followUps: 5,
        demosContentTasks: 1,
        hoursSpent: 5,
      },
    });
  } catch (err: unknown) {
    console.error('Error fetching activities:', err);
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
      return NextResponse.json({ error: 'Viewers cannot log activities' }, { status: 403 });
    }

    const body = await req.json();
    const date = body.date || new Date().toISOString().split('T')[0];
    let userId = body.userId || caller.userId;
    if (String(userId).endsWith('-master')) {
      const dbCaller = await prisma.acquisitionUser.findFirst({
        where: { OR: [{ username: caller.username }, { email: caller.email }] },
        select: { id: true },
      });
      if (!dbCaller) {
        return NextResponse.json({ error: 'User profile not persisted yet in database.' }, { status: 400 });
      }
      userId = dbCaller.id;
    }

    const upserted = await prisma.acquisitionDailyActivity.upsert({
      where: {
        userId_date: { userId, date },
      },
      create: {
        userId,
        date,
        prospectsResearched: parseInt(body.prospectsResearched || 0, 10),
        personalizedMessages: parseInt(body.personalizedMessages || 0, 10),
        followUps: parseInt(body.followUps || 0, 10),
        replies: parseInt(body.replies || 0, 10),
        qualifiedConversations: parseInt(body.qualifiedConversations || 0, 10),
        callsMeetings: parseInt(body.callsMeetings || 0, 10),
        proposalsSent: parseInt(body.proposalsSent || 0, 10),
        demosContentTasks: parseInt(body.demosContentTasks || 0, 10),
        hoursSpent: parseFloat(body.hoursSpent || 0),
        learningNotes: body.learningNotes?.trim() || null,
      },
      update: {
        prospectsResearched: parseInt(body.prospectsResearched || 0, 10),
        personalizedMessages: parseInt(body.personalizedMessages || 0, 10),
        followUps: parseInt(body.followUps || 0, 10),
        replies: parseInt(body.replies || 0, 10),
        qualifiedConversations: parseInt(body.qualifiedConversations || 0, 10),
        callsMeetings: parseInt(body.callsMeetings || 0, 10),
        proposalsSent: parseInt(body.proposalsSent || 0, 10),
        demosContentTasks: parseInt(body.demosContentTasks || 0, 10),
        hoursSpent: parseFloat(body.hoursSpent || 0),
        learningNotes: body.learningNotes?.trim() || null,
      },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });

    return NextResponse.json({ success: true, activity: upserted });
  } catch (err: unknown) {
    console.error('Error logging daily activity:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

