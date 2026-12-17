"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import {
  categoryLabel,
  computeTipPnlAmount,
  formatInrSigned,
  MARKET_CATEGORIES,
  TIP_OUTCOMES,
  TRADE_TYPES,
  tradeTypeLabel,
} from "@/lib/tips-utils";
import {
  ArrowLeft,
  Download,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  BarChart3,
  Clock,
  Search,
  CheckCircle2,
  X,
  RotateCcw,
} from "lucide-react";

interface TipRecord {
  id: string;
  tipCode: string;
  packageName: string;
  marketCategory: string;
  tradeType: string;
  action: string;
  exchange: string;
  symbol: string;
  entryPrice: number;
  stopLoss: number;
  target1: number;
  exitPrice: number | null;
  quantityOrLot: number;
  profitLossAmount: number;
  outcomeStatus: string;
  dispatchDurationMs: number;
  dispatchedAt: string;
  closedAt: string | null;
  performanceNotes: string | null;
}

interface PerformanceSummary {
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
  categoryBreakdown: Array<{
    category: string;
    total: number;
    wins: number;
    losses: number;
    netPnl: number;
  }>;
  tradeTypeBreakdown: Array<{
    tradeType: string;
    total: number;
    wins: number;
    losses: number;
    netPnl: number;
  }>;
}

interface PackageOption {
  id: string;
  name: string;
}

function csvCell(v: unknown): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

export default function AdminTipsPerformancePage() {
  const [tips, setTips] = useState<TipRecord[]>([]);
  const [perf, setPerf] = useState<PerformanceSummary | null>(null);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [marketCategory, setMarketCategory] = useState("");
  const [tradeType, setTradeType] = useState("");
  const [outcomeStatus, setOutcomeStatus] = useState("");
  const [packageId, setPackageId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Modal state
  const [editingTip, setEditingTip] = useState<TipRecord | null>(null);
  const [closeOutcome, setCloseOutcome] = useState("PROFIT_BOOKED");
  const [closeExitPrice, setCloseExitPrice] = useState("");
  const [closeQty, setCloseQty] = useState("1");
  const [closePnlAmount, setClosePnlAmount] = useState("0");
  const [closeNotes, setCloseNotes] = useState("");
  const [sendExitAlert, setSendExitAlert] = useState(false);
  const [saving, setSaving] = useState(false);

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
      const res = await fetch(`/api/admin/tips?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      setTips(json.tips || []);
      setPerf(json.performance || null);
      setPackages(json.packages || []);
    } finally {
      setLoading(false);
    }
  }, [search, marketCategory, tradeType, outcomeStatus, packageId, dateFrom, dateTo]);

  useEffect(() => {
    void loadPerformance();
  }, [loadPerformance]);

  const openModal = (tip: TipRecord) => {
    setEditingTip(tip);
    setCloseOutcome(tip.outcomeStatus === "ACTIVE_OPEN" ? "PROFIT_BOOKED" : tip.outcomeStatus);
    setCloseExitPrice(tip.exitPrice ? String(tip.exitPrice) : String(tip.target1));
    setCloseQty(String(tip.quantityOrLot || 1));
    const suggested =
      tip.outcomeStatus === "ACTIVE_OPEN"
        ? computeTipPnlAmount({
            action: tip.action,
            entryPrice: tip.entryPrice,
            exitPrice: tip.target1,
            quantityOrLot: tip.quantityOrLot || 1,
          })
        : tip.profitLossAmount;
    setClosePnlAmount(String(suggested));
    setCloseNotes(tip.performanceNotes || "");
    setSendExitAlert(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTip) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/tips/${editingTip.id}`, {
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
      if (res.ok) {
        setEditingTip(null);
        setMsg(
          `Saved ${editingTip.tipCode}: ${formatInrSigned(Number(closePnlAmount) || 0)}`
        );
        await loadPerformance();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Tip Code",
      "Dispatched At",
      "Market Segment",
      "Horizon",
      "Action",
      "Script",
      "Plan",
      "Entry (INR)",
      "Exit (INR)",
      "Qty/Lot",
      "Profit/Loss Amount (INR)",
      "Outcome Status",
      "Notes",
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
    a.download = `yourcompany-tips-pnl-ledger.csv`;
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

  return (
    <AdminShell>
      {/* Header */}
      <AdminPageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Link
              href="/admin/tips"
              className="rounded-xl border border-[#E2ECEF] bg-white p-1.5 text-[#475569] hover:bg-[#F4FAFB]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span>Tips Performance &amp; P&amp;L Ledger (₹ Amount)</span>
          </span>
        }
        badge="Realized Audit"
        badgePulse
        description="Complete realized Profit & Loss audit in exact INR amount across every advisory call."
        actions={
          <button
            type="button"
            disabled={tips.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-xs hover:bg-[#F4FAFB] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#0B5D6B]" /> Export P&amp;L CSV
          </button>
        }
      />

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3 text-sm font-medium text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <span>{msg}</span>
        </div>
      )}

      {/* Light Amount-Only P&L Strip (2-Grid Mobile) */}
      {perf && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-sm sm:p-5">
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
                <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" /> Call Volume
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

      {/* Visual P&L & Outcome Charts */}
      {perf && (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <InteractiveDonutChart
            title="Calls Outcome Breakdown"
            subtitle="Click outcome slice to filter tips ledger."
            centerValue={perf.totalCalls}
            centerLabel="CALLS"
            activeKey={outcomeStatus || undefined}
            onSelect={(k) => setOutcomeStatus(outcomeStatus === k ? "" : k)}
            slices={[
              { key: "PROFIT_BOOKED", label: "Profit Wins", value: perf.winCalls, color: "#059669" },
              { key: "STOP_LOSS_HIT", label: "Stop Loss", value: perf.lossCalls, color: "#E11D48" },
              { key: "ACTIVE_OPEN", label: "Active Open", value: perf.openCalls, color: "#0B5D6B" },
              { key: "BREAKEVEN", label: "Breakeven", value: perf.breakevenCalls, color: "#64748b" },
            ]}
          />

          <InteractiveDonutChart
            title="Trade Horizon Split"
            subtitle="Call volume across intraday, swing, positional & expiry."
            centerValue={perf.tradeTypeBreakdown.length}
            centerLabel="TYPES"
            slices={perf.tradeTypeBreakdown.slice(0, 5).map((t, idx) => ({
              key: t.tradeType,
              label: tradeTypeLabel(t.tradeType),
              value: t.total,
              color: ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B"][idx % 5],
              sublabel: formatInrSigned(t.netPnl),
            }))}
          />

          <ClosingColumnGraph
            title="Segment Profit & Call Volume"
            subtitle="Calls & net P&L per market category."
            bars={Array.from({ length: 5 }, (_, idx) => {
              const cat = perf.categoryBreakdown[idx];
              const colors = ["#059669", "#0B5D6B", "#0B5D6B", "#45C4D6", "#475569"];
              return cat
                ? {
                    key: cat.category,
                    label: categoryLabel(cat.category),
                    count: cat.total,
                    amount: Math.max(0, Math.round(cat.netPnl)),
                    color: cat.netPnl < 0 ? "#E11D48" : colors[idx % 5],
                  }
                : {
                    key: `empty-${idx}`,
                    label: "—",
                    count: 0,
                    amount: 0,
                    color: "#e2e8f0",
                  };
            })}
          />
        </div>
      )}

      {/* Breakdown Analytics: By Market Segment & By Trade Horizon */}
      {perf && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Profit &amp; Loss by Market Category (₹)
            </h2>
            <div className="mt-4 space-y-3">
              {perf.categoryBreakdown.length === 0 ? (
                <p className="text-xs text-[#64748B]">No closed calls in selected filter.</p>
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
                            ({item.total} calls · {item.wins}W / {item.losses}L)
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
              Profit &amp; Loss by Trade Type (Intraday / Delivery / BTST / STBT)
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
                          ? "text-[#0B5D6B]"
                          : row.netPnl < 0
                            ? "text-[#0B5D6B]"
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
        </div>
      )}

      {/* Filters Bar */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:gap-3 sm:p-4 lg:grid-cols-6">
        <div className="relative col-span-2">
          <Search className="absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol or Tip ID..."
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
        {(search || marketCategory || tradeType || outcomeStatus || packageId || dateFrom || dateTo) && (
          <button
            type="button"
            onClick={resetFilters}
            className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#E6F7FA] px-3 py-2 text-xs font-semibold text-[#0B5D6B] lg:col-span-1"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {/* P&L Ledger: Mobile Cards + Desktop Table */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        <div className="divide-y divide-[#E2ECEF] md:hidden">
          {loading ? (
            <p className="p-8 text-center text-xs text-[#64748B]">Loading performance ledger...</p>
          ) : tips.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#64748B]">No tips found.</p>
          ) : (
            tips.map((t) => (
              <div key={t.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {t.action} {t.symbol}
                    </p>
                    <p className="font-mono text-[11px] text-[#64748B]">
                      {t.tipCode} · {categoryLabel(t.marketCategory)} ·{" "}
                      {tradeTypeLabel(t.tradeType)}
                    </p>
                  </div>
                  <p
                    className={`tabular-nums text-base font-extrabold ${
                      t.outcomeStatus === "ACTIVE_OPEN"
                        ? "text-[#64748B]"
                        : t.profitLossAmount >= 0
                          ? "text-[#0B5D6B]"
                          : "text-[#E11D48]"
                    }`}
                  >
                    {t.outcomeStatus === "ACTIVE_OPEN"
                      ? "OPEN"
                      : formatInrSigned(t.profitLossAmount)}
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <span>
                    Entry ₹{t.entryPrice} → Exit {t.exitPrice ? `₹${t.exitPrice}` : "—"} (Qty{" "}
                    {t.quantityOrLot})
                  </span>
                  <StatusBadge status={t.outcomeStatus} />
                </div>
                <button
                  type="button"
                  onClick={() => openModal(t)}
                  className="mt-3 w-full rounded-xl bg-[#0B5D6B] py-2 text-xs font-semibold text-white"
                >
                  Update Outcome / P&amp;L (₹)
                </button>
              </div>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
              <tr>
                <th className="px-4 py-3.5">Tip &amp; Time</th>
                <th className="px-4 py-3.5">Script &amp; Segment</th>
                <th className="px-4 py-3.5">Plan</th>
                <th className="px-4 py-3.5">Entry / SL / Target</th>
                <th className="px-4 py-3.5">Exit / Qty</th>
                <th className="px-4 py-3.5">Profit / Loss (₹)</th>
                <th className="px-4 py-3.5">Outcome</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    Loading performance ledger...
                  </td>
                </tr>
              ) : tips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No tips match active filters.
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
                          {new Date(t.dispatchedAt).toLocaleString("en-IN")} · {t.dispatchDurationMs}ms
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
                                ? "text-[#0B5D6B]"
                                : "text-[#E11D48]"
                          }`}
                        >
                          {isOpen ? "OPEN" : formatInrSigned(t.profitLossAmount)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={t.outcomeStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(t)}
                          className="rounded-xl bg-[#F4FAFB] px-3 py-1.5 font-semibold text-[#0B5D6B] hover:bg-[#084853] hover:text-white"
                        >
                          Update P&amp;L
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit P&L Modal */}
      {editingTip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] bg-[#0B5D6B] px-5 py-4 text-white">
              <div>
                <h2 className="text-sm font-bold">
                  Update P&amp;L — {editingTip.symbol}
                </h2>
                <p className="text-[11px] text-[#E2ECEF]">
                  {editingTip.tipCode} · Entry ₹{editingTip.entryPrice}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTip(null)}
                className="rounded-lg p-1 text-[#E2ECEF] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-5 text-xs">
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
                      const ex = e.target.value;
                      setCloseExitPrice(ex);
                      setClosePnlAmount(
                        String(
                          computeTipPnlAmount({
                            action: editingTip.action,
                            entryPrice: editingTip.entryPrice,
                            exitPrice: Number(ex) || 0,
                            quantityOrLot: Number(closeQty) || 1,
                          })
                        )
                      );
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
                      const q = e.target.value;
                      setCloseQty(q);
                      setClosePnlAmount(
                        String(
                          computeTipPnlAmount({
                            action: editingTip.action,
                            entryPrice: editingTip.entryPrice,
                            exitPrice: Number(closeExitPrice) || 0,
                            quantityOrLot: Number(q) || 1,
                          })
                        )
                      );
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#475569]">
                  Realized Profit / Loss (₹ Amount Only)
                </label>
                <input
                  type="number"
                  step="any"
                  value={closePnlAmount}
                  onChange={(e) => setClosePnlAmount(e.target.value)}
                  className="tabular-nums mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-base font-extrabold"
                />
              </div>

              <div>
                <label className="font-semibold text-[#475569]">Performance Notes</label>
                <input
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Optional remark"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold text-[#475569]">
                <input
                  type="checkbox"
                  checked={sendExitAlert}
                  onChange={(e) => setSendExitAlert(e.target.checked)}
                />
                Send Exit / Book Profit update to subscribers now
              </label>

              <div className="flex justify-end gap-2 border-t border-[#E2ECEF] pt-3">
                <button
                  type="button"
                  onClick={() => setEditingTip(null)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 font-semibold text-white hover:opacity-95"
                >
                  {saving ? "Saving..." : "Save Ledger"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
