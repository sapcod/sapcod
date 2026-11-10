import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { executeWorkflow, runExecutiveAssistantQuery } from '@/lib/workflow-engine';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

// GET: Fetch recent workflow executions and system metrics (Super Admin / Manager)
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const assistantQuery = searchParams.get('q');

    if (assistantQuery) {
      const answer = await runExecutiveAssistantQuery(assistantQuery);
      return NextResponse.json({ success: true, answer });
    }

    const executions = await prisma.workflowExecution.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const totalRuns = await prisma.workflowExecution.count();
    const successfulRuns = await prisma.workflowExecution.count({ where: { status: 'SUCCESS' } });
    const failedRuns = await prisma.workflowExecution.count({ where: { status: 'FAILED' } });

    return NextResponse.json({
      success: true,
      executions,
      metrics: {
        totalRuns,
        successfulRuns,
        failedRuns,
        successRate: totalRuns > 0 ? ((successfulRuns / totalRuns) * 100).toFixed(1) + '%' : '100%',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Trigger a manual workflow test or retry
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Super Admin access required.' }, { status: 403 });
    }

    const body = await req.json();
    const { workflowId, workflowName, payload } = body;

    const result = await executeWorkflow({
      workflowId: workflowId || 'WF-001',
      workflowName: workflowName || 'Manual Test Trigger',
      triggerType: 'EVENT',
      payload: payload || {},
    });

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

