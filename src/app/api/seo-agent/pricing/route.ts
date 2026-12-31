import { NextRequest, NextResponse } from 'next/server';
import { seoQuery } from '@/lib/seo-db';
import {
  BillingCycle,
  CurrencyCode,
  SeoPricingPlan,
  calculateTermPricing,
} from '@/lib/seo-pricing';

export async function GET() {
  try {
    const plans = await seoQuery<SeoPricingPlan>(
      `SELECT id, slug, name, base_monthly_inr, base_monthly_usd, setup_fee_inr, setup_fee_usd,
              publishing_bundle_inr, articles_per_month, tracking_questions, checks_per_month,
              discount_3m_pct, discount_6m_pct, discount_12m_pct, renewal_note
       FROM seo_pricing_plans
       WHERE is_active = 1
       ORDER BY base_monthly_inr ASC`
    );
    return NextResponse.json({ plans });
  } catch (error) {
    console.error('GET /api/seo-agent/pricing error:', error);
    return NextResponse.json({ error: 'Failed to load pricing plans' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const planSlug = String(body.planSlug || 'starter').toLowerCase();
    const billingCycle = (body.billingCycle || '12_months') as BillingCycle;
    const includePublishingAddon = Boolean(body.includePublishingAddon);
    const promoCode = body.promoCode ? String(body.promoCode) : null;
    const currency: CurrencyCode = body.currency === 'USD' ? 'USD' : 'INR';

    const validCycles: BillingCycle[] = ['1_month', '3_months', '6_months', '12_months'];
    if (!validCycles.includes(billingCycle)) {
      return NextResponse.json({ error: 'Invalid billing cycle' }, { status: 400 });
    }

    const rows = await seoQuery<SeoPricingPlan>(
      `SELECT id, slug, name, base_monthly_inr, base_monthly_usd, setup_fee_inr, setup_fee_usd,
              publishing_bundle_inr, articles_per_month, tracking_questions, checks_per_month,
              discount_3m_pct, discount_6m_pct, discount_12m_pct, renewal_note
       FROM seo_pricing_plans
       WHERE slug = ? AND is_active = 1
       LIMIT 1`,
      [planSlug]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Pricing plan not found' }, { status: 404 });
    }

    const breakdown = calculateTermPricing(
      rows[0],
      billingCycle,
      includePublishingAddon,
      promoCode,
      currency
    );

    return NextResponse.json({ breakdown });
  } catch (error) {
    console.error('POST /api/seo-agent/pricing error:', error);
    return NextResponse.json({ error: 'Failed to calculate pricing' }, { status: 500 });
  }
}
