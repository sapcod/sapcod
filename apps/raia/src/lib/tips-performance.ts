import type { Prisma } from "@prisma/client";

export interface PerformanceTipInput {
  tipCode: string;
  marketCategory: string;
  tradeType: string;
  outcomeStatus: string;
  profitLossAmount: number;
  dispatchedAt: Date;
  closedAt: Date | null;
}

export interface CategoryBreakdownItem {
  category: string;
  total: number;
  wins: number;
  losses: number;
  netPnl: number;
}

export interface TradeTypeBreakdownItem {
  tradeType: string;
  total: number;
  wins: number;
  losses: number;
  netPnl: number;
}

export interface CumulativePnlPoint {
  tipCode: string;
  dateLabel: string;
  pnlAmount: number;
  cumulativeAmount: number;
}

export interface TipsPerformanceSummary {
  totalCalls: number;
  openCalls: number;
  closedCalls: number;
  winCalls: number;
  lossCalls: number;
  breakevenCalls: number;
  grossProfitAmount: number;
  grossLossAmount: number;
  netProfitLossAmount: number;
  todayNetPnlAmount: number;
  categoryBreakdown: CategoryBreakdownItem[];
  tradeTypeBreakdown: TradeTypeBreakdownItem[];
  cumulativeCurve: CumulativePnlPoint[];
}

export function buildMarketTipFilter(sp: URLSearchParams): Prisma.MarketTipWhereInput {
  const marketCategory = sp.get("marketCategory") || "";
  const tradeType = sp.get("tradeType") || "";
  const outcomeStatus = sp.get("outcomeStatus") || "";
  const packageId = sp.get("packageId") || "";
  const search = (sp.get("search") || "").trim();
  const dateFrom = sp.get("dateFrom") || "";
  const dateTo = sp.get("dateTo") || "";

  const where: Prisma.MarketTipWhereInput = {};
  if (marketCategory) where.marketCategory = marketCategory;
  if (tradeType) where.tradeType = tradeType;
  if (outcomeStatus) where.outcomeStatus = outcomeStatus;
  if (packageId) {
    where.OR = [{ packageId }, { targetPackageIdsJson: { contains: packageId } }];
  }
  if (search) {
    where.AND = [
      {
        OR: [
          { symbol: { contains: search } },
          { tipCode: { contains: search } },
          { packageName: { contains: search } },
        ],
      },
    ];
  }
  if (dateFrom || dateTo) {
    where.dispatchedAt = {};
    if (dateFrom) where.dispatchedAt.gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      where.dispatchedAt.lte = end;
    }
  }
  return where;
}

export function computeTipsPerformanceSummary(
  tips: PerformanceTipInput[]
): TipsPerformanceSummary {
  const todayIst = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  let grossProfitAmount = 0;
  let grossLossAmount = 0;
  let netProfitLossAmount = 0;
  let todayNetPnlAmount = 0;
  let winCalls = 0;
  let lossCalls = 0;
  let breakevenCalls = 0;
  let openCalls = 0;
  let closedCalls = 0;

  const categoryMap = new Map<string, CategoryBreakdownItem>();
  const tradeTypeMap = new Map<string, TradeTypeBreakdownItem>();

  for (const tip of tips) {
    const pnl = Number(tip.profitLossAmount || 0);
    const isRunningPartial =
      tip.outcomeStatus === "PARTIAL_PROFIT" || tip.outcomeStatus === "PARTIAL_LOSS";
    const isClosed = tip.outcomeStatus !== "ACTIVE_OPEN" && !isRunningPartial;
    if (isClosed) {
      closedCalls += 1;
      netProfitLossAmount += pnl;
      if (pnl > 0) {
        grossProfitAmount += pnl;
        winCalls += 1;
      } else if (pnl < 0) {
        grossLossAmount += Math.abs(pnl);
        lossCalls += 1;
      } else {
        breakevenCalls += 1;
      }

      const closedDateIst = (tip.closedAt || tip.dispatchedAt).toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      });
      if (closedDateIst === todayIst) {
        todayNetPnlAmount += pnl;
      }
    } else {
      openCalls += 1;
      if (isRunningPartial && pnl !== 0) {
        netProfitLossAmount += pnl;
        if (pnl > 0) grossProfitAmount += pnl;
        else grossLossAmount += Math.abs(pnl);
      }
    }

    const catEntry = categoryMap.get(tip.marketCategory) || {
      category: tip.marketCategory,
      total: 0,
      wins: 0,
      losses: 0,
      netPnl: 0,
    };
    catEntry.total += 1;
    if (isClosed) {
      catEntry.netPnl += pnl;
      if (pnl > 0) catEntry.wins += 1;
      else if (pnl < 0) catEntry.losses += 1;
    }
    categoryMap.set(tip.marketCategory, catEntry);

    const ttEntry = tradeTypeMap.get(tip.tradeType) || {
      tradeType: tip.tradeType,
      total: 0,
      wins: 0,
      losses: 0,
      netPnl: 0,
    };
    ttEntry.total += 1;
    if (isClosed) {
      ttEntry.netPnl += pnl;
      if (pnl > 0) ttEntry.wins += 1;
      else if (pnl < 0) ttEntry.losses += 1;
    }
    tradeTypeMap.set(tip.tradeType, ttEntry);
  }

  // Chronological cumulative curve for closed calls
  const closedChronological = tips
    .filter((t) => t.outcomeStatus !== "ACTIVE_OPEN")
    .slice()
    .sort((a, b) => a.dispatchedAt.getTime() - b.dispatchedAt.getTime());

  let running = 0;
  const cumulativeCurve: CumulativePnlPoint[] = closedChronological.map((t) => {
    const pnl = Math.round(Number(t.profitLossAmount || 0) * 100) / 100;
    running = Math.round((running + pnl) * 100) / 100;
    return {
      tipCode: t.tipCode,
      dateLabel: (t.closedAt || t.dispatchedAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      }),
      pnlAmount: pnl,
      cumulativeAmount: running,
    };
  });

  return {
    totalCalls: tips.length,
    openCalls,
    closedCalls,
    winCalls,
    lossCalls,
    breakevenCalls,
    grossProfitAmount: Math.round(grossProfitAmount * 100) / 100,
    grossLossAmount: Math.round(grossLossAmount * 100) / 100,
    netProfitLossAmount: Math.round(netProfitLossAmount * 100) / 100,
    todayNetPnlAmount: Math.round(todayNetPnlAmount * 100) / 100,
    categoryBreakdown: Array.from(categoryMap.values()),
    tradeTypeBreakdown: Array.from(tradeTypeMap.values()),
    cumulativeCurve,
  };
}
