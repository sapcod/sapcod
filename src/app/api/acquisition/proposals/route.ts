import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const where: any = {};
    if (caller.role === 'SALES_EXECUTIVE') {
      where.authorId = caller.userId;
    }

    const proposals = await prisma.acquisitionProposal.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        lead: { select: { id: true, leadCustomId: true, name: true, email: true, phone: true } },
        author: { select: { id: true, fullName: true } },
      },
    });

    const metrics = {
      total: proposals.length,
      sent: proposals.filter((p) => p.status === 'SENT').length,
      negotiation: proposals.filter((p) => p.status === 'NEGOTIATION').length,
      accepted: proposals.filter((p) => p.status === 'ACCEPTED').length,
      rejected: proposals.filter((p) => p.status === 'REJECTED').length,
      totalQuotedValue: proposals.reduce((acc, p) => acc + p.quotedAmount, 0),
      wonValue: proposals.filter((p) => p.status === 'ACCEPTED').reduce((acc, p) => acc + p.quotedAmount, 0),
    };

    return NextResponse.json({ success: true, proposals, metrics });
  } catch (err: unknown) {
    console.error('Error fetching proposals:', err);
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
      return NextResponse.json({ error: 'Viewers cannot create proposals' }, { status: 403 });
    }

    const body = await req.json();
    const existingProps = await prisma.acquisitionProposal.findMany({
      select: { proposalCustomId: true },
    });
    const maxPropNum = existingProps.reduce((max, row) => {
      const m = row.proposalCustomId.match(/^PROP-(\d+)$/);
      const num = m ? parseInt(m[1], 10) : 0;
      return num > max ? num : max;
    }, 100);
    let proposalCustomId = `PROP-${maxPropNum + 1}`;

    let resolvedAuthorId: string | null = caller.userId;
    if (caller.userId.endsWith('-master')) {
      const dbCaller = await prisma.acquisitionUser.findFirst({
        where: { OR: [{ username: caller.username }, { email: caller.email }] },
        select: { id: true },
      });
      resolvedAuthorId = dbCaller?.id || null;
    }

    let newProposal: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        newProposal = await prisma.acquisitionProposal.create({
          data: {
            proposalCustomId,
            leadId: body.leadId || null,
            authorId: resolvedAuthorId,
            clientOrCompany: body.clientOrCompany?.trim() || 'Client Proposal',
            projectName: body.projectName?.trim() || 'Software Implementation',
            service: body.service?.trim() || 'Pine Script / TradingView',
            scopeSummary: body.scopeSummary?.trim() || '',
            quotedAmount: parseFloat(body.quotedAmount || 0),
            currency: body.currency || 'INR',
            sentDate: body.sentDate ? new Date(body.sentDate) : new Date(),
            validUntil: body.validUntil ? new Date(body.validUntil) : null,
            status: body.status || 'SENT',
            nextFollowUp: body.nextFollowUp ? new Date(body.nextFollowUp) : null,
            notes: body.notes?.trim() || null,
          },
          include: {
            lead: true,
            author: { select: { id: true, fullName: true } },
          },
        });
        break;
      } catch (cErr: any) {
        if (cErr?.code === 'P2002' && attempt < 2) {
          proposalCustomId = `PROP-${maxPropNum + 2 + attempt}`;
          continue;
        }
        throw cErr;
      }
    }

    // If associated with a lead, update lead status to PROPOSAL_SENT
    if (body.leadId) {
      await prisma.acquisitionLead.update({
        where: { id: body.leadId },
        data: {
          status: 'PROPOSAL_SENT',
          estimatedBudget: parseFloat(body.quotedAmount || 0),
        },
      });

      await prisma.acquisitionLeadActivity.create({
        data: {
          leadId: body.leadId,
          userId: resolvedAuthorId,
          type: 'PROPOSAL',
          title: `Proposal Sent: ${newProposal.proposalCustomId}`,
          description: `Commercial proposal for ${newProposal.projectName} sent. Quoted: ${newProposal.currency} ${newProposal.quotedAmount}`,
        },
      });
    }

    await recordAcquisitionAudit({
      userId: resolvedAuthorId,
      userEmail: caller.email,
      action: 'CREATE_PROPOSAL',
      entity: 'PROPOSAL',
      entityId: newProposal.id,
      details: `Created proposal ${newProposal.proposalCustomId} for ${newProposal.clientOrCompany}`,
    });

    return NextResponse.json({ success: true, proposal: newProposal });
  } catch (err: unknown) {
    console.error('Error creating proposal:', err);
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
      return NextResponse.json({ error: 'Viewers cannot modify proposals' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, notes, nextFollowUp, quotedAmount } = body;

    if (!id) {
      return NextResponse.json({ error: 'Proposal ID is required' }, { status: 400 });
    }

    const updated = await prisma.acquisitionProposal.update({
      where: { id },
      data: {
        status: status || undefined,
        notes: notes !== undefined ? notes : undefined,
        nextFollowUp: nextFollowUp ? new Date(nextFollowUp) : undefined,
        quotedAmount: quotedAmount ? parseFloat(quotedAmount) : undefined,
      },
      include: { lead: true },
    });

    // If accepted (Won deal), update lead to WON
    if (status === 'ACCEPTED' && updated.leadId) {
      await prisma.acquisitionLead.update({
        where: { id: updated.leadId },
        data: { status: 'WON' },
      });

      await prisma.acquisitionLeadActivity.create({
        data: {
          leadId: updated.leadId,
          userId: caller.userId,
          type: 'DEAL_WON',
          title: `Proposal Accepted! Deal Won 🏆`,
          description: `Client approved proposal ${updated.proposalCustomId}. Value: ${updated.currency} ${updated.quotedAmount}. Onboarding initiated.`,
        },
      });
    }

    return NextResponse.json({ success: true, proposal: updated });
  } catch (err: unknown) {
    console.error('Error updating proposal:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

