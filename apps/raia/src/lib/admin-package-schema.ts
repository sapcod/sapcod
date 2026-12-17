import { z } from "zod";
import { STANDARD_PLAN_DURATIONS } from "@/lib/package-utils";

export const tierSchema = z.object({
  months: z.coerce.number().int().min(1).max(36),
  label: z.string().trim().min(1).max(40),
  price: z.coerce.number().min(0),
  enabled: z.boolean().default(true),
});

export const adminPackagePayloadSchema = z.object({
  code: z.string().trim().max(40).optional().nullable(),
  name: z.string().trim().min(2, "Plan name is required").max(120),
  segment: z.string().trim().min(2, "Segment is required").max(80),
  description: z.string().trim().max(1000).optional().nullable(),
  badgeText: z.string().trim().max(40).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  gstRate: z.coerce.number().min(0).max(28).default(18),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
  highlights: z.array(z.string().trim().min(1).max(160)).max(10).default([]),
  tiers: z.array(tierSchema).min(1).max(6),
});

export function derivePrimaryTierFields(tiers: z.infer<typeof tierSchema>[]) {
  const enabledTiers = tiers
    .filter((t) => t.enabled && t.price > 0)
    .sort((a, b) => a.months - b.months);
  const primary =
    enabledTiers[0] ||
    tiers[0] || {
      months: 1,
      label: STANDARD_PLAN_DURATIONS[0].label,
      price: 0,
      enabled: true,
    };
  return {
    durationLabel: primary.label,
    durationDays: primary.months * 30,
    baseFee: primary.price,
    pricingTiersJson: JSON.stringify(tiers),
  };
}
