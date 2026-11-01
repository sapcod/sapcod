import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { id } = await params;

    const lead = await prisma.acquisitionLead.findFirst({
      where: {
        OR: [{ id }, { leadCustomId: id }],
      },
      include: {
        assignedUser: { select: { id: true, fullName: true, email: true, role: true } },
        team: { select: { id: true, name: true } },
        activities: {
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, fullName: true } } },
        },
        followUps: {
          orderBy: { scheduledDate: 'asc' },
          include: { user: { select: { id: true, fullName: true } } },
        },
        proposals: {
          orderBy: { createdAt: 'desc' },
          include: { author: { select: { id: true, fullName: true } } },
        },
        onboardingSteps: {
          orderBy: { stepOrder: 'asc' },
        },
        customerLead: {
          select: {
            id: true,
            normalizedMobile: true,
            email: true,
            leadStatus: true,
            firstInteractionAt: true,
          },
        },
      },
    });

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    // Role check: sales exec can only view assigned lead
    if (auth.user.role === 'SALES_EXECUTIVE' && lead.assignedUserId !== auth.user.userId) {
      return NextResponse.json({ error: 'Forbidden: Lead not assigned to you' }, { status: 403 });
    }

    return NextResponse.json({ success: true, lead });
  } catch (err: unknown) {
    console.error('Error fetching lead details:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    if (caller.role === 'VIEWER') {
      return NextResponse.json({ error: 'Viewers cannot modify leads' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    const existingLead = await prisma.acquisitionLead.findFirst({
      where: { OR: [{ id }, { leadCustomId: id }] },
    });

    if (!existingLead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    if (caller.role === 'SALES_EXECUTIVE' && existingLead.assignedUserId !== caller.userId) {
      return NextResponse.json({ error: 'Forbidden: Cannot edit unassigned lead' }, { status: 403 });
    }

    const oldStatus = existingLead.status;
    const newStatus = body.status || existingLead.status;

    // Detect if status changed
    const statusChanged = oldStatus !== newStatus;

    const updated = await prisma.acquisitionLead.update({
      where: { id: existingLead.id },
      data: {
        name: body.name !== undefined ? body.name.trim() : undefined,
        companyOrChannel: body.companyOrChannel !== undefined ? body.companyOrChannel.trim() : undefined,
        country: body.country !== undefined ? body.country.trim() : undefined,
        prospectType: body.prospectType !== undefined ? body.prospectType.trim() : undefined,
        serviceInterest: body.serviceInterest !== undefined ? body.serviceInterest.trim() : undefined,
        source: body.source !== undefined ? body.source.trim() : undefined,
        status: newStatus,
        profileUrl: body.profileUrl !== undefined ? body.profileUrl.trim() : undefined,
        email: body.email !== undefined ? body.email.trim() : undefined,
        phone: body.phone !== undefined ? body.phone.trim() : undefined,
        firstContacted: body.firstContacted ? new Date(body.firstContacted) : undefined,
        lastContacted: body.lastContacted ? new Date(body.lastContacted) : undefined,
        nextFollowUp: body.nextFollowUp !== undefined ? (body.nextFollowUp ? new Date(body.nextFollowUp) : null) : undefined,
        estimatedBudget: body.estimatedBudget !== undefined ? parseFloat(body.estimatedBudget) : undefined,
        currency: body.currency !== undefined ? body.currency : undefined,
        notes: body.notes !== undefined ? body.notes.trim() : undefined,
        painPoint: body.painPoint !== undefined ? body.painPoint.trim() : undefined,
        assignedUserId: body.assignedUserId !== undefined ? body.assignedUserId : undefined,
      },
    });

    // If status changed, record activity
    if (statusChanged) {
      await prisma.acquisitionLeadActivity.create({
        data: {
          leadId: existingLead.id,
          userId: caller.userId,
          type: 'STATUS_CHANGE',
          title: `Stage updated to ${newStatus}`,
          description: `Stage changed from ${oldStatus} to ${newStatus}`,
          metadata: JSON.stringify({ oldStatus, newStatus }),
        },
      });
    }

    // If new note or activity provided in body
    if (body.activityNote) {
      await prisma.acquisitionLeadActivity.create({
        data: {
          leadId: existingLead.id,
          userId: caller.userId,
          type: body.activityType || 'NOTE',
          title: body.activityTitle || 'Note Added',
          description: body.activityNote,
        },
      });
    }

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'UPDATE_LEAD',
      entity: 'LEAD',
      entityId: existingLead.id,
      details: `Updated lead ${existingLead.leadCustomId}`,
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (err: unknown) {
    console.error('Error updating lead:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    if (caller.role !== 'SUPER_ADMIN' && caller.role !== 'ACQUISITION_ADMIN') {
      return NextResponse.json({ error: 'Only admins can delete leads' }, { status: 403 });
    }

    const { id } = await params;
    const existing = await prisma.acquisitionLead.findFirst({
      where: { OR: [{ id }, { leadCustomId: id }] },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    await prisma.acquisitionLead.delete({
      where: { id: existing.id },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'DELETE_LEAD',
      entity: 'LEAD',
      entityId: existing.id,
      details: `Deleted lead ${existing.leadCustomId}`,
    });

    return NextResponse.json({ success: true, message: 'Lead deleted successfully' });
  } catch (err: unknown) {
    console.error('Error deleting lead:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

