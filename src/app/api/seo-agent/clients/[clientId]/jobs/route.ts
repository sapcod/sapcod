import { NextRequest, NextResponse } from 'next/server';
import { assertSeoClientAccess, requireSeoUser } from '@/lib/seo-agent/auth-guard';
import {
  runFindTopicsJob,
  runGenerateReportJob,
  runScrapeKbJob,
  runVisibilityCheckJob,
  runWriteArticleJob,
} from '@/lib/seo-agent/engine';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ clientId: string }> }
) {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER', 'STAFF']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { user } = auth;
  const { clientId: rawId } = await context.params;
  const clientId = Number(rawId);
  if (!Number.isFinite(clientId)) {
    return NextResponse.json({ error: 'Invalid clientId' }, { status: 400 });
  }

  const allowed = await assertSeoClientAccess(user, clientId);
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const jobType = String(body.jobType || '');

    switch (jobType) {
      case 'scrape_kb': {
        const result = await runScrapeKbJob(clientId);
        return NextResponse.json({ ok: true, ...result });
      }
      case 'find_topics': {
        const result = await runFindTopicsJob(clientId);
        return NextResponse.json({ ok: true, ...result });
      }
      case 'write_article': {
        const topicId = body.topicId ? Number(body.topicId) : null;
        const result = await runWriteArticleJob(clientId, topicId, user.id);
        return NextResponse.json({ ok: true, ...result });
      }
      case 'visibility_check': {
        const result = await runVisibilityCheckJob(clientId);
        return NextResponse.json({ ok: true, ...result });
      }
      case 'generate_report': {
        const now = new Date();
        const periodLabel = body.periodLabel || now.toISOString().slice(0, 7);
        const startDate = body.startDate || `${now.toISOString().slice(0, 7)}-01`;
        const endDate = body.endDate || now.toISOString().slice(0, 10);
        const result = await runGenerateReportJob(clientId, periodLabel, startDate, endDate);
        return NextResponse.json({ ok: true, ...result });
      }
      default:
        return NextResponse.json({ error: 'Invalid jobType' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/seo-agent/clients/[clientId]/jobs error:', err);
    return NextResponse.json(
      { error: (err as Error).message || 'Job execution failed' },
      { status: 500 }
    );
  }
}
