export interface PlanTier {
  months: number;
  label: string;
  price: number;
  enabled: boolean;
}

export const STANDARD_PLAN_DURATIONS = [
  { months: 1, label: "1 Month" },
  { months: 3, label: "3 Months" },
  { months: 6, label: "6 Months" },
  { months: 12, label: "12 Months" },
] as const;

export interface RawPackageRecord {
  id: string;
  code: string;
  name: string;
  segment: string;
  durationLabel: string;
  durationDays: number;
  baseFee: number;
  gstRate: number;
  description: string | null;
  imageStorageKey: string | null;
  imageUrl: string | null;
  badgeText: string | null;
  highlightsJson: string | null;
  pricingTiersJson: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Date | string;
  updatedAt: Date | string;
}

export interface SerializedPackageView {
  id: string;
  code: string;
  name: string;
  segment: string;
  durationLabel: string;
  durationDays: number;
  baseFee: number;
  gstRate: number;
  description: string | null;
  badgeText: string | null;
  highlights: string[];
  tiers: PlanTier[];
  imageSrc: string | null;
  imageUrl: string | null;
  hasUploadedImage: boolean;
  sortOrder: number;
  isActive: boolean;
}

function estimateMonthlyBase(baseFee: number, durationDays: number, durationLabel: string): number {
  const mMatch = durationLabel.match(/(\d+)\s*month/i);
  const months = mMatch
    ? Math.max(1, Number(mMatch[1]))
    : Math.max(1, Math.round(durationDays / 30));
  return Math.max(500, Math.round((baseFee / months) / 100) * 100);
}

/**
 * Parses 1/3/6/12-month pricing tiers from pricingTiersJson or computes sensible
 * multi-duration defaults from baseFee & durationDays for legacy seeded plans.
 */
export function parsePackageTiers(pkg: RawPackageRecord): PlanTier[] {
  if (pkg.pricingTiersJson) {
    try {
      const parsed = JSON.parse(pkg.pricingTiersJson);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .map((item) => ({
            months: Number(item.months) || 1,
            label: String(item.label || `${Number(item.months) || 1} Month`),
            price: Number(item.price) || 0,
            enabled: item.enabled !== false && Number(item.price) > 0,
          }))
          .filter((item) => item.months > 0);
        if (cleaned.length > 0) {
          return cleaned.sort((a, b) => a.months - b.months);
        }
      }
    } catch {
      // fall through to default estimation
    }
  }

  const perMonth = estimateMonthlyBase(pkg.baseFee, pkg.durationDays, pkg.durationLabel);
  const exactMonthsMatch = pkg.durationLabel.match(/(\d+)\s*month/i);
  const exactMonths = exactMonthsMatch ? Number(exactMonthsMatch[1]) : null;

  return STANDARD_PLAN_DURATIONS.map((d) => {
    if (exactMonths === d.months) {
      return { months: d.months, label: d.label, price: pkg.baseFee, enabled: true };
    }
    const factor = d.months === 1 ? 1 : d.months === 3 ? 2.75 : d.months === 6 ? 5.2 : 9.6;
    const price = Math.round((perMonth * factor) / 100) * 100;
    return {
      months: d.months,
      label: d.label,
      price,
      enabled: true,
    };
  });
}

export function parsePackageHighlights(pkg: RawPackageRecord): string[] {
  if (pkg.highlightsJson) {
    try {
      const parsed = JSON.parse(pkg.highlightsJson);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x).trim()).filter(Boolean);
      }
    } catch {
      // fallback
    }
  }
  return [
    `${pkg.segment} research setups & strict risk levels`,
    "SEBI RA (DEMO-RA-2026001) compliant advisory",
    "Dedicated Telegram / WhatsApp / Email alerts",
  ];
}

export function resolvePackageImageSrc(pkg: RawPackageRecord): string | null {
  if (pkg.imageStorageKey) {
    const stamp = new Date(pkg.updatedAt).getTime() || Date.now();
    return `/api/packages/${pkg.id}/image?v=${stamp}`;
  }
  if (pkg.imageUrl && pkg.imageUrl.trim()) {
    return pkg.imageUrl.trim();
  }
  return null;
}

export function resolveTierFeeForDuration(
  pkg: RawPackageRecord,
  requestedDuration: string
): number {
  const tiers = parsePackageTiers(pkg).filter((t) => t.enabled);
  const cleanReq = requestedDuration.trim().toLowerCase();
  const exact = tiers.find((t) => t.label.toLowerCase() === cleanReq);
  if (exact) return exact.price;

  const reqMonths = cleanReq.match(/(\d+)/);
  if (reqMonths) {
    const byMonths = tiers.find((t) => t.months === Number(reqMonths[1]));
    if (byMonths) return byMonths.price;
  }

  return pkg.baseFee;
}

export function getPackageSlug(pkg: Pick<SerializedPackageView, "id" | "name" | "code">): string {
  const clean = pkg.name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || pkg.code.toLowerCase() || pkg.id;
}

export function findPackageBySlugOrId(
  packages: SerializedPackageView[],
  slugOrId: string
): SerializedPackageView | null {
  const target = decodeURIComponent(slugOrId).trim().toLowerCase();
  if (!target) return null;
  return (
    packages.find((p) => p.id.toLowerCase() === target) ||
    packages.find((p) => p.code.toLowerCase() === target) ||
    packages.find((p) => getPackageSlug(p) === target) ||
    packages.find((p) => getPackageSlug(p).includes(target) || target.includes(getPackageSlug(p))) ||
    null
  );
}

export function serializePackageView(pkg: RawPackageRecord): SerializedPackageView {
  return {
    id: pkg.id,
    code: pkg.code,
    name: pkg.name,
    segment: pkg.segment,
    durationLabel: pkg.durationLabel,
    durationDays: pkg.durationDays,
    baseFee: pkg.baseFee,
    gstRate: pkg.gstRate,
    description: pkg.description,
    badgeText: pkg.badgeText,
    highlights: parsePackageHighlights(pkg),
    tiers: parsePackageTiers(pkg),
    imageSrc: resolvePackageImageSrc(pkg),
    imageUrl: pkg.imageUrl,
    hasUploadedImage: Boolean(pkg.imageStorageKey),
    sortOrder: pkg.sortOrder,
    isActive: pkg.isActive,
  };
}
