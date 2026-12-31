export type BillingCycle = '1_month' | '3_months' | '6_months' | '12_months';
export type PlanSlug = 'starter' | 'growth' | 'authority';
export type CurrencyCode = 'INR' | 'USD';

export interface SeoPricingPlan {
  id?: number;
  slug: PlanSlug;
  name: string;
  base_monthly_inr: number;
  base_monthly_usd: number;
  setup_fee_inr: number;
  setup_fee_usd: number;
  publishing_bundle_inr: number;
  articles_per_month: number;
  tracking_questions: number;
  checks_per_month: number;
  discount_3m_pct: number;
  discount_6m_pct: number;
  discount_12m_pct: number;
  renewal_note: string;
}

export interface TermPricingBreakdown {
  planSlug: PlanSlug;
  planName: string;
  billingCycle: BillingCycle;
  months: number;
  currency: CurrencyCode;
  baseMonthlyRate: number;
  discountPct: number;
  effectiveMonthlyRate: number;
  termSubscriptionSubtotal: number;
  termSavings: number;
  setupFeeOriginal: number;
  promoCodeApplied: string | null;
  setupFeeDiscount: number;
  setupFeeFinal: number;
  includePublishingAddon: boolean;
  publishingAddonMonthly: number;
  publishingAddonTotal: number;
  subtotalBeforeGst: number;
  gstPct: number;
  gstAmount: number;
  totalBilledToday: number;
  renewalNote: string;
}

export const BILLING_CYCLES: {
  id: BillingCycle;
  label: string;
  shortLabel: string;
  months: number;
  badge?: string;
}[] = [
  { id: '1_month', label: '1 Month', shortLabel: '1 Mo', months: 1 },
  { id: '3_months', label: '3 Months', shortLabel: '3 Mos', months: 3, badge: 'Save 10%' },
  { id: '6_months', label: '6 Months', shortLabel: '6 Mos', months: 6, badge: 'Save 20%' },
  { id: '12_months', label: '12 Months', shortLabel: '12 Mos', months: 12, badge: 'Save 40% · Best Value' },
];

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function getCycleMonths(cycle: BillingCycle): number {
  switch (cycle) {
    case '3_months':
      return 3;
    case '6_months':
      return 6;
    case '12_months':
      return 12;
    case '1_month':
    default:
      return 1;
  }
}

export function getCycleDiscountPct(plan: SeoPricingPlan, cycle: BillingCycle): number {
  switch (cycle) {
    case '3_months':
      return Number(plan.discount_3m_pct) || 10;
    case '6_months':
      return Number(plan.discount_6m_pct) || 20;
    case '12_months':
      return Number(plan.discount_12m_pct) || 40;
    case '1_month':
    default:
      return 0;
  }
}

export function calculateTermPricing(
  plan: SeoPricingPlan,
  billingCycle: BillingCycle,
  includePublishingAddon = false,
  promoCode?: string | null,
  currency: CurrencyCode = 'INR'
): TermPricingBreakdown {
  const months = getCycleMonths(billingCycle);
  const discountPct = getCycleDiscountPct(plan, billingCycle);

  const baseMonthlyRate =
    currency === 'USD' ? Number(plan.base_monthly_usd) : Number(plan.base_monthly_inr);
  const setupFeeOriginal =
    currency === 'USD' ? Number(plan.setup_fee_usd) : Number(plan.setup_fee_inr);

  // Publishing bundle in USD is approximated at 1/80th rounded if USD selected
  const publishingAddonMonthly =
    currency === 'USD'
      ? Math.round(Number(plan.publishing_bundle_inr) / 80)
      : Number(plan.publishing_bundle_inr);

  const effectiveMonthlyRate = round2(baseMonthlyRate * (1 - discountPct / 100));
  const termSubscriptionSubtotal = round2(effectiveMonthlyRate * months);
  const termSavings = round2((baseMonthlyRate - effectiveMonthlyRate) * months);

  // Promo rule: SAPCOD10 applies ONLY to the one-time setup/onboarding fee (never stacked on term discounts)
  const normalizedPromo = (promoCode || '').trim().toUpperCase();
  let promoCodeApplied: string | null = null;
  let setupFeeDiscount = 0;
  if (normalizedPromo === 'SAPCOD10' && setupFeeOriginal > 0) {
    promoCodeApplied = 'SAPCOD10';
    setupFeeDiscount = round2(setupFeeOriginal * 0.1);
  }
  const setupFeeFinal = round2(setupFeeOriginal - setupFeeDiscount);

  const publishingAddonTotal = includePublishingAddon
    ? round2(publishingAddonMonthly * months)
    : 0;

  const subtotalBeforeGst = round2(
    termSubscriptionSubtotal + setupFeeFinal + publishingAddonTotal
  );
  const gstPct = currency === 'INR' ? 18 : 0;
  const gstAmount = currency === 'INR' ? round2(subtotalBeforeGst * 0.18) : 0;
  const totalBilledToday = round2(subtotalBeforeGst + gstAmount);

  return {
    planSlug: plan.slug,
    planName: plan.name,
    billingCycle,
    months,
    currency,
    baseMonthlyRate,
    discountPct,
    effectiveMonthlyRate,
    termSubscriptionSubtotal,
    termSavings,
    setupFeeOriginal,
    promoCodeApplied,
    setupFeeDiscount,
    setupFeeFinal,
    includePublishingAddon,
    publishingAddonMonthly,
    publishingAddonTotal,
    subtotalBeforeGst,
    gstPct,
    gstAmount,
    totalBilledToday,
    renewalNote:
      plan.renewal_note ||
      'Discounted rate applies to your initial 3/6/12-month term. Renewals are billed at the standard rate unless renewed on an active multi-month offer.',
  };
}
