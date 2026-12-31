import fs from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { seoQuery } from '@/lib/seo-db';
import { assertSeoClientAccess, requireSeoUser } from '@/lib/seo-agent/auth-guard';

export async function GET(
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

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type'); // 'article' | 'report'
  const id = Number(searchParams.get('id'));
  const format = searchParams.get('format') || 'docx'; // 'docx' | 'txt' | 'pdf'

  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }

  try {
    let filePath: string | null = null;
    if (type === 'article') {
      const rows = await seoQuery<{ docx_path: string | null; txt_path: string | null }>(
        `SELECT docx_path, txt_path FROM seo_articles WHERE id = ? AND client_id = ? LIMIT 1`,
        [id, clientId]
      );
      if (!rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      filePath = format === 'txt' ? rows[0].txt_path : rows[0].docx_path;
    } else if (type === 'report') {
      const rows = await seoQuery<{ docx_path: string | null; pdf_path: string | null }>(
        `SELECT docx_path, pdf_path FROM seo_reports WHERE id = ? AND client_id = ? LIMIT 1`,
        [id, clientId]
      );
      if (!rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      filePath = format === 'pdf' ? rows[0].pdf_path : rows[0].docx_path;
    } else {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    if (!filePath) {
      return NextResponse.json({ error: 'File not generated yet' }, { status: 404 });
    }

    const buffer = await fs.readFile(filePath);
    const filename = path.basename(filePath);
    const contentType =
      format === 'pdf'
        ? 'application/pdf'
        : format === 'txt'
        ? 'text/plain; charset=utf-8'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Download error:', err);
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 });
  }
}
