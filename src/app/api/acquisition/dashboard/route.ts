import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;

    // Filter leads based on role visibility
    // SALES_EXECUTIVE sees only assigned leads; SALES_MANAGER sees team; ADMIN/SUPER_ADMIN sees all
    const leadWhereClause: any = {};
    if (caller.role === 'SALES_EXECUTIVE') {
      leadWhereClause.assignedUserId = caller.userId;
    } else if (caller.role === 'SALES_MANAGER' && caller.teamId) {
      leadWhereClause.teamId = caller.teamId;
    }

    const [
      allLeads,
      proposals,
      budgetItems,
      planItems,
      recentActivities,
      todayFollowUpsCount,
      overdueFollowUpsCount,
    ] = await Promise.all([
      prisma.acquisitionLead.findMany({
        where: leadWhereClause,
        select: {
          id: true,
          leadCustomId: true,
          name: true,
          companyOrChannel: true,
          serviceInterest: true,
          status: true,
          source: true,
          estimatedBudget: true,
          createdAt: true,
        },
      }),
      prisma.acquisitionProposal.findMany({
        where: caller.role === 'SALES_EXECUTIVE' ? { authorId: caller.userId } : {},
        select: {
          id: true,
          quotedAmount: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.acquisitionBudget.findMany(),
      prisma.acquisitionPlan.findMany(),
      prisma.acquisitionLeadActivity.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          lead: { select: { id: true, leadCustomId: true, name: true, companyOrChannel: true } },
          user: { select: { id: true, fullName: true } },
        },
      }),
      prisma.acquisitionFollowUp.count({
        where: {
          ...(caller.role === 'SALES_EXECUTIVE' ? { userId: caller.userId } : {}),
          status: 'PENDING',
          scheduledDate: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lte: new Date(new Date().setHours(23, 59, 59, 999)),
          },
        },
      }),
      prisma.acquisitionFollowUp.count({
        where: {
          ...(caller.role === 'SALES_EXECUTIVE' ? { userId: caller.userId } : {}),
          status: 'PENDING',
          scheduledDate: {
            lt: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ]);

    // Calculate funnel counts matching Excel definitions
    const totalLeads = allLeads.length;
    const contacted = allLeads.filter((l) =>
      ['CONTACTED', 'FOLLOW_UP', 'INTERESTED', 'QUALIFIED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST'].includes(l.status)
    ).length;
    const replies = allLeads.filter((l) =>
      ['INTERESTED', 'QUALIFIED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON'].includes(l.status)
    ).length;
    const qualified = allLeads.filter((l) =>
      ['QUALIFIED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON'].includes(l.status)
    ).length;
    const proposalsSent = allLeads.filter((l) =>
      ['PROPOSAL_SENT', 'NEGOTIATION', 'WON'].includes(l.status)
    ).length;
    const wonClients = allLeads.filter((l) => l.status === 'WON').length;

    // Pipeline financials
    const activePipelineValue = allLeads
      .filter((l) => !['WON', 'LOST'].includes(l.status))
      .reduce((acc, curr) => acc + (curr.estimatedBudget || 0), 0);

    const wonValue = allLeads
      .filter((l) => l.status === 'WON')
      .reduce((acc, curr) => acc + (curr.estimatedBudget || 0), 0);

    // Stage breakdown for Kanban / Funnel
    const stageCounts: Record<string, number> = {
      NEW_LEAD: 0,
      RESEARCHED: 0,
      CONTACTED: 0,
      FOLLOW_UP: 0,
      INTERESTED: 0,
      QUALIFIED: 0,
      MEETING_SCHEDULED: 0,
      PROPOSAL_SENT: 0,
      NEGOTIATION: 0,
      WON: 0,
      LOST: 0,
    };
    allLeads.forEach((l) => {
      if (stageCounts[l.status] !== undefined) {
        stageCounts[l.status]++;
      }
    });

    // Budget Calculations
    const totalPlannedBudget = budgetItems.reduce((acc, b) => acc + b.plannedAmount, 0) || 5000;
    const totalActualBudget = budgetItems.reduce((acc, b) => acc + b.actualAmount, 0);
    const totalRemainingBudget = Math.max(0, totalPlannedBudget - totalActualBudget);

    // 30-Day Plan Progress
    const totalPlanDays = planItems.length || 30;
    const completedPlanDays = planItems.filter((p) => p.status === 'DONE').length;
    const planProgressPct = Math.round((completedPlanDays / totalPlanDays) * 100);

    return NextResponse.json({
      success: true,
      metrics: {
        totalLeads,
        contacted,
        replies,
        qualified,
        proposalsSent,
        wonClients,
        activePipelineValue,
        wonValue,
        todayFollowUpsCount,
        overdueFollowUpsCount,
        targets: {
          prospectsResearched: 300,
          personalizedMessages: 100,
          qualifiedConversations: 10,
          proposalsSent: 4,
          paidClients: 2,
          monthlySpendCap: 5000,
        },
        budget: {
          planned: totalPlannedBudget,
          actual: totalActualBudget,
          remaining: totalRemainingBudget,
          spendCap: 5000,
        },
        plan: {
          totalDays: totalPlanDays,
          completedDays: completedPlanDays,
          progressPct: planProgressPct,
        },
      },
      stageCounts,
      recentActivities,
    });
  } catch (err: unknown) {
    console.error('Error loading acquisition dashboard:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

