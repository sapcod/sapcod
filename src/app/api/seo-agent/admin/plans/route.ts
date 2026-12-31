import { NextRequest, NextResponse } from 'next/server';
import { seoExecute, seoQuery } from '@/lib/seo-db';
import { requireSeoUser } from '@/lib/seo-agent/auth-guard';

export async function GET() {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const plans = await seoQuery(`SELECT * FROM seo_pricing_plans ORDER BY base_monthly_inr ASC`);
  const jobs = await seoQuery(
    `SELECT j.*, c.business_name
     FROM seo_jobs j
     JOIN seo_clients c ON c.id = j.client_id
     ORDER BY j.created_at DESC LIMIT 40`
  );
  const spend = await seoQuery<{ client_id: number; total_cost: number }>(
    `SELECT client_id, COALESCE(SUM(estimated_api_cost), 0) as total_cost
     FROM seo_visibility_checks
     GROUP BY client_id`
  );
  return NextResponse.json({ plans, jobs, spend });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const body = await req.json();
    const slug = String(body.slug || '');
    if (!slug) return NextResponse.json({ error: 'slug required' }, { status: 400 });

    await seoExecute(
      `UPDATE seo_pricing_plans
       SET discount_3m_pct = ?, discount_6m_pct = ?, discount_12m_pct = ?,
           base_monthly_inr = ?, setup_fee_inr = ?
       WHERE slug = ?`,
      [
        Number(body.discount_3m_pct ?? 10),
        Number(body.discount_6m_pct ?? 20),
        Number(body.discount_12m_pct ?? 40),
        Number(body.base_monthly_inr ?? 11999),
        Number(body.setup_fee_inr ?? 4999),
        slug,
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/seo-agent/admin/plans error:', err);
    return NextResponse.json({ error: 'Failed to update plan' }, { status: 500 });
  }
}
