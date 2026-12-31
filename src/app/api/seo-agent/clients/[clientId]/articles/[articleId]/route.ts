import { NextRequest, NextResponse } from 'next/server';
import { seoExecute, seoQuery } from '@/lib/seo-db';
import { assertSeoClientAccess, requireSeoUser } from '@/lib/seo-agent/auth-guard';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ clientId: string; articleId: string }> }
) {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER', 'STAFF', 'CLIENT']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { user } = auth;
  const { clientId: rawClientId, articleId: rawArticleId } = await context.params;
  const clientId = Number(rawClientId);
  const articleId = Number(rawArticleId);
  if (!Number.isFinite(clientId) || !Number.isFinite(articleId)) {
    return NextResponse.json({ error: 'Invalid IDs' }, { status: 400 });
  }

  const allowed = await assertSeoClientAccess(user, clientId);
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const rows = await seoQuery<{
      id: number;
      status: string;
      revision_count: number;
      max_revisions: number;
    }>(
      `SELECT id, status, revision_count, max_revisions FROM seo_articles WHERE id = ? AND client_id = ? LIMIT 1`,
      [articleId, clientId]
    );
    if (!rows.length) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }
    const article = rows[0];
    const body = await req.json();

    if (body.action === 'approve') {
      await seoExecute(
        `UPDATE seo_articles SET status = 'approved' WHERE id = ? AND client_id = ?`,
        [articleId, clientId]
      );
      return NextResponse.json({ ok: true, status: 'approved' });
    }

    if (body.action === 'request_changes') {
      if (article.revision_count >= article.max_revisions) {
        return NextResponse.json(
          { error: 'Revision limit reached (1 consolidated revision round included per article).' },
          { status: 400 }
        );
      }
      await seoExecute(
        `UPDATE seo_articles
         SET status = 'changes_requested', revision_count = revision_count + 1
         WHERE id = ? AND client_id = ?`,
        [articleId, clientId]
      );
      return NextResponse.json({ ok: true, status: 'changes_requested' });
    }

    if (body.action === 'publish' && user.role !== 'CLIENT') {
      const publishedUrl = String(body.publishedUrl || '').trim();
      if (!publishedUrl) {
        return NextResponse.json({ error: 'publishedUrl is required' }, { status: 400 });
      }
      await seoExecute(
        `UPDATE seo_articles
         SET status = 'published', published_url = ?, published_at = NOW()
         WHERE id = ? AND client_id = ?`,
        [publishedUrl, articleId, clientId]
      );
      return NextResponse.json({ ok: true, status: 'published' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('PATCH article error:', err);
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 });
  }
}
