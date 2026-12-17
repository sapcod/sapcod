"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import {
  categoryLabel,
  computeTipPnlAmount,
  doesPackageMatchTipCategory,
  formatInrSigned,
  formatMarketTipAlert,
  getSubscriptionPackageIds,
  MARKET_CATEGORIES,
  TIP_CHANNELS,
  TIP_FOLLOW_UP_EVENT_TYPES,
  TIP_OUTCOMES,
  TRADE_TYPES,
  tradeTypeLabel,
} from "@/lib/tips-utils";
import {
  Zap,
  Send,
  Users,
  Plus,
  Trash2,
  Check,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Clock,
  Radio,
  Search,
  UserPlus,
  X,
  TrendingUp,
  RotateCcw,
  FileText,
  Upload,
  Image as ImageIcon,
  ExternalLink,
  Loader2,
} from "lucide-react";

interface PackageOption {
  id: string;
  name: string;
  segment: string;
}

interface TipDelivery {
  id: string;
  channel: string;
  recipientTarget: string;
  status: string;
  latencyMs: number;
}

interface TipItem {
  id: string;
  tipCode: string;
  packageName: string;
  marketCategory: string;
  tradeType: string;
  action: string;
  exchange: string;
  symbol: string;
  entryPrice: number;
  entryRangeText: string | null;
  stopLoss: number;
  target1: number;
  target2: number | null;
  quantityOrLot: number;
  rationale: string | null;
  chartImageUrl?: string | null;
  channelsJson: string;
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  dispatchDurationMs: number;
  dispatchedAt: string;
  outcomeStatus: string;
  exitPrice: number | null;
  profitLossAmount: number;
  performanceNotes?: string | null;
  closedAt?: string | null;
  deliveries: TipDelivery[];
  followUps?: TipFollowUpItem[];
}

interface TipFollowUpItem {
  id: string;
  eventType: string;
  headline: string;
  message: string;
  currentPrice: number | null;
  updatedStopLoss: number | null;
  partialBookPct: number | null;
  bookedQty: number | null;
  bookedPnlAmount: number;
  cumulativePnl: number;
  isClosingEvent: boolean;
  createdByName: string;
  createdAt: string;
}

interface AutoClientSubscriber {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  telegramChatId?: string | null;
  whatsappNumber?: string | null;
  subscriptions: Array<{
    packageId: string | null;
    selectedPackageIdsJson?: string | null;
    packageName: string;
    segment?: string;
    deliveryChannel: string;
    deliveryContact: string | null;
  }>;
}

interface ManualSubscriber {
  id: string;
  packageId: string | null;
  fullName: string;
  mobile: string;
  whatsappNumber: string | null;
  telegramChatId: string | null;
  preferredChannelsJson: string;
  isActive: boolean;
}

const INDEX_LOT_MAP: Record<string, { lot: number; exchange: string; sampleEntry: string; sampleSl: string; sampleT1: string }> = {
  NIFTY: { lot: 75, exchange: "NFO", sampleEntry: "24500 / 142", sampleSl: "118", sampleT1: "175" },
  BANKNIFTY: { lot: 30, exchange: "NFO", sampleEntry: "240", sampleSl: "195", sampleT1: "310" },
  FINNIFTY: { lot: 65, exchange: "NFO", sampleEntry: "130", sampleSl: "105", sampleT1: "165" },
  MIDCPNIFTY: { lot: 120, exchange: "NFO", sampleEntry: "110", sampleSl: "88", sampleT1: "145" },
  SENSEX: { lot: 20, exchange: "BFO", sampleEntry: "260", sampleSl: "210", sampleT1: "340" },
};

const COMMODITY_LOT_MAP: Record<string, { lot: number; entryPh: string; slPh: string; t1Ph: string; t2Ph: string; rangePh: string }> = {
  CRUDEOIL: { lot: 100, entryPh: "5840", slPh: "5780", t1Ph: "5920", t2Ph: "5990", rangePh: "5830-5850" },
  GOLD: { lot: 100, entryPh: "76500", slPh: "76100", t1Ph: "77000", t2Ph: "77450", rangePh: "76450-76550" },
  GOLDM: { lot: 10, entryPh: "76500", slPh: "76100", t1Ph: "77000", t2Ph: "77450", rangePh: "76450-76550" },
  SILVER: { lot: 30, entryPh: "89400", slPh: "88700", t1Ph: "90300", t2Ph: "91100", rangePh: "89300-89500" },
  SILVERM: { lot: 5, entryPh: "89400", slPh: "88700", t1Ph: "90300", t2Ph: "91100", rangePh: "89300-89500" },
  NATURALGAS: { lot: 1250, entryPh: "248", slPh: "239", t1Ph: "260", t2Ph: "272", rangePh: "246-250" },
  COPPER: { lot: 2500, entryPh: "812", slPh: "804", t1Ph: "822", t2Ph: "830", rangePh: "810-814" },
  ZINC: { lot: 5000, entryPh: "282", slPh: "277", t1Ph: "288", t2Ph: "294", rangePh: "281-283" },
};

export default function AdminTipsPage() {
  const [tips, setTips] = useState<TipItem[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [activeClientsCount, setActiveClientsCount] = useState(0);
  const [totalReachableTargets, setTotalReachableTargets] = useState(0);
  const [autoClients, setAutoClients] = useState<AutoClientSubscriber[]>([]);
  const [manualSubscribers, setManualSubscribers] = useState<ManualSubscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"FEED" | "SUBSCRIBERS">("FEED");
  const [showCharts, setShowCharts] = useState(true);
  const [outcomeFilter, setOutcomeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Rapid Tip Signal Form State (Segment-Adaptive)
  const [marketCategory, setMarketCategory] = useState<string>("STOCK");
  const [tradeType, setTradeType] = useState<string>("INTRADAY");
  const [action, setAction] = useState<"BUY" | "SELL">("BUY");
  const [exchange, setExchange] = useState("NSE");
  const [derivativeType, setDerivativeType] = useState<"OPTIONS" | "FUTURES">("OPTIONS");
  const [indexUnderlying, setIndexUnderlying] = useState("NIFTY");
  const [commodityUnderlying, setCommodityUnderlying] = useState("CRUDEOIL");
  const [expiryLabel, setExpiryLabel] = useState("DEC");
  const [strikePrice, setStrikePrice] = useState("");
  const [optionSide, setOptionSide] = useState<"CE" | "PE">("CE");
  const [symbol, setSymbol] = useState("");
  const [entryPrice, setEntryPrice] = useState("");
  const [entryRangeText, setEntryRangeText] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [target1, setTarget1] = useState("");
  const [target2, setTarget2] = useState("");
  const [quantityOrLot, setQuantityOrLot] = useState("100");
  const [lotsCount, setLotsCount] = useState("1");
  const [lotSize, setLotSize] = useState("75");
  const [rationale, setRationale] = useState("");
  const [chartImageUrl, setChartImageUrl] = useState("");
  const [uploadingChart, setUploadingChart] = useState(false);
  const chartFileInputRef = useRef<HTMLInputElement | null>(null);
  const [lightboxChart, setLightboxChart] = useState<{ title: string; url: string } | null>(null);
  const [targetPackageIds, setTargetPackageIds] = useState<string[]>([]);
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedSubscriberIds, setSelectedSubscriberIds] = useState<string[]>([]);
  const [recipientSearch, setRecipientSearch] = useState("");
  const [subPlanFilter, setSubPlanFilter] = useState("ALL");
  const [subSearch, setSubSearch] = useState("");
  const [channels, setChannels] = useState<string[]>(["TELEGRAM", "WHATSAPP", "SMS"]);

  // Add Subscriber Modal State
  const [subName, setSubName] = useState("");
  const [subMobile, setSubMobile] = useState("");
  const [subWhatsapp, setSubWhatsapp] = useState("");
  const [subTelegram, setSubTelegram] = useState("");
  const [subPackageId, setSubPackageId] = useState("");
  const [subBusy, setSubBusy] = useState(false);

  // Quick Close / Book P&L Modal State
  const [closingTip, setClosingTip] = useState<TipItem | null>(null);
  const [closeOutcome, setCloseOutcome] = useState("PROFIT_BOOKED");
  const [closeExitPrice, setCloseExitPrice] = useState("");
  const [closeQty, setCloseQty] = useState("1");
  const [closePnlAmount, setClosePnlAmount] = useState("0");
  const [closeNotes, setCloseNotes] = useState("");
  const [sendExitAlert, setSendExitAlert] = useState(true);
  const [closeBusy, setCloseBusy] = useState(false);

  // Full Tip Manage, Follow-Up, Target Hit & Partial Profit/Loss Booking Modal
  const [manageTip, setManageTip] = useState<TipItem | null>(null);
  const [fuEventType, setFuEventType] = useState<string>("FOLLOW_UP");
  const [fuHeadline, setFuHeadline] = useState("");
  const [fuMessage, setFuMessage] = useState("");
  const [fuCurrentPrice, setFuCurrentPrice] = useState("");
  const [fuUpdatedSl, setFuUpdatedSl] = useState("");
  const [fuPartialPct, setFuPartialPct] = useState("50");
  const [fuStepPnl, setFuStepPnl] = useState("0");
  const [fuCloseCall, setFuCloseCall] = useState(false);
  const [fuBroadcastChannels, setFuBroadcastChannels] = useState(true);
  const [fuNotifyPortal, setFuNotifyPortal] = useState(true);
  const [fuBusy, setFuBusy] = useState(false);

  const hasAutoInitTargetsRef = useRef(false);
  const initialCatRef = useRef(marketCategory);
  const initialTradeTypeRef = useRef(tradeType);

  // Rationale PDF Template & Post-Trade Popup State
  const [rationaleTemplate, setRationaleTemplate] = useState<{
    fileName: string;
    uploadedAt: string;
  } | null>(null);
  const [rationaleAttachments, setRationaleAttachments] = useState<
    Array<{
      id: string;
      tipId: string | null;
      tipCode: string;
      title: string;
      comment: string;
      sentCount: number;
      createdAt: string;
      downloadUrl: string | null;
    }>
  >([]);
  const [rationalePopupTip, setRationalePopupTip] = useState<{
    id: string;
    tipCode: string;
    symbol: string;
    action: string;
    exchange?: string;
    marketCategory?: string;
    tradeType?: string;
    entryPrice?: number;
    stopLoss?: number;
    target1?: number;
    rationale?: string | null;
  } | null>(null);
  const [rationaleCommentInput, setRationaleCommentInput] = useState("");
  const [rationaleSending, setRationaleSending] = useState(false);
  const [uploadingTemplate, setUploadingTemplate] = useState(false);

  const getMatchedIdsForTip = useCallback(
    (
      pkgs: PackageOption[],
      params: {
        cat: string;
        underlying?: string;
        derivType?: string;
        tType?: string;
      }
    ) => {
      return pkgs
        .filter((p) =>
          doesPackageMatchTipCategory(p.segment, p.name, params.cat, {
            underlying: params.underlying,
            derivativeType: params.derivType,
            tradeType: params.tType,
          })
        )
        .map((p) => p.id);
    },
    []
  );

  const computeMatchedRecipientIds = useCallback(
    (
      planIds: string[],
      clientsList: AutoClientSubscriber[],
      manualList: ManualSubscriber[]
    ) => {
      const targetSet = new Set(planIds);
      const broadcastAll = planIds.length === 0;
      const clientIds = clientsList
        .filter((c) => {
          if (broadcastAll) return true;
          return c.subscriptions.some((s) =>
            getSubscriptionPackageIds(s).some((pid) => targetSet.has(pid))
          );
        })
        .map((c) => c.id);

      const subscriberIds = manualList
        .filter((m) => m.isActive)
        .filter((m) => broadcastAll || !m.packageId || targetSet.has(m.packageId))
        .map((m) => m.id);

      return { clientIds, subscriberIds };
    },
    []
  );

  const syncTargetsAndRecipients = useCallback(
    (
      nextPlanIds: string[],
      clientsList: AutoClientSubscriber[] = autoClients,
      manualList: ManualSubscriber[] = manualSubscribers
    ) => {
      setTargetPackageIds(nextPlanIds);
      const { clientIds, subscriberIds } = computeMatchedRecipientIds(
        nextPlanIds,
        clientsList,
        manualList
      );
      setSelectedClientIds(clientIds);
      setSelectedSubscriberIds(subscriberIds);
    },
    [autoClients, manualSubscribers, computeMatchedRecipientIds]
  );

  const loadAll = useCallback(async () => {
    try {
      const [tipsRes, subsRes, ratRes] = await Promise.all([
        fetch("/api/admin/tips", { cache: "no-store" }),
        fetch("/api/admin/tips/subscribers", { cache: "no-store" }),
        fetch("/api/admin/tips/rationale", { cache: "no-store" }),
      ]);
      const tipsJson = await tipsRes.json();
      const subsJson = await subsRes.json();
      if (ratRes.ok) {
        const ratJson = await ratRes.json();
        setRationaleTemplate(ratJson.template || null);
        setRationaleAttachments(ratJson.attachments || []);
      }

      const loadedPackages: PackageOption[] = tipsJson.packages || subsJson.packages || [];
      const loadedClients: AutoClientSubscriber[] = subsJson.autoClients || [];
      const loadedManual: ManualSubscriber[] = subsJson.manualSubscribers || [];
      setTips(tipsJson.tips || []);
      setPackages(loadedPackages);
      setActiveClientsCount(tipsJson.activeClientsCount || 0);
      setTotalReachableTargets(tipsJson.totalReachableTargets || 0);
      setAutoClients(loadedClients);
      setManualSubscribers(loadedManual);

      if (!hasAutoInitTargetsRef.current && loadedPackages.length > 0) {
        hasAutoInitTargetsRef.current = true;
        const matchedIds = getMatchedIdsForTip(loadedPackages, {
          cat: initialCatRef.current,
          tType: initialTradeTypeRef.current,
        });
        const initialPlanIds = matchedIds.length > 0 ? matchedIds : [];
        setTargetPackageIds(initialPlanIds);
        const { clientIds, subscriberIds } = computeMatchedRecipientIds(
          initialPlanIds,
          loadedClients,
          loadedManual
        );
        setSelectedClientIds(clientIds);
        setSelectedSubscriberIds(subscriberIds);
      }
    } catch {
      setErr("Unable to load Market Tips workspace.");
    } finally {
      setLoading(false);
    }
  }, [computeMatchedRecipientIds, getMatchedIdsForTip]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  const handleCategoryChange = (cat: string) => {
    setMarketCategory(cat);
    setSymbol("");
    setStrikePrice("");
    setEntryPrice("");
    setStopLoss("");
    setTarget1("");
    setTarget2("");
    setEntryRangeText("");

    let nextUnderlying = "";
    let nextDeriv = derivativeType;
    if (cat === "STOCK") {
      setExchange("NSE");
      setQuantityOrLot("100");
    } else if (cat === "STOCK_FO") {
      setExchange("NFO");
      nextDeriv = "FUTURES";
      setDerivativeType("FUTURES");
      setExpiryLabel("DEC");
      setLotsCount("1");
      setLotSize("500");
    } else if (cat === "INDEX_FO") {
      nextDeriv = "OPTIONS";
      nextUnderlying = "NIFTY";
      setDerivativeType("OPTIONS");
      setIndexUnderlying("NIFTY");
      setExpiryLabel("WEEKLY");
      setExchange(INDEX_LOT_MAP.NIFTY.exchange);
      setLotsCount("1");
      setLotSize(String(INDEX_LOT_MAP.NIFTY.lot));
    } else if (cat === "COMMODITY") {
      nextDeriv = "FUTURES";
      nextUnderlying = "CRUDEOIL";
      setExchange("MCX");
      setDerivativeType("FUTURES");
      setCommodityUnderlying("CRUDEOIL");
      setExpiryLabel("DEC");
      setLotsCount("1");
      setLotSize(String(COMMODITY_LOT_MAP.CRUDEOIL.lot));
    }

    const matchedIds = getMatchedIdsForTip(packages, {
      cat,
      underlying: nextUnderlying,
      derivType: nextDeriv,
      tType: tradeType,
    });
    syncTargetsAndRecipients(matchedIds.length > 0 ? matchedIds : []);
  };

  const resolvedSymbol = useMemo(() => {
    const manual = symbol.trim().toUpperCase();
    const exp = expiryLabel.trim().toUpperCase();
    const strike = strikePrice.trim();

    if (marketCategory === "STOCK") {
      return manual;
    }
    if (marketCategory === "INDEX_FO") {
      const base = indexUnderlying === "OTHER" ? manual : indexUnderlying;
      if (!base) return "";
      if (derivativeType === "FUTURES") {
        return [base, exp || "DEC", "FUT"].filter(Boolean).join(" ");
      }
      return [base, exp && exp !== "WEEKLY" ? exp : "", strike, strike ? optionSide : ""]
        .filter(Boolean)
        .join(" ");
    }
    if (marketCategory === "STOCK_FO") {
      if (!manual) return "";
      if (derivativeType === "FUTURES") {
        return [manual, exp || "DEC", "FUT"].filter(Boolean).join(" ");
      }
      return [manual, exp || "", strike, strike ? optionSide : ""].filter(Boolean).join(" ");
    }
    // COMMODITY
    const commBase = commodityUnderlying === "OTHER" ? manual : commodityUnderlying;
    if (!commBase) return "";
    if (derivativeType === "FUTURES") {
      return [commBase, exp || "DEC", "FUT"].filter(Boolean).join(" ");
    }
    return [commBase, exp || "", strike, strike ? optionSide : ""].filter(Boolean).join(" ");
  }, [
    marketCategory,
    symbol,
    expiryLabel,
    strikePrice,
    indexUnderlying,
    commodityUnderlying,
    derivativeType,
    optionSide,
  ]);

  const fieldHints = useMemo(() => {
    if (marketCategory === "STOCK") {
      return {
        entryLabel: "Buy / Entry Price (₹) *",
        entryPh: "2850",
        slPh: "2815",
        t1Ph: "2910",
        t2Ph: "2960",
        qtyLabel: "Shares (Qty)",
        rangePh: "2845-2855",
        rationalePh: "Breakout above 200 DMA with delivery volume spike",
      };
    }
    if (marketCategory === "STOCK_FO") {
      return {
        entryLabel: derivativeType === "FUTURES" ? "Futures Entry (₹) *" : "Option Premium (₹) *",
        entryPh: derivativeType === "FUTURES" ? "1480" : "54.5",
        slPh: derivativeType === "FUTURES" ? "1455" : "44",
        t1Ph: derivativeType === "FUTURES" ? "1515" : "68",
        t2Ph: derivativeType === "FUTURES" ? "1545" : "82",
        qtyLabel: "Lot Size (Qty)",
        rangePh: derivativeType === "FUTURES" ? "1478-1484" : "53-56",
        rationalePh: "Long buildup in NSE Stock F&O with rising OI",
      };
    }
    if (marketCategory === "COMMODITY") {
      const cMeta = COMMODITY_LOT_MAP[commodityUnderlying] || COMMODITY_LOT_MAP.CRUDEOIL;
      return {
        entryLabel: derivativeType === "FUTURES" ? "MCX Futures Entry (₹) *" : "MCX Option Premium (₹) *",
        entryPh: derivativeType === "FUTURES" ? cMeta.entryPh : "165",
        slPh: derivativeType === "FUTURES" ? cMeta.slPh : "130",
        t1Ph: derivativeType === "FUTURES" ? cMeta.t1Ph : "215",
        t2Ph: derivativeType === "FUTURES" ? cMeta.t2Ph : "260",
        qtyLabel: "Lot Multiplier (Qty)",
        rangePh: derivativeType === "FUTURES" ? cMeta.rangePh : "160-170",
        rationalePh: "MCX evening session momentum breakout",
      };
    }
    return {
      entryLabel: derivativeType === "FUTURES" ? "Index Futures Entry *" : "Option Premium (₹) *",
      entryPh: derivativeType === "FUTURES" ? "24480" : "142",
      slPh: derivativeType === "FUTURES" ? "24390" : "118",
      t1Ph: derivativeType === "FUTURES" ? "24610" : "175",
      t2Ph: derivativeType === "FUTURES" ? "24740" : "210",
      qtyLabel: "Total Qty (Lots × Units)",
      rangePh: derivativeType === "FUTURES" ? "24470-24495" : "140-144",
      rationalePh: "PCR bullish crossover + VWAP support hold",
    };
  }, [marketCategory, derivativeType, commodityUnderlying]);

  const toggleChannel = (ch: string) => {
    setChannels((prev) =>
      prev.includes(ch)
        ? prev.length > 1
          ? prev.filter((x) => x !== ch)
          : prev
        : [...prev, ch]
    );
  };

  const getCurrentUnderlying = useCallback(() => {
    if (marketCategory === "INDEX_FO") {
      return indexUnderlying === "OTHER" ? symbol : indexUnderlying;
    }
    if (marketCategory === "COMMODITY") {
      return commodityUnderlying === "OTHER" ? symbol : commodityUnderlying;
    }
    return "";
  }, [marketCategory, indexUnderlying, commodityUnderlying, symbol]);

  const syncTipAutoPlans = useCallback(
    (overrides?: {
      cat?: string;
      underlying?: string;
      derivType?: string;
      tType?: string;
    }) => {
      const cat = overrides?.cat ?? marketCategory;
      const deriv = overrides?.derivType ?? derivativeType;
      const tType = overrides?.tType ?? tradeType;
      const und =
        overrides?.underlying !== undefined ? overrides.underlying : getCurrentUnderlying();
      const matched = getMatchedIdsForTip(packages, {
        cat,
        underlying: und,
        derivType: deriv,
        tType,
      });
      syncTargetsAndRecipients(matched);
    },
    [
      marketCategory,
      derivativeType,
      tradeType,
      getCurrentUnderlying,
      getMatchedIdsForTip,
      packages,
      syncTargetsAndRecipients,
    ]
  );

  const togglePackageTarget = (id: string) => {
    const next = targetPackageIds.includes(id)
      ? targetPackageIds.filter((x) => x !== id)
      : [...targetPackageIds, id];
    syncTargetsAndRecipients(next);
  };

  const toggleClientSelection = (clientId: string) => {
    setSelectedClientIds((prev) =>
      prev.includes(clientId) ? prev.filter((x) => x !== clientId) : [...prev, clientId]
    );
  };

  const toggleSubscriberSelection = (subId: string) => {
    setSelectedSubscriberIds((prev) =>
      prev.includes(subId) ? prev.filter((x) => x !== subId) : [...prev, subId]
    );
  };

  const previewPackageName = useMemo(() => {
    if (targetPackageIds.length === 0) return "All Active Plans";
    return (
      packages
        .filter((p) => targetPackageIds.includes(p.id))
        .map((p) => p.name)
        .join(", ") || "Selected Plans"
    );
  }, [packages, targetPackageIds]);

  const packageSubscriberCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of packages) counts.set(p.id, 0);
    for (const c of autoClients) {
      const held = new Set<string>();
      for (const s of c.subscriptions) {
        for (const pid of getSubscriptionPackageIds(s)) held.add(pid);
      }
      for (const pid of held) counts.set(pid, (counts.get(pid) || 0) + 1);
    }
    for (const m of manualSubscribers) {
      if (!m.isActive) continue;
      if (m.packageId) {
        counts.set(m.packageId, (counts.get(m.packageId) || 0) + 1);
      }
    }
    return counts;
  }, [packages, autoClients, manualSubscribers]);

  const audienceRows = useMemo(() => {
    const pkgNameMap = new Map(packages.map((p) => [p.id, p.name]));
    const targetSet = new Set(targetPackageIds);
    const broadcastAll = targetPackageIds.length === 0;
    const clientSelSet = new Set(selectedClientIds);
    const subSelSet = new Set(selectedSubscriberIds);

    const rows: Array<{
      kind: "CLIENT" | "MANUAL";
      id: string;
      fullName: string;
      subtitle: string;
      mobile: string;
      telegramChatId?: string | null;
      planLabels: string[];
      planIds: string[];
      isPlanMatch: boolean;
      isSelected: boolean;
    }> = [];

    for (const c of autoClients) {
      const heldIds = new Set<string>();
      for (const s of c.subscriptions) {
        for (const pid of getSubscriptionPackageIds(s)) heldIds.add(pid);
      }
      const planIds = Array.from(heldIds);
      const matchedNames = planIds
        .filter((pid) => broadcastAll || targetSet.has(pid))
        .map((pid) => pkgNameMap.get(pid))
        .filter((x): x is string => Boolean(x));
      const allNames =
        planIds
          .map((pid) => pkgNameMap.get(pid))
          .filter((x): x is string => Boolean(x)) || [];
      const fallbackPlan = c.subscriptions[0]?.packageName || "Active Plan";

      rows.push({
        kind: "CLIENT",
        id: c.id,
        fullName: c.fullName,
        subtitle: c.registrationId,
        mobile: c.mobile,
        telegramChatId: c.telegramChatId,
        planLabels:
          matchedNames.length > 0
            ? matchedNames
            : allNames.length > 0
              ? allNames
              : [fallbackPlan],
        planIds,
        isPlanMatch: broadcastAll || planIds.some((pid) => targetSet.has(pid)),
        isSelected: clientSelSet.has(c.id),
      });
    }

    for (const m of manualSubscribers) {
      if (!m.isActive) continue;
      const label = m.packageId ? pkgNameMap.get(m.packageId) || "Assigned Plan" : "All Advisory Plans";
      rows.push({
        kind: "MANUAL",
        id: m.id,
        fullName: m.fullName,
        subtitle: "Custom Subscriber",
        mobile: m.whatsappNumber || m.mobile,
        telegramChatId: m.telegramChatId,
        planLabels: [label],
        planIds: m.packageId ? [m.packageId] : [],
        isPlanMatch: broadcastAll || !m.packageId || targetSet.has(m.packageId),
        isSelected: subSelSet.has(m.id),
      });
    }

    // Selected / plan-matched first, then alphabetical
    return rows.sort((a, b) => {
      if (a.isSelected !== b.isSelected) return a.isSelected ? -1 : 1;
      if (a.isPlanMatch !== b.isPlanMatch) return a.isPlanMatch ? -1 : 1;
      return a.fullName.localeCompare(b.fullName);
    });
  }, [packages, targetPackageIds, autoClients, manualSubscribers, selectedClientIds, selectedSubscriberIds]);

  const filteredAudienceRows = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    return audienceRows.filter((r) => {
      if (!q) return r.isPlanMatch || r.isSelected;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.mobile.toLowerCase().includes(q) ||
        r.planLabels.some((lbl) => lbl.toLowerCase().includes(q))
      );
    });
  }, [audienceRows, recipientSearch]);

  const matchedAudienceSummary = useMemo(() => {
    return {
      matchedClients: selectedClientIds.length,
      matchedManual: selectedSubscriberIds.length,
      totalMatched: selectedClientIds.length + selectedSubscriberIds.length,
    };
  }, [selectedClientIds, selectedSubscriberIds]);

  const effectiveTotalQty = useMemo(() => {
    if (marketCategory === "STOCK") {
      return Math.max(1, Number(quantityOrLot) || 1);
    }
    return Math.max(1, (Number(lotsCount) || 1) * (Number(lotSize) || 1));
  }, [marketCategory, quantityOrLot, lotsCount, lotSize]);

  const liveMessagePreview = useMemo(() => {
    const sampleFallback =
      marketCategory === "STOCK"
        ? "RELIANCE"
        : marketCategory === "STOCK_FO"
          ? "RELIANCE DEC FUT"
          : marketCategory === "COMMODITY"
            ? "CRUDEOIL DEC FUT"
            : "NIFTY 24500 CE";
    const { richText } = formatMarketTipAlert({
      tipCode: "TIP-LIVE",
      action,
      symbol: resolvedSymbol || sampleFallback,
      exchange,
      marketCategory,
      tradeType,
      entryPrice: Number(entryPrice) || Number(fieldHints.entryPh) || 145,
      entryRangeText,
      stopLoss: Number(stopLoss) || Number(fieldHints.slPh) || 120,
      target1: Number(target1) || Number(fieldHints.t1Ph) || 180,
      target2: Number(target2) || null,
      quantityOrLot: effectiveTotalQty,
      lotsCount: marketCategory === "STOCK" ? null : Math.max(1, Number(lotsCount) || 1),
      lotSize: marketCategory === "STOCK" ? null : Math.max(1, Number(lotSize) || 1),
      packageName: previewPackageName,
      rationale,
    });
    return richText;
  }, [
    action,
    resolvedSymbol,
    exchange,
    marketCategory,
    tradeType,
    entryPrice,
    entryRangeText,
    stopLoss,
    target1,
    target2,
    effectiveTotalQty,
    lotsCount,
    lotSize,
    previewPackageName,
    rationale,
    fieldHints,
  ]);

  const handleDispatchTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedSymbol) {
      setErr("Please enter the script, strike, or contract symbol.");
      return;
    }
    setSending(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketCategory,
          tradeType,
          action,
          exchange,
          symbol: resolvedSymbol,
          entryPrice: Number(entryPrice),
          entryRangeText: entryRangeText || null,
          stopLoss: Number(stopLoss),
          target1: Number(target1),
          target2: target2 ? Number(target2) : null,
          quantityOrLot: effectiveTotalQty,
          lotsCount: marketCategory === "STOCK" ? null : Math.max(1, Number(lotsCount) || 1),
          lotSize: marketCategory === "STOCK" ? null : Math.max(1, Number(lotSize) || 1),
          rationale: rationale || null,
          chartImageUrl: chartImageUrl || null,
          targetPackageIds,
          useExplicitSelection: true,
          selectedClientIds,
          selectedSubscriberIds,
          channels,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Tip dispatch failed.");
      } else {
        const s = json.dispatchSummary;
        const postedTip = json.tip;
        setMsg(
          `⚡ Real-Time Tip ${postedTip.tipCode} (${postedTip.symbol}) broadcasted in ${s.durationMs}ms · ${s.deliveredCount}/${s.totalDispatches} channel dispatches completed.`
        );
        setRationaleCommentInput(postedTip.rationale || rationale || "");
        setRationalePopupTip({
          id: postedTip.id,
          tipCode: postedTip.tipCode,
          symbol: postedTip.symbol,
          action: postedTip.action,
          exchange: postedTip.exchange,
          marketCategory: postedTip.marketCategory,
          tradeType: postedTip.tradeType,
          entryPrice: postedTip.entryPrice,
          stopLoss: postedTip.stopLoss,
          target1: postedTip.target1,
          rationale: postedTip.rationale,
        });
        setSymbol("");
        setStrikePrice("");
        setEntryPrice("");
        setEntryRangeText("");
        setStopLoss("");
        setTarget1("");
        setTarget2("");
        setRationale("");
        setChartImageUrl("");
        await loadAll();
      }
    } catch {
      setErr("Network error during tip broadcast.");
    } finally {
      setSending(false);
    }
  };

  const handleChartUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingChart(true);
    setErr(null);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/tips/chart-upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { chartImageUrl?: string; error?: string };
      if (!res.ok || !json.chartImageUrl) {
        setErr(json.error || "Failed to upload chart image.");
        return;
      }
      setChartImageUrl(json.chartImageUrl);
      setMsg("Chart screenshot uploaded! Ready to publish with your market call.");
    } catch {
      setErr("Network error while uploading chart image.");
    } finally {
      setUploadingChart(false);
      if (chartFileInputRef.current) chartFileInputRef.current.value = "";
    }
  };

  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/tips/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: subName,
          mobile: subMobile,
          whatsappNumber: subWhatsapp || subMobile,
          telegramChatId: subTelegram || null,
          packageId: subPackageId || null,
          preferredChannels: ["TELEGRAM", "WHATSAPP", "SMS"],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to add subscriber.");
      } else {
        setMsg(`Subscriber "${subName}" added to real-time tip feed.`);
        if (
          json.subscriber?.id &&
          (!json.subscriber.packageId ||
            targetPackageIds.length === 0 ||
            targetPackageIds.includes(json.subscriber.packageId))
        ) {
          setSelectedSubscriberIds((prev) =>
            prev.includes(json.subscriber.id) ? prev : [...prev, json.subscriber.id]
          );
        }
        setSubName("");
        setSubMobile("");
        setSubWhatsapp("");
        setSubTelegram("");
        await loadAll();
      }
    } finally {
      setSubBusy(false);
    }
  };

  const toggleManualSubActive = async (sub: ManualSubscriber) => {
    await fetch("/api/admin/tips/subscribers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sub.id, isActive: !sub.isActive }),
    });
    await loadAll();
  };

  const removeManualSub = async (id: string) => {
    await fetch(`/api/admin/tips/subscribers?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  };

  const openCloseModal = (tip: TipItem) => {
    setClosingTip(tip);
    setCloseOutcome(tip.outcomeStatus === "ACTIVE_OPEN" ? "PROFIT_BOOKED" : tip.outcomeStatus);
    setCloseExitPrice(tip.exitPrice ? String(tip.exitPrice) : String(tip.target1));
    setCloseQty(String(tip.quantityOrLot || 1));
    const initPnl =
      tip.outcomeStatus === "ACTIVE_OPEN"
        ? computeTipPnlAmount({
            action: tip.action,
            entryPrice: tip.entryPrice,
            exitPrice: tip.target1,
            quantityOrLot: tip.quantityOrLot || 1,
          })
        : tip.profitLossAmount;
    setClosePnlAmount(String(initPnl));
    setCloseNotes("");
    setSendExitAlert(true);
  };

  const handleSaveCloseTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closingTip) return;
    setCloseBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/tips/${closingTip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcomeStatus: closeOutcome,
          exitPrice: closeExitPrice ? Number(closeExitPrice) : null,
          quantityOrLot: Number(closeQty) || 1,
          profitLossAmount: Number(closePnlAmount) || 0,
          performanceNotes: closeNotes || null,
          sendExitAlert,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Could not update tip outcome.");
      } else {
        setClosingTip(null);
        setMsg(
          `Updated ${closingTip.tipCode} (${closingTip.symbol}) → ${closeOutcome.replace(/_/g, " ")} (${formatInrSigned(Number(closePnlAmount) || 0)})${
            json.exitDispatchSummary
              ? ` · Exit alert sent in ${json.exitDispatchSummary.durationMs}ms`
              : ""
          }.`
        );
        await loadAll();
      }
    } finally {
      setCloseBusy(false);
    }
  };

  const applyFollowUpPreset = (tip: TipItem, presetType: string) => {
    setFuEventType(presetType);
    const totalQty = tip.quantityOrLot || 1;
    const calcAt = (px: number, pct: number) =>
      String(
        computeTipPnlAmount({
          action: tip.action,
          entryPrice: tip.entryPrice,
          exitPrice: px,
          quantityOrLot: Math.max(1, Math.round((totalQty * pct) / 100)),
        })
      );

    if (presetType === "FOLLOW_UP") {
      setFuHeadline("Call Active — Hold With Discipline");
      setFuMessage("Trend intact above support. Hold position with disciplined stop loss.");
      setFuCurrentPrice(String(tip.entryPrice));
      setFuUpdatedSl("");
      setFuPartialPct("0");
      setFuStepPnl("0");
      setFuCloseCall(false);
    } else if (presetType === "TRAILING_SL") {
      setFuHeadline("Trailing Stop Loss Revised");
      setFuMessage(`Trail Stop Loss safely to ₹${tip.entryPrice} (Cost) to lock risk-free hold.`);
      setFuCurrentPrice(String(tip.target1));
      setFuUpdatedSl(String(tip.entryPrice));
      setFuPartialPct("0");
      setFuStepPnl("0");
      setFuCloseCall(false);
    } else if (presetType === "PARTIAL_PROFIT") {
      setFuHeadline(`Book 50% Partial Profit @ ₹${tip.target1}`);
      setFuMessage(
        `Target 1 zone reached! Book 50% quantity profit and trail Stop Loss to cost (₹${tip.entryPrice}) for balance.`
      );
      setFuCurrentPrice(String(tip.target1));
      setFuUpdatedSl(String(tip.entryPrice));
      setFuPartialPct("50");
      setFuStepPnl(calcAt(tip.target1, 50));
      setFuCloseCall(false);
    } else if (presetType === "PARTIAL_LOSS") {
      const midSl = Number(((tip.entryPrice + tip.stopLoss) / 2).toFixed(2));
      setFuHeadline(`Book 50% Partial Loss @ ₹${midSl}`);
      setFuMessage(
        `Momentum slowing — reduce exposure by exiting 50% position now and keep strict SL at ₹${tip.stopLoss}.`
      );
      setFuCurrentPrice(String(midSl));
      setFuUpdatedSl(String(tip.stopLoss));
      setFuPartialPct("50");
      setFuStepPnl(calcAt(midSl, 50));
      setFuCloseCall(false);
    } else if (presetType === "TARGET_1_HIT") {
      setFuHeadline(`Target 1 Achieved @ ₹${tip.target1}!`);
      setFuMessage(`Target 1 hit cleanly at ₹${tip.target1}. Book profit as per allocation.`);
      setFuCurrentPrice(String(tip.target1));
      setFuUpdatedSl(String(tip.entryPrice));
      setFuPartialPct("100");
      setFuStepPnl(calcAt(tip.target1, 100));
      setFuCloseCall(true);
    } else if (presetType === "TARGET_2_HIT") {
      const t2 = tip.target2 || tip.target1;
      setFuHeadline(`Target 2 Achieved @ ₹${t2}!`);
      setFuMessage(`Full Target 2 achieved at ₹${t2}! Close remaining lots cleanly.`);
      setFuCurrentPrice(String(t2));
      setFuUpdatedSl("");
      setFuPartialPct("100");
      setFuStepPnl(calcAt(t2, 100));
      setFuCloseCall(true);
    } else if (presetType === "PROFIT_BOOKED") {
      setFuHeadline(`Full Profit Booked @ ₹${tip.target1}`);
      setFuMessage(`Profit booked cleanly! Closing trade with realized gains.`);
      setFuCurrentPrice(String(tip.target1));
      setFuUpdatedSl("");
      setFuPartialPct("100");
      setFuStepPnl(calcAt(tip.target1, 100));
      setFuCloseCall(true);
    } else if (presetType === "SL_HIT") {
      setFuHeadline(`Stop Loss Triggered @ ₹${tip.stopLoss}`);
      setFuMessage(`Exit immediately on Stop Loss trigger at ₹${tip.stopLoss} to protect capital.`);
      setFuCurrentPrice(String(tip.stopLoss));
      setFuUpdatedSl("");
      setFuPartialPct("100");
      setFuStepPnl(calcAt(tip.stopLoss, 100));
      setFuCloseCall(true);
    } else if (presetType === "COST_TO_COST") {
      setFuHeadline(`Exited Cost-to-Cost @ ₹${tip.entryPrice}`);
      setFuMessage(`Square off at cost ₹${tip.entryPrice} — flat exit without risk.`);
      setFuCurrentPrice(String(tip.entryPrice));
      setFuUpdatedSl("");
      setFuPartialPct("100");
      setFuStepPnl("0");
      setFuCloseCall(true);
    }
  };

  const openManageModal = (tip: TipItem) => {
    setManageTip(tip);
    applyFollowUpPreset(
      tip,
      tip.outcomeStatus === "ACTIVE_OPEN" ? "PARTIAL_PROFIT" : "FOLLOW_UP"
    );
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageTip) return;
    setFuBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/tips/${manageTip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_follow_up",
          eventType: fuEventType,
          headline: fuHeadline.trim() || fuEventType.replace(/_/g, " "),
          message: fuMessage.trim() || "Follow-up logged by Research Desk.",
          currentPrice: fuCurrentPrice ? Number(fuCurrentPrice) : null,
          updatedStopLoss: fuUpdatedSl ? Number(fuUpdatedSl) : null,
          partialBookPct: fuPartialPct ? Number(fuPartialPct) : null,
          stepPnlAmount: Number(fuStepPnl) || 0,
          closeCall: fuCloseCall,
          broadcastChannels: fuBroadcastChannels,
          notifyClientPortal: fuNotifyPortal,
        }),
      });
      const json = (await res.json()) as {
        tip?: TipItem;
        error?: string;
        dispatchSummary?: { deliveredCount: number; durationMs: number } | null;
      };
      if (!res.ok) {
        setErr(json.error || "Could not log tip follow-up.");
      } else {
        if (json.tip) {
          setManageTip(json.tip);
        }
        setMsg(
          `Logged ${fuEventType.replace(/_/g, " ")} for ${manageTip.tipCode} (${manageTip.symbol})${
            json.dispatchSummary
              ? ` · Broadcast to ${json.dispatchSummary.deliveredCount} target(s)`
              : ""
          } & synced to Client Portal!`
        );
        await loadAll();
      }
    } finally {
      setFuBusy(false);
    }
  };

  const tipMetrics = useMemo(() => {
    const isRunningStatus = (s: string) =>
      s === "ACTIVE_OPEN" || s === "PARTIAL_PROFIT" || s === "PARTIAL_LOSS";
    const openCalls = tips.filter((t) => isRunningStatus(t.outcomeStatus));
    const profitCalls = tips.filter((t) =>
      ["PROFIT_BOOKED", "TARGET_1_HIT", "TARGET_2_HIT"].includes(t.outcomeStatus)
    );
    const slCalls = tips.filter((t) => t.outcomeStatus === "SL_HIT");
    const evenCalls = tips.filter(
      (t) =>
        !isRunningStatus(t.outcomeStatus) &&
        !["PROFIT_BOOKED", "TARGET_1_HIT", "TARGET_2_HIT", "SL_HIT"].includes(t.outcomeStatus)
    );
    const closedCount = profitCalls.length + slCalls.length + evenCalls.length;
    const winRatePct = closedCount > 0 ? Math.round((profitCalls.length / closedCount) * 100) : 0;
    const netPnl = tips.reduce((acc, t) => acc + (Number(t.profitLossAmount) || 0), 0);
    const avgLatencyMs =
      tips.length > 0
        ? Math.round(tips.reduce((acc, t) => acc + (t.dispatchDurationMs || 0), 0) / tips.length)
        : 0;

    const catMap = new Map<string, { category: string; label: string; count: number; pnl: number }>();
    for (const t of tips) {
      const cat = t.marketCategory || "STOCK";
      const prev = catMap.get(cat) || {
        category: cat,
        label: categoryLabel(cat),
        count: 0,
        pnl: 0,
      };
      prev.count += 1;
      prev.pnl += Number(t.profitLossAmount) || 0;
      catMap.set(cat, prev);
    }
    const byCategory = Array.from(catMap.values()).sort((a, b) => b.count - a.count);

    return {
      openCalls,
      profitCalls,
      slCalls,
      evenCalls,
      closedCount,
      winRatePct,
      netPnl,
      avgLatencyMs,
      byCategory,
    };
  }, [tips]);

  const filteredTips = useMemo(() => {
    return tips.filter((t) => {
      if (outcomeFilter !== "ALL" && t.outcomeStatus !== outcomeFilter) return false;
      if (categoryFilter !== "ALL" && t.marketCategory !== categoryFilter) return false;
      return true;
    });
  }, [tips, outcomeFilter, categoryFilter]);

  const TIPS_PALETTE = ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B", "#64748b"];

  return (
    <AdminShell>
      {/* Header */}
      <AdminPageHeader
        title="Real-Time Indian Market Tips Desk"
        badge={
          <span className="inline-flex items-center gap-1">
            <Radio className="h-3 w-3 animate-pulse" /> Parallel Sub-Second Dispatch
          </span>
        }
        description="Instant broadcast across Stock Cash, Stock F&O, Index F&O & Commodity via Telegram, WhatsApp & SMS."
        actions={
          <button
            type="button"
            onClick={() => setShowCharts((s) => !s)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" />
            {showCharts ? "Hide Charts" : "Show Analytics"}
          </button>
        }
      />

      {/* TOP 6-CARD KPI INTELLIGENCE STRIP */}
      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => {
            setOutcomeFilter(outcomeFilter === "ACTIVE_OPEN" ? "ALL" : "ACTIVE_OPEN");
            setRightTab("FEED");
          }}
          className={`rounded-2xl border p-4 text-left transition ${
            outcomeFilter === "ACTIVE_OPEN"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-[#E6F7FA] hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <Clock className="h-3.5 w-3.5" /> Open Live Calls
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {tipMetrics.openCalls.length}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
            Awaiting target / exit
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setOutcomeFilter(outcomeFilter === "PROFIT_BOOKED" ? "ALL" : "PROFIT_BOOKED");
            setRightTab("FEED");
          }}
          className={`rounded-2xl border p-4 text-left transition ${
            outcomeFilter === "PROFIT_BOOKED"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <CheckCircle2 className="h-3.5 w-3.5" /> Accuracy Rate
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
            {tipMetrics.winRatePct}%
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#0B5D6B]">
            {tipMetrics.profitCalls.length} won / {tipMetrics.closedCount} closed
          </p>
        </button>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <TrendingUp className="h-3.5 w-3.5" /> Net Booked P&amp;L
          </p>
          <p
            className={`tabular-nums mt-1 text-2xl font-extrabold ${
              tipMetrics.netPnl >= 0 ? "text-[#059669]" : "text-[#E11D48]"
            }`}
          >
            {formatInrSigned(tipMetrics.netPnl)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Across closed &amp; active calls</p>
        </div>

        <button
          type="button"
          onClick={() => setRightTab("SUBSCRIBERS")}
          className="rounded-2xl border border-[#E2ECEF] bg-white p-4 text-left transition hover:border-[#45C4D6]"
        >
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] uppercase">
            <Users className="h-3.5 w-3.5" /> Reachable Targets
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {totalReachableTargets}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {activeClientsCount} clients · {manualSubscribers.filter((s) => s.isActive).length} manual
          </p>
        </button>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Total Dispatched</p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
            {tips.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Avg {tipMetrics.avgLatencyMs}ms broadcast
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setOutcomeFilter(outcomeFilter === "STOP_LOSS_HIT" ? "ALL" : "STOP_LOSS_HIT");
            setRightTab("FEED");
          }}
          className={`rounded-2xl border p-4 text-left transition ${
            outcomeFilter === "STOP_LOSS_HIT"
              ? "border-[#E11D48] bg-[#FFF1F2] ring-2 ring-[#E11D48]/30"
              : "border-[#E2ECEF] bg-white hover:border-[#E11D48]/30"
          }`}
        >
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">SL / Risk Exits</p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#E11D48]">
            {tipMetrics.slCalls.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {tipMetrics.evenCalls.length} breakeven / closed
          </p>
        </button>
      </div>

      {/* 3-COLUMN VISUAL INTELLIGENCE ANALYTICS ROW */}
      {showCharts && (
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <InteractiveDonutChart
            title="Call Outcome Breakdown Pie"
            subtitle="Click any status slice to filter dispatched signals."
            centerValue={tips.length}
            centerLabel="All Calls"
            activeKey={outcomeFilter}
            onSelect={(k) => {
              setOutcomeFilter(outcomeFilter === k ? "ALL" : k);
              setRightTab("FEED");
            }}
            slices={[
              {
                key: "ACTIVE_OPEN",
                label: "Active Open",
                value: tipMetrics.openCalls.length,
                sublabel: "Live tracking",
                color: "#0B5D6B",
              },
              {
                key: "PROFIT_BOOKED",
                label: "Profit Booked",
                value: tipMetrics.profitCalls.length,
                sublabel: `${tipMetrics.winRatePct}% win rate`,
                color: "#059669",
              },
              {
                key: "STOP_LOSS_HIT",
                label: "Stop Loss Hit",
                value: tipMetrics.slCalls.length,
                sublabel: "Risk managed",
                color: "#E11D48",
              },
              {
                key: "BREAKEVEN",
                label: "Breakeven / Exit",
                value: tipMetrics.evenCalls.length,
                sublabel: "Square off",
                color: "#64748b",
              },
            ]}
          />

          <InteractiveDonutChart
            title="Segment Broadcast Mix Pie"
            subtitle="Click a market category slice to filter signals below."
            centerValue={tipMetrics.byCategory.length || MARKET_CATEGORIES.length}
            centerLabel="Categories"
            activeKey={categoryFilter}
            onSelect={(k) => {
              setCategoryFilter(categoryFilter === k ? "ALL" : k);
              setRightTab("FEED");
            }}
            slices={tipMetrics.byCategory.slice(0, 6).map((cat, idx) => ({
              key: cat.category,
              label: cat.label,
              value: cat.count,
              sublabel: formatInrSigned(cat.pnl),
              color: TIPS_PALETTE[idx % TIPS_PALETTE.length],
            }))}
          />

          <ClosingColumnGraph
            title="Segment Call Volume & Net ₹ P&L"
            subtitle="Total signals & P&L performance per market segment (click to filter)."
            bars={tipMetrics.byCategory.slice(0, 5).map((cat, idx) => ({
              key: cat.category,
              label: cat.label.length > 13 ? `${cat.label.slice(0, 11)}…` : cat.label,
              count: cat.count,
              amount: Math.max(0, Math.round(cat.pnl)),
              color: TIPS_PALETTE[idx % TIPS_PALETTE.length],
              filterKey: cat.category,
            }))}
            activeFilter={categoryFilter}
            onSelect={(k) => {
              setCategoryFilter(categoryFilter === k ? "ALL" : k);
              setRightTab("FEED");
            }}
          />
        </div>
      )}

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3 text-sm font-medium text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-sm font-medium text-[#E11D48]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Rationale PDF Template Upload & Archive Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2ECEF] bg-white px-4 py-3 text-xs shadow-xs">
        <div className="flex items-start gap-2.5">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <div>
            <p className="font-extrabold text-[#0F172A]">
              Official Research Rationale PDF Template &amp; Post-Trade Commentary
            </p>
            <p className="text-[11px] text-[#64748B]">
              {rationaleTemplate
                ? `Active template: ${rationaleTemplate.fileName} (uploaded ${new Date(rationaleTemplate.uploadedAt).toLocaleDateString("en-IN")}) · ${rationaleAttachments.length} rationale PDF(s) archived.`
                : "Upload your branded Rationale PDF template (or use default SEBI RA letterhead) — popup opens automatically after every trade."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]">
            <Upload className="h-3.5 w-3.5" />
            {uploadingTemplate ? "Uploading..." : "Upload Rationale PDF Template"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              disabled={uploadingTemplate}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadingTemplate(true);
                setErr(null);
                try {
                  const fd = new FormData();
                  fd.append("file", file);
                  const res = await fetch("/api/admin/tips/rationale", {
                    method: "POST",
                    body: fd,
                  });
                  const j = await res.json();
                  if (!res.ok) setErr(j.error || "Template upload failed");
                  else {
                    setMsg(`Uploaded Rationale PDF template: ${file.name}`);
                    await loadAll();
                  }
                } finally {
                  setUploadingTemplate(false);
                  e.target.value = "";
                }
              }}
            />
          </label>
          {rationaleAttachments[0]?.downloadUrl && (
            <a
              href={rationaleAttachments[0].downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-white px-3 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              Latest: {rationaleAttachments[0].tipCode} PDF
            </a>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* LEFT 5 COLS: Rapid Real-Time Signal Composer */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleDispatchTip}
            className="overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-sm"
          >
            <div className="border-b border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-[#E6F7FA]/70 px-5 py-4 text-[#0F172A]">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <Zap className="h-4 w-4 text-[#0B5D6B]" /> Rapid Tip Signal Broadcaster
                </h2>
                <span className="rounded-full border border-[#E2ECEF] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                  Zero-Delay Fan-out
                </span>
              </div>
            </div>

            <div className="space-y-4 p-4 text-xs sm:p-5">
              {/* Category Selection */}
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  1. Market Segment
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {MARKET_CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleCategoryChange(cat.value)}
                      className={`rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                        marketCategory === cat.value
                          ? "bg-[#0B5D6B] text-white shadow-xs"
                          : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trade Type: INTRADAY / DELIVERY / BTST / STBT */}
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  2. Trade Horizon
                </label>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {TRADE_TYPES.map((tt) => (
                    <button
                      key={tt.value}
                      type="button"
                      onClick={() => {
                        setTradeType(tt.value);
                        if (marketCategory === "STOCK") {
                          syncTipAutoPlans({ tType: tt.value });
                        }
                      }}
                      className={`rounded-xl py-2 text-center text-[11px] font-bold transition ${
                        tradeType === tt.value
                          ? "bg-white text-[#0B5D6B] shadow-xs"
                          : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      {tt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Segment-Adaptive Contract / Script Builder */}
              <div className="space-y-3 rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3">
                {/* 1) STOCK CASH FIELDS */}
                {marketCategory === "STOCK" && (
                  <div className="grid grid-cols-12 gap-2.5">
                    <div className="col-span-4">
                      <label className="text-[11px] font-semibold text-[#475569]">Action</label>
                      <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                        <button
                          type="button"
                          onClick={() => setAction("BUY")}
                          className={`rounded-lg py-1.5 text-[11px] font-bold ${
                            action === "BUY" ? "bg-[#059669] text-white" : "text-[#475569]"
                          }`}
                        >
                          BUY
                        </button>
                        <button
                          type="button"
                          onClick={() => setAction("SELL")}
                          className={`rounded-lg py-1.5 text-[11px] font-bold ${
                            action === "SELL" ? "bg-[#E11D48] text-white" : "text-[#475569]"
                          }`}
                        >
                          SELL
                        </button>
                      </div>
                    </div>
                    <div className="col-span-5">
                      <label className="text-[11px] font-semibold text-[#475569]">
                        Equity Stock Symbol *
                      </label>
                      <input
                        required
                        value={symbol}
                        onChange={(e) => setSymbol(e.target.value)}
                        placeholder="RELIANCE / TCS"
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold uppercase"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="text-[11px] font-semibold text-[#475569]">Exch</label>
                      <select
                        value={exchange}
                        onChange={(e) => setExchange(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2 py-2 font-semibold"
                      >
                        <option value="NSE">NSE</option>
                        <option value="BSE">BSE</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* 2) INDEX F&O FIELDS */}
                {marketCategory === "INDEX_FO" && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#475569]">
                        Index Contract Type
                      </span>
                      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setDerivativeType("OPTIONS");
                            syncTipAutoPlans({ derivType: "OPTIONS" });
                          }}
                          className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                            derivativeType === "OPTIONS"
                              ? "bg-[#0B5D6B] text-white"
                              : "text-[#475569]"
                          }`}
                        >
                          Options (CE/PE)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDerivativeType("FUTURES");
                            syncTipAutoPlans({ derivType: "FUTURES" });
                          }}
                          className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                            derivativeType === "FUTURES"
                              ? "bg-[#0B5D6B] text-white"
                              : "text-[#475569]"
                          }`}
                        >
                          Futures
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY", "SENSEX", "OTHER"].map(
                        (idxName) => (
                          <button
                            key={idxName}
                            type="button"
                            onClick={() => {
                              setIndexUnderlying(idxName);
                              const meta = INDEX_LOT_MAP[idxName];
                              if (meta) {
                                setExchange(meta.exchange);
                                setLotSize(String(meta.lot));
                              }
                              syncTipAutoPlans({ underlying: idxName });
                            }}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              indexUnderlying === idxName
                                ? "bg-[#0B5D6B] text-white"
                                : "border border-[#E2ECEF] bg-white text-[#475569]"
                            }`}
                          >
                            {idxName}
                          </button>
                        )
                      )}
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-4">
                        <label className="text-[11px] font-semibold text-[#475569]">Action</label>
                        <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => setAction("BUY")}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${
                              action === "BUY" ? "bg-[#059669] text-white" : "text-[#475569]"
                            }`}
                          >
                            BUY
                          </button>
                          <button
                            type="button"
                            onClick={() => setAction("SELL")}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${
                              action === "SELL" ? "bg-[#E11D48] text-white" : "text-[#475569]"
                            }`}
                          >
                            SELL
                          </button>
                        </div>
                      </div>

                      {indexUnderlying === "OTHER" && (
                        <div className="col-span-4">
                          <label className="text-[11px] font-semibold text-[#475569]">
                            Index Name *
                          </label>
                          <input
                            required
                            value={symbol}
                            onChange={(e) => setSymbol(e.target.value)}
                            placeholder="BANKEX"
                            className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-semibold uppercase"
                          />
                        </div>
                      )}

                      <div className={indexUnderlying === "OTHER" ? "col-span-4" : "col-span-4"}>
                        <label className="text-[11px] font-semibold text-[#475569]">Expiry</label>
                        <input
                          value={expiryLabel}
                          onChange={(e) => setExpiryLabel(e.target.value)}
                          placeholder="WEEKLY / DEC"
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-semibold uppercase"
                        />
                      </div>

                      {derivativeType === "OPTIONS" && (
                        <>
                          <div className="col-span-4">
                            <label className="text-[11px] font-semibold text-[#475569]">
                              Strike Price *
                            </label>
                            <input
                              required
                              type="number"
                              value={strikePrice}
                              onChange={(e) => setStrikePrice(e.target.value)}
                              placeholder={indexUnderlying === "BANKNIFTY" ? "52000" : "24500"}
                              className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-bold"
                            />
                          </div>
                          <div className="col-span-4">
                            <label className="text-[11px] font-semibold text-[#475569]">
                              Call / Put
                            </label>
                            <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                              {(["CE", "PE"] as const).map((side) => (
                                <button
                                  key={side}
                                  type="button"
                                  onClick={() => setOptionSide(side)}
                                  className={`rounded-lg py-1.5 text-[11px] font-bold ${
                                    optionSide === side
                                      ? "bg-[#0B5D6B] text-white"
                                      : "text-[#475569]"
                                  }`}
                                >
                                  {side}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}

                      <div className="col-span-4">
                        <label className="text-[11px] font-semibold text-[#475569]">Exch</label>
                        <select
                          value={exchange}
                          onChange={(e) => setExchange(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2 py-2 font-semibold"
                        >
                          <option value="NFO">NFO (NSE F&amp;O)</option>
                          <option value="BFO">BFO (BSE F&amp;O)</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {/* 3) STOCK F&O FIELDS */}
                {marketCategory === "STOCK_FO" && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#475569]">
                        Stock F&amp;O Contract Type
                      </span>
                      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setDerivativeType("FUTURES");
                            syncTipAutoPlans({ derivType: "FUTURES" });
                          }}
                          className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                            derivativeType === "FUTURES"
                              ? "bg-[#0B5D6B] text-white"
                              : "text-[#475569]"
                          }`}
                        >
                          Stock Futures
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDerivativeType("OPTIONS");
                            syncTipAutoPlans({ derivType: "OPTIONS" });
                          }}
                          className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                            derivativeType === "OPTIONS"
                              ? "bg-[#0B5D6B] text-white"
                              : "text-[#475569]"
                          }`}
                        >
                          Stock Options
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-4">
                        <label className="text-[11px] font-semibold text-[#475569]">Action</label>
                        <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => setAction("BUY")}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${
                              action === "BUY" ? "bg-[#059669] text-white" : "text-[#475569]"
                            }`}
                          >
                            BUY
                          </button>
                          <button
                            type="button"
                            onClick={() => setAction("SELL")}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${
                              action === "SELL" ? "bg-[#E11D48] text-white" : "text-[#475569]"
                            }`}
                          >
                            SELL
                          </button>
                        </div>
                      </div>
                      <div className="col-span-5">
                        <label className="text-[11px] font-semibold text-[#475569]">
                          F&amp;O Stock Name *
                        </label>
                        <input
                          required
                          value={symbol}
                          onChange={(e) => setSymbol(e.target.value)}
                          placeholder="SBIN / RELIANCE"
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-semibold uppercase"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="text-[11px] font-semibold text-[#475569]">Expiry</label>
                        <input
                          value={expiryLabel}
                          onChange={(e) => setExpiryLabel(e.target.value)}
                          placeholder="DEC"
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2 py-2 font-semibold uppercase"
                        />
                      </div>

                      {derivativeType === "OPTIONS" && (
                        <>
                          <div className="col-span-6">
                            <label className="text-[11px] font-semibold text-[#475569]">
                              Strike Price *
                            </label>
                            <input
                              required
                              type="number"
                              value={strikePrice}
                              onChange={(e) => setStrikePrice(e.target.value)}
                              placeholder="820"
                              className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-bold"
                            />
                          </div>
                          <div className="col-span-6">
                            <label className="text-[11px] font-semibold text-[#475569]">
                              Option Type
                            </label>
                            <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                              {(["CE", "PE"] as const).map((side) => (
                                <button
                                  key={side}
                                  type="button"
                                  onClick={() => setOptionSide(side)}
                                  className={`rounded-lg py-1.5 text-[11px] font-bold ${
                                    optionSide === side
                                      ? "bg-[#0B5D6B] text-white"
                                      : "text-[#475569]"
                                  }`}
                                >
                                  {side}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}

                {/* 4) COMMODITY (MCX) FIELDS */}
                {marketCategory === "COMMODITY" && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#475569]">
                        MCX Contract Type
                      </span>
                      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                        <button
                          type="button"
                          onClick={() => setDerivativeType("FUTURES")}
                          className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                            derivativeType === "FUTURES"
                              ? "bg-[#0B5D6B] text-white"
                              : "text-[#475569]"
                          }`}
                        >
                          MCX Futures
                        </button>
                        <button
                          type="button"
                          onClick={() => setDerivativeType("OPTIONS")}
                          className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                            derivativeType === "OPTIONS"
                              ? "bg-[#0B5D6B] text-white"
                              : "text-[#475569]"
                          }`}
                        >
                          MCX Options
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "CRUDEOIL",
                        "GOLD",
                        "GOLDM",
                        "SILVER",
                        "NATURALGAS",
                        "COPPER",
                        "ZINC",
                        "OTHER",
                      ].map((comm) => (
                        <button
                          key={comm}
                          type="button"
                          onClick={() => {
                            setCommodityUnderlying(comm);
                            const meta = COMMODITY_LOT_MAP[comm];
                            if (meta) setLotSize(String(meta.lot));
                            syncTipAutoPlans({ underlying: comm });
                          }}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            commodityUnderlying === comm
                              ? "bg-[#0B5D6B] text-white"
                              : "border border-[#E2ECEF] bg-white text-[#475569]"
                          }`}
                        >
                          {comm}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-4">
                        <label className="text-[11px] font-semibold text-[#475569]">Action</label>
                        <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => setAction("BUY")}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${
                              action === "BUY" ? "bg-[#059669] text-white" : "text-[#475569]"
                            }`}
                          >
                            BUY
                          </button>
                          <button
                            type="button"
                            onClick={() => setAction("SELL")}
                            className={`rounded-lg py-1.5 text-[11px] font-bold ${
                              action === "SELL" ? "bg-[#E11D48] text-white" : "text-[#475569]"
                            }`}
                          >
                            SELL
                          </button>
                        </div>
                      </div>

                      {commodityUnderlying === "OTHER" && (
                        <div className="col-span-4">
                          <label className="text-[11px] font-semibold text-[#475569]">
                            Commodity *
                          </label>
                          <input
                            required
                            value={symbol}
                            onChange={(e) => {
                              setSymbol(e.target.value);
                              syncTipAutoPlans({ underlying: e.target.value });
                            }}
                            placeholder="ALUMINIUM"
                            className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-semibold uppercase"
                          />
                        </div>
                      )}

                      <div className="col-span-4">
                        <label className="text-[11px] font-semibold text-[#475569]">
                          Contract Month
                        </label>
                        <input
                          value={expiryLabel}
                          onChange={(e) => setExpiryLabel(e.target.value)}
                          placeholder="DEC / JAN"
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-semibold uppercase"
                        />
                      </div>

                      <div className="col-span-4">
                        <label className="text-[11px] font-semibold text-[#475569]">Exch</label>
                        <input
                          readOnly
                          value="MCX"
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-2 font-bold text-[#475569]"
                        />
                      </div>

                      {derivativeType === "OPTIONS" && (
                        <>
                          <div className="col-span-6">
                            <label className="text-[11px] font-semibold text-[#475569]">
                              Strike Price *
                            </label>
                            <input
                              required
                              type="number"
                              value={strikePrice}
                              onChange={(e) => setStrikePrice(e.target.value)}
                              placeholder="5800"
                              className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-bold"
                            />
                          </div>
                          <div className="col-span-6">
                            <label className="text-[11px] font-semibold text-[#475569]">
                              Option Type
                            </label>
                            <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-[#E2ECEF] bg-white p-1">
                              {(["CE", "PE"] as const).map((side) => (
                                <button
                                  key={side}
                                  type="button"
                                  onClick={() => setOptionSide(side)}
                                  className={`rounded-lg py-1.5 text-[11px] font-bold ${
                                    optionSide === side
                                      ? "bg-[#0B5D6B] text-white"
                                      : "text-[#475569]"
                                  }`}
                                >
                                  {side}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}

                {resolvedSymbol && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-[11px] ring-1 ring-[#E2ECEF]">
                    <span className="text-[#64748B]">Generated Contract:</span>
                    <span className="font-mono font-bold text-[#0B5D6B]">
                      {action} {resolvedSymbol} ({exchange})
                    </span>
                  </div>
                )}
              </div>

              {/* Price Levels (Segment-Aware Placeholders & Labels) */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#475569]">
                    {fieldHints.entryLabel}
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(e.target.value)}
                    placeholder={fieldHints.entryPh}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#E11D48]">Stop Loss (₹) *</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    placeholder={fieldHints.slPh}
                    className="mt-1 w-full rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2]/40 px-3 py-2 font-bold text-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#059669]">
                    Target 1 (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={target1}
                    onChange={(e) => setTarget1(e.target.value)}
                    placeholder={fieldHints.t1Ph}
                    className="mt-1 w-full rounded-xl border border-[#059669]/30 bg-[#ECFDF5]/40 px-3 py-2 font-bold text-[#059669]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#059669]">
                    Target 2 (Optional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={target2}
                    onChange={(e) => setTarget2(e.target.value)}
                    placeholder={fieldHints.t2Ph}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-[#475569]">
                    Entry Range Text
                  </label>
                  <input
                    value={entryRangeText}
                    onChange={(e) => setEntryRangeText(e.target.value)}
                    placeholder={fieldHints.rangePh}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
              </div>

              {/* Dedicated Lot & Quantity Selector (Segment-Specific) */}
              {marketCategory === "STOCK" ? (
                <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-[#475569]">
                      Shares / Quantity (Cash)
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {[25, 50, 100, 250, 500].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQuantityOrLot(String(q))}
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            Number(quantityOrLot) === q
                              ? "bg-[#0B5D6B] text-white"
                              : "border border-[#E2ECEF] bg-white text-[#475569]"
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={quantityOrLot}
                    onChange={(e) => setQuantityOrLot(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-bold text-[#0F172A]"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-[#475569]">
                      Lots &amp; Contract Quantity
                    </label>
                    <span className="tabular-nums rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-extrabold text-[#084853] ring-1 ring-[#0B5D6B]/20">
                      {lotsCount || 1} Lot{Number(lotsCount) > 1 ? "s" : ""} × {lotSize || 1} ={" "}
                      {effectiveTotalQty.toLocaleString("en-IN")} Qty
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-12 gap-2">
                    <div className="col-span-5">
                      <label className="text-[10px] font-semibold text-[#64748B]">
                        Select Lots
                      </label>
                      <div className="mt-1 flex gap-1">
                        <select
                          value={[1, 2, 3, 4, 5, 10].includes(Number(lotsCount)) ? lotsCount : "custom"}
                          onChange={(e) => {
                            if (e.target.value !== "custom") setLotsCount(e.target.value);
                          }}
                          className="w-full rounded-xl border border-[#E2ECEF] bg-white px-2 py-2 text-xs font-bold"
                        >
                          {[1, 2, 3, 4, 5, 10].map((n) => (
                            <option key={n} value={String(n)}>
                              {n} Lot{n > 1 ? "s" : ""}
                            </option>
                          ))}
                          {![1, 2, 3, 4, 5, 10].includes(Number(lotsCount)) && (
                            <option value="custom">{lotsCount} Lots</option>
                          )}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={lotsCount}
                          onChange={(e) => setLotsCount(e.target.value)}
                          title="Custom Lots"
                          className="w-14 rounded-xl border border-[#E2ECEF] bg-white px-2 py-2 text-center font-bold"
                        />
                      </div>
                    </div>
                    <div className="col-span-4">
                      <label className="text-[10px] font-semibold text-[#64748B]">
                        1 Lot Size (Editable)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={lotSize}
                        onChange={(e) => setLotSize(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 font-bold text-[#0F172A]"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] font-semibold text-[#64748B]">
                        Total Qty
                      </label>
                      <input
                        readOnly
                        value={effectiveTotalQty}
                        className="tabular-nums mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-2 text-center font-extrabold text-[#0B5D6B]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-semibold text-[#475569]">
                  Analyst Note / Rationale (Optional)
                </label>
                <input
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                  placeholder={fieldHints.rationalePh}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>

              {/* Technical Chart Upload (Optional — Shown on Live Dispatched Signals & Client Tips Desk) */}
              <div className="rounded-xl border border-dashed border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#475569]">
                    <ImageIcon className="h-3.5 w-3.5 text-[#0B5D6B]" />
                    Upload Technical Chart (Optional · PNG/JPG/WebP)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={chartFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(e) => void handleChartUpload(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingChart}
                      onClick={() => chartFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95 disabled:opacity-50"
                    >
                      {uploadingChart ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      {uploadingChart ? "Uploading..." : "Upload Chart"}
                    </button>
                    {chartImageUrl && (
                      <button
                        type="button"
                        onClick={() => setChartImageUrl("")}
                        className="rounded-lg border border-[#E11D48]/30 bg-white px-2 py-1 text-[11px] font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                {chartImageUrl && (
                  <div className="mt-2.5 overflow-hidden rounded-lg border border-[#E2ECEF] bg-white p-2 text-center">
                    <Image
                      src={chartImageUrl}
                      alt="Tip Chart Preview"
                      width={600}
                      height={320}
                      unoptimized
                      className="mx-auto max-h-40 w-auto rounded object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Target Plan Subscribers + Auto-Selected Recipient List */}
              <div className="space-y-3 rounded-xl border border-[#E2ECEF]/80 bg-[#E6F7FA]/30 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-bold tracking-wider text-[#475569] uppercase">
                    3. Target Plan &amp; Auto-Selected Customers
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {matchedAudienceSummary.matchedClients} Clients ·{" "}
                      {matchedAudienceSummary.matchedManual} Custom Selected
                    </span>
                    <button
                      type="button"
                      onClick={() => syncTipAutoPlans()}
                      className="text-[11px] font-bold text-[#0B5D6B] hover:underline"
                    >
                      Auto-Match {categoryLabel(marketCategory)}
                    </button>
                    {targetPackageIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => syncTargetsAndRecipients([])}
                        className="text-[11px] font-semibold text-[#0B5D6B] hover:underline"
                      >
                        All Active Plans
                      </button>
                    )}
                  </div>
                </div>

                {/* Plan Chips with Live Active Subscriber Counts */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => syncTargetsAndRecipients([])}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      targetPackageIds.length === 0
                        ? "bg-[#0B5D6B] text-white"
                        : "border border-[#E2ECEF] bg-white text-[#475569]"
                    }`}
                  >
                    All Active Plans ({autoClients.length})
                  </button>
                  {packages.map((p) => {
                    const selected = targetPackageIds.includes(p.id);
                    const subCount = packageSubscriberCounts.get(p.id) || 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePackageTarget(p.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          selected
                            ? "bg-[#0B5D6B] text-white shadow-xs"
                            : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                        }`}
                      >
                        {p.name}{" "}
                        <span
                          className={`ml-0.5 text-[10px] ${
                            selected ? "text-[#E6F7FA]" : "text-[#64748B]"
                          }`}
                        >
                          ({subCount})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Auto-Selected Customer & Subscriber Checklist */}
                <div className="rounded-xl border border-[#E2ECEF] bg-white p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-2">
                    <span className="text-[11px] font-bold text-[#0F172A]">
                      Auto-Selected Recipients ({matchedAudienceSummary.totalMatched})
                    </span>
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => syncTargetsAndRecipients(targetPackageIds)}
                        className="text-[#0B5D6B] hover:underline"
                      >
                        Re-Sync Auto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClientIds(autoClients.map((c) => c.id));
                          setSelectedSubscriberIds(
                            manualSubscribers.filter((m) => m.isActive).map((m) => m.id)
                          );
                        }}
                        className="text-[#0B5D6B] hover:underline"
                      >
                        Select All ({autoClients.length + manualSubscribers.filter((m) => m.isActive).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClientIds([]);
                          setSelectedSubscriberIds([]);
                        }}
                        className="text-[#0B5D6B] hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="relative mt-2">
                    <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                    <input
                      type="text"
                      value={recipientSearch}
                      onChange={(e) => setRecipientSearch(e.target.value)}
                      placeholder="Search any customer, mobile, or plan to verify or include..."
                      className="w-full rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-2.5 pl-8 text-[11px] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                    {filteredAudienceRows.length === 0 ? (
                      <p className="py-4 text-center text-[11px] text-[#64748B]">
                        {audienceRows.length === 0
                          ? "No active subscribed customers found yet."
                          : "No subscribers match the selected plans yet. Select another plan pill or search above."}
                      </p>
                    ) : (
                      filteredAudienceRows.map((row) => (
                        <button
                          key={`${row.kind}:${row.id}`}
                          type="button"
                          onClick={() =>
                            row.kind === "CLIENT"
                              ? toggleClientSelection(row.id)
                              : toggleSubscriberSelection(row.id)
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${
                            row.isSelected
                              ? "border-[#45C4D6] bg-[#E6F7FA]/70"
                              : "border-[#E2ECEF] bg-[#F4FAFB] opacity-75 hover:opacity-100"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                row.isSelected
                                  ? "border-[#0B5D6B] bg-[#0B5D6B] text-white"
                                  : "border-[#E2ECEF] bg-white text-transparent"
                              }`}
                            >
                              <Check className="h-3 w-3" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold text-[#0F172A]">
                                {row.fullName}{" "}
                                <span className="font-normal text-[#64748B]">
                                  ({row.subtitle})
                                </span>
                              </p>
                              <p className="truncate text-[10px] text-[#64748B]">
                                {row.mobile || "Channel only"}
                                {row.telegramChatId ? ` · TG: ${row.telegramChatId}` : ""}
                              </p>
                            </div>
                          </div>
                          <span className="max-w-[145px] shrink-0 truncate rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/15">
                            {row.planLabels.join(", ")}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Delivery Channels (Single or Multiple) */}
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  4. Instant Channels (1 or Multiple)
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {TIP_CHANNELS.map((ch) => {
                    const active = channels.includes(ch.value);
                    return (
                      <button
                        key={ch.value}
                        type="button"
                        onClick={() => toggleChannel(ch.value)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                          active
                            ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#084853]"
                            : "border-[#E2ECEF] bg-white text-[#64748B]"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active ? "bg-[#0B5D6B]" : "bg-[#E2ECEF]"
                          }`}
                        />
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Alert Preview */}
              <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3 text-[11px] text-[#0F172A]">
                <p className="mb-1 text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                  Live Message Preview
                </p>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                  {liveMessagePreview}
                </pre>
              </div>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending
                  ? "Dispatching Parallel Real-Time..."
                  : `Broadcast Tip to ${matchedAudienceSummary.totalMatched} Selected Recipient${
                      matchedAudienceSummary.totalMatched === 1 ? "" : "s"
                    } (Real-Time)`}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT 7 COLS: Live Dispatched Calls OR Subscribers Roster */}
        <div className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRightTab("FEED")}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  rightTab === "FEED"
                    ? "bg-[#0B5D6B] text-white shadow-xs"
                    : "border border-[#E2ECEF] bg-white text-[#475569]"
                }`}
              >
                Live Dispatched Signals ({filteredTips.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab("SUBSCRIBERS")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  rightTab === "SUBSCRIBERS"
                    ? "bg-[#0B5D6B] text-white shadow-xs"
                    : "border border-[#E2ECEF] bg-white text-[#475569]"
                }`}
              >
                <Users className="h-3.5 w-3.5" /> Subscribers ({autoClients.length + manualSubscribers.length})
              </button>
            </div>
            {(outcomeFilter !== "ALL" || categoryFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setOutcomeFilter("ALL");
                  setCategoryFilter("ALL");
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#E6F7FA] px-3 py-1.5 text-xs font-semibold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                <RotateCcw className="h-3 w-3" /> Reset Chart Filters
              </button>
            )}
          </div>

          {rightTab === "FEED" ? (
            <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {loading ? (
                <div className="h-40 animate-pulse rounded-2xl bg-[#E2ECEF]/70 md:col-span-2" />
              ) : filteredTips.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E2ECEF] bg-white p-10 text-center text-xs text-[#64748B] md:col-span-2">
                  {tips.length === 0
                    ? "No market tips dispatched yet. Use the Rapid Broadcaster on the left to send your first real-time signal."
                    : "No signals match the active chart filter. Click Reset Chart Filters above."}
                </div>
              ) : (
                filteredTips.map((tip) => {
                  const usedChannels: string[] = (() => {
                    try {
                      return JSON.parse(tip.channelsJson);
                    } catch {
                      return [];
                    }
                  })();
                  const isClosed =
                    tip.outcomeStatus !== "ACTIVE_OPEN" &&
                    tip.outcomeStatus !== "PARTIAL_PROFIT" &&
                    tip.outcomeStatus !== "PARTIAL_LOSS";
                  return (
                    <div
                      key={tip.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white ${
                                  tip.action === "SELL" ? "bg-[#E11D48]" : "bg-[#059669]"
                                }`}
                              >
                                {tip.action}
                              </span>
                              <h3 className="text-sm font-bold text-[#0F172A] truncate">
                                {tip.symbol}
                              </h3>
                              <span className="rounded bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                                {categoryLabel(tip.marketCategory)} · {tradeTypeLabel(tip.tradeType)}
                              </span>
                            </div>
                            <p className="mt-1 truncate font-mono text-[11px] text-[#64748B]">
                              {tip.tipCode} · {tip.packageName} ·{" "}
                              {new Date(tip.dispatchedAt).toLocaleString("en-IN")}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853] ring-1 ring-[#0B5D6B]/20">
                              <Clock className="h-3 w-3" /> {tip.dispatchDurationMs}ms
                            </span>
                            <StatusBadge status={tip.outcomeStatus} />
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-4 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-xs">
                          <div>
                            <span className="text-[10px] text-[#64748B]">Entry</span>
                            <p className="tabular-nums font-bold text-[#0F172A]">
                              ₹{tip.entryPrice}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#E11D48]">Stop Loss</span>
                            <p className="tabular-nums font-bold text-[#E11D48]">₹{tip.stopLoss}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#059669]">Target 1</span>
                            <p className="tabular-nums font-bold text-[#059669]">
                              ₹{tip.target1}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#64748B]">Booked P&amp;L</span>
                            <p
                              className={`tabular-nums font-bold ${
                                !isClosed && tip.profitLossAmount === 0
                                  ? "text-[#64748B]"
                                  : tip.profitLossAmount >= 0
                                    ? "text-[#059669]"
                                    : "text-[#E11D48]"
                              }`}
                            >
                              {isClosed || tip.profitLossAmount !== 0
                                ? formatInrSigned(tip.profitLossAmount)
                                : "Open"}
                            </p>
                          </div>
                        </div>

                        {tip.chartImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxChart({
                                title: `${tip.tipCode} · ${tip.action} ${tip.symbol}`,
                                url: tip.chartImageUrl!,
                              })
                            }
                            className="mt-2.5 flex w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-1.5 transition hover:border-[#084853]"
                            title="Click to enlarge technical chart"
                          >
                            <Image
                              src={tip.chartImageUrl}
                              alt={`${tip.symbol} technical chart`}
                              width={520}
                              height={260}
                              unoptimized
                              className="max-h-36 w-auto rounded object-contain"
                            />
                          </button>
                        )}

                        {tip.followUps && tip.followUps.length > 0 && (
                          <div className="mt-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[11px]">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                              Latest Follow-Up Log ({tip.followUps.length})
                            </p>
                            <p className="mt-0.5 line-clamp-2 font-semibold text-[#0F172A]">
                              <span className="text-[#0B5D6B]">
                                [{tip.followUps[0].eventType.replace(/_/g, " ")}]
                              </span>{" "}
                              {tip.followUps[0].headline}
                              {tip.followUps[0].updatedStopLoss
                                ? ` · SL ₹${tip.followUps[0].updatedStopLoss}`
                                : ""}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5 text-[#64748B]">
                          <span>{usedChannels.join(", ")}</span>
                          <span>·</span>
                          <span>
                            {tip.deliveredCount}/{tip.totalRecipients}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openManageModal(tip)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-2.5 py-1.5 font-extrabold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                          >
                            <TrendingUp className="h-3.5 w-3.5" />
                            Manage ({tip.followUps?.length || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRationaleCommentInput(tip.rationale || "");
                              setRationalePopupTip({
                                id: tip.id,
                                tipCode: tip.tipCode,
                                symbol: tip.symbol,
                                action: tip.action,
                                exchange: tip.exchange,
                                marketCategory: tip.marketCategory,
                                tradeType: tip.tradeType,
                                entryPrice: tip.entryPrice,
                                stopLoss: tip.stopLoss,
                                target1: tip.target1,
                                rationale: tip.rationale,
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#084853] hover:bg-[#E6F7FA]"
                          >
                            <FileText className="h-3.5 w-3.5" /> Rationale
                          </button>
                          <button
                            type="button"
                            onClick={() => openCloseModal(tip)}
                            className="rounded-xl bg-[#0B5D6B] px-2.5 py-1.5 font-semibold text-white hover:opacity-95"
                          >
                            {isClosed ? "Edit P&L" : "Quick Close"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Manual Add Subscriber Form */}
              <form
                onSubmit={handleAddSubscriber}
                className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs"
              >
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <UserPlus className="h-4 w-4 text-[#0B5D6B]" />
                  Add Subscriber / Telegram Channel Manually
                </h3>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Active Clients are added automatically below. Add extra WhatsApp/SMS numbers or Telegram Bot Chat/Channel IDs here.
                </p>
                <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <input
                    required
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="Subscriber or Channel Name *"
                    className="rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                  <select
                    value={subPackageId}
                    onChange={(e) => setSubPackageId(e.target.value)}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                  >
                    <option value="">All Advisory Plans</option>
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    value={subMobile}
                    onChange={(e) => setSubMobile(e.target.value)}
                    placeholder="SMS Mobile (10 digits)"
                    className="rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                  <input
                    value={subWhatsapp}
                    onChange={(e) => setSubWhatsapp(e.target.value)}
                    placeholder="WhatsApp Number (blank = same)"
                    className="rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                  <input
                    value={subTelegram}
                    onChange={(e) => setSubTelegram(e.target.value)}
                    placeholder="Telegram Chat ID / @channel (e.g. -100...)"
                    className="rounded-xl border border-[#E2ECEF] px-3 py-2 sm:col-span-2"
                  />
                </div>
                <button
                  type="submit"
                  disabled={subBusy}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                >
                  <Plus className="h-3.5 w-3.5" /> Add to Real-Time Feed
                </button>
              </form>

              {/* Auto-Enrolled Active Clients (Filterable by Plan & Multi-Plan Aware) */}
              <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#0F172A]">
                      Auto-Enrolled Active Clients ({autoClients.length})
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Filter by any plan (e.g. MCX Gold) to inspect subscribers or target them in Composer.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                    AUTO SYNCED ON ACTIVATION
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[180px] flex-1">
                    <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                    <input
                      type="text"
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="Search subscriber name, mobile, ID..."
                      className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <select
                    value={subPlanFilter}
                    onChange={(e) => setSubPlanFilter(e.target.value)}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569]"
                  >
                    <option value="ALL">All Advisory Plans ({autoClients.length})</option>
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({packageSubscriberCounts.get(p.id) || 0})
                      </option>
                    ))}
                  </select>
                  {subPlanFilter !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => syncTargetsAndRecipients([subPlanFilter])}
                      className="rounded-xl bg-[#0B5D6B] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#084853]"
                    >
                      Select Plan in Tip Composer →
                    </button>
                  )}
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  {(() => {
                    const pkgNameMap = new Map(packages.map((p) => [p.id, p.name]));
                    const q = subSearch.trim().toLowerCase();
                    const visibleClients = autoClients.filter((c) => {
                      const heldIds = new Set<string>();
                      for (const s of c.subscriptions) {
                        for (const pid of getSubscriptionPackageIds(s)) heldIds.add(pid);
                      }
                      if (subPlanFilter !== "ALL" && !heldIds.has(subPlanFilter)) return false;
                      if (!q) return true;
                      return (
                        c.fullName.toLowerCase().includes(q) ||
                        c.mobile.includes(q) ||
                        c.registrationId.toLowerCase().includes(q) ||
                        c.subscriptions.some((s) => s.packageName.toLowerCase().includes(q))
                      );
                    });

                    if (visibleClients.length === 0) {
                      return (
                        <p className="py-4 text-center text-[#64748B]">
                          No active clients match this plan filter yet.
                        </p>
                      );
                    }

                    return visibleClients.map((c) => {
                      const heldIds = Array.from(
                        new Set(c.subscriptions.flatMap((s) => getSubscriptionPackageIds(s)))
                      );
                      const planNames =
                        heldIds
                          .map((pid) => pkgNameMap.get(pid))
                          .filter((x): x is string => Boolean(x)) || [];
                      return (
                        <div
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2"
                        >
                          <div>
                            <Link
                              href={`/admin/clients/${c.id}`}
                              className="font-semibold text-[#0F172A] hover:underline"
                            >
                              {c.fullName}
                            </Link>
                            <p className="text-[11px] text-[#64748B]">
                              {c.registrationId} · {c.mobile} · Plans:{" "}
                              <strong className="text-[#475569]">
                                {planNames.length > 0
                                  ? planNames.join(", ")
                                  : c.subscriptions[0]?.packageName || "—"}
                              </strong>
                            </p>
                          </div>
                          <span className="rounded-md bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                            {c.subscriptions[0]?.deliveryChannel || "ALL (Telegram, WhatsApp, SMS & Email)"}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Admin-Added Custom Subscribers */}
              <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
                <h3 className="text-xs font-bold text-[#0F172A]">
                  Admin-Added Recipients &amp; Channels ({manualSubscribers.length})
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {manualSubscribers.length === 0 ? (
                    <p className="text-[#64748B]">No custom subscribers added yet.</p>
                  ) : (
                    manualSubscribers.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2"
                      >
                        <div>
                          <p className="font-semibold text-[#0F172A]">{sub.fullName}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {sub.mobile ? `SMS/WA: ${sub.mobile}` : ""}
                            {sub.telegramChatId ? ` · TG: ${sub.telegramChatId}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleManualSubActive(sub)}
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                              sub.isActive
                                ? "bg-[#E6F7FA] text-[#084853]"
                                : "bg-[#E2ECEF] text-[#475569]"
                            }`}
                          >
                            {sub.isActive ? "ACTIVE" : "PAUSED"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeManualSub(sub.id)}
                            className="rounded-lg p-1 text-[#E11D48] hover:bg-[#FFF1F2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Tip Follow-Up, Target Hit & Partial Profit/Loss Booking Workspace Modal */}
      {manageTip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-3 backdrop-blur-[2px] sm:p-5">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-[#E2ECEF]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-[#E6F7FA]/70 px-5 py-4 text-[#0F172A]">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                  Manage Tip Follow-Up &amp; Partial Profit/Loss — {manageTip.symbol}
                </h2>
                <p className="text-[11px] text-[#475569]">
                  {manageTip.tipCode} · {manageTip.action} @ ₹{manageTip.entryPrice} · Current SL: ₹
                  {manageTip.stopLoss} · T1: ₹{manageTip.target1}
                  {manageTip.target2 ? ` / T2: ₹${manageTip.target2}` : ""} · Running Booked P&amp;L:{" "}
                  <strong className={manageTip.profitLossAmount >= 0 ? "text-[#059669]" : "text-[#E11D48]"}>{formatInrSigned(manageTip.profitLossAmount)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageTip(null)}
                className="rounded-lg border border-[#E2ECEF] bg-white p-1.5 text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-5 p-5 lg:grid-cols-12">
              {/* Left Form: 1-Click Presets + Custom Follow-Up / Partial Book */}
              <form onSubmit={handleSaveFollowUp} className="space-y-3.5 text-xs lg:col-span-7">
                <div>
                  <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
                    1-Click Follow-Up &amp; Profit Booking Presets
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TIP_FOLLOW_UP_EVENT_TYPES.map((ev) => (
                      <button
                        key={ev.value}
                        type="button"
                        onClick={() => applyFollowUpPreset(manageTip, ev.value)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                          fuEventType === ev.value
                            ? "border-[#0B5D6B] bg-[#0B5D6B] text-white"
                            : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#E6F7FA]"
                        }`}
                      >
                        {ev.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-bold text-[#475569]">Event Type</label>
                    <select
                      value={fuEventType}
                      onChange={(e) => applyFollowUpPreset(manageTip, e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                    >
                      {TIP_FOLLOW_UP_EVENT_TYPES.map((ev) => (
                        <option key={ev.value} value={ev.value}>
                          {ev.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Headline Tag *</label>
                    <input
                      type="text"
                      required
                      value={fuHeadline}
                      onChange={(e) => setFuHeadline(e.target.value)}
                      placeholder="e.g. Target 1 Hit — Book 50% Profit"
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="font-bold text-[#475569]">Price (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={fuCurrentPrice}
                      onChange={(e) => {
                        const px = e.target.value;
                        setFuCurrentPrice(px);
                        const pct = Number(fuPartialPct) || 0;
                        if (Number(px) > 0 && pct > 0) {
                          const qtySlice = Math.max(
                            1,
                            Math.round(((manageTip.quantityOrLot || 1) * pct) / 100)
                          );
                          const calc = computeTipPnlAmount({
                            action: manageTip.action,
                            entryPrice: manageTip.entryPrice,
                            exitPrice: Number(px),
                            quantityOrLot: qtySlice,
                          });
                          setFuStepPnl(String(calc));
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Book % Qty</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={fuPartialPct}
                      onChange={(e) => {
                        const pct = e.target.value;
                        setFuPartialPct(pct);
                        const pxNum = Number(fuCurrentPrice) || 0;
                        const pctNum = Number(pct) || 0;
                        if (pxNum > 0 && pctNum > 0) {
                          const qtySlice = Math.max(
                            1,
                            Math.round(((manageTip.quantityOrLot || 1) * pctNum) / 100)
                          );
                          const calc = computeTipPnlAmount({
                            action: manageTip.action,
                            entryPrice: manageTip.entryPrice,
                            exitPrice: pxNum,
                            quantityOrLot: qtySlice,
                          });
                          setFuStepPnl(String(calc));
                        } else {
                          setFuStepPnl("0");
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Step P&amp;L (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={fuStepPnl}
                      onChange={(e) => setFuStepPnl(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-2 font-extrabold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">New Trail SL (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={fuUpdatedSl}
                      onChange={(e) => setFuUpdatedSl(e.target.value)}
                      placeholder="Optional"
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-[#475569]">
                    Follow-Up Instructions / Message (Shown to Clients) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={fuMessage}
                    onChange={(e) => setFuMessage(e.target.value)}
                    placeholder="Write clear instructions for subscribers (e.g. Book 50% at 265 and trail SL to cost 240)"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                  <label className="flex cursor-pointer items-center gap-2 font-bold text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={fuCloseCall}
                      onChange={(e) => setFuCloseCall(e.target.checked)}
                      className="h-4 w-4 accent-[#0B5D6B]"
                    />
                    Close this Call completely (Uncheck to keep call Open for further follow-ups)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#475569]">
                    <input
                      type="checkbox"
                      checked={fuBroadcastChannels}
                      onChange={(e) => setFuBroadcastChannels(e.target.checked)}
                      className="h-4 w-4 accent-[#0B5D6B]"
                    />
                    Broadcast this Follow-Up / Booking Alert via Telegram, WhatsApp &amp; SMS
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#475569]">
                    <input
                      type="checkbox"
                      checked={fuNotifyPortal}
                      onChange={(e) => setFuNotifyPortal(e.target.checked)}
                      className="h-4 w-4 accent-[#0B5D6B]"
                    />
                    Sync to Client Portal Tips Timeline &amp; Send Real-Time Push Alert
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setManageTip(null)}
                    className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-bold text-[#475569]"
                  >
                    Close Window
                  </button>
                  <button
                    type="submit"
                    disabled={fuBusy}
                    className="rounded-xl bg-[#0B5D6B] px-5 py-2 font-bold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    {fuBusy ? "Saving Log & Syncing..." : "Publish Follow-Up & Sync Clients"}
                  </button>
                </div>
              </form>

              {/* Right Column: Live Timestamped Follow-Up Log Timeline */}
              <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 lg:col-span-5">
                <div className="mb-3 flex items-center justify-between border-b border-[#E2ECEF] pb-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#475569]">
                    Complete Follow-Up History ({manageTip.followUps?.length || 0})
                  </h3>
                  <StatusBadge status={manageTip.outcomeStatus} />
                </div>

                <div className="max-h-[410px] space-y-2.5 overflow-y-auto pr-1">
                  {!manageTip.followUps || manageTip.followUps.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#E2ECEF] bg-white p-5 text-center text-xs text-[#64748B]">
                      No follow-up events logged yet. Post the first live update on the left.
                    </p>
                  ) : (
                    manageTip.followUps.map((f) => (
                      <div
                        key={f.id}
                        className="rounded-xl border border-[#E2ECEF] bg-white p-3 text-xs shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <StatusBadge status={f.eventType} />
                          <span className="text-[10px] font-semibold text-[#64748B]">
                            {new Date(f.createdAt).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <p className="mt-1.5 font-extrabold text-[#0F172A]">{f.headline}</p>
                        <p className="mt-0.5 leading-relaxed text-[#475569]">{f.message}</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold text-[#475569]">
                          {f.currentPrice ? (
                            <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5">
                              Price ₹{f.currentPrice}
                            </span>
                          ) : null}
                          {f.updatedStopLoss ? (
                            <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 text-[#E11D48]">
                              New SL ₹{f.updatedStopLoss}
                            </span>
                          ) : null}
                          {f.partialBookPct ? (
                            <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 text-[#E11D48]">
                              Booked {f.partialBookPct}%
                            </span>
                          ) : null}
                          {f.bookedPnlAmount !== 0 ? (
                            <span
                              className={`rounded px-1.5 py-0.5 ${
                                f.bookedPnlAmount >= 0
                                  ? "bg-[#E6F7FA] text-[#0B5D6B]"
                                  : "bg-[#E6F7FA] text-[#0B5D6B]"
                              }`}
                            >
                              Step: {formatInrSigned(f.bookedPnlAmount)}
                            </span>
                          ) : null}
                          <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5">
                            Total P&amp;L: {formatInrSigned(f.cumulativePnl)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Close / Book Profit (Amount-Only ₹) Modal */}
      {closingTip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-[#E2ECEF]">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] bg-[#0B5D6B] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">
                  Book Profit / Update Outcome — {closingTip.symbol}
                </h2>
                <p className="text-[11px] text-[#E2ECEF]">
                  {closingTip.tipCode} · Entry ₹{closingTip.entryPrice}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClosingTip(null)}
                className="rounded-lg p-1 text-[#E2ECEF] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCloseTip} className="space-y-4 p-5 text-xs">
              <div>
                <label className="font-semibold text-[#475569]">Outcome Status</label>
                <select
                  value={closeOutcome}
                  onChange={(e) => setCloseOutcome(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                >
                  {TIP_OUTCOMES.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#475569]">Exit Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={closeExitPrice}
                    onChange={(e) => {
                      const nextExit = e.target.value;
                      setCloseExitPrice(nextExit);
                      const calc = computeTipPnlAmount({
                        action: closingTip.action,
                        entryPrice: closingTip.entryPrice,
                        exitPrice: Number(nextExit) || 0,
                        quantityOrLot: Number(closeQty) || 1,
                      });
                      setClosePnlAmount(String(calc));
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#475569]">Qty / Lot Size</label>
                  <input
                    type="number"
                    min={1}
                    value={closeQty}
                    onChange={(e) => {
                      const nextQty = e.target.value;
                      setCloseQty(nextQty);
                      const calc = computeTipPnlAmount({
                        action: closingTip.action,
                        entryPrice: closingTip.entryPrice,
                        exitPrice: Number(closeExitPrice) || 0,
                        quantityOrLot: Number(nextQty) || 1,
                      });
                      setClosePnlAmount(String(calc));
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#475569]">
                  Realized Profit / Loss Amount (₹ Only)
                </label>
                <input
                  type="number"
                  step="any"
                  value={closePnlAmount}
                  onChange={(e) => setClosePnlAmount(e.target.value)}
                  className="tabular-nums mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-base font-extrabold text-[#0F172A]"
                />
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Positive value = Profit (e.g. 4500), Negative value = Loss (e.g. -2200)
                </p>
              </div>

              <div>
                <label className="font-semibold text-[#475569]">Closing Note</label>
                <input
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Optional remark for performance ledger"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold text-[#475569]">
                <input
                  type="checkbox"
                  checked={sendExitAlert}
                  onChange={(e) => setSendExitAlert(e.target.checked)}
                />
                Broadcast instant Book Profit / Exit update to subscribers now
              </label>

              <div className="flex justify-end gap-2 border-t border-[#E2ECEF] pt-3">
                <button
                  type="button"
                  onClick={() => setClosingTip(null)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={closeBusy}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 font-semibold text-white hover:opacity-95"
                >
                  {closeBusy ? "Saving..." : "Save P&L"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Post-Trade "Send Rationale – Add your comment" Popup */}
      {rationalePopupTip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <p className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                  {rationalePopupTip.tipCode} · {rationalePopupTip.action} {rationalePopupTip.symbol}
                </p>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Send Rationale – Add your comment
                </h3>
                <p className="text-xs text-[#64748B]">
                  Stamps Rationale PDF, archives under 5-Yr SEBI Reg 25 log &amp; emails active clients immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRationalePopupTip(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <textarea
                rows={4}
                value={rationaleCommentInput}
                onChange={(e) => setRationaleCommentInput(e.target.value)}
                placeholder="Enter detailed technical / fundamental rationale comment (e.g. Breakout above VWAP with OI buildup, RSI divergence)..."
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRationalePopupTip(null)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
                >
                  Skip for Now
                </button>
                <button
                  type="button"
                  disabled={rationaleSending || rationaleCommentInput.trim().length < 2}
                  onClick={async () => {
                    setRationaleSending(true);
                    setErr(null);
                    try {
                      const res = await fetch("/api/admin/tips/rationale", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          tipId: rationalePopupTip.id,
                          tipCode: rationalePopupTip.tipCode,
                          comment: rationaleCommentInput.trim(),
                        }),
                      });
                      const j = await res.json();
                      if (!res.ok) {
                        setErr(j.error || "Could not dispatch rationale PDF.");
                      } else {
                        setMsg(
                          `Rationale PDF generated for ${rationalePopupTip.tipCode} & emailed to ${j.sentCount ?? 0} active client(s).`
                        );
                        setRationalePopupTip(null);
                        await loadAll();
                      }
                    } finally {
                      setRationaleSending(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 font-bold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {rationaleSending ? "Sending Rationale..." : "Stamp PDF & Send Rationale"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Technical Chart Zoom Modal */}
      {lightboxChart && (
        <div
          onClick={() => setLightboxChart(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2ECEF] px-5 py-3">
              <p className="text-sm font-extrabold text-[#0F172A]">{lightboxChart.title}</p>
              <div className="flex items-center gap-2">
                <a
                  href={lightboxChart.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open Full
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxChart(null)}
                  className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex max-h-[80vh] items-center justify-center overflow-auto bg-[#F4FAFB] p-4">
              <Image
                src={lightboxChart.url}
                alt={lightboxChart.title}
                width={1200}
                height={700}
                unoptimized
                className="max-h-[72vh] w-auto rounded-xl object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
