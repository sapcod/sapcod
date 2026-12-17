"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  categoryLabel,
  formatInrSigned,
  MARKET_CATEGORIES,
  TIP_OUTCOMES,
  TRADE_TYPES,
  tradeTypeLabel,
} from "@/lib/tips-utils";
import type { TipsPerformanceSummary } from "@/lib/tips-performance";
import {
  ArrowRight,
  Award,
  BarChart3,
  ChevronRight,
  Clock,
  Download,
  IndianRupee,
  RotateCcw,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

interface PublicTipRecord {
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
  exitPrice: number | null;
  quantityOrLot: number;
  rationale: string | null;
  profitLossAmount: number;
  outcomeStatus: string;
  dispatchedAt: string;
  closedAt: string | null;
  performanceNotes: string | null;
}

interface PackageOption {
  id: string;
  name: string;
  segment: string;
}

interface PublishedResearchReport {
  id: string;
  reportCode: string;
  symbol: string;
  segment: string;
  action: string;
  title: string;
  rationaleSummary: string;
  signedByAnalyst: string;
  recommendationDate: string;
}

function csvCell(v: unknown): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

export default function PublicPerformancePage() {
  const [tips, setTips] = useState<PublicTipRecord[]>([]);
  const [perf, setPerf] = useState<TipsPerformanceSummary | null>(null);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [publishedReports, setPublishedReports] = useState<PublishedResearchReport[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [marketCategory, setMarketCategory] = useState("");
  const [tradeType, setTradeType] = useState("");
  const [outcomeStatus, setOutcomeStatus] = useState("");
  const [packageId, setPackageId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const loadPerformance = useCallback(async () => {
    const qs = new URLSearchParams({
      ...(search ? { search } : {}),
      ...(marketCategory ? { marketCategory } : {}),
      ...(tradeType ? { tradeType } : {}),
      ...(outcomeStatus ? { outcomeStatus } : {}),
      ...(packageId ? { packageId } : {}),
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
    });
    try {
      const res = await fetch(`/api/performance?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      setTips(json.tips || []);
      setPerf(json.performance || null);
      setPackages(json.packages || []);
      setPublishedReports(json.publishedResearchReports || []);
    } finally {
      setLoading(false);
    }
  }, [search, marketCategory, tradeType, outcomeStatus, packageId, dateFrom, dateTo]);

  useEffect(() => {
    void loadPerformance();
  }, [loadPerformance]);

  const handleExportCsv = () => {
    const headers = [
      "Tip Code",
      "Published At",
      "Market Segment",
      "Trade Horizon",
      "Action",
      "Script",
      "Plan",
      "Entry (INR)",
      "Stop Loss (INR)",
      "Target 1 (INR)",
      "Exit (INR)",
      "Qty/Lot",
      "Realized P&L Amount (INR)",
      "Outcome Status",
      "Analyst Notes",
    ];
    const rows = tips.map((t) => [
      t.tipCode,
      new Date(t.dispatchedAt).toLocaleString("en-IN"),
      categoryLabel(t.marketCategory),
      tradeTypeLabel(t.tradeType),
      t.action,
      t.symbol,
      t.packageName,
      t.entryPrice,
      t.stopLoss,
      t.target1,
      t.exitPrice ?? "",
      t.quantityOrLot,
      t.profitLossAmount,
      t.outcomeStatus,
      t.performanceNotes || "",
    ]);
    const csv = [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join(
      "\n"
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yourcompany-public-pnl-ledger.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearch("");
    setMarketCategory("");
    setTradeType("");
    setOutcomeStatus("");
    setPackageId("");
    setDateFrom("");
    setDateTo("");
  };

  const maxCatAbs = Math.max(
    1,
    ...(perf?.categoryBreakdown.map((c) => Math.abs(c.netPnl)) || [1])
  );

  const maxCurveAbs = Math.max(
    1,
    ...(perf?.cumulativeCurve.map((c) => Math.abs(c.cumulativeAmount)) || [1])
  );

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader />

      {/* Institutional FinTech Light Track Record Hero */}
      <section className="border-b border-[#E2ECEF] bg-white py-10 text-[#0F172A] sm:py-12">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#64748B]">
            <Link href="/" className="hover:text-[#084853]">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
            <span className="font-bold text-[#0F172A]">Tips Performance &amp; P&amp;L Ledger</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="rounded-3xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-6 shadow-xs sm:p-10 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
                <Award className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Your Company Verified Track Record · INR Ledger
              </div>
              <h1 className="mt-4 text-3xl leading-tight font-black tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
                Tips Performance &amp;{" "}
                <span className="text-[#0B5D6B]">P&amp;L Ledger (₹ Amount)</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
                Transparent audit of every published research recommendation across Stock Cash,
                Stock F&amp;O, Index F&amp;O &amp; MCX Commodity—reported strictly in exact INR
                profit and loss amounts.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={tips.length === 0}
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-white px-5 py-2.5 text-sm font-bold text-[#0F172A] shadow-2xs transition hover:border-[#084853]/40 hover:text-[#084853] disabled:opacity-50"
                >
                  <Download className="h-4 w-4 text-[#0B5D6B]" />
                  Download Audit CSV
                </button>
                <Link
                  href="/free-trial"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B5D6B] px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
                >
                  7 Days Free Trial
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {perf && (
              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <div className="animate-float-slow w-full max-w-sm rounded-3xl border border-[#E2ECEF] bg-white/95 p-6 shadow-2xl backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#45C4D6]" />
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-[#0B5D6B]" />
                      </span>
                      <span className="font-mono text-sm font-extrabold text-[#0F172A]">
                        LIVE AUDIT STREAM
                      </span>
                    </div>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-xs font-bold text-[#0B5D6B]">
                      {perf.totalCalls} Calls
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Net Realized P&amp;L</span>
                      <span
                        className={`tabular-nums font-mono font-extrabold ${
                          perf.netProfitLossAmount >= 0 ? "text-[#0B5D6B]" : "text-[#E11D48]"
                        }`}
                      >
                        {formatInrSigned(perf.netProfitLossAmount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Gross Profit</span>
                      <span className="tabular-nums font-mono font-bold text-[#0B5D6B]">
                        +₹{Math.round(perf.grossProfitAmount).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Winning / Closed</span>
                      <span className="font-bold text-[#0F172A]">
                        {perf.winCalls} / {perf.closedCalls} Calls
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                    <div
                      className="h-full rounded-full bg-[#059669] transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((perf.winCalls / Math.max(1, perf.closedCalls)) * 100))}%`,
                      }}
                    />
                  </div>
                  <p className="mt-3 flex items-center justify-between text-xs font-bold text-[#0B5D6B]">
                    <span>100% Amount Transparency</span>
                    <span>SEBI DEMO-RA-2026001</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 lg:px-8 py-8 sm:px-6">
        {/* Light Amount-Only P&L Strip */}
        {perf && (
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white p-5 text-[#0F172A] shadow-sm sm:p-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#475569] uppercase sm:text-[11px]">
                  <IndianRupee className="h-3.5 w-3.5 text-[#0B5D6B]" /> Net Realized P&amp;L
                </div>
                <p
                  className={`tabular-nums mt-1.5 text-lg font-extrabold tracking-tight sm:mt-2 sm:text-2xl ${
                    perf.netProfitLossAmount >= 0 ? "text-[#059669]" : "text-[#E11D48]"
                  }`}
                >
                  {formatInrSigned(perf.netProfitLossAmount)}
                </p>
                <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                  Net profit after booked losses
                </p>
              </div>

              <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5]/70 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#059669] uppercase sm:text-[11px]">
                  <TrendingUp className="h-3.5 w-3.5" /> Gross Profit
                </div>
                <p className="tabular-nums mt-1.5 text-lg font-bold text-[#059669] sm:mt-2 sm:text-2xl">
                  +₹{Math.round(perf.grossProfitAmount).toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                  {perf.winCalls} profitable calls
                </p>
              </div>

              <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2]/70 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#E11D48] uppercase sm:text-[11px]">
                  <TrendingDown className="h-3.5 w-3.5" /> Gross Loss
                </div>
                <p className="tabular-nums mt-1.5 text-lg font-bold text-[#E11D48] sm:mt-2 sm:text-2xl">
                  -₹{Math.round(perf.grossLossAmount).toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                  {perf.lossCalls} stop-loss calls
                </p>
              </div>

              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#475569] uppercase sm:text-[11px]">
                  <Clock className="h-3.5 w-3.5 text-[#0B5D6B]" /> Today&apos;s Net P&amp;L
                </div>
                <p
                  className={`tabular-nums mt-1.5 text-lg font-bold sm:mt-2 sm:text-2xl ${
                    perf.todayNetPnlAmount >= 0 ? "text-[#059669]" : "text-[#E11D48]"
                  }`}
                >
                  {formatInrSigned(perf.todayNetPnlAmount)}
                </p>
                <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                  IST today&apos;s booked outcome
                </p>
              </div>

              <div className="col-span-2 flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-3.5 py-2.5 lg:col-span-1 lg:block lg:p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                  <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" /> Published Volume
                </div>
                <p className="tabular-nums text-lg font-bold text-[#0F172A] lg:mt-2 lg:text-2xl">
                  {perf.totalCalls} Calls
                </p>
                <p className="hidden text-[11px] text-[#475569] lg:mt-1 lg:block">
                  {perf.closedCalls} Closed · {perf.openCalls} Open
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Segment + Horizon Breakdown + Cumulative Equity Curve */}
        {perf && (
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-[#0F172A]">
                P&amp;L by Market Segment (₹)
              </h2>
              <div className="mt-4 space-y-3">
                {perf.categoryBreakdown.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No calls recorded for current filter.</p>
                ) : (
                  perf.categoryBreakdown.map((item) => {
                    const width = Math.max(
                      8,
                      Math.round((Math.abs(item.netPnl) / maxCatAbs) * 100)
                    );
                    return (
                      <div key={item.category}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0F172A]">
                            {categoryLabel(item.category)}{" "}
                            <span className="font-normal text-[#64748B]">
                              ({item.total} · {item.wins}W / {item.losses}L)
                            </span>
                          </span>
                          <span
                            className={`tabular-nums font-bold ${
                              item.netPnl >= 0 ? "text-[#059669]" : "text-[#E11D48]"
                            }`}
                          >
                            {formatInrSigned(item.netPnl)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                          <div
                            className={`h-full rounded-full ${
                              item.netPnl >= 0 ? "bg-[#059669]" : "bg-[#E11D48]"
                            }`}
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-[#0F172A]">
                P&amp;L by Trade Horizon
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {TRADE_TYPES.map((tt) => {
                  const row = perf.tradeTypeBreakdown.find((x) => x.tradeType === tt.value) || {
                    tradeType: tt.value,
                    total: 0,
                    wins: 0,
                    losses: 0,
                    netPnl: 0,
                  };
                  return (
                    <div
                      key={tt.value}
                      className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3.5"
                    >
                      <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                        {tt.label}
                      </p>
                      <p
                        className={`tabular-nums mt-1.5 text-lg font-extrabold ${
                          row.netPnl > 0
                            ? "text-[#059669]"
                            : row.netPnl < 0
                              ? "text-[#E11D48]"
                              : "text-[#475569]"
                        }`}
                      >
                        {formatInrSigned(row.netPnl)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {row.total} calls · {row.wins}W / {row.losses}L
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-[#0F172A]">
                Cumulative Booked P&amp;L Curve (₹)
              </h2>
              {perf.cumulativeCurve.length === 0 ? (
                <p className="mt-4 text-xs text-[#64748B]">
                  Closed trade calls will chart cumulative profit progression here.
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  <div className="flex h-32 items-end gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                    {perf.cumulativeCurve.slice(-18).map((pt) => {
                      const heightPct = Math.max(
                        12,
                        Math.round((Math.abs(pt.cumulativeAmount) / maxCurveAbs) * 100)
                      );
                      return (
                        <div
                          key={pt.tipCode}
                          title={`${pt.tipCode} (${pt.dateLabel}): Trade ${formatInrSigned(pt.pnlAmount)} | Cumulative ${formatInrSigned(pt.cumulativeAmount)}`}
                          className="flex flex-1 flex-col items-center justify-end"
                        >
                          <div
                            className={`w-full max-w-[18px] rounded-t-md ${
                              pt.cumulativeAmount >= 0 ? "bg-[#059669]" : "bg-[#E11D48]"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <p className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>Latest {Math.min(18, perf.cumulativeCurve.length)} Closed Calls</span>
                    <span className="font-bold text-[#0F172A]">
                      Cumulative: {formatInrSigned(perf.netProfitLossAmount)}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:gap-3 sm:p-4 lg:grid-cols-6">
          <div className="relative col-span-2">
            <Search className="absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search script or Tip ID..."
              className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-8 text-xs"
            />
          </div>
          <select
            value={marketCategory}
            onChange={(e) => setMarketCategory(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
          >
            <option value="">All Segments</option>
            {MARKET_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={tradeType}
            onChange={(e) => setTradeType(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
          >
            <option value="">All Trade Types</option>
            {TRADE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select
            value={outcomeStatus}
            onChange={(e) => setOutcomeStatus(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
          >
            <option value="">All Outcomes</option>
            {TIP_OUTCOMES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
          >
            <option value="">All Plans</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
          />
          {(search ||
            marketCategory ||
            tradeType ||
            outcomeStatus ||
            packageId ||
            dateFrom ||
            dateTo) && (
            <button
              type="button"
              onClick={resetFilters}
              className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#E6F7FA] px-3 py-2 text-xs font-semibold text-[#0B5D6B] lg:col-span-1"
            >
              <RotateCcw className="h-3 w-3" /> Reset Filters
            </button>
          )}
        </div>

        {/* Published SEBI Research Reports (Shareable PDF Downloads) */}
        {publishedReports.length > 0 && (
          <div className="mt-6 rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Published SEBI Research Reports (Reg 25 Signed PDFs)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Official signed research rationales with mandatory SEBI disclosures — open or save PDF.
                </p>
              </div>
              <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#0B5D6B]">
                {publishedReports.length} Published
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {publishedReports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-extrabold text-[#0B5D6B]">
                        {rep.reportCode}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#475569] ring-1 ring-[#E2ECEF]">
                        {rep.action} · {rep.symbol}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#0F172A]">{rep.title}</p>
                    <p className="mt-1 line-clamp-3 text-xs text-[#475569]">
                      {rep.rationaleSummary}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E2ECEF]/80 pt-2.5 text-[11px]">
                    <span className="text-[#64748B]">
                      {rep.signedByAnalyst} · {rep.recommendationDate.slice(0, 10)}
                    </span>
                    <a
                      href={`/api/research/${encodeURIComponent(rep.reportCode)}?download=1`}
                      download={`${rep.reportCode}.pdf`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 font-bold text-white hover:opacity-95"
                    >
                      <Download className="h-3 w-3" /> Download PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Public P&L Ledger */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs">
          {/* Mobile Cards */}
          <div className="divide-y divide-[#E2ECEF] md:hidden">
            {loading ? (
              <p className="p-8 text-center text-xs text-[#64748B]">
                Loading verified performance ledger...
              </p>
            ) : tips.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#64748B]">
                No calls match the selected filter.
              </p>
            ) : (
              tips.map((t) => {
                const isOpen = t.outcomeStatus === "ACTIVE_OPEN";
                return (
                  <div key={t.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          <span
                            className={
                              t.action === "SELL" ? "text-[#E11D48]" : "text-[#059669]"
                            }
                          >
                            {t.action}
                          </span>{" "}
                          {t.symbol}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {t.tipCode} · {categoryLabel(t.marketCategory)} ·{" "}
                          {tradeTypeLabel(t.tradeType)}
                        </p>
                      </div>
                      <p
                        className={`tabular-nums text-base font-extrabold ${
                          isOpen
                            ? "text-[#64748B]"
                            : t.profitLossAmount >= 0
                              ? "text-[#059669]"
                              : "text-[#E11D48]"
                        }`}
                      >
                        {isOpen ? "OPEN" : formatInrSigned(t.profitLossAmount)}
                      </p>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                      <span>
                        Entry ₹{t.entryPrice} · SL ₹{t.stopLoss} · Exit{" "}
                        {t.exitPrice ? `₹${t.exitPrice}` : "—"} (Qty {t.quantityOrLot})
                      </span>
                      <StatusBadge status={t.outcomeStatus} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                <tr>
                  <th className="px-4 py-3.5">Tip &amp; Published</th>
                  <th className="px-4 py-3.5">Script &amp; Segment</th>
                  <th className="px-4 py-3.5">Research Plan</th>
                  <th className="px-4 py-3.5">Entry / SL / Target</th>
                  <th className="px-4 py-3.5">Exit / Qty</th>
                  <th className="px-4 py-3.5">Realized P&amp;L (₹)</th>
                  <th className="px-4 py-3.5">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                      Loading verified performance ledger...
                    </td>
                  </tr>
                ) : tips.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                      No published calls match active filters.
                    </td>
                  </tr>
                ) : (
                  tips.map((t) => {
                    const isOpen = t.outcomeStatus === "ACTIVE_OPEN";
                    return (
                      <tr key={t.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3.5">
                          <p className="font-mono font-semibold text-[#0F172A]">{t.tipCode}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {new Date(t.dispatchedAt).toLocaleString("en-IN")}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-[#0F172A]">
                            <span
                              className={
                                t.action === "SELL" ? "text-[#E11D48]" : "text-[#059669]"
                              }
                            >
                              {t.action}
                            </span>{" "}
                            {t.symbol}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {categoryLabel(t.marketCategory)} · {tradeTypeLabel(t.tradeType)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-[#475569]">{t.packageName}</td>
                        <td className="tabular-nums px-4 py-3.5 text-[11px]">
                          <p className="font-semibold text-[#0F172A]">Entry ₹{t.entryPrice}</p>
                          <p className="text-[#64748B]">
                            SL ₹{t.stopLoss} · T1 ₹{t.target1}
                          </p>
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-[11px]">
                          <p className="font-semibold text-[#0F172A]">
                            {t.exitPrice ? `₹${t.exitPrice}` : "—"}
                          </p>
                          <p className="text-[#64748B]">Qty {t.quantityOrLot}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`tabular-nums text-sm font-extrabold ${
                              isOpen
                                ? "text-[#64748B]"
                                : t.profitLossAmount >= 0
                                  ? "text-[#059669]"
                                  : "text-[#E11D48]"
                            }`}
                          >
                            {isOpen ? "OPEN" : formatInrSigned(t.profitLossAmount)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={t.outcomeStatus} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* SEBI Disclosure Callout */}
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#E2ECEF]/80 bg-[#E6F7FA]/70 p-4 text-xs leading-relaxed text-[#084853]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <span>
            Past performance is not an indicator of future returns. Realized P&amp;L figures are
            calculated strictly from published Entry/Exit levels and standardized lot/share sizes
            excluding brokerage, STT, and statutory taxes.
          </span>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
