import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import {
  computeLifecycleSummary,
  getProjectLifecycle,
  updateProjectAmc,
  updateProjectPhase,
} from '@/lib/project-phases-store';
import { PhaseStatus } from '@/lib/project-phases';

function canManageProjects(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>): boolean {
  return ['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role);
}

export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    if (!projectId) {
      return NextResponse.json({ error: 'projectId is required.' }, { status: 400 });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, clientUserId: true, progressPct: true },
    });
    if (!project) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }
    if (user.role === 'CLIENT' && project.clientUserId !== user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const lifecycle = await getProjectLifecycle(project.id, project.progressPct);
    return NextResponse.json({ success: true, lifecycle });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load phases.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !canManageProjects(user)) {
      return NextResponse.json({ error: 'Forbidden. Admin or Staff access required.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const projectId = String(body.projectId || '').trim();
    if (!projectId) {
      return NextResponse.json({ error: 'projectId is required.' }, { status: 400 });
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    let lifecycle = await getProjectLifecycle(project.id, project.progressPct);

    if (body.phaseNumber !== undefined) {
      const phaseNumber = Number(body.phaseNumber);
      if (!Number.isInteger(phaseNumber) || phaseNumber < 1 || phaseNumber > 8) {
        return NextResponse.json({ error: 'phaseNumber must be between 1 and 8.' }, { status: 400 });
      }
      const validStatuses: PhaseStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];
      const status = validStatuses.includes(body.status) ? (body.status as PhaseStatus) : undefined;

      lifecycle = await updateProjectPhase({
        projectId,
        phaseNumber,
        status,
        note: typeof body.note === 'string' ? body.note : undefined,
        addNote: typeof body.addNote === 'string' ? body.addNote : undefined,
        deleteNoteId: typeof body.deleteNoteId === 'string' ? body.deleteNoteId : undefined,
        startedAt: body.startedAt !== undefined ? body.startedAt : undefined,
        endedAt: body.endedAt !== undefined ? body.endedAt : undefined,
        updatedBy: user.fullName || user.email,
      });
    }

    if (body.amcPatch && typeof body.amcPatch === 'object') {
      lifecycle = await updateProjectAmc({
        projectId,
        amcPatch: body.amcPatch,
      });
    }

    const summary = computeLifecycleSummary(lifecycle);
    await prisma.project.update({
      where: { id: projectId },
      data: {
        progressPct: summary.progressPct,
        sprintLabel: summary.activePhaseLabel,
        warrantyStatus:
          lifecycle.amc.status === 'ACTIVE'
            ? `Active AMC: ${lifecycle.amc.planName || 'Annual Plan'}`
            : lifecycle.amc.warrantyEndsAt
              ? `Warranty Ends: ${new Date(lifecycle.amc.warrantyEndsAt).toLocaleDateString('en-IN')}`
              : project.warrantyStatus,
      },
    });

    return NextResponse.json({
      success: true,
      lifecycle,
      progressPct: summary.progressPct,
      sprintLabel: summary.activePhaseLabel,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update project phase.' },
      { status: 500 }
    );
  }
}
