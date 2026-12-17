import { prisma } from "./db";
import { recordAuditLog } from "./audit";

export const CLIENT_PAUSE_RULES_KEY = "client_pause_rules";

export interface ClientPauseRules {
  allowClientSelfPause: boolean;
  allowClientSelfResume: boolean;
  maxPausesPerSubscription: number;
  maxTotalPausedDays: number;
  minRemainingDaysRequired: number;
  cooldownDaysBetweenPauses: number;
  requireReason: boolean;
}

export const DEFAULT_CLIENT_PAUSE_RULES: ClientPauseRules = {
  allowClientSelfPause: true,
  allowClientSelfResume: true,
  maxPausesPerSubscription: 2,
  maxTotalPausedDays: 30,
  minRemainingDaysRequired: 3,
  cooldownDaysBetweenPauses: 7,
  requireReason: true,
};

export async function getClientPauseRules(): Promise<ClientPauseRules> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: CLIENT_PAUSE_RULES_KEY },
    select: { valueJson: true },
  });
  if (!row?.valueJson) return DEFAULT_CLIENT_PAUSE_RULES;
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<ClientPauseRules>;
    return {
      allowClientSelfPause:
        parsed.allowClientSelfPause ?? DEFAULT_CLIENT_PAUSE_RULES.allowClientSelfPause,
      allowClientSelfResume:
        parsed.allowClientSelfResume ?? DEFAULT_CLIENT_PAUSE_RULES.allowClientSelfResume,
      maxPausesPerSubscription: Math.max(
        0,
        Number(parsed.maxPausesPerSubscription ?? DEFAULT_CLIENT_PAUSE_RULES.maxPausesPerSubscription)
      ),
      maxTotalPausedDays: Math.max(
        0,
        Number(parsed.maxTotalPausedDays ?? DEFAULT_CLIENT_PAUSE_RULES.maxTotalPausedDays)
      ),
      minRemainingDaysRequired: Math.max(
        1,
        Number(parsed.minRemainingDaysRequired ?? DEFAULT_CLIENT_PAUSE_RULES.minRemainingDaysRequired)
      ),
      cooldownDaysBetweenPauses: Math.max(
        0,
        Number(parsed.cooldownDaysBetweenPauses ?? DEFAULT_CLIENT_PAUSE_RULES.cooldownDaysBetweenPauses)
      ),
      requireReason: parsed.requireReason ?? DEFAULT_CLIENT_PAUSE_RULES.requireReason,
    };
  } catch {
    return DEFAULT_CLIENT_PAUSE_RULES;
  }
}

export async function saveClientPauseRules(params: {
  rules: Partial<ClientPauseRules>;
  adminId: string;
  adminEmail: string;
}): Promise<ClientPauseRules> {
  const prev = await getClientPauseRules();
  const next: ClientPauseRules = {
    allowClientSelfPause:
      params.rules.allowClientSelfPause ?? prev.allowClientSelfPause,
    allowClientSelfResume:
      params.rules.allowClientSelfResume ?? prev.allowClientSelfResume,
    maxPausesPerSubscription: Math.max(
      0,
      Number(params.rules.maxPausesPerSubscription ?? prev.maxPausesPerSubscription)
    ),
    maxTotalPausedDays: Math.max(
      0,
      Number(params.rules.maxTotalPausedDays ?? prev.maxTotalPausedDays)
    ),
    minRemainingDaysRequired: Math.max(
      1,
      Number(params.rules.minRemainingDaysRequired ?? prev.minRemainingDaysRequired)
    ),
    cooldownDaysBetweenPauses: Math.max(
      0,
      Number(params.rules.cooldownDaysBetweenPauses ?? prev.cooldownDaysBetweenPauses)
    ),
    requireReason: params.rules.requireReason ?? prev.requireReason,
  };

  await prisma.systemSetting.upsert({
    where: { key: CLIENT_PAUSE_RULES_KEY },
    update: {
      valueJson: JSON.stringify(next),
      updatedByAdminId: params.adminId,
    },
    create: {
      key: CLIENT_PAUSE_RULES_KEY,
      category: "CLIENT_PORTAL",
      description: "Admin-enforced conditions controlling client self-pause & self-resume on Client Portal",
      valueJson: JSON.stringify(next),
      updatedByAdminId: params.adminId,
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.adminId,
    actorEmail: params.adminEmail,
    action: "CLIENT_PAUSE_RULES_UPDATED",
    entityType: "SystemSetting",
    entityId: CLIENT_PAUSE_RULES_KEY,
    details: next as unknown as Record<string, unknown>,
  });

  return next;
}

export function resolveEffectivePauseRules(
  globalRules: ClientPauseRules,
  clientOverrideJson?: string | null
): ClientPauseRules {
  if (!clientOverrideJson) return globalRules;
  try {
    const ov = JSON.parse(clientOverrideJson) as Partial<ClientPauseRules>;
    return {
      ...globalRules,
      ...ov,
    };
  } catch {
    return globalRules;
  }
}

export function validateClientPauseEligibility(params: {
  subscription: {
    isDraft: boolean;
    isPaused: boolean;
    endDate: Date | null;
    pausedCount: number;
    totalPausedDays: number;
    pauseHistoryJson: string | null;
  };
  rules: ClientPauseRules;
  reason?: string;
  now?: Date;
}): { ok: true; remainingDays: number } | { ok: false; error: string } {
  const { subscription, rules } = params;
  const now = params.now || new Date();

  if (!rules.allowClientSelfPause) {
    return {
      ok: false,
      error: "Self-service plan pausing is currently disabled by Admin. Please contact Support Chat.",
    };
  }
  if (subscription.isDraft) {
    return { ok: false, error: "Draft plans cannot be paused before activation." };
  }
  if (subscription.isPaused) {
    return { ok: false, error: "This plan is already paused." };
  }
  if (rules.requireReason && (!params.reason || params.reason.trim().length < 4)) {
    return { ok: false, error: "Please enter a brief reason (minimum 4 characters) to pause your plan." };
  }
  if ((subscription.pausedCount || 0) >= rules.maxPausesPerSubscription) {
    return {
      ok: false,
      error: `Pause limit reached: this plan allows a maximum of ${rules.maxPausesPerSubscription} self-pause(s).`,
    };
  }
  if ((subscription.totalPausedDays || 0) >= rules.maxTotalPausedDays) {
    return {
      ok: false,
      error: `Total paused days limit (${rules.maxTotalPausedDays} days) has been exhausted for this subscription.`,
    };
  }

  let remainingDays = 0;
  if (subscription.endDate) {
    const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const endUtc = Date.UTC(
      subscription.endDate.getUTCFullYear(),
      subscription.endDate.getUTCMonth(),
      subscription.endDate.getUTCDate()
    );
    if (endUtc < nowUtc) {
      return { ok: false, error: "This plan has already expired." };
    }
    remainingDays = Math.floor((endUtc - nowUtc) / (24 * 60 * 60 * 1000)) + 1;
    if (remainingDays < rules.minRemainingDaysRequired) {
      return {
        ok: false,
        error: `At least ${rules.minRemainingDaysRequired} remaining days are required to pause this plan (${remainingDays} day(s) left).`,
      };
    }
  }

  if (rules.cooldownDaysBetweenPauses > 0 && subscription.pauseHistoryJson) {
    try {
      const history = JSON.parse(subscription.pauseHistoryJson) as Array<{
        action: string;
        at: string;
      }>;
      const lastResume = [...history].reverse().find((h) => h.action === "RESUMED");
      if (lastResume?.at) {
        const daysSinceResume = Math.floor(
          (now.getTime() - new Date(lastResume.at).getTime()) / (24 * 60 * 60 * 1000)
        );
        if (daysSinceResume < rules.cooldownDaysBetweenPauses) {
          const waitDays = rules.cooldownDaysBetweenPauses - daysSinceResume;
          return {
            ok: false,
            error: `Cooldown active: please wait ${waitDays} more day(s) after your previous resume before pausing again.`,
          };
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }

  return { ok: true, remainingDays };
}

export function computeTradeJournalStats(
  entries: Array<{
    tradeDate?: Date | string;
    symbol?: string;
    status: string;
    pnl: number;
    entryPrice: number;
    exitPrice: number | null;
    quantity: number;
    side: string;
  }>
) {
  const closed = entries.filter((e) => e.status === "CLOSED");
  const settledOrPartial = entries.filter((e) => e.status === "CLOSED" || (e.pnl || 0) !== 0);
  const wins = settledOrPartial.filter((e) => (e.pnl || 0) > 0);
  const losses = settledOrPartial.filter((e) => (e.pnl || 0) < 0);
  const grossProfit = wins.reduce((acc, e) => acc + (e.pnl || 0), 0);
  const grossLoss = Math.abs(losses.reduce((acc, e) => acc + (e.pnl || 0), 0));
  const totalPnl = Number(
    settledOrPartial.reduce((acc, e) => acc + (e.pnl || 0), 0).toFixed(2)
  );
  const winRatePct =
    settledOrPartial.length > 0
      ? Number(((wins.length / settledOrPartial.length) * 100).toFixed(1))
      : 0;
  const profitFactor =
    grossLoss > 0
      ? Number((grossProfit / grossLoss).toFixed(2))
      : grossProfit > 0
        ? 99
        : 0;
  const bestTradePnl =
    settledOrPartial.length > 0
      ? Number(Math.max(...settledOrPartial.map((e) => e.pnl || 0)).toFixed(2))
      : 0;
  const worstTradePnl =
    settledOrPartial.length > 0
      ? Number(Math.min(...settledOrPartial.map((e) => e.pnl || 0)).toFixed(2))
      : 0;

  const sortedRealized = [...settledOrPartial].sort((a, b) => {
    const da = a.tradeDate ? new Date(a.tradeDate).getTime() : 0;
    const db = b.tradeDate ? new Date(b.tradeDate).getTime() : 0;
    return da - db;
  });
  let running = 0;
  const equityCurve = sortedRealized.map((t) => {
    running = Number((running + (t.pnl || 0)).toFixed(2));
    return {
      date: t.tradeDate ? new Date(t.tradeDate).toISOString().slice(0, 10) : "",
      symbol: t.symbol || "TRADE",
      pnl: Number((t.pnl || 0).toFixed(2)),
      cumulativePnl: running,
    };
  });

  return {
    totalTrades: entries.length,
    openTrades: entries.length - closed.length,
    closedTrades: closed.length,
    wins: wins.length,
    losses: losses.length,
    winningTrades: wins.length,
    losingTrades: losses.length,
    winRatePct,
    totalPnl,
    grossProfit: Number(grossProfit.toFixed(2)),
    grossLoss: Number(grossLoss.toFixed(2)),
    profitFactor,
    bestTradePnl,
    worstTradePnl,
    equityCurve,
  };
}

const IGNORED_TIPS_SETTING_PREFIX = "client_journal_ignored_tips_";

async function getIgnoredTipCodes(clientId: string): Promise<Set<string>> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: `${IGNORED_TIPS_SETTING_PREFIX}${clientId}` },
    select: { valueJson: true },
  });
  if (!row?.valueJson) return new Set();
  try {
    const parsed = JSON.parse(row.valueJson);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((x): x is string => typeof x === "string"))
      : new Set();
  } catch {
    return new Set();
  }
}

export async function addIgnoredAutoTipCode(clientId: string, tipCode: string): Promise<void> {
  const key = `${IGNORED_TIPS_SETTING_PREFIX}${clientId}`;
  const set = await getIgnoredTipCodes(clientId);
  set.add(tipCode);
  await prisma.systemSetting.upsert({
    where: { key },
    update: { valueJson: JSON.stringify(Array.from(set)) },
    create: {
      key,
      category: "CLIENT_PORTAL",
      description: `Client ${clientId} manually dismissed auto-synced Market Tip codes`,
      valueJson: JSON.stringify(Array.from(set)),
    },
  });
}

export async function clearIgnoredAutoTipCodes(clientId: string): Promise<void> {
  await prisma.systemSetting.deleteMany({
    where: { key: `${IGNORED_TIPS_SETTING_PREFIX}${clientId}` },
  });
}

export interface SyncableMarketTip {
  tipCode: string;
  packageName: string;
  marketCategory: string;
  tradeType: string;
  action: string;
  symbol: string;
  entryPrice: number;
  stopLoss: number;
  target1: number;
  target2: number | null;
  quantityOrLot: number;
  rationale: string | null;
  outcomeStatus: string;
  exitPrice: number | null;
  profitLossAmount: number;
  performanceNotes: string | null;
  dispatchedAt: Date;
}

const OPEN_TIP_STATUSES = new Set([
  "ACTIVE_OPEN",
  "OPEN",
  "PARTIAL_PROFIT",
  "PARTIAL_LOSS",
]);

function buildSyncedTipNotes(tip: SyncableMarketTip): string {
  const parts = [`Auto-synced (${tip.outcomeStatus.replace(/_/g, " ")})`];
  if (tip.stopLoss) parts.push(`SL ₹${tip.stopLoss}`);
  if (tip.target1) parts.push(`T1 ₹${tip.target1}`);
  if (tip.target2) parts.push(`T2 ₹${tip.target2}`);
  if (tip.rationale) parts.push(tip.rationale);
  if (tip.performanceNotes) {
    const latestLine = tip.performanceNotes.split("\n")[0]?.trim();
    if (latestLine) parts.push(latestLine);
  }
  return parts.join(" · ").slice(0, 950);
}

/**
 * Automatically mirrors subscribed Market Tips and their live outcomes/follow-ups
 * into the client's ClientTradeJournal table (creating new rows and keeping
 * AUTO_TIP rows updated in sync without overwriting manual user edits).
 */
export async function syncSubscribedTipsToJournal(params: {
  clientId: string;
  tips: SyncableMarketTip[];
  forceIncludeIgnored?: boolean;
}): Promise<{ created: number; updated: number }> {
  const { clientId, tips, forceIncludeIgnored } = params;
  if (tips.length === 0) return { created: 0, updated: 0 };

  if (forceIncludeIgnored) {
    await clearIgnoredAutoTipCodes(clientId);
  }

  const ignored = forceIncludeIgnored ? new Set<string>() : await getIgnoredTipCodes(clientId);
  const tipCodes = tips.map((t) => t.tipCode);

  const existingRows = await prisma.clientTradeJournal.findMany({
    where: {
      clientId,
      tipCode: { in: tipCodes },
    },
  });

  const existingByCode = new Map<string, (typeof existingRows)[number]>();
  for (const row of existingRows) {
    if (row.tipCode && !existingByCode.has(row.tipCode)) {
      existingByCode.set(row.tipCode, row);
    }
  }

  let created = 0;
  let updated = 0;

  for (const tip of tips) {
    if (!tip.entryPrice || tip.entryPrice <= 0) continue;

    const isOpen = OPEN_TIP_STATUSES.has(tip.outcomeStatus);
    const desiredStatus = isOpen ? "OPEN" : "CLOSED";
    const desiredPnl = Number((tip.profitLossAmount || 0).toFixed(2));
    const desiredExit = tip.exitPrice && tip.exitPrice > 0 ? tip.exitPrice : null;
    const desiredStrategy = `AUTO_TIP · ${tip.packageName}`.slice(0, 80);
    const desiredSegment = `${tip.marketCategory} · ${tip.tradeType}`.slice(0, 60);
    const desiredSide = tip.action === "SELL" ? "SELL" : "BUY";
    const desiredQty = Math.max(1, Number(tip.quantityOrLot) || 1);
    const desiredNotes = buildSyncedTipNotes(tip);

    const existing = existingByCode.get(tip.tipCode);
    if (!existing) {
      if (ignored.has(tip.tipCode)) continue;
      await prisma.clientTradeJournal.create({
        data: {
          clientId,
          tradeDate: tip.dispatchedAt,
          symbol: tip.symbol.toUpperCase(),
          segment: desiredSegment,
          side: desiredSide,
          entryPrice: tip.entryPrice,
          exitPrice: desiredExit,
          quantity: desiredQty,
          pnl: desiredPnl,
          status: desiredStatus,
          strategyTag: desiredStrategy,
          tipCode: tip.tipCode,
          notes: desiredNotes,
        },
      });
      created += 1;
      continue;
    }

    // Update auto-linked entries whenever Admin updates exit, SL, partial booking, or outcome
    const isAutoSyncedRow = (existing.strategyTag || "").startsWith("AUTO_TIP");
    if (!isAutoSyncedRow) continue;

    const changed =
      existing.status !== desiredStatus ||
      Math.abs((existing.pnl || 0) - desiredPnl) > 0.009 ||
      (existing.exitPrice ?? null) !== desiredExit ||
      existing.quantity !== desiredQty ||
      (existing.notes || "") !== desiredNotes ||
      (existing.strategyTag || "") !== desiredStrategy;

    if (changed) {
      await prisma.clientTradeJournal.update({
        where: { id: existing.id },
        data: {
          exitPrice: desiredExit,
          quantity: desiredQty,
          pnl: desiredPnl,
          status: desiredStatus,
          strategyTag: desiredStrategy,
          notes: desiredNotes,
        },
      });
      updated += 1;
    }
  }

  return { created, updated };
}
