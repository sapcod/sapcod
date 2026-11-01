import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get('active') === 'true';

    const where: any = {};
    if (activeOnly) {
      where.isActive = true;
    }

    const services = await prisma.acquisitionService.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({ success: true, services });
  } catch (err: unknown) {
    console.error('Error fetching acquisition services:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req, ['SUPER_ADMIN', 'ACQUISITION_ADMIN']);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const body = await req.json();

    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: 'Service name is required' }, { status: 400 });
    }

    const slug = (body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')).trim();

    // Check slug collision
    const existing = await prisma.acquisitionService.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json({ error: `Service with slug "${slug}" already exists` }, { status: 409 });
    }

    const count = await prisma.acquisitionService.count();

    const created = await prisma.acquisitionService.create({
      data: {
        name,
        slug,
        category: body.category?.trim() || 'Core Software',
        badge: body.badge?.trim() || null,
        description: body.description?.trim() || '',
        typicalPriceInr: body.typicalPriceInr ? parseFloat(body.typicalPriceInr) : null,
        typicalPriceUsd: body.typicalPriceUsd ? parseFloat(body.typicalPriceUsd) : null,
        typicalTimeline: body.typicalTimeline?.trim() || null,
        targetAudience: body.targetAudience?.trim() || null,
        deliverables: body.deliverables?.trim() || null,
        outreachAngle: body.outreachAngle?.trim() || null,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        order: body.order !== undefined ? parseInt(body.order, 10) : count + 1,
      },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'CREATE_SERVICE',
      entity: 'SERVICE',
      entityId: created.id,
      details: `Created new acquisition service offering "${created.name}" [${created.slug}]`,
    });

    return NextResponse.json({ success: true, service: created });
  } catch (err: unknown) {
    console.error('Error creating service:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req, ['SUPER_ADMIN', 'ACQUISITION_ADMIN']);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const body = await req.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: 'Service ID is required' }, { status: 400 });
    }

    const updated = await prisma.acquisitionService.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name.trim() : undefined,
        category: data.category !== undefined ? data.category.trim() : undefined,
        badge: data.badge !== undefined ? data.badge.trim() : undefined,
        description: data.description !== undefined ? data.description.trim() : undefined,
        typicalPriceInr: data.typicalPriceInr !== undefined ? (data.typicalPriceInr ? parseFloat(data.typicalPriceInr) : null) : undefined,
        typicalPriceUsd: data.typicalPriceUsd !== undefined ? (data.typicalPriceUsd ? parseFloat(data.typicalPriceUsd) : null) : undefined,
        typicalTimeline: data.typicalTimeline !== undefined ? data.typicalTimeline.trim() : undefined,
        targetAudience: data.targetAudience !== undefined ? data.targetAudience.trim() : undefined,
        deliverables: data.deliverables !== undefined ? data.deliverables.trim() : undefined,
        outreachAngle: data.outreachAngle !== undefined ? data.outreachAngle.trim() : undefined,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : undefined,
        order: data.order !== undefined ? parseInt(data.order, 10) : undefined,
      },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'UPDATE_SERVICE',
      entity: 'SERVICE',
      entityId: updated.id,
      details: `Updated service offering "${updated.name}"`,
    });

    return NextResponse.json({ success: true, service: updated });
  } catch (err: unknown) {
    console.error('Error updating service:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req, ['SUPER_ADMIN']);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Service ID is required' }, { status: 400 });
    }

    const deleted = await prisma.acquisitionService.delete({ where: { id } });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'DELETE_SERVICE',
      entity: 'SERVICE',
      entityId: id,
      details: `Deleted service offering "${deleted.name}"`,
    });

    return NextResponse.json({ success: true, deleted: true });
  } catch (err: unknown) {
    console.error('Error deleting service:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

