import { NextRequest, NextResponse } from 'next/server';
import { seoExecute, seoQuery } from '@/lib/seo-db';
import { assertSeoClientAccess, requireSeoUser } from '@/lib/seo-agent/auth-guard';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ clientId: string }> }
) {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER', 'STAFF', 'CLIENT']);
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
    const clients = await seoQuery(`SELECT * FROM seo_clients WHERE id = ? LIMIT 1`, [clientId]);
    if (!clients.length) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const [kbs, questions, topics, articles, checks, reports, jobs] = await Promise.all([
      seoQuery(
        `SELECT * FROM seo_knowledge_bases WHERE client_id = ? ORDER BY version DESC LIMIT 1`,
        [clientId]
      ),
      seoQuery(
        `SELECT * FROM seo_tracking_questions WHERE client_id = ? ORDER BY id ASC`,
        [clientId]
      ),
      seoQuery(
        `SELECT * FROM seo_topic_ideas WHERE client_id = ? ORDER BY created_at DESC LIMIT 50`,
        [clientId]
      ),
      seoQuery(
        `SELECT id, client_id, topic_id, title, seo_title, meta_description, url_slug,
                status, revision_count, max_revisions, published_url, published_at, created_at
         FROM seo_articles WHERE client_id = ? ORDER BY created_at DESC LIMIT 50`,
        [clientId]
      ),
      seoQuery(
        user.role === 'CLIENT'
          ? `SELECT id, tracking_question_id, check_date, engine_used, client_mentioned,
                    client_cited, client_position, cited_article_url, search_presence_note
             FROM seo_visibility_checks WHERE client_id = ? ORDER BY check_date DESC, id DESC LIMIT 100`
          : `SELECT * FROM seo_visibility_checks WHERE client_id = ? ORDER BY check_date DESC, id DESC LIMIT 100`,
        [clientId]
      ),
      seoQuery(
        `SELECT id, client_id, period_label, start_date, end_date, summary_text, metrics_json,
                share_token, share_expires_at, created_at
         FROM seo_reports WHERE client_id = ? ORDER BY created_at DESC LIMIT 20`,
        [clientId]
      ),
      user.role === 'CLIENT'
        ? Promise.resolve([])
        : seoQuery(
            `SELECT * FROM seo_jobs WHERE client_id = ? ORDER BY created_at DESC LIMIT 25`,
            [clientId]
          ),
    ]);

    return NextResponse.json({
      client: clients[0],
      knowledgeBase: kbs[0] || null,
      trackingQuestions: questions,
      topics,
      articles,
      visibilityChecks: checks,
      reports,
      jobs,
    });
  } catch (err) {
    console.error('GET /api/seo-agent/clients/[clientId] error:', err);
    return NextResponse.json({ error: 'Failed to load client workspace' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ clientId: string }> }
) {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER', 'STAFF', 'CLIENT']);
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

    if (body.action === 'approve_kb') {
      await seoExecute(
        `UPDATE seo_knowledge_bases SET approved_by_client = 1 WHERE client_id = ?`,
        [clientId]
      );
      return NextResponse.json({ ok: true });
    }

    if (user.role === 'CLIENT') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (body.action === 'approve_topic' && body.topicId) {
      await seoExecute(
        `UPDATE seo_topic_ideas SET status = 'approved' WHERE id = ? AND client_id = ?`,
        [Number(body.topicId), clientId]
      );
      return NextResponse.json({ ok: true });
    }

    if (typeof body.assignedStaffId === 'string' && (user.role === 'SUPER_ADMIN' || user.role === 'MANAGER')) {
      await seoExecute(
        `UPDATE seo_clients SET assigned_staff_id = ? WHERE id = ?`,
        [body.assignedStaffId || null, clientId]
      );
      return NextResponse.json({ ok: true });
    }

    if (typeof body.neverClaimRules === 'string') {
      await seoExecute(
        `UPDATE seo_clients SET never_claim_rules = ? WHERE id = ?`,
        [body.neverClaimRules, clientId]
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'No valid action provided' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/seo-agent/clients/[clientId] error:', err);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}
