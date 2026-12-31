import { NextRequest, NextResponse } from 'next/server';
import { seoExecute, seoQuery } from '@/lib/seo-db';
import { requireSeoUser } from '@/lib/seo-agent/auth-guard';
import { BillingCycle, SeoPricingPlan, calculateTermPricing } from '@/lib/seo-pricing';

export async function GET() {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER', 'STAFF', 'CLIENT']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { user } = auth;

  try {
    let clients;
    if (user.role === 'SUPER_ADMIN' || user.role === 'MANAGER') {
      clients = await seoQuery(`SELECT * FROM seo_clients ORDER BY created_at DESC`);
    } else if (user.role === 'STAFF') {
      clients = await seoQuery(
        `SELECT * FROM seo_clients WHERE assigned_staff_id = ? OR assigned_staff_id = ? ORDER BY created_at DESC`,
        [user.id, user.email]
      );
    } else {
      clients = await seoQuery(
        `SELECT id, organization_id, business_name, website_url, industry, target_location,
                target_audience, tone_of_voice, status, plan_tier, billing_cycle,
                base_monthly_price_inr, applied_discount_pct, setup_fee_inr,
                publishing_addon, publishing_addon_price_inr, monthly_article_quota,
                monthly_check_quota, created_at
         FROM seo_clients
         WHERE organization_id = ? OR organization_id = ?
         ORDER BY created_at DESC`,
        [user.id, user.email]
      );
    }
    return NextResponse.json({ clients });
  } catch (err) {
    console.error('GET /api/seo-agent/clients error:', err);
    return NextResponse.json({ error: 'Failed to load clients' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireSeoUser(['SUPER_ADMIN', 'MANAGER']);
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const businessName = String(body.businessName || '').trim();
    const websiteUrl = String(body.websiteUrl || '').trim();
    const organizationId = String(body.organizationId || '').trim();
    const planTier = String(body.planTier || 'starter').toLowerCase();
    const billingCycle = (body.billingCycle || '12_months') as BillingCycle;
    const publishingAddon = Boolean(body.publishingAddon);

    if (!businessName || !websiteUrl || !organizationId) {
      return NextResponse.json(
        { error: 'businessName, websiteUrl, and organizationId are required' },
        { status: 400 }
      );
    }

    const plans = await seoQuery<SeoPricingPlan>(
      `SELECT * FROM seo_pricing_plans WHERE slug = ? LIMIT 1`,
      [planTier]
    );
    if (!plans.length) {
      return NextResponse.json({ error: 'Invalid planTier' }, { status: 400 });
    }
    const plan = plans[0];
    const pricing = calculateTermPricing(plan, billingCycle, publishingAddon, null, 'INR');

    const res = await seoExecute(
      `INSERT INTO seo_clients
        (organization_id, business_name, website_url, industry, target_location, target_audience,
         tone_of_voice, never_claim_rules, plan_tier, billing_cycle, base_monthly_price_inr,
         applied_discount_pct, setup_fee_inr, publishing_addon, publishing_addon_price_inr,
         monthly_article_quota, monthly_check_quota, assigned_staff_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        organizationId,
        businessName,
        websiteUrl,
        body.industry || null,
        body.targetLocation || 'India',
        body.targetAudience || null,
        body.toneOfVoice || 'professional',
        body.neverClaimRules || null,
        plan.slug,
        billingCycle,
        plan.base_monthly_inr,
        pricing.discountPct,
        plan.setup_fee_inr,
        publishingAddon ? 1 : 0,
        publishingAddon ? plan.publishing_bundle_inr : 0,
        plan.articles_per_month,
        plan.tracking_questions,
        body.assignedStaffId || null,
      ]
    );

    return NextResponse.json({ id: res.insertId, pricing }, { status: 201 });
  } catch (err) {
    console.error('POST /api/seo-agent/clients error:', err);
    return NextResponse.json({ error: 'Failed to create SEO client' }, { status: 500 });
  }
}
