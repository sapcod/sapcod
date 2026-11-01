import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

const PIPELINE_STAGES = [
  { id: 'NEW_LEAD', label: 'New Lead', color: '#94a3b8' },
  { id: 'RESEARCHED', label: 'Researched', color: '#38bdf8' },
  { id: 'CONTACTED', label: 'Contacted', color: '#60a5fa' },
  { id: 'FOLLOW_UP', label: 'Follow-up', color: '#f59e0b' },
  { id: 'INTERESTED', label: 'Interested', color: '#a855f7' },
  { id: 'QUALIFIED', label: 'Qualified', color: '#ec4899' },
  { id: 'MEETING_SCHEDULED', label: 'Meeting Scheduled', color: '#8b5cf6' },
  { id: 'PROPOSAL_SENT', label: 'Proposal Sent', color: '#06b6d4' },
  { id: 'NEGOTIATION', label: 'Negotiation', color: '#f97316' },
  { id: 'WON', label: 'Won', color: '#10b981' },
  { id: 'LOST', label: 'Lost', color: '#ef4444' },
];

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const where: any = {};

    if (caller.role === 'SALES_EXECUTIVE') {
      where.assignedUserId = caller.userId;
    } else if (caller.role === 'SALES_MANAGER' && caller.teamId) {
      where.teamId = caller.teamId;
    }

    const leads = await prisma.acquisitionLead.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        assignedUser: { select: { id: true, fullName: true } },
      },
    });

    // Group by stages
    const columns: Record<string, { stage: string; label: string; color: string; count: number; totalValue: number; leads: any[] }> = {};

    PIPELINE_STAGES.forEach((s) => {
      columns[s.id] = {
        stage: s.id,
        label: s.label,
        color: s.color,
        count: 0,
        totalValue: 0,
        leads: [],
      };
    });

    leads.forEach((l) => {
      const stageKey = l.status in columns ? l.status : 'NEW_LEAD';
      columns[stageKey].leads.push(l);
      columns[stageKey].count++;
      columns[stageKey].totalValue += l.estimatedBudget || 0;
    });

    return NextResponse.json({
      success: true,
      stages: PIPELINE_STAGES,
      columns,
      totalCount: leads.length,
      totalValue: leads.reduce((acc, curr) => acc + (curr.estimatedBudget || 0), 0),
    });
  } catch (err: unknown) {
    console.error('Error fetching pipeline:', err);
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
      return NextResponse.json({ error: 'Viewers cannot change lead stages' }, { status: 403 });
    }

    const body = await req.json();
    const { leadId, newStage, note } = body;

    if (!leadId || !newStage) {
      return NextResponse.json({ error: 'leadId and newStage are required' }, { status: 400 });
    }

    const existingLead = await prisma.acquisitionLead.findUnique({
      where: { id: leadId },
    });

    if (!existingLead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    if (caller.role === 'SALES_EXECUTIVE' && existingLead.assignedUserId !== caller.userId) {
      return NextResponse.json({ error: 'Forbidden: Cannot edit unassigned lead' }, { status: 403 });
    }

    const oldStage = existingLead.status;
    const updated = await prisma.acquisitionLead.update({
      where: { id: leadId },
      data: {
        status: newStage,
        lastContacted: new Date(),
      },
    });

    // Record stage transition activity
    await prisma.acquisitionLeadActivity.create({
      data: {
        leadId,
        userId: caller.userId,
        type: 'STATUS_CHANGE',
        title: `Pipeline moved: ${oldStage} → ${newStage}`,
        description: note || `Lead dragged to stage ${newStage}`,
        metadata: JSON.stringify({ oldStage, newStage }),
      },
    });

    await recordAcquisitionAudit({
      userId: caller.userId,
      userEmail: caller.email,
      action: 'PIPELINE_STAGE_CHANGE',
      entity: 'LEAD',
      entityId: leadId,
      details: `${oldStage} -> ${newStage}`,
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (err: unknown) {
    console.error('Error updating pipeline stage:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
