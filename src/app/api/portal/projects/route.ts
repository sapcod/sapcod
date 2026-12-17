import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { processStage5ProjectDelivery } from '@/lib/ai-engine';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { getManyProjectLifecycles, getProjectLifecycle } from '@/lib/project-phases-store';
import { DepartmentType, ProjectStatus } from '@prisma/client';

function generateProjectCode(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PRJ-${year}-${rand}`;
}

function canManageProjects(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>): boolean {
  return user.role === 'SUPER_ADMIN' || user.role === 'MANAGER' || user.role === 'STAFF';
}

export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('id');

    if (projectId) {
      const project = await withDbRetry(() =>
        prisma.project.findUnique({
          where: { id: projectId },
          include: {
            clientUser: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                clientProfile: {
                  select: {
                    companyName: true,
                    designation: true,
                    gstin: true,
                    panNumber: true,
                    billingAddress: true,
                    billingCity: true,
                    billingState: true,
                    billingPincode: true,
                    country: true,
                  },
                },
              },
            },
            quotation: { select: { id: true, quoteRef: true, budgetRange: true, currency: true, status: true } },
            milestones: { orderBy: { orderIndex: 'asc' } },
            tasks: {
              include: { assignedStaff: { select: { fullName: true } } },
              orderBy: { createdAt: 'desc' },
            },
            supportTickets: { orderBy: { createdAt: 'desc' } },
            invoices: { orderBy: { createdAt: 'desc' } },
          },
        })
      );

      if (!project) {
        return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
      }
      if (user.role === 'CLIENT' && project.clientUserId !== user.id) {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }

      const lifecycle = await getProjectLifecycle(project.id, project.progressPct);
      return NextResponse.json({ success: true, project: { ...project, lifecycle } });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.clientUserId = user.id;
    }

    const projects = await withDbRetry(() =>
      prisma.project.findMany({
        where: whereClause,
        include: {
          clientUser: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              clientProfile: {
                select: {
                  companyName: true,
                  designation: true,
                  gstin: true,
                  panNumber: true,
                  billingAddress: true,
                  billingCity: true,
                  billingState: true,
                  billingPincode: true,
                  country: true,
                },
              },
            },
          },
          quotation: { select: { id: true, quoteRef: true, budgetRange: true, currency: true, status: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          invoices: { orderBy: { createdAt: 'desc' } },
          _count: { select: { tasks: true, supportTickets: true, invoices: true } },
        },
        orderBy: { updatedAt: 'desc' },
      })
    );

    const lifecyclesMap = await getManyProjectLifecycles(
      projects.map((p) => ({ id: p.id, progressPct: p.progressPct }))
    );
    const enrichedProjects = projects.map((p) => ({
      ...p,
      lifecycle: lifecyclesMap[p.id],
    }));

    return NextResponse.json({ success: true, projects: enrichedProjects });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Create a client-visible project explicitly (Admin / Manager / Concerned Department Staff)
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !canManageProjects(user)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      clientUserId,
      quotationId,
      title,
      description,
      serviceCategory,
      department,
      status,
      progressPct,
      budget,
      currency,
      sprintLabel,
      buildStatus,
      stagingUrl,
      productionUrl,
      docsUrl,
      clientUpdateNote,
      warrantyStatus,
      targetDeliveryDate,
      ndaRequired,
      milestones,
    } = body;

    if (!clientUserId || !title?.trim()) {
      return NextResponse.json(
        { error: 'clientUserId and project title are required.' },
        { status: 400 }
      );
    }

    // Verify client exists
    const client = await prisma.user.findUnique({ where: { id: clientUserId } });
    if (!client) {
      return NextResponse.json({ error: 'Client user not found.' }, { status: 404 });
    }

    if (quotationId) {
      const existingByQuote = await prisma.project.findUnique({ where: { quotationId } });
      if (existingByQuote) {
        return NextResponse.json(
          { error: `A project (${existingByQuote.projectCode}) is already linked to this quotation.` },
          { status: 409 }
        );
      }
    }

    const parsedProgress =
      progressPct !== undefined && progressPct !== ''
        ? Math.max(0, Math.min(100, Number(progressPct) || 0))
        : 0;

    const validStatus: ProjectStatus =
      status && Object.values(ProjectStatus).includes(status)
        ? status
        : parsedProgress > 0
          ? ProjectStatus.IN_PROGRESS
          : ProjectStatus.ONBOARDING;

    const validDepartment: DepartmentType =
      department && Object.values(DepartmentType).includes(department)
        ? department
        : DepartmentType.DEVELOPER;

    const cleanMilestones = Array.isArray(milestones)
      ? milestones
          .filter((m: any) => m?.title?.trim())
          .map((m: any, idx: number) => ({
            title: String(m.title).trim(),
            description: m.description ? String(m.description).trim() : null,
            orderIndex: Number(m.orderIndex) || idx + 1,
            isCompleted: Boolean(m.isCompleted),
            dueDate: m.dueDate ? new Date(m.dueDate) : null,
          }))
      : [];

    let resolvedCurrency = 'INR';
    if (currency) {
      resolvedCurrency = String(currency).toUpperCase() === 'USD' ? 'USD' : 'INR';
    } else if (quotationId) {
      const q = await prisma.quotation.findUnique({ where: { id: quotationId }, select: { currency: true } });
      if (q?.currency) resolvedCurrency = q.currency.toUpperCase() === 'USD' ? 'USD' : 'INR';
    }
    const numericBudget = budget !== undefined && budget !== '' && Number(budget) > 0 ? Number(budget) : null;

    let project = null;
    let projectCode = generateProjectCode();

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        project = await withDbRetry(() =>
          prisma.project.create({
            data: {
              projectCode,
              title: String(title).trim(),
              description: String(description || 'Custom client project managed by SapCod engineering team.').trim(),
              serviceCategory: String(serviceCategory || 'Enterprise Software').trim(),
              department: validDepartment,
              status: validStatus,
              progressPct: parsedProgress,
              budget: numericBudget,
              currency: resolvedCurrency,
              sprintLabel: sprintLabel ? String(sprintLabel).trim() : null,
              buildStatus: buildStatus ? String(buildStatus).trim() : null,
              stagingUrl: stagingUrl ? String(stagingUrl).trim() : null,
              productionUrl: productionUrl ? String(productionUrl).trim() : null,
              docsUrl: docsUrl ? String(docsUrl).trim() : null,
              clientUpdateNote: clientUpdateNote ? String(clientUpdateNote).trim() : null,
              warrantyStatus: warrantyStatus ? String(warrantyStatus).trim() : null,
              ndaRequired: Boolean(ndaRequired),
              clientUserId,
              quotationId: quotationId || null,
              startDate: validStatus !== ProjectStatus.ONBOARDING ? new Date() : null,
              targetDeliveryDate: targetDeliveryDate ? new Date(targetDeliveryDate) : null,
              ...(cleanMilestones.length > 0 ? { milestones: { create: cleanMilestones } } : {}),
            },
            include: {
              clientUser: { select: { id: true, fullName: true, email: true } },
              quotation: { select: { id: true, quoteRef: true, status: true } },
              milestones: { orderBy: { orderIndex: 'asc' } },
              invoices: { orderBy: { createdAt: 'desc' } },
            },
          })
        );
        break;
      } catch (err: any) {
        if (err?.code === 'P2002' && attempt < 2) {
          projectCode = generateProjectCode();
          continue;
        }
        throw err;
      }
    }

    if (quotationId && project) {
      await prisma.quotation
        .update({ where: { id: quotationId }, data: { status: 'APPROVED' } })
        .catch(() => null);
    }

    if (project) {
      await prisma.activityLog
        .create({
          data: {
            userId: user.id,
            action: 'PROJECT_CREATED_MANUAL',
            description: `${user.fullName} (${user.role}${user.department ? `/${user.department}` : ''}) provisioned project ${project.projectCode} for ${client.fullName}`,
          },
        })
        .catch(() => null);
    }

    return NextResponse.json({ success: true, project }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Update project details, client telemetry/links, milestones CRUD, or Client Mutual NDA signing
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json();
    const { projectId, action } = body;
    if (!projectId) return NextResponse.json({ error: 'Project ID required' }, { status: 400 });

    const existing = await prisma.project.findUnique({
      where: { id: projectId },
      include: { milestones: { orderBy: { orderIndex: 'asc' } } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    // Client-only action: signing Mutual NDA on their own project
    if (user.role === 'CLIENT') {
      if (action !== 'SIGN_NDA' || existing.clientUserId !== user.id) {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }
      const signerName = String(body.signerName || user.fullName || '').trim();
      const signerTitle = String(body.signerTitle || 'Authorized Signatory').trim();
      const signerCompany = String(body.signerCompany || 'Client Organization').trim();
      if (!signerName) {
        return NextResponse.json({ error: 'Authorized signatory name is required.' }, { status: 400 });
      }
      const ndaHash = `NDA-${existing.projectCode}-${crypto
        .createHash('sha256')
        .update(`${existing.id}:${user.id}:${signerName}:${Date.now()}`)
        .digest('hex')
        .slice(0, 12)
        .toUpperCase()}`;

      const updated = await prisma.project.update({
        where: { id: existing.id },
        data: {
          ndaRequired: true,
          ndaSigned: true,
          ndaSignerName: signerName,
          ndaSignerTitle: signerTitle,
          ndaSignerCompany: signerCompany,
          ndaSignedAt: new Date(),
          ndaHash,
        },
        include: { milestones: { orderBy: { orderIndex: 'asc' } } },
      });

      await prisma.activityLog
        .create({
          data: {
            userId: user.id,
            action: 'PROJECT_NDA_SIGNED',
            description: `Client ${signerName} signed Mutual NDA (${ndaHash}) for project ${existing.projectCode}`,
          },
        })
        .catch(() => null);

      return NextResponse.json({ success: true, project: updated });
    }

    if (!canManageProjects(user)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    // Milestone CRUD actions
    if (action === 'ADD_MILESTONE') {
      const mTitle = String(body.title || '').trim();
      if (!mTitle) {
        return NextResponse.json({ error: 'Milestone title is required.' }, { status: 400 });
      }
      const maxOrder = existing.milestones.reduce((acc, m) => Math.max(acc, m.orderIndex), 0);
      const isCompleted = Boolean(body.isCompleted);

      await prisma.milestone.create({
        data: {
          projectId: existing.id,
          title: mTitle,
          description: body.description ? String(body.description).trim() : null,
          orderIndex: Number(body.orderIndex) || maxOrder + 1,
          isCompleted,
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
        },
      });

      if (body.recalculateProgress) {
        const refreshed = await prisma.milestone.findMany({ where: { projectId: existing.id } });
        const done = refreshed.filter((m) => m.isCompleted).length;
        const pct = refreshed.length > 0 ? Math.round((done / refreshed.length) * 100) : existing.progressPct;
        await prisma.project.update({ where: { id: existing.id }, data: { progressPct: pct } });
      }

      const project = await prisma.project.findUnique({
        where: { id: existing.id },
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          quotation: { select: { id: true, quoteRef: true, status: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          invoices: { orderBy: { createdAt: 'desc' } },
        },
      });

      const lifecycle = project ? await getProjectLifecycle(project.id, project.progressPct) : null;
      return NextResponse.json({ success: true, project: project ? { ...project, lifecycle } : null });
    }

    if (action === 'UPDATE_MILESTONE') {
      const { milestoneId } = body;
      if (!milestoneId) {
        return NextResponse.json({ error: 'milestoneId is required.' }, { status: 400 });
      }
      const target = await prisma.milestone.findUnique({ where: { id: milestoneId } });
      if (!target || target.projectId !== existing.id) {
        return NextResponse.json({ error: 'Milestone not found on this project.' }, { status: 404 });
      }

      const updateMilestoneData: Record<string, unknown> = {};
      if (body.title !== undefined) updateMilestoneData.title = String(body.title).trim();
      if (body.description !== undefined)
        updateMilestoneData.description = body.description ? String(body.description).trim() : null;
      if (body.orderIndex !== undefined) updateMilestoneData.orderIndex = Number(body.orderIndex);
      if (body.dueDate !== undefined)
        updateMilestoneData.dueDate = body.dueDate ? new Date(body.dueDate) : null;
      if (body.isCompleted !== undefined) {
        updateMilestoneData.isCompleted = Boolean(body.isCompleted);
      }

      await prisma.milestone.update({
        where: { id: milestoneId },
        data: updateMilestoneData,
      });

      if (body.recalculateProgress) {
        const refreshed = await prisma.milestone.findMany({ where: { projectId: existing.id } });
        const doneCount = refreshed.filter((m) => m.isCompleted).length;
        const pct = refreshed.length > 0 ? Math.round((doneCount / refreshed.length) * 100) : 0;
        await prisma.project.update({ where: { id: existing.id }, data: { progressPct: pct } });
      }

      const project = await prisma.project.findUnique({
        where: { id: existing.id },
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          quotation: { select: { id: true, quoteRef: true, status: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          invoices: { orderBy: { createdAt: 'desc' } },
        },
      });

      const lifecycle = project ? await getProjectLifecycle(project.id, project.progressPct) : null;
      return NextResponse.json({ success: true, project: project ? { ...project, lifecycle } : null });
    }

    if (action === 'DELETE_MILESTONE') {
      const { milestoneId } = body;
      if (!milestoneId) {
        return NextResponse.json({ error: 'milestoneId is required.' }, { status: 400 });
      }
      await prisma.milestone.deleteMany({
        where: { id: milestoneId, projectId: existing.id },
      });

      if (body.recalculateProgress) {
        const refreshed = await prisma.milestone.findMany({ where: { projectId: existing.id } });
        const doneCount = refreshed.filter((m) => m.isCompleted).length;
        const pct = refreshed.length > 0 ? Math.round((doneCount / refreshed.length) * 100) : 0;
        await prisma.project.update({ where: { id: existing.id }, data: { progressPct: pct } });
      }

      const project = await prisma.project.findUnique({
        where: { id: existing.id },
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          quotation: { select: { id: true, quoteRef: true, status: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          invoices: { orderBy: { createdAt: 'desc' } },
        },
      });

      const lifecycle = project ? await getProjectLifecycle(project.id, project.progressPct) : null;
      return NextResponse.json({ success: true, project: project ? { ...project, lifecycle } : null });
    }

    // Standard Project update
    const {
      status,
      progressPct,
      title,
      description,
      serviceCategory,
      department,
      budget,
      currency,
      sprintLabel,
      buildStatus,
      stagingUrl,
      productionUrl,
      docsUrl,
      clientUpdateNote,
      warrantyStatus,
      targetDeliveryDate,
      startDate,
      ndaRequired,
    } = body;

    // Trigger formal delivery flow once when transitioning to DELIVERED
    if (status === 'DELIVERED' && !existing.deliveredAt) {
      await prisma.project.update({
        where: { id: existing.id },
        data: {
          ...(sprintLabel !== undefined ? { sprintLabel: sprintLabel || null } : {}),
          ...(buildStatus !== undefined ? { buildStatus: buildStatus || null } : {}),
          ...(stagingUrl !== undefined ? { stagingUrl: stagingUrl || null } : {}),
          ...(productionUrl !== undefined ? { productionUrl: productionUrl || null } : {}),
          ...(docsUrl !== undefined ? { docsUrl: docsUrl || null } : {}),
          ...(clientUpdateNote !== undefined ? { clientUpdateNote: clientUpdateNote || null } : {}),
          warrantyStatus:
            warrantyStatus !== undefined
              ? warrantyStatus || null
              : existing.warrantyStatus || '99.9% Uptime SLA • Active AMC',
        },
      });
      const result = await processStage5ProjectDelivery(projectId);
      const project = await prisma.project.findUnique({
        where: { id: existing.id },
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          quotation: { select: { id: true, quoteRef: true, status: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          invoices: { orderBy: { createdAt: 'desc' } },
        },
      });
      return NextResponse.json({
        success: true,
        message: 'Project delivered! Handover docs dispatched & AMC support ticket channel activated.',
        project,
        result,
      });
    }

    const updateData: Record<string, unknown> = {};
    if (status && Object.values(ProjectStatus).includes(status)) {
      updateData.status = status;
      if (status !== 'ONBOARDING' && !existing.startDate) {
        updateData.startDate = new Date();
      }
    }
    if (progressPct !== undefined && progressPct !== '') {
      updateData.progressPct = Math.max(0, Math.min(100, Number(progressPct) || 0));
    }
    if (title !== undefined) updateData.title = String(title).trim();
    if (description !== undefined) updateData.description = String(description).trim();
    if (serviceCategory !== undefined) updateData.serviceCategory = String(serviceCategory).trim();
    if (department && Object.values(DepartmentType).includes(department)) {
      updateData.department = department;
    }
    if (currency !== undefined) {
      updateData.currency = String(currency).toUpperCase() === 'USD' ? 'USD' : 'INR';
    }
    if (budget !== undefined) {
      updateData.budget = budget !== '' && Number(budget) > 0 ? Number(budget) : null;
    }
    if (sprintLabel !== undefined) updateData.sprintLabel = sprintLabel ? String(sprintLabel).trim() : null;
    if (buildStatus !== undefined) updateData.buildStatus = buildStatus ? String(buildStatus).trim() : null;
    if (stagingUrl !== undefined) updateData.stagingUrl = stagingUrl ? String(stagingUrl).trim() : null;
    if (productionUrl !== undefined)
      updateData.productionUrl = productionUrl ? String(productionUrl).trim() : null;
    if (docsUrl !== undefined) updateData.docsUrl = docsUrl ? String(docsUrl).trim() : null;
    if (clientUpdateNote !== undefined)
      updateData.clientUpdateNote = clientUpdateNote ? String(clientUpdateNote).trim() : null;
    if (warrantyStatus !== undefined)
      updateData.warrantyStatus = warrantyStatus ? String(warrantyStatus).trim() : null;
    if (targetDeliveryDate !== undefined) {
      updateData.targetDeliveryDate = targetDeliveryDate ? new Date(targetDeliveryDate) : null;
    }
    if (startDate !== undefined) {
      updateData.startDate = startDate ? new Date(startDate) : null;
    }
    if (ndaRequired !== undefined) {
      updateData.ndaRequired = Boolean(ndaRequired);
    }

    const project = await withDbRetry(() =>
      prisma.project.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          quotation: { select: { id: true, quoteRef: true, status: true } },
          milestones: { orderBy: { orderIndex: 'asc' } },
          invoices: { orderBy: { createdAt: 'desc' } },
        },
      })
    );

    await prisma.activityLog
      .create({
        data: {
          userId: user.id,
          action: 'PROJECT_CLIENT_VIEW_UPDATED',
          description: `${user.fullName} (${user.role}${user.department ? `/${user.department}` : ''}) published update for ${project.projectCode} (${project.status}, ${project.progressPct}%)`,
        },
      })
      .catch(() => null);

    return NextResponse.json({ success: true, project });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('id');
    if (!projectId) {
      return NextResponse.json({ error: 'Project ID required' }, { status: 400 });
    }

    await prisma.project.delete({ where: { id: projectId } });
    return NextResponse.json({ success: true, message: 'Project deleted.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
