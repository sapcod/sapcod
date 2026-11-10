import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { processStage5ProjectDelivery } from '@/lib/ai-engine';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('id');

    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          clientUser: { select: { fullName: true, email: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          tasks: {
            include: { assignedStaff: { select: { fullName: true } } },
            orderBy: { createdAt: 'desc' },
          },
          supportTickets: { orderBy: { createdAt: 'desc' } },
        },
      });
      return NextResponse.json({ success: true, project });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.clientUserId = user.id;
    }

    const projects = await prisma.project.findMany({
      where: whereClause,
      include: {
        clientUser: { select: { fullName: true, email: true } },
        milestones: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { tasks: true, supportTickets: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ success: true, projects });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Update project status (e.g. mark DELIVERED)
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { projectId, status, progressPct } = await req.json();
    if (!projectId) return NextResponse.json({ error: 'Project ID required' }, { status: 400 });

    if (status === 'DELIVERED') {
      const result = await processStage5ProjectDelivery(projectId);
      return NextResponse.json({
        success: true,
        message: 'Project delivered! Handover docs dispatched & AMC support ticket channel activated.',
        result,
      });
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: {
        status: status || undefined,
        progressPct: progressPct !== undefined ? Number(progressPct) : undefined,
      },
    });

    return NextResponse.json({ success: true, project });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
