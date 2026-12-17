export const MARKET_CATEGORIES = [
  { value: "STOCK", label: "Stock Cash", defaultExchange: "NSE" },
  { value: "STOCK_FO", label: "Stock F&O", defaultExchange: "NFO" },
  { value: "INDEX_FO", label: "Index F&O", defaultExchange: "NFO" },
  { value: "COMMODITY", label: "Commodity (MCX)", defaultExchange: "MCX" },
] as const;

export const TRADE_TYPES = [
  { value: "INTRADAY", label: "Intraday" },
  { value: "DELIVERY", label: "Delivery" },
  { value: "BTST", label: "BTST" },
  { value: "STBT", label: "STBT" },
] as const;

export const TIP_CHANNELS = [
  { value: "TELEGRAM", label: "Telegram" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "SMS", label: "SMS" },
] as const;

export const TIP_OUTCOMES = [
  { value: "ACTIVE_OPEN", label: "Active / Open" },
  { value: "PARTIAL_PROFIT", label: "Partial Profit Booked (Running)" },
  { value: "PARTIAL_LOSS", label: "Partial Loss Booked (Running)" },
  { value: "TARGET_1_HIT", label: "Target 1 Achieved" },
  { value: "TARGET_2_HIT", label: "Target 2 Achieved" },
  { value: "PROFIT_BOOKED", label: "Full Profit Booked" },
  { value: "SL_HIT", label: "Stop Loss Hit" },
  { value: "COST_TO_COST", label: "Cost to Cost (Exit)" },
  { value: "EXPIRED", label: "Expired / Closed" },
] as const;

export const TIP_FOLLOW_UP_EVENT_TYPES = [
  { value: "FOLLOW_UP", label: "Live Follow-Up / Hold Update", closesCall: false },
  { value: "TRAILING_SL", label: "Trail Stop Loss Updated", closesCall: false },
  { value: "PARTIAL_PROFIT", label: "Book Partial Profit (Keep Running)", closesCall: false },
  { value: "PARTIAL_LOSS", label: "Book Partial Loss (Keep Running)", closesCall: false },
  { value: "TARGET_1_HIT", label: "Target 1 Achieved", closesCall: true },
  { value: "TARGET_2_HIT", label: "Target 2 Achieved", closesCall: true },
  { value: "PROFIT_BOOKED", label: "Full Profit Booked & Close", closesCall: true },
  { value: "SL_HIT", label: "Stop Loss Hit & Close", closesCall: true },
  { value: "COST_TO_COST", label: "Cost-to-Cost Exit & Close", closesCall: true },
] as const;

export function categoryLabel(val: string): string {
  return MARKET_CATEGORIES.find((c) => c.value === val)?.label || val.replace(/_/g, " ");
}

export function tradeTypeLabel(val: string): string {
  return TRADE_TYPES.find((t) => t.value === val)?.label || val;
}

export function getSubscriptionPackageIds(sub: {
  packageId?: string | null;
  selectedPackageIdsJson?: string | null;
}): string[] {
  const ids = new Set<string>();
  if (sub.packageId) ids.add(sub.packageId);
  if (sub.selectedPackageIdsJson) {
    try {
      const parsed = JSON.parse(sub.selectedPackageIdsJson);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === "string" && item.trim()) ids.add(item.trim());
        }
      }
    } catch {
      // ignore malformed json
    }
  }
  return Array.from(ids);
}

/**
 * Automatically maps an Advisory Plan (by segment & name) to Market Tip Categories
 * (and optional underlying / derivativeType / tradeType) so generating a tip auto-selects
 * the exact matching plans and subscribed customers (e.g. MCX Gold -> MCX Gold subscribers).
 */
export function doesPackageMatchTipCategory(
  pkgSegment: string,
  pkgName: string,
  marketCategory: string,
  options?: {
    underlying?: string;
    derivativeType?: string;
    tradeType?: string;
  }
): boolean {
  const hay = `${pkgSegment} ${pkgName}`.toLowerCase();
  // All-Segment / Combo / HNI Prime plans receive tips across every category
  if (
    hay.includes("all-segment") ||
    hay.includes("all-market") ||
    hay.includes("combo") ||
    hay.includes("hni")
  ) {
    return true;
  }

  const underlying = (options?.underlying || "").trim().toLowerCase();
  const deriv = (options?.derivativeType || "").trim().toUpperCase();
  const tradeType = (options?.tradeType || "").trim().toUpperCase();

  if (marketCategory === "STOCK") {
    const isEquity =
      hay.includes("equity") ||
      hay.includes("cash") ||
      hay.includes("delivery") ||
      hay.includes("swing") ||
      hay.includes("btst") ||
      hay.includes("stbt");
    if (!isEquity) return false;
    if (tradeType === "BTST" || tradeType === "STBT") {
      return hay.includes("btst") || hay.includes("stbt") || hay.includes("swing");
    }
    if (tradeType === "DELIVERY") {
      return (
        hay.includes("delivery") ||
        hay.includes("multibagger") ||
        hay.includes("swing") ||
        hay.includes("positional")
      );
    }
    if (tradeType === "INTRADAY") {
      return hay.includes("intraday") || hay.includes("momentum") || hay.includes("swing");
    }
    return true;
  }

  if (marketCategory === "STOCK_FO") {
    const isStockFo =
      hay.includes("stock f&o") ||
      hay.includes("stock opt") ||
      hay.includes("stock fut") ||
      hay.includes("futures & options");
    if (!isStockFo && !hay.includes("f&o")) return false;
    if (deriv === "OPTIONS" && hay.includes("future") && !hay.includes("option") && !hay.includes("f&o")) {
      return false;
    }
    if (deriv === "FUTURES" && hay.includes("option") && !hay.includes("future") && !hay.includes("f&o")) {
      return false;
    }
    return true;
  }

  if (marketCategory === "INDEX_FO") {
    const isIndex =
      hay.includes("index") ||
      hay.includes("nifty") ||
      hay.includes("banknifty") ||
      hay.includes("bank nifty") ||
      hay.includes("finnifty") ||
      hay.includes("sensex") ||
      hay.includes("f&o");
    if (!isIndex) return false;

    if (deriv === "OPTIONS" && hay.includes("future") && !hay.includes("option") && !hay.includes("f&o")) {
      return false;
    }
    if (deriv === "FUTURES" && hay.includes("option") && !hay.includes("future") && !hay.includes("f&o")) {
      return false;
    }

    if (underlying && underlying !== "other") {
      const mentionsBankNifty = hay.includes("banknifty") || hay.includes("bank nifty");
      const mentionsPlainNifty = /\bnifty\b/.test(hay);
      const mentionsMidcap = hay.includes("midcap");

      if (underlying === "banknifty") {
        if (!mentionsBankNifty && !hay.includes("index")) return false;
        if (mentionsPlainNifty && !mentionsBankNifty) return false;
      } else if (underlying === "nifty") {
        if (mentionsBankNifty && !mentionsPlainNifty) return false;
      } else if (underlying === "midcpnifty") {
        if (!mentionsMidcap && !hay.includes("index")) return false;
      }
    }
    return true;
  }

  if (marketCategory === "COMMODITY") {
    const isComm =
      hay.includes("commodity") ||
      hay.includes("mcx") ||
      hay.includes("gold") ||
      hay.includes("silver") ||
      hay.includes("crude") ||
      hay.includes("metal") ||
      hay.includes("copper") ||
      hay.includes("zinc") ||
      hay.includes("natural gas");
    if (!isComm) return false;

    if (underlying && underlying !== "other") {
      const specificTokens = ["gold", "silver", "crude", "copper", "zinc", "natural gas", "metal"];
      const planHasSpecifics = specificTokens.some((tok) => hay.includes(tok));
      if (planHasSpecifics) {
        if (underlying === "gold" || underlying === "goldm") {
          return hay.includes("gold") || hay.includes("bullion");
        }
        if (underlying === "silver" || underlying === "silverm") {
          return hay.includes("silver") || hay.includes("bullion");
        }
        if (underlying === "crudeoil") {
          return hay.includes("crude") || hay.includes("energy");
        }
        if (underlying === "naturalgas") {
          return hay.includes("natural gas") || hay.includes("energy") || hay.includes("crude");
        }
        if (underlying === "copper" || underlying === "zinc") {
          return hay.includes(underlying) || hay.includes("metal");
        }
      }
    }
    return true;
  }

  return true;
}

/**
 * Computes exact realized Profit or Loss amount in INR from entry/exit prices and quantity/lot size.
 */
export function computeTipPnlAmount(params: {
  action: string;
  entryPrice: number;
  exitPrice: number;
  quantityOrLot: number;
}): number {
  const qty = Math.max(1, Number(params.quantityOrLot) || 1);
  const entry = Number(params.entryPrice) || 0;
  const exit = Number(params.exitPrice) || 0;
  const diff = params.action.toUpperCase() === "SELL" ? entry - exit : exit - entry;
  return Math.round(diff * qty * 100) / 100;
}

export function formatInrSigned(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded).toLocaleString("en-IN");
  if (rounded > 0) return `+₹${abs}`;
  if (rounded < 0) return `-₹${abs}`;
  return `₹0`;
}

export function formatMarketTipAlert(params: {
  tipCode: string;
  action: string;
  symbol: string;
  exchange: string;
  marketCategory: string;
  tradeType: string;
  entryPrice: number;
  entryRangeText?: string | null;
  stopLoss: number;
  target1: number;
  target2?: number | null;
  quantityOrLot: number;
  lotsCount?: number | null;
  lotSize?: number | null;
  packageName: string;
  rationale?: string | null;
}): { richText: string; smsText: string } {
  const icon = params.action === "SELL" ? "🔴" : "🟢";
  const cat = categoryLabel(params.marketCategory).toUpperCase();
  const horizon = tradeTypeLabel(params.tradeType).toUpperCase();
  const entryDisplay = params.entryRangeText?.trim()
    ? params.entryRangeText.trim()
    : `₹${params.entryPrice}`;
  const t2Part = params.target2 ? ` | T2: ₹${params.target2}` : "";

  let lotPart = "";
  let smsLot = "";
  if (params.marketCategory === "STOCK") {
    if (params.quantityOrLot > 0) {
      lotPart = `\nQty: ${params.quantityOrLot} Shares`;
      smsLot = ` (${params.quantityOrLot} Qty)`;
    }
  } else if (params.lotsCount && params.lotSize) {
    const tot = params.lotsCount * params.lotSize;
    lotPart = `\nLots: ${params.lotsCount} Lot${params.lotsCount > 1 ? "s" : ""} × ${params.lotSize} = ${tot} Qty`;
    smsLot = ` (${params.lotsCount}L×${params.lotSize})`;
  } else if (params.quantityOrLot > 1) {
    lotPart = `\nTotal Qty: ${params.quantityOrLot}`;
    smsLot = ` (${params.quantityOrLot} Qty)`;
  }

  const noteLine = params.rationale?.trim() ? `Note: ${params.rationale.trim()}` : "";

  const richText = [
    `${icon} ${horizon} | ${cat} (${params.exchange})`,
    `${params.action} ${params.symbol} @ ${entryDisplay}`,
    `SL: ₹${params.stopLoss} | T1: ₹${params.target1}${t2Part}${lotPart}`,
    noteLine,
    `SEBI RA: DEMO-RA-2026001 | Strict SL Mandatory`,
  ]
    .filter(Boolean)
    .join("\n");

  const smsText = `${params.tradeType} ${params.action} ${params.symbol}${smsLot} @ ${entryDisplay} SL ${params.stopLoss} T1 ${params.target1}${params.target2 ? ` T2 ${params.target2}` : ""} -Your Company`;

  return { richText, smsText };
}

export function formatTipFollowUpAlert(params: {
  tipCode: string;
  action: string;
  symbol: string;
  tradeType: string;
  eventType: string;
  headline: string;
  message: string;
  currentPrice?: number | null;
  updatedStopLoss?: number | null;
  partialBookPct?: number | null;
  stepPnlAmount: number;
  cumulativePnl: number;
}): { richText: string; smsText: string } {
  const emoji = params.stepPnlAmount < 0 ? "⚠️" : "✅";
  const label = params.eventType.replace(/_/g, " ");
  const priceTxt = params.currentPrice ? ` @ ₹${params.currentPrice}` : "";
  const pctTxt = params.partialBookPct ? ` (${params.partialBookPct}% Qty)` : "";
  const slTxt = params.updatedStopLoss ? ` | Revised SL: ₹${params.updatedStopLoss}` : "";
  const pnlTxt = formatInrSigned(params.cumulativePnl);

  const richText = [
    `${emoji} FOLLOW-UP (${params.tradeType}) | ${label}${pctTxt}`,
    `${params.action} ${params.symbol}${priceTxt}${slTxt}`,
    `${params.headline}: ${params.message}`,
    `Total Booked P&L: ${pnlTxt} | Ref: ${params.tipCode}`,
    `Your Company · SEBI RA: DEMO-RA-2026001`,
  ].join("\n");

  const smsText = `${label} ${params.symbol}${priceTxt}${slTxt} P&L ${pnlTxt} (${params.tipCode}) -Your Company`;
  return { richText, smsText };
}

export function formatTipExitAlert(params: {
  tipCode: string;
  action: string;
  symbol: string;
  tradeType: string;
  outcomeStatus: string;
  exitPrice?: number | null;
  profitLossAmount: number;
}): { richText: string; smsText: string } {
  const emoji = params.profitLossAmount >= 0 ? "✅" : "⚠️";
  const outcome = params.outcomeStatus.replace(/_/g, " ");
  const exitText = params.exitPrice ? ` @ ₹${params.exitPrice}` : "";
  const pnl = formatInrSigned(params.profitLossAmount);

  const richText = [
    `${emoji} CALL UPDATE (${params.tradeType}) | ${outcome}`,
    `${params.action} ${params.symbol}${exitText}`,
    `Booked P&L: ${pnl} | Ref: ${params.tipCode}`,
    `Your Company · SEBI RA: DEMO-RA-2026001`,
  ].join("\n");

  const smsText = `UPDATE ${params.symbol} ${outcome}${exitText} P&L ${pnl} (${params.tipCode}) -Your Company`;
  return { richText, smsText };
}
