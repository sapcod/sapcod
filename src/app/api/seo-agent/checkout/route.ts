import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { seoExecute, seoQuery } from '@/lib/seo-db';
import {
  BillingCycle,
  CurrencyCode,
  SeoPricingPlan,
  calculateTermPricing,
} from '@/lib/seo-pricing';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const planSlug = String(body.planSlug || 'starter').toLowerCase();
    const billingCycle = (body.billingCycle || '12_months') as BillingCycle;
    const includePublishingAddon = Boolean(body.includePublishingAddon);
    const promoCode = body.promoCode ? String(body.promoCode) : null;
    const currency: CurrencyCode = body.currency === 'USD' ? 'USD' : 'INR';

    const businessName = String(body.businessName || '').trim();
    const websiteUrl = String(body.websiteUrl || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();

    if (!businessName || !websiteUrl || !email) {
      return NextResponse.json(
        { error: 'Business name, website URL, and email are required.' },
        { status: 400 }
      );
    }

    const plans = await seoQuery<SeoPricingPlan>(
      `SELECT * FROM seo_pricing_plans WHERE slug = ? AND is_active = 1 LIMIT 1`,
      [planSlug]
    );
    if (!plans.length) {
      return NextResponse.json({ error: 'Pricing plan not found' }, { status: 404 });
    }
    const plan = plans[0];
    const breakdown = calculateTermPricing(
      plan,
      billingCycle,
      includePublishingAddon,
      promoCode,
      currency
    );

    // Create client record in seo_clients so Admin can manage it immediately
    const insertRes = await seoExecute(
      `INSERT INTO seo_clients
        (organization_id, business_name, website_url, industry, target_location,
         plan_tier, billing_cycle, base_monthly_price_inr, applied_discount_pct,
         setup_fee_inr, publishing_addon, publishing_addon_price_inr,
         monthly_article_quota, monthly_check_quota, status)
       VALUES (?, ?, ?, ?, 'India', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        email,
        businessName,
        websiteUrl,
        body.industry || 'General',
        plan.slug,
        billingCycle,
        plan.base_monthly_inr,
        breakdown.discountPct,
        plan.setup_fee_inr,
        includePublishingAddon ? 1 : 0,
        includePublishingAddon ? plan.publishing_bundle_inr : 0,
        plan.articles_per_month,
        plan.tracking_questions,
      ]
    );

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    let razorpayOrder: { id: string; amount: number; currency: string } | null = null;
    if (keyId && keySecret && !keyId.includes('placeholder')) {
      try {
        const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const order = await rzp.orders.create({
          amount: Math.round(breakdown.totalBilledToday * 100),
          currency: breakdown.currency,
          receipt: `seo_${insertRes.insertId}_${Date.now()}`,
          notes: {
            clientId: String(insertRes.insertId),
            planSlug: plan.slug,
            billingCycle,
            email,
            phone,
          },
        });
        razorpayOrder = {
          id: order.id,
          amount: Number(order.amount),
          currency: order.currency,
        };
      } catch (rzpErr) {
        console.warn('Razorpay order creation fallback:', (rzpErr as Error).message);
      }
    }

    return NextResponse.json({
      ok: true,
      clientId: insertRes.insertId,
      breakdown,
      razorpayOrder,
      razorpayKeyId: keyId || null,
    });
  } catch (err) {
    console.error('POST /api/seo-agent/checkout error:', err);
    return NextResponse.json({ error: 'Checkout initialization failed' }, { status: 500 });
  }
}
