"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import { EquityCurveSvg } from "@/components/ClientAccountViews";
import {
  ChatAttachmentBubble,
  PendingAttachmentChip,
  type UploadedPendingAttachment,
} from "@/components/ChatAttachmentView";
import { buildAffiliateEmbedHtml } from "@/lib/affiliate-html";
import type {
  PortalResponse,
  PortalSection,
  TipItem,
  TradeJournalItem,
} from "@/types/client-portal";
import {
  formatDate,
  formatDateTime,
  formatInr,
  formatInrSigned,
  isTipOpenStatus,
} from "@/types/client-portal";
import {
  ArrowRight,
  Award,
  BookPlus,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LifeBuoy,
  Link2,
  Loader2,
  Paperclip,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function formatIstClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function parseNumericEntry(tip: TipItem): number | null {
  if (typeof tip.entryPrice === "number" && Number.isFinite(tip.entryPrice) && tip.entryPrice > 0) {
    return tip.entryPrice;
  }
  if (tip.entryRangeText) {
    const nums = tip.entryRangeText.match(/\d+(\.\d+)?/g)?.map(Number).filter((n) => Number.isFinite(n) && n > 0) || [];
    if (nums.length === 1) return nums[0];
    if (nums.length >= 2) return (nums[0] + nums[1]) / 2;
  }
  return null;
}

function computeTipMetrics(tip: TipItem) {
  const entry = parseNumericEntry(tip);
  const sl = typeof tip.stopLoss === "number" && tip.stopLoss > 0 ? tip.stopLoss : null;
  const t1 = typeof tip.target1 === "number" && tip.target1 > 0 ? tip.target1 : null;
  const t2 = typeof tip.target2 === "number" && tip.target2 > 0 ? tip.target2 : null;

  let riskPct: number | null = null;
  let reward1Pct: number | null = null;
  let reward2Pct: number | null = null;
  let rrRatio: string | null = null;

  if (entry && sl) {
    const riskPts = Math.abs(entry - sl);
    riskPct = Number(((riskPts / entry) * 100).toFixed(2));
    if (t1 && riskPts > 0) {
      const rewPts = Math.abs(t1 - entry);
      reward1Pct = Number(((rewPts / entry) * 100).toFixed(2));
      rrRatio = `1 : ${(rewPts / riskPts).toFixed(2)}`;
    }
  } else if (entry && t1) {
    reward1Pct = Number(((Math.abs(t1 - entry) / entry) * 100).toFixed(2));
  }

  if (entry && t2) {
    reward2Pct = Number(((Math.abs(t2 - entry) / entry) * 100).toFixed(2));
  }

  const followUps = tip.followUps || [];
  const latestFollowUp = followUps[0] || null;
  const activeTrailingSl =
    followUps.find((f) => typeof f.updatedStopLoss === "number" && f.updatedStopLoss > 0)
      ?.updatedStopLoss || null;
  const latestSpotPrice =
    followUps.find((f) => typeof f.currentPrice === "number" && f.currentPrice > 0)
      ?.currentPrice || null;

  return {
    entry,
    sl,
    t1,
    t2,
    riskPct,
    reward1Pct,
    reward2Pct,
    rrRatio,
    latestFollowUp,
    activeTrailingSl,
    latestSpotPrice,
  };
}

export function ClientTipsFeedView({
  data,
  onLogTipToJournal,
  onNavigate,
}: {
  data: PortalResponse;
  onLogTipToJournal: (tip: TipItem) => void;
  onNavigate?: (section: Exclude<PortalSection, "notifications">) => void;
}) {
  const [outcomeFilter, setOutcomeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [chartPreview, setChartPreview] = useState<{ title: string; url: string } | null>(null);

  const journalByTipCode = useMemo(() => {
    const map = new Map<string, TradeJournalItem>();
    for (const j of data.tradeJournal) {
      if (j.tipCode && !map.has(j.tipCode)) {
        map.set(j.tipCode, j);
      }
    }
    return map;
  }, [data.tradeJournal]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const t of data.tips) {
      if (t.marketCategory) set.add(t.marketCategory);
    }
    return ["ALL", ...Array.from(set)];
  }, [data.tips]);

  const filteredTips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.tips.filter((t) => {
      if (outcomeFilter !== "ALL") {
        if (outcomeFilter === "OPEN") {
          if (!isTipOpenStatus(t.outcomeStatus)) return false;
        } else if (t.outcomeStatus !== outcomeFilter) {
          return false;
        }
      }
      if (categoryFilter !== "ALL" && t.marketCategory !== categoryFilter) return false;
      if (
        q &&
        !t.symbol.toLowerCase().includes(q) &&
        !t.tipCode.toLowerCase().includes(q) &&
        !t.packageName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.tips, outcomeFilter, categoryFilter, search]);

  const openCalls = data.tips.filter((t) => isTipOpenStatus(t.outcomeStatus)).length;
  const winningCalls = data.tips.filter((t) =>
    ["TARGET_1_HIT", "TARGET_2_HIT", "PROFIT_BOOKED"].includes(t.outcomeStatus)
  ).length;
  const closedCalls = data.tips.filter((t) => !isTipOpenStatus(t.outcomeStatus)).length;
  const winRate = closedCalls > 0 ? Math.round((winningCalls / closedCalls) * 100) : 0;
  const totalFollowUps = data.tips.reduce((acc, t) => acc + (t.followUps?.length || 0), 0);
  const netTipsPnl = data.tips.reduce((acc, t) => acc + (t.profitLossAmount || 0), 0);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Live Advisory Market Tips Desk"
        badge={openCalls > 0 ? `${openCalls} Live Active Calls` : "Real-Time Research Feed"}
        badgePulse
        description="Executive 3-column timestamped signal cards with technical chart uploads, risk-reward ratios, revised trailing SL, and 1-click Trade Journal sync."
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Total Signals Received",
            value: data.tips.length,
            sub: `${closedCalls} closed · ${openCalls} running`,
            accent: "emerald",
          },
          {
            label: "Live Active Positions",
            value: openCalls,
            sub: "Currently monitored by desk",
            accent: "sky",
          },
          {
            label: "Targets Hit & Accuracy",
            value: `${winningCalls} (${winRate}%)`,
            sub: `Net Call P&L: ${formatInrSigned(netTipsPnl)}`,
            accent: netTipsPnl >= 0 ? "emerald" : "rose",
          },
          {
            label: "Follow-Up Snap Alerts",
            value: totalFollowUps,
            sub: "SL revisions & partial profit exits",
            accent: "cyan",
          },
        ]}
      />

      {/* Filter & Segment Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { k: "ALL", label: `All (${data.tips.length})` },
              { k: "OPEN", label: `Live Open (${openCalls})` },
              { k: "TARGET_1_HIT", label: "Target 1 Hit" },
              { k: "TARGET_2_HIT", label: "Target 2 Hit" },
              { k: "PROFIT_BOOKED", label: "Profit Booked" },
              { k: "SL_HIT", label: "SL Hit" },
            ].map((pill) => (
              <button
                key={pill.k}
                type="button"
                onClick={() => setOutcomeFilter(pill.k)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  outcomeFilter === pill.k
                    ? "bg-[#0B5D6B] text-white shadow-2xs"
                    : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.length > 2 && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-bold text-[#475569] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "ALL" ? "All Segments" : cat}
                  </option>
                ))}
              </select>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search symbol, code or plan..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3-Grid Timestamped Signal Cards in Single Row */}
      {filteredTips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2ECEF] bg-white p-10 text-center text-sm text-[#64748B]">
          No market tips match your selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTips.map((tip) => {
            const m = computeTipMetrics(tip);
            const isBuy = tip.action === "BUY";
            const isOpen = isTipOpenStatus(tip.outcomeStatus);
            const linkedJournal = journalByTipCode.get(tip.tipCode);
            const isWin = ["TARGET_1_HIT", "TARGET_2_HIT", "PROFIT_BOOKED"].includes(
              tip.outcomeStatus
            );
            const isSlHit = tip.outcomeStatus === "SL_HIT";
            const netDisplayPnl =
              tip.profitLossAmount !== null && tip.profitLossAmount !== 0
                ? tip.profitLossAmount
                : m.latestFollowUp?.cumulativePnl || 0;

            return (
              <div
                key={tip.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md border-t-4 ${
                  isBuy ? "border-t-[#059669]" : "border-t-[#E11D48]"
                }`}
              >
                <div>
                  {/* IST Time-Snap & Status Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-mono text-[11px] font-black text-[#0F172A] ring-1 ring-[#E2ECEF]">
                        {isOpen ? (
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0B5D6B]" />
                        ) : (
                          <Clock className="h-3 w-3 text-[#0B5D6B]" />
                        )}
                        {formatIstClock(tip.dispatchedAt)} IST
                      </span>
                      <span className="text-[10px] font-bold text-[#64748B]">
                        {formatDate(tip.dispatchedAt)} · {formatRelativeTime(tip.dispatchedAt)}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        isOpen
                          ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]"
                          : isWin
                            ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#45C4D6]"
                            : isSlHit
                              ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#45C4D6]"
                              : "bg-[#F4FAFB] text-[#0F172A] ring-1 ring-[#E2ECEF]"
                      }`}
                    >
                      {isOpen ? (
                        <Radio className="h-2.5 w-2.5 animate-pulse text-[#0B5D6B]" />
                      ) : isWin ? (
                        <CheckCircle2 className="h-2.5 w-2.5 text-[#0B5D6B]" />
                      ) : isSlHit ? (
                        <ShieldAlert className="h-2.5 w-2.5 text-[#0B5D6B]" />
                      ) : null}
                      {tip.outcomeStatus.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="space-y-3 p-4">
                    {/* Symbol & Call Identity */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-black text-white ${
                              isBuy ? "bg-[#0B5D6B]" : "bg-[#0B5D6B]"
                            }`}
                          >
                            {isBuy ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            {tip.action}
                          </span>
                          <h3 className="text-base font-black tracking-tight text-[#0F172A]">
                            {tip.symbol}
                          </h3>
                          <span className="rounded bg-[#0B5D6B] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                            {tip.exchange || "NSE"}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-[#64748B]">
                          {tip.tipCode}
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                        <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 font-bold text-[#0B5D6B]">
                          {tip.packageName}
                        </span>
                        <span>· {tip.tradeType}</span>
                        {m.rrRatio && (
                          <span className="rounded-full bg-[#F4FAFB] px-2 py-0.5 font-bold text-[#475569]">
                            R:R {m.rrRatio}
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Uploaded Technical Chart Preview */}
                    {tip.chartImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setChartPreview({
                            title: `${tip.tipCode} · ${tip.action} ${tip.symbol}`,
                            url: tip.chartImageUrl!,
                          })
                        }
                        className="group relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-1.5 transition hover:border-[#084853]"
                      >
                        <Image
                          src={tip.chartImageUrl}
                          alt={`${tip.symbol} technical chart`}
                          width={480}
                          height={240}
                          unoptimized
                          className="max-h-36 w-auto rounded object-contain"
                        />
                        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-slate-900/25 px-2 py-0.5 text-[10px] font-bold text-white opacity-90 group-hover:bg-[#084853]">
                          <ImageIcon className="h-2.5 w-2.5" /> Zoom Chart
                        </span>
                      </button>
                    )}

                    {/* 2x2 Execution Price Ladder */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-2.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B]">
                          Entry Zone
                        </p>
                        <p className="mt-0.5 text-xs font-black text-[#0F172A]">
                          {tip.entryRangeText || (tip.entryPrice ? `₹${tip.entryPrice}` : "—")}
                        </p>
                        {tip.quantityOrLot && (
                          <p className="text-[10px] text-[#64748B]">Qty: {tip.quantityOrLot}</p>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2]/50 p-2.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#E11D48]">
                          {m.activeTrailingSl ? "Revised SL" : "Stop Loss"}
                        </p>
                        <p className="mt-0.5 text-xs font-black text-[#E11D48]">
                          {m.activeTrailingSl
                            ? `₹${m.activeTrailingSl}`
                            : tip.stopLoss
                              ? `₹${tip.stopLoss}`
                              : "—"}
                        </p>
                        <p className="text-[10px] text-[#E11D48]">
                          {m.activeTrailingSl && tip.stopLoss
                            ? `Init: ₹${tip.stopLoss}`
                            : m.riskPct !== null
                              ? `Risk ${m.riskPct}%`
                              : "Guard level"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#E6F7FA]/50 p-2.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#0B5D6B]">
                          Target 1 / 2
                        </p>
                        <p className="mt-0.5 text-xs font-black text-[#0B5D6B]">
                          {tip.target1 ? `₹${tip.target1}` : "—"}
                          {tip.target2 ? ` / ₹${tip.target2}` : ""}
                        </p>
                        <p className="text-[10px] text-[#0B5D6B]">
                          {m.reward1Pct !== null ? `+${m.reward1Pct}% upside` : "Target zone"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-2.5 text-[#0F172A]">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#0B5D6B]">
                          Outcome &amp; P&amp;L
                        </p>
                        <p
                          className={`mt-0.5 text-xs font-black ${
                            netDisplayPnl > 0
                              ? "text-[#084853]"
                              : netDisplayPnl < 0
                                ? "text-[#0B5D6B]"
                                : "text-[#0F172A]"
                          }`}
                        >
                          {netDisplayPnl !== 0
                            ? formatInrSigned(netDisplayPnl)
                            : m.latestSpotPrice
                              ? `LTP ₹${m.latestSpotPrice}`
                              : tip.exitPrice
                                ? `Exit ₹${tip.exitPrice}`
                                : "Active"}
                        </p>
                        <p className="text-[10px] text-[#475569]">
                          {m.rrRatio ? `R:R ${m.rrRatio}` : tip.marketCategory}
                        </p>
                      </div>
                    </div>

                    {/* Research Rationale Box */}
                    {tip.rationale && (
                      <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#E6F7FA]/50 px-3 py-2 text-[11px] text-[#0F172A]">
                        <p className="flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#084853]">
                          <Target className="h-3 w-3" />
                          Research Rationale
                        </p>
                        <p className="mt-0.5 leading-snug">{tip.rationale}</p>
                      </div>
                    )}

                    {/* Follow-Ups Timeline Snap */}
                    {tip.followUps && tip.followUps.length > 0 && (
                      <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/30 p-3">
                        <p className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#0B5D6B]">
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="h-3 w-3" />
                            Follow-Up Snaps ({tip.followUps.length})
                          </span>
                          {m.latestFollowUp?.cumulativePnl ? (
                            <span
                              className={
                                m.latestFollowUp.cumulativePnl >= 0
                                  ? "text-[#084853]"
                                  : "text-[#0B5D6B]"
                              }
                            >
                              {formatInrSigned(m.latestFollowUp.cumulativePnl)}
                            </span>
                          ) : null}
                        </p>
                        <div className="mt-2 max-h-40 space-y-2 overflow-y-auto border-l-2 border-[#45C4D6] pl-3 pr-1">
                          {tip.followUps.map((fu) => {
                            const isLossStep =
                              fu.eventType === "SL_HIT" || fu.eventType === "PARTIAL_LOSS";
                            return (
                              <div
                                key={fu.id}
                                className="rounded-lg border border-[#E2ECEF]/80 bg-white p-2 text-[11px]"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                                      isLossStep
                                        ? "bg-[#FFF1F2] text-[#E11D48]"
                                        : "bg-[#E6F7FA] text-[#084853]"
                                    }`}
                                  >
                                    {fu.eventType.replace(/_/g, " ")}
                                  </span>
                                  <span className="text-[9.5px] text-[#64748B]">
                                    {formatIstClock(fu.createdAt)} IST
                                  </span>
                                </div>
                                <p className="mt-1 font-bold text-[#0F172A]">{fu.headline}</p>
                                <p className="text-[#475569]">{fu.message}</p>
                                <div className="mt-1 flex flex-wrap gap-1 text-[9.5px] font-bold">
                                  {fu.updatedStopLoss ? (
                                    <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 text-[#E11D48]">
                                      SL ₹{fu.updatedStopLoss}
                                    </span>
                                  ) : null}
                                  {fu.partialBookPct ? (
                                    <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 text-[#E11D48]">
                                      Booked {fu.partialBookPct}%
                                    </span>
                                  ) : null}
                                  {fu.bookedPnlAmount !== 0 ? (
                                    <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[#084853]">
                                      {formatInrSigned(fu.bookedPnlAmount)}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Metadata + Live Journal Sync Link */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] bg-[#F4FAFB] px-4 py-2.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 truncate font-semibold text-[#64748B]">
                    <Layers className="h-3 w-3 shrink-0 text-[#0B5D6B]" />
                    <span className="truncate">
                      {tip.marketCategory}
                      {tip.deliveredChannels?.length
                        ? ` · ${tip.deliveredChannels.join("/")}`
                        : ""}
                    </span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {linkedJournal && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate("journal")}
                        title="Auto-synced in Trade Journal"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2 py-1 text-[10.5px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        In Journal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onLogTipToJournal(tip)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#084853]"
                    >
                      <BookPlus className="h-3 w-3" />
                      {linkedJournal ? "Custom Qty" : "Log in Journal"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Technical Chart Zoom Modal */}
      {chartPreview && (
        <div
          onClick={() => setChartPreview(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2ECEF] px-5 py-3">
              <p className="text-sm font-extrabold text-[#0F172A]">{chartPreview.title}</p>
              <div className="flex items-center gap-2">
                <a
                  href={chartPreview.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open Full
                </a>
                <button
                  type="button"
                  onClick={() => setChartPreview(null)}
                  className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex max-h-[80vh] items-center justify-center overflow-auto bg-[#F4FAFB] p-4">
              <Image
                src={chartPreview.url}
                alt={chartPreview.title}
                width={1200}
                height={700}
                unoptimized
                className="max-h-[72vh] w-auto rounded-xl object-contain shadow-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* SEBI Compliance & Execution Discipline Strip */}
      <div className="rounded-2xl border border-[#E2ECEF] bg-white px-5 py-3.5 text-[11px] text-[#64748B] shadow-2xs">
        <strong className="text-[#475569]">SEBI RA DEMO-RA-2026001 Execution Note:</strong> All entry
        zones, stop-loss levels, attached technical charts, and trailing SL follow-up snaps sync
        live from the Your Company Research Desk. Click <strong>Log in Journal</strong> on any card to record
        your execution.
      </div>
    </div>
  );
}

export interface TradeFormState {
  symbol: string;
  segment: string;
  side: "BUY" | "SELL";
  entryPrice: string;
  exitPrice: string;
  quantity: string;
  status: "OPEN" | "CLOSED";
  strategyTag: string;
  tipCode: string;
  notes: string;
  tradeDate: string;
}

export function ClientJournalView({
  data,
  tradeForm,
  setTradeForm,
  busyAction,
  onSyncTips,
  onNavigate,
  onAddTrade,
  onOpenCloseModal,
  onDeleteTrade,
}: {
  data: PortalResponse;
  tradeForm: TradeFormState;
  setTradeForm: React.Dispatch<React.SetStateAction<TradeFormState>>;
  busyAction: string | null;
  onSyncTips?: () => void;
  onNavigate?: (section: Exclude<PortalSection, "notifications">) => void;
  onAddTrade: () => void;
  onOpenCloseModal: (t: TradeJournalItem) => void;
  onDeleteTrade: (id: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const stats = data.tradeJournalStats;
  const autoSyncedCount = useMemo(
    () => data.tradeJournal.filter((t) => (t.strategyTag || "").startsWith("AUTO_TIP")).length,
    [data.tradeJournal]
  );

  const filteredTrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.tradeJournal.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (
        q &&
        !t.symbol.toLowerCase().includes(q) &&
        !(t.tipCode || "").toLowerCase().includes(q) &&
        !(t.segment || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.tradeJournal, statusFilter, search]);

  const exportCsv = () => {
    const headers = [
      "Date",
      "Symbol",
      "Segment",
      "Side",
      "Quantity",
      "EntryPrice",
      "ExitPrice",
      "PnL",
      "Status",
      "TipCode",
      "Notes",
    ];
    const rows = data.tradeJournal.map((t) => [
      formatDate(t.tradeDate),
      `"${(t.symbol || "").replace(/"/g, '""')}"`,
      `"${(t.segment || "").replace(/"/g, '""')}"`,
      t.side,
      t.quantity,
      t.entryPrice,
      t.exitPrice ?? "",
      t.pnl,
      t.status,
      `"${(t.tipCode || "").replace(/"/g, '""')}"`,
      `"${(t.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.client.registrationId}-trade-journal.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Personal Trade Journal & Equity Curve"
        badge={`${stats.winRatePct}% Win Rate · ${autoSyncedCount} Auto-Synced`}
        badgePulse
        description="Automatically synced with your subscribed Live Market Tips & Admin exits, plus manual execution logging and equity curve analytics."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onSyncTips && (
              <button
                type="button"
                disabled={busyAction === "sync-tips"}
                onClick={onSyncTips}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#084853] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${busyAction === "sync-tips" ? "animate-spin" : ""}`}
                />
                Sync Live Tips Now ({data.tips.length})
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("tips")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] shadow-2xs hover:bg-[#E6F7FA]"
              >
                <Zap className="h-3.5 w-3.5" />
                Live Tips Desk →
              </button>
            )}
            {data.tradeJournal.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
              >
                <Download className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Export CSV ({data.tradeJournal.length})
              </button>
            )}
          </div>
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Net Realized P&L",
            value: formatInrSigned(stats.totalPnl),
            sub: `${stats.closedTrades} closed · Profit Factor ${stats.profitFactor ?? 0}`,
            accent: stats.totalPnl >= 0 ? "emerald" : "rose",
          },
          {
            label: "Win Rate",
            value: `${stats.winRatePct}%`,
            sub: `${stats.winningTrades} wins / ${stats.losingTrades} losses`,
            accent: "sky",
          },
          {
            label: "Best / Gross Profit",
            value: formatInr(stats.bestTradePnl),
            sub: `Gross Win: ${formatInr(stats.grossProfit || 0)}`,
            accent: "emerald",
          },
          {
            label: "Worst / Gross Loss",
            value: formatInr(stats.worstTradePnl),
            sub: `Gross Loss: ${formatInr(stats.grossLoss || 0)}`,
            accent: "rose",
          },
          {
            label: "Open & Synced Trades",
            value: stats.openTrades,
            sub: `${autoSyncedCount} tip-linked · ${stats.totalTrades} total`,
            accent: "amber",
          },
        ]}
      />

      {/* Live Sync Banner connecting Tips Desk -> Journal */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-4 py-3 text-xs text-[#084853]">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#0B5D6B]" />
          <span>
            <strong>Auto-Sync Linked with Live Tips Desk:</strong> Subscribed calls, Admin target hits, partial profit bookings, and stop-loss closures update this Trade Journal &amp; Equity Curve automatically.
          </span>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate("tips")}
            className="font-extrabold text-[#0B5D6B] hover:underline"
          >
            Inspect Live Tips ({data.tips.length}) →
          </button>
        )}
      </div>

      {/* Equity Curve + Log New Trade Split */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F172A]">Cumulative Equity Curve</h3>
            <span className="text-xs font-bold text-[#0B5D6B]">
              {stats.totalTrades} entries
            </span>
          </div>
          <div className="mt-3">
            <EquityCurveSvg points={stats.equityCurve} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#E6F7FA]/70 p-3">
              <p className="text-[10px] font-bold uppercase text-[#64748B]">Winning Trades</p>
              <p className="mt-0.5 text-base font-black text-[#0B5D6B]">{stats.winningTrades}</p>
            </div>
            <div className="rounded-xl bg-[#E6F7FA]/70 p-3">
              <p className="text-[10px] font-bold uppercase text-[#64748B]">Losing Trades</p>
              <p className="mt-0.5 text-base font-black text-[#0B5D6B]">{stats.losingTrades}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs xl:col-span-7">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
            <Plus className="h-4 w-4 text-[#0B5D6B]" />
            Log New Trade Execution
          </h2>
          <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Symbol (e.g. NIFTY 24500 CE) *"
              value={tradeForm.symbol}
              onChange={(e) => setTradeForm((f) => ({ ...f, symbol: e.target.value }))}
              className="col-span-2 rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Segment"
              value={tradeForm.segment}
              onChange={(e) => setTradeForm((f) => ({ ...f, segment: e.target.value }))}
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
            <select
              value={tradeForm.side}
              onChange={(e) =>
                setTradeForm((f) => ({ ...f, side: e.target.value as "BUY" | "SELL" }))
              }
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            >
              <option value="BUY">BUY (Long)</option>
              <option value="SELL">SELL (Short)</option>
            </select>
            <input
              type="number"
              step="0.05"
              placeholder="Entry Price *"
              value={tradeForm.entryPrice}
              onChange={(e) => setTradeForm((f) => ({ ...f, entryPrice: e.target.value }))}
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
            <input
              type="number"
              step="0.05"
              placeholder="Exit Price (blank = OPEN)"
              value={tradeForm.exitPrice}
              onChange={(e) => setTradeForm((f) => ({ ...f, exitPrice: e.target.value }))}
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Quantity"
              value={tradeForm.quantity}
              onChange={(e) => setTradeForm((f) => ({ ...f, quantity: e.target.value }))}
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={tradeForm.tradeDate}
              onChange={(e) => setTradeForm((f) => ({ ...f, tradeDate: e.target.value }))}
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Tip Code (optional)"
              value={tradeForm.tipCode}
              onChange={(e) => setTradeForm((f) => ({ ...f, tipCode: e.target.value }))}
              className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Notes / Setup / Lessons"
              value={tradeForm.notes}
              onChange={(e) => setTradeForm((f) => ({ ...f, notes: e.target.value }))}
              className="col-span-2 rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs sm:col-span-3"
            />
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={busyAction === "add-trade" || !tradeForm.symbol || !tradeForm.entryPrice}
              onClick={onAddTrade}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Save Trade Entry
            </button>
          </div>
        </div>
      </div>

      {/* Trade History Ledger */}
      <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { k: "ALL", label: `All (${data.tradeJournal.length})` },
              { k: "OPEN", label: `Open (${stats.openTrades})` },
              { k: "CLOSED", label: `Closed (${stats.closedTrades})` },
            ].map((p) => (
              <button
                key={p.k}
                type="button"
                onClick={() => setStatusFilter(p.k)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  statusFilter === p.k
                    ? "bg-[#0B5D6B] text-white"
                    : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#E6F7FA]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol or tip code..."
              className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] text-[#64748B]">
              <tr>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Symbol</th>
                <th className="py-2 pr-3">Side / Qty</th>
                <th className="py-2 pr-3">Entry → Exit</th>
                <th className="py-2 pr-3">P&amp;L</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {filteredTrades.map((t) => (
                <tr key={t.id} className="hover:bg-[#F4FAFB]">
                  <td className="py-2.5 pr-3 text-[#475569]">{formatDate(t.tradeDate)}</td>
                  <td className="py-2.5 pr-3">
                    <span className="font-bold text-[#0F172A]">{t.symbol}</span>
                    <span className="ml-1.5 text-[#64748B]">({t.segment})</span>
                    {t.tipCode && (
                      <button
                        type="button"
                        onClick={() => onNavigate?.("tips")}
                        title="View source Market Tip"
                        className="ml-1.5 inline-flex items-center gap-1 rounded bg-[#E6F7FA] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA]"
                      >
                        {(t.strategyTag || "").startsWith("AUTO_TIP") ? "AUTO · " : ""}
                        {t.tipCode}
                      </button>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        t.side === "BUY"
                          ? "bg-[#E6F7FA] text-[#084853]"
                          : "bg-[#E6F7FA] text-[#084853]"
                      }`}
                    >
                      {t.side}
                    </span>{" "}
                    × {t.quantity}
                  </td>
                  <td className="py-2.5 pr-3">
                    ₹{t.entryPrice} → {t.exitPrice ? `₹${t.exitPrice}` : "Open"}
                  </td>
                  <td
                    className={`py-2.5 pr-3 font-black ${
                      t.pnl > 0
                        ? "text-[#0B5D6B]"
                        : t.pnl < 0
                          ? "text-[#0B5D6B]"
                          : "text-[#475569]"
                    }`}
                  >
                    {formatInrSigned(t.pnl)}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">{t.status}</td>
                  <td className="flex items-center gap-2 py-2.5">
                    {t.status === "OPEN" && (
                      <button
                        type="button"
                        onClick={() => onOpenCloseModal(t)}
                        className="rounded-lg bg-[#E6F7FA] px-2.5 py-1 font-bold text-[#084853] hover:bg-[#E6F7FA]"
                      >
                        Close
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTrade(t.id)}
                      className="rounded-lg p-1 text-[#64748B] hover:bg-[#FFF1F2] hover:text-[#E11D48]"
                      title="Delete trade entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTrades.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[#64748B]">
                    No trades logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ClientAffiliateView({
  data,
  siteOrigin,
  affPromotionPlan,
  setAffPromotionPlan,
  affPayoutDetails,
  setAffPayoutDetails,
  busyAction,
  onApplyAffiliate,
  onCopy,
  onNavigate,
}: {
  data: PortalResponse;
  siteOrigin: string;
  affPromotionPlan: string;
  setAffPromotionPlan: (v: string) => void;
  affPayoutDetails: string;
  setAffPayoutDetails: (v: string) => void;
  busyAction: string | null;
  onApplyAffiliate: () => void;
  onCopy: (text: string, label: string) => void;
  onNavigate?: (section: Exclude<PortalSection, "notifications">) => void;
}) {
  const aff = data.affiliate;
  const referralUrl =
    aff && aff.status === "APPROVED" ? `${siteOrigin}/r/${aff.affiliateCode}` : null;

  const [assetQuery, setAssetQuery] = useState("");
  const [clickStageFilter, setClickStageFilter] = useState<"ALL" | "COMPLETE" | "INCOMPLETE">(
    "ALL"
  );
  const [clickSearch, setClickSearch] = useState("");
  const [commissionFilter, setCommissionFilter] = useState<"ALL" | "PAID" | "PENDING">("ALL");

  const analytics = useMemo(() => {
    if (!aff) {
      return {
        totalLeads: 0,
        leadConversionPct: 0,
        paidConversionPct: "0.0",
        completeSharePct: 0,
        pendingPayout: 0,
        payoutSettledPct: 0,
      };
    }
    const totalLeads = aff.completeRegistrations + aff.incompleteRegistrations;
    const leadConversionPct =
      aff.totalClicks > 0 ? Math.min(100, Math.round((totalLeads / aff.totalClicks) * 100)) : 0;
    const paidConversionPct =
      aff.totalClicks > 0 ? ((aff.completeRegistrations / aff.totalClicks) * 100).toFixed(1) : "0.0";
    const completeSharePct =
      totalLeads > 0 ? Math.round((aff.completeRegistrations / totalLeads) * 100) : 0;
    const pendingPayout = Math.max(0, aff.totalCommissionEarned - aff.totalCommissionPaid);
    const payoutSettledPct =
      aff.totalCommissionEarned > 0
        ? Math.min(100, Math.round((aff.totalCommissionPaid / aff.totalCommissionEarned) * 100))
        : 0;
    return {
      totalLeads,
      leadConversionPct,
      paidConversionPct,
      completeSharePct,
      pendingPayout,
      payoutSettledPct,
    };
  }, [aff]);

  const filteredAssets = useMemo(() => {
    const q = assetQuery.trim().toLowerCase();
    if (!q) return data.affiliateAssets;
    return data.affiliateAssets.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.assetType.toLowerCase().includes(q) ||
        (a.bannerText || "").toLowerCase().includes(q)
    );
  }, [data.affiliateAssets, assetQuery]);

  const filteredClicks = useMemo(() => {
    if (!aff) return [];
    const q = clickSearch.trim().toLowerCase();
    return aff.recentClicks.filter((ck) => {
      const stageUpper = ck.registrationStage.toUpperCase();
      const isComplete = stageUpper.includes("COMPLETE") && !stageUpper.includes("INCOMPLETE");
      if (clickStageFilter === "COMPLETE" && !isComplete) return false;
      if (clickStageFilter === "INCOMPLETE" && isComplete) return false;
      if (!q) return true;
      return (
        ck.eventType.toLowerCase().includes(q) ||
        ck.registrationStage.toLowerCase().includes(q) ||
        (ck.ipAddress || "").toLowerCase().includes(q)
      );
    });
  }, [aff, clickStageFilter, clickSearch]);

  const filteredCommissions = useMemo(() => {
    if (!aff) return [];
    return aff.commissions.filter((cm) => {
      if (commissionFilter === "PAID") return cm.status === "PAID";
      if (commissionFilter === "PENDING") return cm.status !== "PAID";
      return true;
    });
  }, [aff, commissionFilter]);

  const sharePitch = referralUrl
    ? `Join Your Company SEBI-Registered Research Advisory using my verified partner invite link and explore structured equity & F&O plans: ${referralUrl}`
    : "";

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Affiliate Program & Partner Studio"
        badge={aff ? `Partner ${aff.status}` : "1-Click Application"}
        badgePulse={aff?.status === "APPROVED"}
        description="Earn verified referral commissions with your personal tracking link, official Admin-uploaded banners, IP click telemetry, and complete vs incomplete conversion reporting."
        actions={
          onNavigate && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("support")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
              >
                <LifeBuoy className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Partner Support →
              </button>
            </div>
          )
        }
      />

      {!aff ? (
        <>
          <AdminTelemetryStrip
            tiles={[
              {
                label: "Commission Share",
                value: "15% Payout",
                sub: "On every verified referral purchase",
                accent: "emerald",
              },
              {
                label: "Partner Approval",
                value: "Admin Verified",
                sub: "Fast 1-click portal activation",
                accent: "amber",
              },
              {
                label: "Attribution Engine",
                value: "Click + IP + Pixel",
                sub: "Complete vs incomplete funnel",
                accent: "sky",
              },
              {
                label: "Ready Creatives",
                value: `${data.affiliateAssets.length} Assets`,
                sub: "Banners & HTML embed snippets",
                accent: "cyan",
              },
            ]}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs lg:col-span-7">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-bold text-[#0B5D6B]">
                <Award className="h-3.5 w-3.5" />
                Client Partner Affiliate Program
              </span>
              <h2 className="mt-3 text-xl font-black text-[#0F172A]">
                Earn Referral Commission in One Click
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Join our SEBI-compliant affiliate program directly from your verified client
                account. Once Admin approves your partner application, your tracking URL and official
                banner studio unlock automatically.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#0B5D6B]">Step 1 · Apply</p>
                  <p className="mt-1 font-extrabold text-[#0F172A]">1-Click Partner Request</p>
                  <p className="mt-0.5 text-[#64748B]">
                    Submit directly from your verified client account.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#0B5D6B]">Step 2 · Approve</p>
                  <p className="mt-1 font-extrabold text-[#0F172A]">Admin Verification</p>
                  <p className="mt-0.5 text-[#64748B]">
                    Partner code activates cleanly after Admin review.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#0B5D6B]">Step 3 · Share</p>
                  <p className="mt-1 font-extrabold text-[#0F172A]">Banners &amp; Pixel Links</p>
                  <p className="mt-0.5 text-[#64748B]">
                    Unlock custom ad banners and copy-paste HTML code.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#0B5D6B]">Step 4 · Earn</p>
                  <p className="mt-1 font-extrabold text-[#0F172A]">15% Commission Payout</p>
                  <p className="mt-0.5 text-[#64748B]">
                    Real-time IP clicks, leads &amp; payout tracking.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Promotion Channels (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="WhatsApp, YouTube, Telegram, Website..."
                    value={affPromotionPlan}
                    onChange={(e) => setAffPromotionPlan(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm focus:border-[#0B5D6B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Payout UPI / Bank Account (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. yourname@okhdfcbank"
                    value={affPayoutDetails}
                    onChange={(e) => setAffPayoutDetails(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm focus:border-[#0B5D6B] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={busyAction === "apply-aff"}
                onClick={onApplyAffiliate}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {busyAction === "apply-aff" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Link2 className="h-4 w-4" />
                )}
                Apply for Affiliate Program in 1 Click
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs lg:col-span-5">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Partner Tracking &amp; Attribution Specs
                </h3>
                <p className="mt-1 text-xs text-[#64748B]">
                  Every click, signup start, and paid activation is transparently audited inside your
                  Partner Studio.
                </p>

                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3">
                    <p className="font-extrabold text-[#0F172A]">Transparent Funnel Breakdown</p>
                    <p className="mt-0.5 text-[#475569]">
                      See raw banner impressions, IP-stamped clicks, incomplete registration leads,
                      and completed paid subscriptions side-by-side.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3">
                    <p className="font-extrabold text-[#0F172A]">
                      Official Banner + HTML Embed Studio ({data.affiliateAssets.length})
                    </p>
                    <p className="mt-0.5 text-[#475569]">
                      Download Admin-created display banners or copy 1-click website embed HTML
                      including automatic impression pixels.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3 text-[#084853]">
                    <p className="font-extrabold">SEBI-Aligned Promotion Rule</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      Partners share official referral URLs and brand creatives only. Guaranteed profit
                      or assured return claims are strictly prohibited.
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-4 border-t border-[#E2ECEF] pt-3 text-[11px] text-[#64748B]">
                Applying as verified client <strong>{data.client.fullName}</strong> (
                <span className="font-mono">{data.client.registrationId}</span>).
              </p>
            </div>
          </div>
        </>
      ) : (
        <>
          <AdminTelemetryStrip
            tiles={[
              {
                label: "Clicks & Banner Views",
                value: aff.totalClicks,
                sub: `${aff.totalImpressions} banner views · ${analytics.leadConversionPct}% lead rate`,
                accent: "emerald",
              },
              {
                label: "Complete / Incomplete",
                value: `${aff.completeRegistrations} / ${aff.incompleteRegistrations}`,
                sub: `${analytics.paidConversionPct}% click-to-paid rate`,
                accent: "sky",
              },
              {
                label: "Commission Rate",
                value: `${aff.commissionRate}%`,
                sub: `${aff.commissionType} · ${aff.status}`,
                accent: "cyan",
              },
              {
                label: "Earned / Paid",
                value: formatInr(aff.totalCommissionEarned),
                sub: `Pending payout: ${formatInr(analytics.pendingPayout)}`,
                accent: "emerald",
              },
            ]}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-black text-[#0F172A]">
                      Partner Code: <span className="font-mono">{aff.affiliateCode}</span>
                    </h2>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                        aff.status === "APPROVED"
                          ? "bg-[#E6F7FA] text-[#084853]"
                          : aff.status === "REJECTED"
                            ? "bg-[#FFF1F2] text-[#E11D48]"
                            : "bg-[#FFF1F2] text-[#E11D48]"
                      }`}
                    >
                      {aff.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Approved on: {formatDateTime(aff.approvedAt)} · Type: {aff.commissionType} (
                    {aff.commissionRate}%)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCopy(aff.affiliateCode, "Partner Code")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </button>
              </div>

              {aff.status !== "APPROVED" ? (
                <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 text-xs text-[#084853]">
                  <strong>Approval Required:</strong> Your affiliate link stays inactive until
                  Admin approves your application.
                  {aff.rejectionReason && (
                    <p className="mt-1 text-[#E11D48]">Note: {aff.rejectionReason}</p>
                  )}
                </div>
              ) : (
                referralUrl && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#084853]">
                          Your Active Referral Link
                        </p>
                        <p className="mt-0.5 break-all font-mono text-xs text-[#084853]">
                          {referralUrl}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onCopy(referralUrl, "Referral link")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy Link
                        </button>
                        <a
                          href={referralUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-white px-3 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Test
                        </a>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">
                          Ready WhatsApp / Telegram Invite Copy
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopy(sharePitch, "Share message")}
                          className="inline-flex items-center gap-1 font-bold text-[#0B5D6B] hover:underline"
                        >
                          <Copy className="h-3 w-3" />
                          Copy Message
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569]">
                        {sharePitch}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs lg:col-span-5">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Funnel Conversion &amp; Payout Settlement
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3">
                    <p className="text-[10px] font-bold uppercase text-[#64748B]">
                      Click → Lead Rate
                    </p>
                    <p className="mt-0.5 text-lg font-black text-[#0F172A]">
                      {analytics.leadConversionPct}%
                    </p>
                    <p className="text-[11px] text-[#64748B]">{analytics.totalLeads} total leads</p>
                  </div>
                  <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3">
                    <p className="text-[10px] font-bold uppercase text-[#64748B]">
                      Click → Paid Rate
                    </p>
                    <p className="mt-0.5 text-lg font-black text-[#0B5D6B]">
                      {analytics.paidConversionPct}%
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {aff.completeRegistrations} paid onboardings
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold text-[#475569]">
                      <span>Complete Paid vs Incomplete Leads</span>
                      <span>{analytics.completeSharePct}% Complete</span>
                    </div>
                    <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-[#E6F7FA]">
                      <div
                        className="bg-[#0B5D6B] transition-all"
                        style={{ width: `${analytics.completeSharePct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold text-[#475569]">
                      <span>Payout Settlement Progress</span>
                      <span>{analytics.payoutSettledPct}% Paid</span>
                    </div>
                    <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                      <div
                        className="bg-[#0B5D6B] transition-all"
                        style={{ width: `${analytics.payoutSettledPct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] text-[#64748B]">
                      <span>Settled: {formatInr(aff.totalCommissionPaid)}</span>
                      <span>Pending: {formatInr(analytics.pendingPayout)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("support")}
                  className="mt-4 inline-flex items-center gap-1 self-start text-[11px] font-bold text-[#0B5D6B] hover:underline"
                >
                  Ask Operations about Affiliate Payouts <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {aff.status === "APPROVED" && data.affiliateAssets.length > 0 && (
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Official Promotional Banners &amp; Pixel Embed Codes ({filteredAssets.length})
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Ready-to-paste HTML snippets embed your partner pixel automatically.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {data.affiliateAssets.length > 2 && (
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
                      <input
                        type="text"
                        value={assetQuery}
                        onChange={(e) => setAssetQuery(e.target.value)}
                        placeholder="Filter creatives..."
                        className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}
                  <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
                    4-Column Partner Gallery
                  </span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {filteredAssets.map((asset) => {
                  const { trackLink: assetLink, embedHtml } = buildAffiliateEmbedHtml({
                    origin: siteOrigin || "https://yourcompany.com",
                    affiliateCode: aff.affiliateCode,
                    assetId: asset.id,
                    title: asset.title,
                    assetType: asset.assetType,
                    imageUrl: asset.imageUrl || null,
                    bannerWidth: asset.bannerWidth,
                    bannerHeight: asset.bannerHeight,
                    bannerText: asset.bannerText,
                    bannerCtaText: asset.bannerCtaText,
                  });
                  return (
                    <div
                      key={asset.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 text-xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="line-clamp-1 font-bold text-[#0F172A]">
                            {asset.title}
                          </span>
                          <span className="shrink-0 rounded-full border border-[#E2ECEF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                            {asset.dimensions || asset.assetType}
                          </span>
                        </div>
                        {asset.imageUrl && (
                          <div className="mt-2.5 flex h-36 items-center justify-center overflow-hidden rounded-lg border border-[#E2ECEF] bg-white p-2">
                            <Image
                              src={asset.imageUrl}
                              alt={asset.title}
                              width={asset.bannerWidth || 300}
                              height={asset.bannerHeight || 250}
                              unoptimized
                              className="max-h-32 w-auto rounded object-contain"
                            />
                          </div>
                        )}
                        {asset.bannerText && (
                          <p className="mt-2 line-clamp-2 rounded-lg bg-[#0B5D6B] p-2.5 text-[11px] font-bold text-white">
                            {asset.bannerText}
                          </p>
                        )}
                        <p className="mt-2 truncate text-[11px] text-[#64748B]">
                          Target: <strong>{asset.targetUrl}</strong>
                        </p>

                        <div className="mt-2.5">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                            <span className="inline-flex items-center gap-1">
                              <Code2 className="h-3 w-3 text-[#0B5D6B]" />
                              Website HTML Code
                            </span>
                            <span className="text-[#0B5D6B]">Auto-Pixel</span>
                          </div>
                          <textarea
                            readOnly
                            rows={3}
                            value={embedHtml}
                            onFocus={(e) => e.currentTarget.select()}
                            className="mt-1 w-full resize-none rounded-lg border border-[#E2ECEF] bg-white p-1.5 font-mono text-[10px] leading-snug text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E2ECEF]/70 pt-2">
                        <button
                          type="button"
                          onClick={() => onCopy(assetLink, "Campaign link")}
                          className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                        >
                          Copy URL
                        </button>
                        <button
                          type="button"
                          onClick={() => onCopy(embedHtml, "Banner HTML + Pixel")}
                          className="rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#084853]"
                        >
                          Copy HTML
                        </button>
                        {asset.imageUrl && (
                          <a
                            href={asset.imageUrl}
                            download={`${asset.title.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] font-semibold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                          >
                            <Download className="h-3 w-3" />
                            Save
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Clicks IP Attribution + Commission Ledger */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Recent Referral Clicks &amp; Funnels ({filteredClicks.length})
                </h3>
                <div className="flex gap-1">
                  {(["ALL", "COMPLETE", "INCOMPLETE"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setClickStageFilter(st)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                        clickStageFilter === st
                          ? "bg-[#0B5D6B] text-white"
                          : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              {aff.recentClicks.length > 0 && (
                <div className="relative mt-2.5">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
                  <input
                    type="text"
                    value={clickSearch}
                    onChange={(e) => setClickSearch(e.target.value)}
                    placeholder="Filter by IP, event, or stage..."
                    className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                  />
                </div>
              )}
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                    <tr>
                      <th className="py-2 pr-2">Event</th>
                      <th className="py-2 pr-2">IP Address</th>
                      <th className="py-2 pr-2">Stage</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECEF]">
                    {filteredClicks.map((ck) => {
                      const stageUpper = ck.registrationStage.toUpperCase();
                      const isDone =
                        stageUpper.includes("COMPLETE") && !stageUpper.includes("INCOMPLETE");
                      return (
                        <tr key={ck.id} className="hover:bg-[#F4FAFB]">
                          <td className="py-2 pr-2 font-bold text-[#0F172A]">{ck.eventType}</td>
                          <td className="py-2 pr-2 font-mono text-[11px] text-[#475569]">
                            {ck.ipAddress || "—"}
                          </td>
                          <td className="py-2 pr-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isDone
                                  ? "bg-[#E6F7FA] text-[#084853]"
                                  : "bg-[#E6F7FA] text-[#084853]"
                              }`}
                            >
                              {ck.registrationStage.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="py-2 text-[11px] text-[#64748B]">
                            {formatDateTime(ck.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredClicks.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-5 text-center text-[#64748B]">
                          No referral traffic matches this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Commission Earnings Ledger ({filteredCommissions.length})
                </h3>
                <div className="flex gap-1">
                  {(["ALL", "PAID", "PENDING"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCommissionFilter(st)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                        commissionFilter === st
                          ? "bg-[#0B5D6B] text-white"
                          : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                    <tr>
                      <th className="py-2 pr-2">Sale Value</th>
                      <th className="py-2 pr-2">Commission</th>
                      <th className="py-2 pr-2">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECEF]">
                    {filteredCommissions.map((cm) => (
                      <tr key={cm.id} className="hover:bg-[#F4FAFB]">
                        <td className="py-2 pr-2 text-[#475569]">{formatInr(cm.grossAmount)}</td>
                        <td className="py-2 pr-2 font-bold text-[#0B5D6B]">
                          {formatInr(cm.commissionAmount)}
                        </td>
                        <td className="py-2 pr-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              cm.status === "PAID"
                                ? "bg-[#E6F7FA] text-[#084853]"
                                : "bg-[#E6F7FA] text-[#084853]"
                            }`}
                          >
                            {cm.status}
                          </span>
                        </td>
                        <td className="py-2 text-[11px] text-[#64748B]">
                          {formatDate(cm.createdAt)}
                        </td>
                      </tr>
                    ))}
                    {filteredCommissions.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-5 text-center text-[#64748B]">
                          No referral commissions match this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function ClientSupportView({
  data,
  selectedThreadId,
  setSelectedThreadId,
  newTicketSubject,
  setNewTicketSubject,
  newTicketCategory,
  setNewTicketCategory,
  newTicketBody,
  setNewTicketBody,
  replyText,
  setReplyText,
  busyAction,
  onCreateTicket,
  onSendReply,
  onNavigate,
}: {
  data: PortalResponse;
  selectedThreadId: string | null;
  setSelectedThreadId: (id: string) => void;
  newTicketSubject: string;
  setNewTicketSubject: (v: string) => void;
  newTicketCategory: string;
  setNewTicketCategory: (v: string) => void;
  newTicketBody: string;
  setNewTicketBody: (v: string) => void;
  replyText: string;
  setReplyText: (v: string) => void;
  busyAction: string | null;
  onCreateTicket: (attachment?: UploadedPendingAttachment | null) => Promise<boolean> | void;
  onSendReply: (
    threadId: string,
    attachment?: UploadedPendingAttachment | null
  ) => Promise<boolean> | void;
  onNavigate?: (section: Exclude<PortalSection, "notifications">) => void;
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [ticketQuery, setTicketQuery] = useState("");
  const [newAttachment, setNewAttachment] = useState<UploadedPendingAttachment | null>(null);
  const [replyAttachment, setReplyAttachment] = useState<UploadedPendingAttachment | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<"new" | "reply" | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const newFileRef = useRef<HTMLInputElement | null>(null);
  const replyFileRef = useRef<HTMLInputElement | null>(null);

  const handleUploadSupportFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "new" | "reply"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File exceeds maximum allowed limit of 5 MB.");
      return;
    }
    setUploadingTarget(target);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/support/attachment", {
        method: "POST",
        body: fd,
      });
      const j = (await res.json()) as {
        error?: string;
        attachment?: UploadedPendingAttachment;
      };
      if (!res.ok || !j.attachment) {
        setUploadError(j.error || "Could not upload attachment.");
        return;
      }
      if (target === "new") setNewAttachment(j.attachment);
      else setReplyAttachment(j.attachment);
    } catch {
      setUploadError("Network error while uploading attachment.");
    } finally {
      setUploadingTarget(null);
    }
  };

  const quickPresets = [
    {
      label: "Plan Pause Help",
      category: "PLAN_PAUSE",
      subject: "Plan pause / validity inquiry",
    },
    {
      label: "GST Invoice Copy",
      category: "BILLING",
      subject: "GST tax invoice or payment query",
    },
    {
      label: "KYC / Agreement",
      category: "KYC",
      subject: "KYC or eSign agreement clarification",
    },
    {
      label: "Market Tip Query",
      category: "TIPS",
      subject: "Clarification regarding market tip",
    },
    {
      label: "Affiliate Payout",
      category: "GENERAL",
      subject: "Affiliate approval / payout question",
    },
  ];

  const categoryTargetMap: Record<string, { label: string; tab: Exclude<PortalSection, "notifications"> }> = {
    PLAN_PAUSE: { label: "Open Plans & Pause →", tab: "plans" },
    BILLING: { label: "Open Billing & Invoices →", tab: "billing" },
    KYC: { label: "Open KYC Vault →", tab: "kyc" },
    TIPS: { label: "Open Market Tips →", tab: "tips" },
  };

  const filteredThreads = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase();
    return data.supportThreads.filter((th) => {
      if (statusFilter !== "ALL" && th.status !== statusFilter) return false;
      if (!q) return true;
      return (
        th.subject.toLowerCase().includes(q) || th.category.toLowerCase().includes(q)
      );
    });
  }, [data.supportThreads, statusFilter, ticketQuery]);

  const activeThread = useMemo(() => {
    if (!data.supportThreads.length) return null;
    return (
      data.supportThreads.find((t) => t.id === selectedThreadId) || data.supportThreads[0]
    );
  }, [data.supportThreads, selectedThreadId]);

  const openCount = data.supportThreads.filter((t) => t.status === "OPEN").length;
  const inProgressCount = data.supportThreads.filter((t) => t.status === "IN_PROGRESS").length;
  const resolvedCount = data.supportThreads.filter((t) => t.status === "RESOLVED").length;

  function statusBadgeClass(status: string): string {
    if (status === "RESOLVED") return "bg-[#E6F7FA] text-[#084853]";
    if (status === "IN_PROGRESS") return "bg-[#E6F7FA] text-[#084853]";
    return "bg-[#FFF1F2] text-[#E11D48]";
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Client Support & Advisory Chat Desk"
        badge={
          openCount + inProgressCount > 0
            ? `${openCount + inProgressCount} Active Tickets`
            : "Direct Admin Support"
        }
        badgePulse={openCount > 0}
        description="Direct 2-way support conversations with Admin Operations & Compliance — plan pause queries, KYC checks, billing PDFs, and tip clarifications."
        actions={
          onNavigate && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("plans")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
              >
                Plans &amp; Self-Pause →
              </button>
              <button
                type="button"
                onClick={() => onNavigate("kyc")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
              >
                KYC &amp; Agreement →
              </button>
            </div>
          )
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Total Conversations",
            value: data.supportThreads.length,
            sub: "Synced live with Admin Desk",
            accent: "emerald",
          },
          {
            label: "Open Tickets",
            value: openCount,
            sub: "Awaiting response",
            accent: "amber",
          },
          {
            label: "In Progress",
            value: inProgressCount,
            sub: "Under review by desk",
            accent: "sky",
          },
          {
            label: "Resolved",
            value: resolvedCount,
            sub: "Completed queries",
            accent: "emerald",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-[#0F172A]">Start New Support Conversation</h2>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Pick a quick topic or enter your custom query below.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {quickPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setNewTicketCategory(preset.category);
                    setNewTicketSubject(preset.subject);
                  }}
                  className="rounded-lg border border-[#E2ECEF] bg-[#E6F7FA]/70 px-2 py-1 text-[10px] font-bold text-[#0B5D6B] transition hover:bg-[#D2F0F6]"
                >
                  + {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2.5">
              <input
                type="text"
                placeholder="Subject (e.g. Plan pause inquiry)"
                value={newTicketSubject}
                onChange={(e) => setNewTicketSubject(e.target.value)}
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
              <select
                value={newTicketCategory}
                onChange={(e) => setNewTicketCategory(e.target.value)}
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:outline-none"
              >
                <option value="GENERAL">General Support</option>
                <option value="PLAN_PAUSE">Plan &amp; Pause</option>
                <option value="BILLING">Payments &amp; GST Invoice</option>
                <option value="KYC">KYC &amp; Agreement</option>
                <option value="TIPS">Market Tips Clarification</option>
              </select>
              <textarea
                rows={3}
                placeholder="Describe how our operations or compliance team can assist..."
                value={newTicketBody}
                onChange={(e) => setNewTicketBody(e.target.value)}
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
              {uploadError && (
                <p className="rounded-lg bg-[#FFF1F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#E11D48]">
                  {uploadError}
                </p>
              )}
              <input
                ref={newFileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx"
                onChange={(e) => void handleUploadSupportFile(e, "new")}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={uploadingTarget === "new"}
                  onClick={() => newFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-[11px] font-bold text-[#475569] hover:border-[#084853] hover:bg-[#E6F7FA] hover:text-[#084853] disabled:opacity-50"
                >
                  {uploadingTarget === "new" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Paperclip className="h-3.5 w-3.5" />
                  )}
                  {uploadingTarget === "new" ? "Uploading..." : "Attach File (Max 5 MB)"}
                </button>
              </div>
              {newAttachment && (
                <PendingAttachmentChip
                  attachment={newAttachment}
                  onClear={() => setNewAttachment(null)}
                />
              )}
              <button
                type="button"
                disabled={
                  busyAction === "create-ticket" ||
                  uploadingTarget === "new" ||
                  newTicketSubject.trim().length < 3 ||
                  (newTicketBody.trim().length < 2 && !newAttachment)
                }
                onClick={() =>
                  void Promise.resolve(onCreateTicket(newAttachment)).then((ok) => {
                    if (ok !== false) setNewAttachment(null);
                  })
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
              >
                {busyAction === "create-ticket" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Send to Advisory Support
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Your Tickets ({filteredThreads.length})
              </h3>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2 py-1 text-[11px] font-semibold text-[#475569]"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
            {data.supportThreads.length > 0 && (
              <div className="relative mt-2.5">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  type="text"
                  value={ticketQuery}
                  onChange={(e) => setTicketQuery(e.target.value)}
                  placeholder="Search ticket subject..."
                  className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                />
              </div>
            )}
            <div className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-0.5">
              {filteredThreads.map((th) => {
                const lastMsg = th.messages[th.messages.length - 1];
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setSelectedThreadId(th.id)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                      activeThread?.id === th.id
                        ? "border-[#0B5D6B] bg-[#E6F7FA]/80 shadow-2xs"
                        : "border-[#E2ECEF] bg-white hover:bg-[#F4FAFB]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-[#0F172A]">{th.subject}</span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadgeClass(th.status)}`}
                      >
                        {th.status}
                      </span>
                    </div>
                    {lastMsg && (
                      <p className="mt-1 line-clamp-1 text-[11px] text-[#475569]">
                        <strong>{lastMsg.senderType === "CLIENT" ? "You:" : "Admin:"}</strong>{" "}
                        {lastMsg.body ||
                          (lastMsg.attachment ? `Attachment: ${lastMsg.attachment.fileName}` : "")}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#64748B]">
                      <span>
                        {th.category} · {th.messages.length} msg
                      </span>
                      <span>{formatDateTime(th.lastMessageAt)}</span>
                    </div>
                  </button>
                );
              })}
              {filteredThreads.length === 0 && (
                <p className="py-3 text-center text-xs text-[#64748B]">
                  No conversations match this filter.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex h-[620px] flex-col rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs lg:col-span-8">
          {activeThread ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-[#0F172A]">
                      {activeThread.subject}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadgeClass(activeThread.status)}`}
                    >
                      {activeThread.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Category: <strong>{activeThread.category}</strong> · Last update:{" "}
                    {formatDateTime(activeThread.lastMessageAt)} · Client ID:{" "}
                    <span className="font-mono">{data.client.registrationId}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onNavigate && categoryTargetMap[activeThread.category] && (
                    <button
                      type="button"
                      onClick={() => onNavigate(categoryTargetMap[activeThread.category].tab)}
                      className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      {categoryTargetMap[activeThread.category].label}
                    </button>
                  )}
                  <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20">
                    {activeThread.messages.length} messages
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#F4FAFB] p-5">
                {activeThread.messages.map((m) => {
                  const isClient = m.senderType === "CLIENT";
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isClient ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs shadow-2xs ${
                          isClient
                            ? "bg-[#0B5D6B] text-white"
                            : "border border-[#E2ECEF] bg-white text-[#0F172A]"
                        }`}
                      >
                        <p className="text-[10px] font-bold opacity-80">
                          {m.senderName} ({isClient ? "You" : "Admin Support"})
                        </p>
                        {m.body && <p className="mt-1 whitespace-pre-wrap leading-relaxed">{m.body}</p>}
                        {m.attachment && (
                          <ChatAttachmentBubble
                            attachment={m.attachment}
                            tone={isClient ? "emerald" : "light"}
                          />
                        )}
                        <p className="mt-1 text-[10px] opacity-70">
                          {formatDateTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 border-t border-[#E2ECEF] p-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Please share an update on this ticket.",
                    "Uploaded / updated in portal, kindly review.",
                    "Thank you, my query is resolved.",
                  ].map((snippet) => (
                    <button
                      key={snippet}
                      type="button"
                      onClick={() => setReplyText(snippet)}
                      className="rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1 text-[10px] font-semibold text-[#475569] hover:border-[#45C4D6] hover:bg-[#E6F7FA] hover:text-[#084853]"
                    >
                      {snippet}
                    </button>
                  ))}
                </div>
                {uploadError && (
                  <p className="rounded-lg bg-[#FFF1F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#E11D48]">
                    {uploadError}
                  </p>
                )}
                {replyAttachment && (
                  <PendingAttachmentChip
                    attachment={replyAttachment}
                    onClear={() => setReplyAttachment(null)}
                  />
                )}
                <div className="flex gap-2">
                  <input
                    ref={replyFileRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx"
                    onChange={(e) => void handleUploadSupportFile(e, "reply")}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={busyAction === "reply" || uploadingTarget === "reply"}
                    onClick={() => replyFileRef.current?.click()}
                    title="Attach file (max 5 MB)"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-bold text-[#475569] hover:border-[#084853] hover:bg-[#E6F7FA] hover:text-[#084853] disabled:opacity-50"
                  >
                    {uploadingTarget === "reply" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Paperclip className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">5MB</span>
                  </button>
                  <input
                    type="text"
                    placeholder="Write a reply to Admin Support..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (replyText.trim() || replyAttachment)) {
                        void Promise.resolve(onSendReply(activeThread.id, replyAttachment)).then(
                          (ok) => {
                            if (ok !== false) setReplyAttachment(null);
                          }
                        );
                      }
                    }}
                    className="flex-1 rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs focus:border-[#0B5D6B] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={
                      busyAction === "reply" ||
                      uploadingTarget === "reply" ||
                      (!replyText.trim() && !replyAttachment)
                    }
                    onClick={() =>
                      void Promise.resolve(onSendReply(activeThread.id, replyAttachment)).then(
                        (ok) => {
                          if (ok !== false) setReplyAttachment(null);
                        }
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                  >
                    {busyAction === "reply" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Send
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F7FA] text-[#0B5D6B]">
                <LifeBuoy className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-extrabold text-[#0F172A]">
                Direct Advisory Operations &amp; Compliance Desk
              </h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#64748B]">
                Select a quick topic on the left or compose a new conversation for plan pauses,
                18% GST tax invoices, KYC/agreement updates, or market tip clarifications.
              </p>
              <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-2.5 text-[11px] text-[#475569]">
                Logged in as <strong>{data.client.fullName}</strong> (
                <span className="font-mono">{data.client.registrationId}</span>)
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
