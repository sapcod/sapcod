"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart3,
  Brain,
  Calendar,
  CheckCircle2,
  Compass,
  Crown,
  IndianRupee,
  Layers,
  Lightbulb,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";

interface AnalysisData {
  readOnly: boolean;
  generatedAt: string;
  overview: {
    totalClients: number;
    kycCompletedCount: number;
    agreementSignedCount: number;
    kycCompletionRatePct: number;
    totalSubscriptions: number;
    activeSubscriptions: number;
    pausedSubscriptions: number;
    pauseRatePct: number;
    grossRevenueInr: number;
    totalRefundedInr: number;
    netRevenueInr: number;
    avgTicketSizeInr: number;
    returningCustomers: number;
    payingClientsCount: number;
    returningCustomerRatePct: number;
    totalLeads: number;
    convertedTotalLeads: number;
    overallLeadConvPct: number;
    tipWinRatePct: number;
  };
  peakRevenueMonth: {
    month: string;
    label: string;
    revenue: number;
    subscriptions: number;
    leads: number;
  } | null;
  peakWorkloadMonth: {
    month: string;
    label: string;
    revenue: number;
    subscriptions: number;
    leads: number;
  } | null;
  monthlyTrends: Array<{
    month: string;
    label: string;
    leads: number;
    subscriptions: number;
    revenue: number;
  }>;
  topSegments: Array<{ segment: string; subscriptions: number; leads: number; revenue: number }>;
  topPlans: Array<{
    packageName: string;
    segment: string;
    count: number;
    revenue: number;
    sharePct: number;
  }>;
  clientCategories: Array<{ category: string; count: number }>;
  channelPerformance: Array<{
    channel: string;
    leads: number;
    converted: number;
    conversionRatePct: number;
  }>;
  staffLeaderboard: Array<{
    id: string;
    fullName: string;
    role: string;
    staffLevel: number;
    hierarchyRole: string;
    designation: string;
    monthlySalary: number;
    commissionPercent: number;
    commissionTarget: number;
    assignedLeadsCount: number;
    convertedLeadsCount: number;
    conversionRatePct: number;
    revenueGeneratedInr: number;
    estimatedIncentiveInr: number;
    totalCompensationInr: number;
    roiMultiple: number;
    promotionReadiness: "PROMOTE" | "ON_TRACK" | "NEEDS_COACHING";
    promotionNote: string;
  }>;
  goodFindings: string[];
  badFindings: string[];
  focusAreas: string[];
  newGrowthIdeas: string[];
}

type AnalystSection = "all" | "insights" | "seasonality" | "clients" | "staff";

const formatInr = (val: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val || 0);

const PALETTE = ["#0B5D6B", "#45C4D6", "#059669", "#E11D48", "#084853", "#64748B"];

export default function AdminAnalystPage() {
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [section, setSection] = useState<AnalystSection>("all");

  const loadAnalysis = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/analyst", { cache: "no-store" });
      const json = (await res.json()) as AnalysisData & { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to compute organization intelligence report.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error fetching read-only intelligence.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAnalysis(false);
    }, 0);
    return () => clearTimeout(id);
  }, [loadAnalysis]);

  const maxMonthlyRev = useMemo(
    () => Math.max(1, ...(data?.monthlyTrends.map((m) => m.revenue) || [1])),
    [data]
  );
  const maxSegmentRev = useMemo(
    () => Math.max(1, ...(data?.topSegments.map((s) => s.revenue) || [1])),
    [data]
  );
  const maxStaffRev = useMemo(
    () => Math.max(1, ...(data?.staffLeaderboard.map((s) => s.revenueGeneratedInr) || [1])),
    [data]
  );

  // Executive SVG revenue sparkline across monthlyTrends
  const monthlyAreaSvg = useMemo(() => {
    const pts = data?.monthlyTrends || [];
    if (pts.length === 0) return null;
    const w = 640;
    const h = 150;
    const padX = 24;
    const padY = 20;
    const maxRev = Math.max(1, ...pts.map((p) => p.revenue));
    const coords = pts.map((p, idx) => {
      const x =
        pts.length > 1 ? padX + (idx / (pts.length - 1)) * (w - padX * 2) : w / 2;
      const y = h - padY - (p.revenue / maxRev) * (h - padY * 2);
      return { x, y, ...p };
    });
    const line = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
    const area = `${line} L ${coords[coords.length - 1].x} ${h - padY} L ${coords[0].x} ${h - padY} Z`;
    return { w, h, padX, padY, coords, line, area };
  }, [data]);

  const promoteCandidates = useMemo(
    () => (data?.staffLeaderboard || []).filter((s) => s.promotionReadiness === "PROMOTE"),
    [data]
  );
  const topRoiStaff = useMemo(
    () =>
      [...(data?.staffLeaderboard || [])].sort((a, b) => b.roiMultiple - a.roiMultiple)[0] ||
      null,
    [data]
  );

  return (
    <AdminShell>
      <div className="space-y-6">
        <AdminPageHeader
          badge="Live Read-Only Brain"
          badgePulse
          title={
            <span className="inline-flex items-center gap-2">
              <Brain className="h-6 w-6 text-[#0B5D6B]" />
              AI Organization Data Analyst
            </span>
          }
          description="Executive business intelligence across revenue, monthly seasonal peaks, client retention, best plans & segments, staff incentives, and AI strategic growth suggestions."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-extrabold text-[#084853] shadow-2xs">
                <Lock className="h-3.5 w-3.5 text-[#0B5D6B]" />
                STRICTLY READ-ONLY · ZERO EDIT ACCESS
              </span>
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void loadAnalysis(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB] hover:text-[#084853] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#0B5D6B] ${refreshing ? "animate-spin" : ""}`}
                />
                {refreshing ? "Analyzing..." : "Re-Analyze Live Data"}
              </button>
            </div>
          }
        />

        {error && (
          <div className="rounded-2xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-3 text-xs font-bold text-[#E11D48] shadow-xs">
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-2xl bg-[#E6F7FA]" />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-56 animate-pulse rounded-2xl bg-[#E2ECEF]/70" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* 1. HERO EXECUTIVE INSTITUTIONAL FINTECH LIGHT INTELLIGENCE BANNER */}
            <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-white p-5 text-[#0F172A] shadow-xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold tracking-wider text-[#0B5D6B] uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" />
                  Automated Whole-Organization Telemetry
                </span>
                <span className="text-[11px] text-[#64748B]">
                  Snapshot Computed: {new Date(data.generatedAt).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                    <IndianRupee className="h-3.5 w-3.5" />
                    Net Realized Revenue
                  </div>
                  <p className="mt-2 text-2xl font-black tracking-tight text-[#0F172A] tabular-nums">
                    {formatInr(data.overview.netRevenueInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Gross {formatInr(data.overview.grossRevenueInr)} · Avg Ticket{" "}
                    {formatInr(data.overview.avgTicketSizeInr)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                    <Users className="h-3.5 w-3.5" />
                    Returning Loyalty
                  </div>
                  <p className="mt-2 text-2xl font-black tracking-tight text-[#0F172A] tabular-nums">
                    {data.overview.returningCustomerRatePct}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    {data.overview.returningCustomers} repeat of {data.overview.payingClientsCount}{" "}
                    paying clients
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                    <Target className="h-3.5 w-3.5" />
                    CRM Win Rate
                  </div>
                  <p className="mt-2 text-2xl font-black tracking-tight text-[#0F172A] tabular-nums">
                    {data.overview.overallLeadConvPct}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    {data.overview.convertedTotalLeads} converted from {data.overview.totalLeads} leads
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                    <Calendar className="h-3.5 w-3.5" />
                    Peak Business Month
                  </div>
                  <p className="mt-2 text-2xl font-black tracking-tight text-[#0F172A]">
                    {data.peakWorkloadMonth?.label || "—"}
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Top Revenue: {data.peakRevenueMonth?.label || "—"} (
                    {formatInr(data.peakRevenueMonth?.revenue || 0)})
                  </p>
                </div>

                <div className="col-span-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5 lg:col-span-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Desk Quality &amp; KYC
                  </div>
                  <p className="mt-2 text-2xl font-black tracking-tight text-[#0F172A] tabular-nums">
                    {data.overview.kycCompletionRatePct}%{" "}
                    <span className="text-sm font-semibold text-[#0B5D6B]">KYC</span>
                  </p>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Tip Win: {data.overview.tipWinRatePct}% · Pause: {data.overview.pauseRatePct}%
                  </p>
                </div>
              </div>
            </div>

            {/* 2. CLEAN SECTION FILTER BAR */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-1.5 shadow-2xs">
                {(
                  [
                    { id: "all", label: "All Executive Views", icon: Layers },
                    { id: "insights", label: "AI Strengths, Risks & Suggestions", icon: Lightbulb },
                    { id: "seasonality", label: "Months, Segments & Top Plans", icon: BarChart3 },
                    { id: "clients", label: "Client Behaviour & Channels", icon: Users },
                    { id: "staff", label: "Staff Performance & Promotions", icon: Award },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSection(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? "bg-[#0B5D6B] text-white shadow-xs"
                          : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] font-semibold text-[#64748B]">
                Analyzing {data.overview.totalClients} clients · {data.overview.totalSubscriptions}{" "}
                subscriptions · {data.staffLeaderboard.length} active staff
              </span>
            </div>

            {/* 3. AI STRATEGIC INTELLIGENCE MATRIX (STRENGTHS / BOTTLENECKS / FOCUS / NEW IDEAS) */}
            {(section === "all" || section === "insights") && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#084853] sm:text-base">
                      <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                      What Is Performing Well (Strengths)
                    </h2>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-bold text-[#084853]">
                      {data.goodFindings.length} Positive Signals
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs text-[#475569]">
                    {data.goodFindings.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 px-3.5 py-2.5 leading-relaxed"
                      >
                        <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#084853] sm:text-base">
                      <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                        <AlertTriangle className="h-4 w-4" />
                      </span>
                      Weaknesses &amp; Bottlenecks (Needs Attention)
                    </h2>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-bold text-[#084853]">
                      {data.badFindings.length} Findings
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs text-[#475569]">
                    {data.badFindings.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 px-3.5 py-2.5 leading-relaxed"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#084853] sm:text-base">
                      <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                        <Compass className="h-4 w-4" />
                      </span>
                      Where To Focus More Energy
                    </h2>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-bold text-[#084853]">
                      Priority Actions
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs text-[#475569]">
                    {data.focusAreas.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 px-3.5 py-2.5 leading-relaxed"
                      >
                        <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E2ECEF]/90 bg-[#E6F7FA] p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#084853] sm:text-base">
                      <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                        <Lightbulb className="h-4 w-4" />
                      </span>
                      Auto-Suggestions: New Opportunities To Launch
                    </h2>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-bold text-[#084853]">
                      AI Roadmap
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs text-[#475569]">
                    {data.newGrowthIdeas.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-white/90 px-3.5 py-2.5 leading-relaxed shadow-2xs"
                      >
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 4. SEASONALITY, PEAK MONTHS, SEGMENTS & TOP PLANS VISUALS */}
            {(section === "all" || section === "seasonality") && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Monthly Revenue Curve + Peak Bar Breakdown */}
                  <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                          <BarChart3 className="h-4 w-4 text-[#0B5D6B]" />
                          Monthly Workload &amp; Revenue Trajectory
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          Reveals seasonal peak months by revenue collected, plans sold, and lead volume.
                        </p>
                      </div>
                      {data.peakRevenueMonth && (
                        <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-extrabold text-[#0F172A]">
                          ★ Peak: {data.peakRevenueMonth.label}
                        </span>
                      )}
                    </div>

                    {monthlyAreaSvg && (
                      <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                        <svg
                          viewBox={`0 0 ${monthlyAreaSvg.w} ${monthlyAreaSvg.h}`}
                          className="h-36 w-full overflow-visible"
                        >
                          <path d={monthlyAreaSvg.area} fill="#0B5D6B" fillOpacity="0.12" />
                          <path
                            d={monthlyAreaSvg.line}
                            fill="none"
                            stroke="#0B5D6B"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {monthlyAreaSvg.coords.map((c) => (
                            <g key={c.month}>
                              <circle
                                cx={c.x}
                                cy={c.y}
                                r="4.5"
                                fill="#ffffff"
                                stroke="#0B5D6B"
                                strokeWidth="2.5"
                              />
                              <text
                                x={c.x}
                                y={c.y - 9}
                                textAnchor="middle"
                                fontSize="9.5"
                                fontWeight="700"
                                fill="#0f172a"
                              >
                                {c.revenue >= 1000
                                  ? `₹${(c.revenue / 1000).toFixed(1)}k`
                                  : `₹${c.revenue}`}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    )}

                    <div className="mt-4 space-y-2.5 text-xs">
                      {data.monthlyTrends.map((m) => {
                        const pct = Math.max(4, Math.round((m.revenue / maxMonthlyRev) * 100));
                        const isPeakRev = data.peakRevenueMonth?.month === m.month;
                        const isPeakWork = data.peakWorkloadMonth?.month === m.month;
                        return (
                          <div key={m.month}>
                            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                              <span className="flex items-center gap-2 text-[#0F172A]">
                                {m.label}
                                {isPeakRev && (
                                  <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[9px] font-black text-[#084853] uppercase">
                                    Rev Peak
                                  </span>
                                )}
                                {isPeakWork && (
                                  <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[9px] font-black text-[#084853] uppercase">
                                    Work Peak
                                  </span>
                                )}
                              </span>
                              <span className="tabular-nums text-[#475569]">
                                <strong>{formatInr(m.revenue)}</strong> · {m.subscriptions} plans ·{" "}
                                {m.leads} leads
                              </span>
                            </div>
                            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                              <div
                                className={`h-full rounded-full ${
                                  isPeakRev
                                    ? "bg-[#0B5D6B]"
                                    : "bg-[#0B5D6B]/80"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                      {data.monthlyTrends.length === 0 && (
                        <p className="py-6 text-center text-[#64748B]">
                          No monthly records available yet.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Top 5 Plans Revenue Column Chart */}
                  <div className="flex flex-col gap-5 lg:col-span-5">
                    <ClosingColumnGraph
                      title="Most Purchased Plans (Count & Revenue)"
                      subtitle="Top 5 plans ranked by subscriber volume and contracted revenue."
                      bars={Array.from({ length: 5 }, (_, idx) => {
                        const p = data.topPlans[idx];
                        return p
                          ? {
                              key: p.packageName,
                              label: p.packageName,
                              count: p.count,
                              amount: p.revenue,
                              color: PALETTE[idx % PALETTE.length],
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

                    {/* Top Market Segments Breakdown */}
                    <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                        <TrendingUp className="h-4 w-4 text-[#0B5D6B]" />
                        Segment Revenue &amp; Lead Demand
                      </h3>
                      <div className="mt-3 space-y-2.5 text-xs">
                        {data.topSegments.slice(0, 6).map((seg, i) => {
                          const w = Math.max(6, Math.round((seg.revenue / maxSegmentRev) * 100));
                          return (
                            <div key={seg.segment}>
                              <div className="flex justify-between font-semibold">
                                <span className="text-[#0F172A]">{seg.segment}</span>
                                <span className="tabular-nums text-[#475569]">
                                  {formatInr(seg.revenue)} · {seg.subscriptions} plans · {seg.leads}{" "}
                                  leads
                                </span>
                              </div>
                              <div className="mt-1 h-2 w-full rounded-full bg-[#F4FAFB]">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${w}%`,
                                    backgroundColor: PALETTE[i % PALETTE.length],
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. CLIENT BEHAVIOUR, RETURNING CUSTOMERS & ACQUISITION CHANNELS */}
            {(section === "all" || section === "clients") && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <InteractiveDonutChart
                  title="Client Repeat & Retention Mix"
                  subtitle="Returning/renewed buyers vs single-cycle clients."
                  centerValue={`${data.overview.returningCustomerRatePct}%`}
                  centerLabel="RETURNING"
                  slices={[
                    {
                      key: "RETURNING",
                      label: "Returning / Repeat",
                      value: data.overview.returningCustomers,
                      color: "#0B5D6B",
                    },
                    {
                      key: "ONE_TIME",
                      label: "Single-Cycle Paying",
                      value: Math.max(
                        0,
                        data.overview.payingClientsCount - data.overview.returningCustomers
                      ),
                      color: "#94a3b8",
                    },
                  ]}
                />

                <InteractiveDonutChart
                  title="Client Category Behaviour"
                  subtitle="Distribution across Retail, HNI, Intraday & Swing traders."
                  centerValue={data.overview.totalClients}
                  centerLabel="CLIENTS"
                  slices={
                    data.clientCategories.length > 0
                      ? data.clientCategories.map((c, idx) => ({
                          key: c.category,
                          label: c.category,
                          value: c.count,
                          color: PALETTE[idx % PALETTE.length],
                        }))
                      : [{ key: "NONE", label: "No Clients", value: 0, color: "#cbd5e1" }]
                  }
                />

                <InteractiveDonutChart
                  title="Lead Origin & Conversion Volume"
                  subtitle="Share of CRM leads across Ads, Affiliate & Organic."
                  centerValue={data.overview.totalLeads}
                  centerLabel="LEADS"
                  slices={
                    data.channelPerformance.length > 0
                      ? data.channelPerformance.map((ch, idx) => ({
                          key: ch.channel,
                          label: ch.channel,
                          value: ch.leads,
                          sublabel: `${ch.conversionRatePct}% win`,
                          color: PALETTE[idx % PALETTE.length],
                        }))
                      : [{ key: "NONE", label: "No Leads", value: 0, color: "#cbd5e1" }]
                  }
                />
              </div>
            )}

            {/* 6. STAFF PERFORMANCE, INCENTIVES & PROMOTION MATRIX */}
            {(section === "all" || section === "staff") && (
              <div className="space-y-4">
                {/* Highlight Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wide text-[#084853] uppercase">
                        Top Revenue Driver
                      </span>
                      <Crown className="h-4 w-4 text-[#0B5D6B]" />
                    </div>
                    <p className="mt-2 text-lg font-black text-[#0F172A]">
                      {data.staffLeaderboard[0]?.fullName || "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Revenue:{" "}
                      <strong className="text-[#0B5D6B]">
                        {formatInr(data.staffLeaderboard[0]?.revenueGeneratedInr || 0)}
                      </strong>{" "}
                      ({data.staffLeaderboard[0]?.conversionRatePct || 0}% conversion)
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wide text-[#084853] uppercase">
                        Highest Compensation ROI
                      </span>
                      <TrendingUp className="h-4 w-4 text-[#0B5D6B]" />
                    </div>
                    <p className="mt-2 text-lg font-black text-[#0F172A]">
                      {topRoiStaff?.fullName || "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      ROI Multiple:{" "}
                      <strong className="text-[#0B5D6B]">{topRoiStaff?.roiMultiple || 0}x</strong>{" "}
                      (Incentive: {formatInr(topRoiStaff?.estimatedIncentiveInr || 0)})
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wide text-[#084853] uppercase">
                        Ready For Promotion
                      </span>
                      <Award className="h-4 w-4 text-[#0B5D6B]" />
                    </div>
                    <p className="mt-2 text-lg font-black text-[#0F172A]">
                      {promoteCandidates.length} Team Member(s)
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#475569]">
                      {promoteCandidates.length > 0
                        ? promoteCandidates.map((p) => p.fullName).join(", ")
                        : "Track conversions >= 25% or ROI >= 3x"}
                    </p>
                  </div>
                </div>

                {/* Staff Performance Leaderboard Table */}
                <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                        <Brain className="h-4 w-4 text-[#0B5D6B]" />
                        Staff Productivity, Commission Incentives &amp; Promotion Evaluation
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Calculated automatically from assigned leads, conversions, collected revenue, HR base salary &amp; commission tiers.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[#475569]">
                        <tr>
                          <th className="py-2.5 pl-3 pr-3">Rank &amp; Staff Member</th>
                          <th className="py-2.5 pr-3">Lead Conversion Funnel</th>
                          <th className="py-2.5 pr-3">Revenue Contribution</th>
                          <th className="py-2.5 pr-3">Salary &amp; Incentive</th>
                          <th className="py-2.5 pr-3">ROI</th>
                          <th className="py-2.5 pr-3">Promotion Evaluation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2ECEF]">
                        {data.staffLeaderboard.map((st, idx) => {
                          const revBarPct = Math.max(
                            4,
                            Math.round((st.revenueGeneratedInr / maxStaffRev) * 100)
                          );
                          return (
                            <tr key={st.id} className="hover:bg-[#F4FAFB]">
                              <td className="py-3.5 pl-3 pr-3">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${
                                      idx === 0
                                        ? "bg-[#E6F7FA] text-[#084853]"
                                        : "bg-[#F4FAFB] text-[#475569]"
                                    }`}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <div>
                                    <p className="font-bold text-[#0F172A]">{st.fullName}</p>
                                    <p className="text-[11px] text-[#64748B]">
                                      {st.designation} · {st.hierarchyRole}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 pr-3">
                                <p>
                                  <strong>{st.assignedLeadsCount}</strong> assigned →{" "}
                                  <strong className="text-[#0B5D6B]">
                                    {st.convertedLeadsCount}
                                  </strong>{" "}
                                  won ({st.conversionRatePct}%)
                                </p>
                                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-[#F4FAFB]">
                                  <div
                                    className="h-full rounded-full bg-[#0B5D6B]"
                                    style={{ width: `${Math.min(100, st.conversionRatePct)}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3.5 pr-3">
                                <p className="font-black text-[#0B5D6B] tabular-nums">
                                  {formatInr(st.revenueGeneratedInr)}
                                </p>
                                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-[#F4FAFB]">
                                  <div
                                    className="h-full rounded-full bg-[#0B5D6B]"
                                    style={{ width: `${revBarPct}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3.5 pr-3">
                                <p className="text-[#475569]">Base: {formatInr(st.monthlySalary)}</p>
                                <p className="text-[11px] font-bold text-[#0B5D6B]">
                                  Incentive ({st.commissionPercent}%):{" "}
                                  {formatInr(st.estimatedIncentiveInr)}
                                </p>
                              </td>
                              <td className="py-3.5 pr-3 font-black text-[#0F172A]">
                                {st.roiMultiple}x
                              </td>
                              <td className="py-3.5 pr-3 max-w-xs">
                                <span
                                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                                    st.promotionReadiness === "PROMOTE"
                                      ? "bg-[#E6F7FA] text-[#084853]"
                                      : st.promotionReadiness === "NEEDS_COACHING"
                                        ? "bg-[#E6F7FA] text-[#084853]"
                                        : "bg-[#F4FAFB] text-[#475569]"
                                  }`}
                                >
                                  {st.promotionReadiness}
                                </span>
                                <p className="mt-1 text-[11px] text-[#64748B]">{st.promotionNote}</p>
                              </td>
                            </tr>
                          );
                        })}
                        {data.staffLeaderboard.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-[#64748B]">
                              No active staff data available yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
