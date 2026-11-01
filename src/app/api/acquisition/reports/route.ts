import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const [leads, proposals, dailyActivities, users] = await Promise.all([
      prisma.acquisitionLead.findMany({
        include: { assignedUser: { select: { id: true, fullName: true } } },
      }),
      prisma.acquisitionProposal.findMany({
        include: { author: { select: { id: true, fullName: true } } },
      }),
      prisma.acquisitionDailyActivity.findMany({
        include: { user: { select: { id: true, fullName: true } } },
      }),
      prisma.acquisitionUser.findMany({
        select: { id: true, fullName: true, role: true },
      }),
    ]);

    // Source Breakdown
    const sources: Record<string, { count: number; wonCount: number; totalBudget: number }> = {};
    leads.forEach((l) => {
      const src = l.source || 'Direct';
      if (!sources[src]) sources[src] = { count: 0, wonCount: 0, totalBudget: 0 };
      sources[src].count++;
      sources[src].totalBudget += l.estimatedBudget || 0;
      if (l.status === 'WON') sources[src].wonCount++;
    });

    // Employee Performance Breakdown
    const employeeStats: Record<string, { name: string; assignedLeads: number; wonDeals: number; proposalsSent: number; totalHours: number }> = {};
    users.forEach((u) => {
      employeeStats[u.id] = {
        name: u.fullName,
        assignedLeads: 0,
        wonDeals: 0,
        proposalsSent: 0,
        totalHours: 0,
      };
    });

    leads.forEach((l) => {
      if (l.assignedUserId && employeeStats[l.assignedUserId]) {
        employeeStats[l.assignedUserId].assignedLeads++;
        if (l.status === 'WON') employeeStats[l.assignedUserId].wonDeals++;
      }
    });

    proposals.forEach((p) => {
      if (p.authorId && employeeStats[p.authorId]) {
        employeeStats[p.authorId].proposalsSent++;
      }
    });

    dailyActivities.forEach((d) => {
      if (employeeStats[d.userId]) {
        employeeStats[d.userId].totalHours += d.hoursSpent;
      }
    });

    // Conversion Rates
    const totalLeads = leads.length;
    const contacted = leads.filter((l) => l.status !== 'NEW_LEAD' && l.status !== 'RESEARCHED').length;
    const qualified = leads.filter((l) => ['QUALIFIED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON'].includes(l.status)).length;
    const won = leads.filter((l) => l.status === 'WON').length;

    const leadToQualifiedRate = totalLeads > 0 ? Math.round((qualified / totalLeads) * 100) : 0;
    const qualifiedToWonRate = qualified > 0 ? Math.round((won / qualified) * 100) : 0;
    const overallWinRate = totalLeads > 0 ? Math.round((won / totalLeads) * 100) : 0;

    return NextResponse.json({
      success: true,
      sources,
      employeeStats: Object.values(employeeStats),
      conversions: {
        totalLeads,
        contacted,
        qualified,
        won,
        leadToQualifiedRate,
        qualifiedToWonRate,
        overallWinRate,
      },
    });
  } catch (err: unknown) {
    console.error('Error fetching reports:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

