export const DEFAULT_DELIVERY_CHANNEL = "ALL (Telegram, WhatsApp, SMS & Email)";

export const DELIVERY_CHANNEL_OPTIONS = [
  DEFAULT_DELIVERY_CHANNEL,
  "TELEGRAM",
  "WHATSAPP",
  "SMS",
  "EMAIL",
  "TELEGRAM + WHATSAPP",
] as const;

export const PAID_DURATION_OPTIONS = [
  "10 Days",
  "15 Days",
  "20 Days",
  "1 Month",
  "2 Months",
  "2 Month + 15 Days",
  "3 Months",
  "3 Months + 15 Days",
  "4 Months",
  "5 Months",
  "6 Months",
  "7 Months",
  "8 Months",
  "9 Months",
  "10 Months",
  "11 Months",
  "12 Months",
  "12 Months +",
] as const;

export const DEFAULT_PAYMENT_SOURCE_OPTIONS = {
  company: ["Axis", "ICICI", "Cashfree", "PineLabs"],
  others: ["Kisan", "Pinki", "Asif", "Sharwan", "Vijay"],
} as const;

export const PAYMENT_MODE_OPTIONS = [
  "UPI",
  "Online Transfer (NEFT / RTGS / IMPS)",
  "Bank Deposit",
  "Net Banking",
  "Cheque / DD",
  "Debit / Credit Card",
  "CeFCoM",
  "Other Non-Cash Mode",
] as const;

/**
 * Returns today's date in YYYY-MM-DD formatted in Asia/Kolkata timezone.
 */
export function getTodayIsoDate(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function formatUtcIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Parses single or compound durations (e.g. "2 Months", "2 Month + 15 Days", "3 Months + 15 Days",
 * "12 Months +", "45 Days", "1 Year", "2 Weeks") and returns the inclusive End Date in YYYY-MM-DD.
 * Matches agreement schedule convention: e.g. 2026-12-01 + "2 Months" -> 2027-01-31.
 */
export function computeEndDateFromDuration(startDateIso: string, durationLabel: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) {
    return "";
  }
  const trimmed = durationLabel.trim().toLowerCase();
  const normalizedDuration =
    trimmed === "monthly"
      ? "1 Month"
      : trimmed === "quarterly"
        ? "3 Months"
        : trimmed === "half-yearly" || trimmed === "half yearly"
          ? "6 Months"
          : trimmed === "yearly" || trimmed === "annual"
            ? "12 Months"
            : durationLabel;
  const parts = Array.from(
    normalizedDuration
      .trim()
      .matchAll(/(\d+)\s*(day|days|week|weeks|month|months|mo|yr|yrs|year|years)\b/gi)
  );
  if (parts.length === 0) {
    return "";
  }

  let totalMonths = 0;
  let totalExtraDays = 0;
  for (const m of parts) {
    const count = Number(m[1]);
    if (!Number.isFinite(count) || count <= 0) continue;
    const unit = m[2].toLowerCase();
    if (unit.startsWith("day")) totalExtraDays += count;
    else if (unit.startsWith("week")) totalExtraDays += count * 7;
    else if (unit.startsWith("y")) totalMonths += count * 12;
    else totalMonths += count;
  }

  if (totalMonths === 0 && totalExtraDays === 0) {
    return "";
  }

  const [y, m, d] = startDateIso.split("-").map(Number);

  if (totalMonths === 0) {
    const end = new Date(Date.UTC(y, m - 1, d + (totalExtraDays - 1)));
    return formatUtcIsoDate(end);
  }

  const targetYear = y + Math.floor((m - 1 + totalMonths) / 12);
  const targetMonth = (m - 1 + totalMonths) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);
  const nextCycleDate = new Date(Date.UTC(targetYear, targetMonth, clampedDay));
  nextCycleDate.setUTCDate(nextCycleDate.getUTCDate() - 1 + totalExtraDays);
  return formatUtcIsoDate(nextCycleDate);
}

/**
 * Computes GST at 18% (or custom rate) and Total Payable rounded to 2 decimal places.
 */
export function computeGstAndTotal(
  agreedFeeInput: number | string,
  gstRatePercent = 18
): { gstAmount: number; totalPayable: number } {
  const fee = Number(agreedFeeInput);
  if (!Number.isFinite(fee) || fee <= 0) {
    return { gstAmount: 0, totalPayable: 0 };
  }
  const gstAmount = Math.round(fee * (gstRatePercent / 100) * 100) / 100;
  const totalPayable = Math.round((fee + gstAmount) * 100) / 100;
  return { gstAmount, totalPayable };
}

/**
 * Preserves an existing custom value if not present in the standard options list.
 */
export function withCustomOption(options: readonly string[], currentValue: string): string[] {
  const trimmed = currentValue.trim();
  if (trimmed && !options.includes(trimmed)) {
    return [...options, trimmed];
  }
  return [...options];
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface PauseHistoryEntry {
  action: "PAUSED" | "RESUMED";
  at: string;
  reason: string;
  adminEmail: string;
  remainingDays: number;
  pausedDaysElapsed?: number;
  prevEndDate: string | null;
  newEndDate: string | null;
}

export function parsePauseHistory(rawJson?: string | null): PauseHistoryEntry[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    return Array.isArray(parsed) ? (parsed as PauseHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function parseDurationFallbackDays(durationLabel: string): number {
  const match = durationLabel
    .trim()
    .match(/(\d+)\s*(day|days|week|weeks|month|months|mo|yr|yrs|year|years)\b/i);
  if (!match) return 30;
  const count = Math.max(1, Number(match[1]) || 1);
  const unit = match[2].toLowerCase();
  if (unit.startsWith("day")) return count;
  if (unit.startsWith("week")) return count * 7;
  if (unit.startsWith("y")) return count * 365;
  return count * 30;
}

/**
 * Freezes a client's active subscription, locking exact inclusive remaining days
 * so they can be restored cleanly upon resume without losing paid validity.
 */
export function computeSubscriptionPauseState(params: {
  subscription: {
    endDate: Date | null;
    durationLabel: string;
    isPaused: boolean;
    pauseHistoryJson: string | null;
  };
  reason: string;
  adminEmail: string;
  now?: Date;
}):
  | {
      ok: true;
      remainingDays: number;
      pauseHistoryJson: string;
      historyEntry: PauseHistoryEntry;
    }
  | { ok: false; error: string } {
  const { subscription, reason, adminEmail } = params;
  if (subscription.isPaused) {
    return { ok: false, error: "This subscription plan is already paused." };
  }

  const now = params.now || new Date();
  const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let remainingDays = parseDurationFallbackDays(subscription.durationLabel);

  if (subscription.endDate) {
    const endUtc = Date.UTC(
      subscription.endDate.getUTCFullYear(),
      subscription.endDate.getUTCMonth(),
      subscription.endDate.getUTCDate()
    );
    if (endUtc < nowUtc) {
      return {
        ok: false,
        error: "This subscription plan has already expired and cannot be paused.",
      };
    }
    remainingDays = Math.max(1, Math.floor((endUtc - nowUtc) / MS_PER_DAY) + 1);
  }

  const entry: PauseHistoryEntry = {
    action: "PAUSED",
    at: now.toISOString(),
    reason: reason.trim(),
    adminEmail,
    remainingDays,
    prevEndDate: subscription.endDate ? formatUtcIsoDate(subscription.endDate) : null,
    newEndDate: null,
  };
  const history = [...parsePauseHistory(subscription.pauseHistoryJson), entry];

  return {
    ok: true,
    remainingDays,
    pauseHistoryJson: JSON.stringify(history),
    historyEntry: entry,
  };
}

/**
 * Resumes a paused subscription from today, restoring the locked remaining days
 * into the new inclusive End Date and accumulating totalPausedDays for audit.
 */
export function computeSubscriptionResumeState(params: {
  subscription: {
    endDate: Date | null;
    durationLabel: string;
    isPaused: boolean;
    pausedAt: Date | null;
    pausedRemainingDays: number | null;
    totalPausedDays: number;
    pauseHistoryJson: string | null;
  };
  reason: string;
  adminEmail: string;
  now?: Date;
}):
  | {
      ok: true;
      remainingDays: number;
      pausedDaysElapsed: number;
      totalPausedDays: number;
      newEndDate: Date;
      pauseHistoryJson: string;
      historyEntry: PauseHistoryEntry;
    }
  | { ok: false; error: string } {
  const { subscription, reason, adminEmail } = params;
  if (!subscription.isPaused) {
    return { ok: false, error: "This subscription plan is not currently paused." };
  }

  const now = params.now || new Date();
  const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const remainingDays = Math.max(
    1,
    subscription.pausedRemainingDays ?? parseDurationFallbackDays(subscription.durationLabel)
  );
  const newEndDate = new Date(nowUtc + (remainingDays - 1) * MS_PER_DAY);

  let pausedDaysElapsed = 0;
  if (subscription.pausedAt) {
    const pausedUtc = Date.UTC(
      subscription.pausedAt.getUTCFullYear(),
      subscription.pausedAt.getUTCMonth(),
      subscription.pausedAt.getUTCDate()
    );
    pausedDaysElapsed = Math.max(0, Math.floor((nowUtc - pausedUtc) / MS_PER_DAY));
  }
  const totalPausedDays = (subscription.totalPausedDays || 0) + pausedDaysElapsed;

  const entry: PauseHistoryEntry = {
    action: "RESUMED",
    at: now.toISOString(),
    reason: reason.trim(),
    adminEmail,
    remainingDays,
    pausedDaysElapsed,
    prevEndDate: subscription.endDate ? formatUtcIsoDate(subscription.endDate) : null,
    newEndDate: formatUtcIsoDate(newEndDate),
  };
  const history = [...parsePauseHistory(subscription.pauseHistoryJson), entry];

  return {
    ok: true,
    remainingDays,
    pausedDaysElapsed,
    totalPausedDays,
    newEndDate,
    pauseHistoryJson: JSON.stringify(history),
    historyEntry: entry,
  };
}
