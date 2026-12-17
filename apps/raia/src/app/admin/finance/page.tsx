"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import type { FinancialReportData } from "@/lib/finance-utils";
import {
  IndianRupee,
  TrendingUp,
  Download,
  FileSpreadsheet,
  FilterX,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

export default function AdminFinancePage() {
  const [data, setData] = useState<FinancialReportData | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expForm, setExpForm] = useState({
    expenseDate: new Date().toISOString().slice(0, 10),
    category: "MARKETING_ADS",
    title: "",
    amount: "",
    gstPaid: "0",
    vendorName: "",
    paymentMode: "Bank Transfer",
    referenceNo: "",
    notes: "",
  });

  const [refundTarget, setRefundTarget] = useState<{
    id: string;
    clientName: string;
    amountPaid: number;
  } | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("Pro-rata early termination refund (SEBI RA)");

  // Transaction Table Filters (Mode, MITC, GST, Status, Search)
  const [txSearch, setTxSearch] = useState("");
  const [txModeFilter, setTxModeFilter] = useState("ALL");
  const [txMitcFilter, setTxMitcFilter] = useState("ALL");
  const [txGstFilter, setTxGstFilter] = useState("ALL");
  const [txStatusFilter, setTxStatusFilter] = useState("ALL");

  const distinctModes = useMemo(() => {
    const set = new Set<string>(["CASHFREE", "PINELABS", "UPI", "BANK_TRANSFER", "CARD"]);
    for (const t of data?.transactions || []) {
      if (t.paymentMode) set.add(t.paymentMode.toUpperCase());
      if (t.gatewayProvider && t.gatewayProvider !== "NONE") {
        set.add(t.gatewayProvider.toUpperCase());
      }
    }
    return Array.from(set);
  }, [data]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return (data?.transactions || []).filter((t) => {
      if (txModeFilter !== "ALL") {
        const modeUpper = (t.paymentMode || "").toUpperCase();
        const gwUpper = (t.gatewayProvider || "").toUpperCase();
        if (modeUpper !== txModeFilter && gwUpper !== txModeFilter) return false;
      }
      if (txMitcFilter === "CONSENTED" && !t.mitcConsentedAt) return false;
      if (txMitcFilter === "PENDING" && Boolean(t.mitcConsentedAt)) return false;
      if (txGstFilter === "WITH_GST" && !(t.gstAmount > 0)) return false;
      if (txGstFilter === "ZERO_GST" && t.gstAmount > 0) return false;
      if (txStatusFilter !== "ALL" && t.paymentStatus !== txStatusFilter) return false;
      if (q) {
        const hay = `${t.clientName} ${t.registrationId} ${t.packageName} ${t.gatewayOrderId} ${t.transactionReference}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, txSearch, txModeFilter, txMitcFilter, txGstFilter, txStatusFilter]);

  const filteredTotals = useMemo(() => {
    let gross = 0;
    let base = 0;
    let gst = 0;
    let refunds = 0;
    for (const t of filteredTransactions) {
      gross += t.amountPaid;
      base += t.baseRevenue;
      gst += t.gstAmount;
      refunds += t.refundedAmount;
    }
    return { gross, base, gst, refunds };
  }, [filteredTransactions]);

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    const res = await fetch(`/api/admin/finance?${qs.toString()}`, { cache: "no-store" });
    if (res.ok) {
      setData(await res.json());
    }
  }, [from, to]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expForm),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Unable to save expense.");
      else {
        setMsg("Expense recorded in P&L Ledger.");
        setShowExpenseModal(false);
        setExpForm({
          expenseDate: new Date().toISOString().slice(0, 10),
          category: "MARKETING_ADS",
          title: "",
          amount: "",
          gstPaid: "0",
          vendorName: "",
          paymentMode: "Bank Transfer",
          referenceNo: "",
          notes: "",
        });
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRecordRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: refundTarget.id,
          refundedAmount: Number(refundAmount),
          refundReason,
        }),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Failed to record refund.");
      else {
        setMsg("Pro-rata refund recorded & updated in SEBI register.");
        setRefundTarget(null);
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const s = data?.summary;
  const exportQuery = `section=finance${from ? `&from=${encodeURIComponent(from)}` : ""}${to ? `&to=${encodeURIComponent(to)}` : ""}`;

  return (
    <AdminShell>
      <AdminPageHeader
        title="Company Revenue, Transactions &amp; Profit Ledger"
        badge="Live P&L Analytics"
        badgePulse
        description="Complete Gross Billing, 18% GST, Gateway Fees, Pro-Rata Refunds, and Net Company Profit report."
        actions={
          <>
            <a
              href={`/api/admin/compliance/export?format=xlsx&${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export Excel (.xlsx)
            </a>
            <a
              href={`/api/admin/compliance/export?format=pdf&${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
            >
              <Download className="h-4 w-4" /> Export PDF Report
            </a>
            <button
              type="button"
              onClick={() => setShowExpenseModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" /> Add Expense
            </button>
          </>
        }
      />

      {msg && (
        <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-medium text-[#084853]">
          {msg}
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-medium text-[#E11D48]">
          {err}
        </div>
      )}

      {/* Date Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2ECEF] bg-white p-4 text-xs">
        <span className="font-bold text-[#475569]">Filter Date Range:</span>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-lg border border-[#E2ECEF] px-3 py-1.5"
        />
        <span className="text-[#64748B]">to</span>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-lg border border-[#E2ECEF] px-3 py-1.5"
        />
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
            className="rounded-lg border border-[#E2ECEF] px-3 py-1.5 font-semibold text-[#475569] hover:bg-[#F4FAFB]"
          >
            Reset
          </button>
        )}
      </div>

      {/* Light Profit & Revenue Strip */}
      {s && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-sm sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
              <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                Gross Collected
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                ₹{s.grossCollectedInclGst.toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                {s.paidTransactionsCount} paid txns
              </p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
              <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                Net Revenue (Excl GST)
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                ₹{s.baseRevenueExclGst.toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">After refunds</p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
              <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                18% GST Collected
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                ₹{s.gstCollected.toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">Tax liability</p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3">
              <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                Refunds &amp; PG Fee
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                ₹{(s.totalRefunds + s.gatewayFees).toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                Refund ₹{s.totalRefunds.toLocaleString("en-IN")} · PG ₹{s.gatewayFees}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3">
              <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                Company Expenses
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                ₹{s.operatingExpenses.toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                {data.expenses.length} entries
              </p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3">
              <p className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#084853] uppercase sm:text-[11px]">
                <TrendingUp className="h-3.5 w-3.5" /> Net Company Profit
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                ₹{s.netCompanyProfit.toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[10px] font-bold text-[#0B5D6B] sm:text-[11px]">
                Margin: {s.profitMarginPct}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Visual Financial Intelligence Charts */}
      {data && s && (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <InteractiveDonutChart
            title="Gross Billing & Profit Split"
            subtitle="Net company profit vs operating expenses, GST & refunds."
            centerValue={`${s.profitMarginPct}%`}
            centerLabel="MARGIN"
            slices={[
              {
                key: "PROFIT",
                label: "Net Profit",
                value: Math.max(0, Math.round(s.netCompanyProfit)),
                color: "#059669",
                sublabel: `${s.profitMarginPct}%`,
              },
              {
                key: "EXPENSE",
                label: "Op. Expenses",
                value: Math.max(0, Math.round(s.operatingExpenses)),
                color: "#E11D48",
              },
              {
                key: "GST",
                label: "18% GST",
                value: Math.max(0, Math.round(s.gstCollected)),
                color: "#0B5D6B",
              },
              {
                key: "REFUND_PG",
                label: "Refunds & PG",
                value: Math.max(0, Math.round(s.totalRefunds + s.gatewayFees)),
                color: "#E11D48",
              },
            ]}
          />

          <InteractiveDonutChart
            title="Revenue by Advisory Plan"
            subtitle="Gross fee share contributed by top research plans."
            centerValue={data.planBreakdown.length}
            centerLabel="PLANS"
            slices={data.planBreakdown.slice(0, 5).map((p, idx) => ({
              key: p.packageName,
              label: p.packageName,
              value: Math.round(p.grossCollected),
              color: ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B"][idx % 5],
              sublabel: `${p.transactions} txns`,
            }))}
          />

          <ClosingColumnGraph
            title="Monthly Collection & Net Profit"
            subtitle="Gross collected (₹) & net profit height across recent months."
            bars={Array.from({ length: 5 }, (_, idx) => {
              const m = data.monthlyBreakdown[idx];
              const colors = ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B"];
              return m
                ? {
                    key: m.month,
                    label: m.month,
                    count: Math.max(1, Math.round(m.netProfit / 1000)),
                    amount: Math.round(m.grossCollected),
                    color: colors[idx % 5],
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

      {/* Monthly + Plan Breakdown */}
      {data && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
            <h2 className="text-sm font-bold text-[#0F172A]">Month-Wise P&amp;L Breakdown</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] text-[11px] text-[#64748B] uppercase">
                  <tr>
                    <th className="py-2">Month</th>
                    <th className="py-2">Collected</th>
                    <th className="py-2">Base Rev</th>
                    <th className="py-2">GST</th>
                    <th className="py-2">Expenses</th>
                    <th className="py-2">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {data.monthlyBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#64748B]">
                        No monthly transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.monthlyBreakdown.map((m) => (
                      <tr key={m.month}>
                        <td className="py-2 font-mono font-bold text-[#0F172A]">{m.month}</td>
                        <td className="py-2">₹{m.grossCollected.toLocaleString("en-IN")}</td>
                        <td className="py-2">₹{m.baseRevenue.toLocaleString("en-IN")}</td>
                        <td className="py-2">₹{m.gstCollected.toLocaleString("en-IN")}</td>
                        <td className="py-2 text-[#0B5D6B]">₹{m.expenses.toLocaleString("en-IN")}</td>
                        <td className="py-2 font-bold text-[#0B5D6B]">
                          ₹{m.netProfit.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
            <h2 className="text-sm font-bold text-[#0F172A]">Plan-Wise Revenue Contribution</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] text-[11px] text-[#64748B] uppercase">
                  <tr>
                    <th className="py-2">Advisory Plan</th>
                    <th className="py-2">Sales</th>
                    <th className="py-2">Base Rev</th>
                    <th className="py-2">Net Incl GST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {data.planBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[#64748B]">
                        No paid plan revenue yet.
                      </td>
                    </tr>
                  ) : (
                    data.planBreakdown.map((p) => (
                      <tr key={p.packageName}>
                        <td className="py-2 font-semibold text-[#0F172A]">{p.packageName}</td>
                        <td className="py-2">{p.transactions}</td>
                        <td className="py-2 font-bold text-[#0B5D6B]">
                          ₹{p.baseRevenue.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2">₹{p.grossCollected.toLocaleString("en-IN")}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Full Transaction Ledger */}
      <div className="mt-6 rounded-2xl border border-[#E2ECEF] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
              <IndianRupee className="h-4 w-4 text-[#0B5D6B]" /> All Fee Transactions &amp; Pro-Rata
              Refunds
            </h2>
            <p className="text-xs text-[#64748B]">
              Filter by Payment Mode, MITC Consent, GST status &amp; Payment Status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-[#F4FAFB] px-3 py-1 font-bold text-[#475569]">
              Showing {filteredTransactions.length} / {data?.transactions.length ?? 0}
            </span>
            <Link
              href="/admin/invoices"
              className="inline-flex items-center gap-1 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
            >
              <Receipt className="h-3.5 w-3.5" /> Manage GST Invoices
            </Link>
          </div>
        </div>

        {/* Interactive Mode / MITC / GST Filter Bar */}
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <input
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              placeholder="Search client, reg ID, ref, plan..."
              className="w-full rounded-lg border border-[#E2ECEF] bg-white py-1.5 pr-2.5 pl-8 text-xs focus:border-[#0B5D6B] focus:outline-none"
            />
          </div>
          <select
            value={txModeFilter}
            onChange={(e) => setTxModeFilter(e.target.value)}
            className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value="ALL">All Modes</option>
            {distinctModes.map((m) => (
              <option key={m} value={m}>
                Mode: {m}
              </option>
            ))}
          </select>
          <select
            value={txMitcFilter}
            onChange={(e) => setTxMitcFilter(e.target.value)}
            className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value="ALL">All MITC Status</option>
            <option value="CONSENTED">MITC Consented ✓</option>
            <option value="PENDING">MITC Pending / Offline</option>
          </select>
          <select
            value={txGstFilter}
            onChange={(e) => setTxGstFilter(e.target.value)}
            className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value="ALL">All GST</option>
            <option value="WITH_GST">With 18% GST (&gt; ₹0)</option>
            <option value="ZERO_GST">Zero GST (₹0)</option>
          </select>
          <select
            value={txStatusFilter}
            onChange={(e) => setTxStatusFilter(e.target.value)}
            className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PAID">PAID</option>
            <option value="PARTIAL">PARTIAL</option>
            <option value="REFUNDED">REFUNDED</option>
            <option value="PENDING">PENDING</option>
          </select>
          {(txSearch ||
            txModeFilter !== "ALL" ||
            txMitcFilter !== "ALL" ||
            txGstFilter !== "ALL" ||
            txStatusFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setTxSearch("");
                setTxModeFilter("ALL");
                setTxMitcFilter("ALL");
                setTxGstFilter("ALL");
                setTxStatusFilter("ALL");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#0B5D6B]"
            >
              <FilterX className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>

        {/* Filtered Totals Strip */}
        <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] font-bold">
          <span className="rounded-lg bg-[#F4FAFB] px-2.5 py-1 text-[#0F172A]">
            Filtered Gross: ₹{filteredTotals.gross.toLocaleString("en-IN")}
          </span>
          <span className="rounded-lg bg-[#E6F7FA] px-2.5 py-1 text-[#0B5D6B]">
            Base Fee: ₹{filteredTotals.base.toLocaleString("en-IN")}
          </span>
          <span className="rounded-lg bg-[#E6F7FA] px-2.5 py-1 text-[#084853]">
            GST (18%): ₹{filteredTotals.gst.toLocaleString("en-IN")}
          </span>
          {filteredTotals.refunds > 0 && (
            <span className="rounded-lg bg-[#E6F7FA] px-2.5 py-1 text-[#0B5D6B]">
              Refunds: ₹{filteredTotals.refunds.toLocaleString("en-IN")}
            </span>
          )}
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
              <tr>
                <th className="px-3 py-2.5">Date &amp; Ref</th>
                <th className="px-3 py-2.5">Client &amp; Plan</th>
                <th className="px-3 py-2.5">Mode / MITC</th>
                <th className="px-3 py-2.5">Gross Paid</th>
                <th className="px-3 py-2.5">Base + GST</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-[#64748B]">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F4FAFB]">
                    <td className="px-3 py-2.5">
                      <p className="font-mono font-bold text-[#0F172A]">{t.paymentDate}</p>
                      <p className="text-[11px] text-[#64748B]">{t.gatewayOrderId !== "—" ? t.gatewayOrderId : t.transactionReference}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#0F172A]">
                        {t.clientName} ({t.registrationId})
                      </p>
                      <p className="text-[#64748B]">
                        {t.packageName} · {t.durationLabel}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0F172A]">{t.paymentMode}</p>
                      <p className="text-[11px] text-[#64748B]">
                        MITC: {t.mitcConsentedAt ? t.mitcConsentedAt.slice(0, 10) : "Offline/Pending"}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#0F172A]">
                        ₹{t.amountPaid.toLocaleString("en-IN")}
                      </p>
                      {t.refundedAmount > 0 && (
                        <p className="text-[11px] text-[#0B5D6B]">
                          Refunded: ₹{t.refundedAmount.toLocaleString("en-IN")}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#0B5D6B]">
                        ₹{t.baseRevenue.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        + ₹{t.gstAmount.toLocaleString("en-IN")} GST
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={t.paymentStatus} />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {t.amountPaid > 0 && t.refundedAmount < t.amountPaid && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundTarget({
                              id: t.id,
                              clientName: t.clientName,
                              amountPaid: t.amountPaid,
                            });
                            setRefundAmount(String(t.amountPaid));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                        >
                          <RotateCcw className="h-3 w-3" /> Pro-Rata Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Company Expenses List */}
      {data && data.expenses.length > 0 && (
        <div className="mt-6 rounded-2xl border border-[#E2ECEF] bg-white p-5">
          <h2 className="text-base font-bold text-[#0F172A]">Operating Expenses Log</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Title &amp; Vendor</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Mode / Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {data.expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-3 py-2 font-mono">{ex.expenseDate}</td>
                    <td className="px-3 py-2 font-bold text-[#475569]">{ex.category}</td>
                    <td className="px-3 py-2">
                      <p className="font-semibold text-[#0F172A]">{ex.title}</p>
                      <p className="text-[#64748B]">{ex.vendorName}</p>
                    </td>
                    <td className="px-3 py-2 font-bold text-[#0B5D6B]">
                      ₹{ex.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2 text-[#64748B]">
                      {ex.paymentMode} · {ex.referenceNo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h2 className="text-base font-bold text-[#0F172A]">Record Company Expense</h2>
              <button type="button" onClick={() => setShowExpenseModal(false)}>
                <X className="h-5 w-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleAddExpense} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="date"
                  value={expForm.expenseDate}
                  onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <select
                  value={expForm.category}
                  onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                >
                  <option value="MARKETING_ADS">Marketing / Ads</option>
                  <option value="STAFF_SALARY">Staff Salary / Comm.</option>
                  <option value="TECH_API">Tech / Cashfree / KRA API</option>
                  <option value="COMPLIANCE_AUDIT">CA / SEBI / RAASB Audit</option>
                  <option value="OFFICE_ADMIN">Office / Admin</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <input
                required
                placeholder="Expense Title *"
                value={expForm.title}
                onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  placeholder="Amount ₹ *"
                  value={expForm.amount}
                  onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  type="number"
                  placeholder="GST Input ₹"
                  value={expForm.gstPaid}
                  onChange={(e) => setExpForm({ ...expForm, gstPaid: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Vendor Name"
                  value={expForm.vendorName}
                  onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  placeholder="Txn Reference"
                  value={expForm.referenceNo}
                  onChange={(e) => setExpForm({ ...expForm, referenceNo: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                {busy ? "Saving..." : "Save Expense"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Pro-Rata Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h2 className="text-base font-bold text-[#0F172A]">
                Record SEBI Pro-Rata Refund ({refundTarget.clientName})
              </h2>
              <button type="button" onClick={() => setRefundTarget(null)}>
                <X className="h-5 w-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleRecordRefund} className="mt-4 space-y-3 text-xs">
              <p className="text-[#475569]">
                Original Amount Paid: <strong>₹{refundTarget.amountPaid.toLocaleString("en-IN")}</strong>
              </p>
              <input
                required
                type="number"
                step="0.01"
                max={refundTarget.amountPaid}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="Pro-Rata Refund Amount ₹"
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <textarea
                required
                rows={2}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Termination / Pro-rata refund calculation note"
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:bg-[#084853]"
              >
                {busy ? "Saving..." : "Record Pro-Rata Refund"}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
