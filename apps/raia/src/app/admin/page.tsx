"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import { ServiceLogo } from "@/components/ServiceLogos";
import { LeadFollowUpHistoryDrawer } from "@/components/LeadFollowUpHistoryDrawer";
import { categoryLabel, formatInrSigned } from "@/lib/tips-utils";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BellRing,
  Bot,
  Briefcase,
  Building2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  History,
  IndianRupee,
  LifeBuoy,
  Mail,
  MousePointerClick,
  RefreshCw,
  ScanFace,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";

interface DashboardData {
  stats: {
    totalRegistrations: number;
    newRegistrations: number;
    pendingAdminReview: number;
    pendingPayment: number;
    pendingPanVerification: number;
    pendingKyc: number;
    pendingAgreement: number;
    agreementSent: number;
    agreementSigned: number;
    activeClients: number;
    rejectedOrFailed: number;
  };
  analytics?: {
    totalCollectedRevenue: number;
    totalContractedValue: number;
    pendingReceivables: number;
    conversionRate: number;
    avgTicketSize: number;
    packageBreakdown: Array<{
      name: string;
      segment: string;
      count: number;
      revenue: number;
    }>;
    funnelStages: Array<{
      label: string;
      count: number;
    }>;
    actionQueue: Array<{
      id: string;
      registrationId: string;
      fullName: string;
      mobile: string;
      status: string;
      createdAt: string;
      payments: Array<{ paymentStatus: string; remainingAmount: number }>;
    }>;
  };
  crmIntelligence?: {
    totalLeads: number;
    openLeads: number;
    hotLeads: number;
    warmLeads: number;
    coldLeads: number;
    convertedLeads: number;
    unassignedLeads: number;
    dueFollowUps: number;
    weightedPipelineInr: number;
    winRatePct: number;
    recentActivities: Array<{
      id: string;
      activityType: string;
      summary: string;
      createdAt: string;
      lead: {
        id: string;
        leadCode: string;
        fullName: string;
        mobile: string;
        status: string;
        leadTemperature: string;
        adPlatform: string;
      };
      actorAdmin?: { fullName: string; staffLevel: number } | null;
    }>;
  };
  adsAndPixels?: {
    activeCampaigns: number;
    totalCampaigns: number;
    totalSpendInr: number;
    paidAdLeads: number;
    googleLeads: number;
    metaLeads: number;
    affiliateLeads?: number;
    organicLeads: number;
    paidAdRevenueInr: number;
    roas: number;
    googlePixelMode: string;
    metaPixelMode: string;
    totalPixelEvents: number;
    recentPixelLogs: Array<{
      id: string;
      eventId: string;
      eventName: string;
      adPlatform: string;
      valueInr: number;
      contentName: string;
      maskedContact: string;
      metaCapiStatus: string;
      googleMpStatus: string;
      ts: string;
    }>;
  };
  tipsDesk?: {
    totalCalls: number;
    openCalls: number;
    winCalls: number;
    lossCalls: number;
    winRatePct: number;
    netPnlAmount: number;
    todayNetPnlAmount: number;
    activeSubscribersCount: number;
    recentTips: Array<{
      id: string;
      tipCode: string;
      symbol: string;
      action: string;
      marketCategory: string;
      tradeType: string;
      packageName: string;
      outcomeStatus: string;
      profitLossAmount: number;
      deliveredCount: number;
      totalRecipients: number;
      dispatchedAt: string;
    }>;
  };
  complianceAndDigio?: {
    digioKycCount: number;
    cvlKraCount: number;
    digioSignedCount: number;
    fiveYearVaultCount: number;
    researchArchiveCount: number;
    openComplaintsCount: number;
    nismAlertsCount: number;
    pendingFilingsCount: number;
  };
  companyFinance?: {
    totalExpensesInr: number;
    netOperatingProfitInr: number;
  };
  platformPulse?: {
    pendingAffiliateApprovals: number;
    approvedAffiliates: number;
    affiliateClicks: number;
    affiliateCommissionInr: number;
    openSupportThreadsCount: number;
    pausedSubscriptionsCount: number;
    clientJournalTradesCount: number;
    activeStaffCount: number;
    monthlySalaryLiabilityInr: number;
    pendingLeavesCount: number;
    chatGroupsCount: number;
    scraperJobsCount: number;
    voiceCallsCount: number;
    customEmailCampaignsCount: number;
    pushBroadcastsCount: number;
  };
  recentClients: Array<{
    id: string;
    registrationId: string;
    fullName: string;
    mobile: string;
    email: string;
    panMasked: string | null;
    status: string;
    registrationSource: string;
    createdAt: string;
    subscriptions: Array<{ packageName: string; segment: string; totalPayable: number }>;
    payments: Array<{ paymentStatus: string; amountPaid: number }>;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorType: string;
    actorEmail: string | null;
    action: string;
    entityType: string;
    createdAt: string;
  }>;
  integrations: Array<{
    key: string;
    name: string;
    mode: string;
  }>;
  expiringSubscriptions?: Array<{
    subscriptionId: string;
    clientId: string;
    registrationId: string;
    fullName: string;
    mobile: string;
    email: string;
    packageName: string;
    endDate: string;
    daysRemaining: number;
    expiryReminderSentAt: string | null;
    expiryReminderCount: number;
  }>;
}

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sendingReminderId, setSendingReminderId] = useState<string | null>(null);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [pulseTab, setPulseTab] = useState<"TIPS" | "PIXELS" | "AUDIT">("TIPS");
  const [historyLeadId, setHistoryLeadId] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const r = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (r.status === 403) {
        router.replace("/staff");
        return;
      }
      if (r.ok) {
        const j = await r.json();
        setData(j);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadDashboard(false);
    }, 0);
    return () => clearTimeout(id);
  }, [loadDashboard]);

  const handleSendManualReminder = async (subscriptionId: string, fullName: string) => {
    setSendingReminderId(subscriptionId);
    setReminderNotice(null);
    try {
      const res = await fetch("/api/admin/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId }),
      });
      const json = await res.json();
      if (res.ok) {
        setReminderNotice(`Renewal reminder sent to ${fullName} via Email, WhatsApp & SMS.`);
        await loadDashboard(true);
      } else {
        setReminderNotice(json.error || "Failed to send reminder.");
      }
    } finally {
      setSendingReminderId(null);
    }
  };

  const statCards = data
    ? [
        {
          label: "Total Registrations",
          val: data.stats.totalRegistrations,
          href: "/admin/clients",
          icon: Users,
          tone: "text-[#0F172A]",
          badgeBg: "bg-[#F4FAFB] text-[#475569]",
        },
        {
          label: "New Registrations",
          val: data.stats.newRegistrations,
          href: "/admin/clients?status=NEW_REGISTRATION",
          icon: UserPlus,
          tone: "text-[#0B5D6B]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Pending Admin Review",
          val: data.stats.pendingAdminReview,
          href: "/admin/clients?status=NEW_REGISTRATION",
          icon: ClipboardCheck,
          tone: "text-[#0B5D6B]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Pending Payment",
          val: data.stats.pendingPayment,
          href: "/admin/clients?paymentStatus=PENDING",
          icon: CreditCard,
          tone: "text-[#E11D48]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Pending PAN Check",
          val: data.stats.pendingPanVerification,
          href: "/admin/clients?status=PAN_PENDING",
          icon: ScanFace,
          tone: "text-[#E11D48]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Pending KYC",
          val: data.stats.pendingKyc,
          href: "/admin/clients?kycStatus=PENDING",
          icon: ShieldCheck,
          tone: "text-[#E11D48]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Pending Agreement",
          val: data.stats.pendingAgreement,
          href: "/admin/agreements",
          icon: FileText,
          tone: "text-[#0B5D6B]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Agreement Sent",
          val: data.stats.agreementSent,
          href: "/admin/clients?status=AGREEMENT_SENT_FOR_SIGNING",
          icon: Send,
          tone: "text-[#0B5D6B]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Agreement Signed",
          val: data.stats.agreementSigned,
          href: "/admin/clients?status=AGREEMENT_SIGNED",
          icon: FileCheck2,
          tone: "text-[#0B5D6B]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
        {
          label: "Active Clients",
          val: data.stats.activeClients,
          href: "/admin/clients?status=ACTIVE",
          icon: Sparkles,
          tone: "text-[#084853]",
          badgeBg: "bg-[#E6F7FA] text-[#084853]",
        },
        {
          label: "Rejected / Failed",
          val: data.stats.rejectedOrFailed,
          href: "/admin/clients?status=REJECTED",
          icon: AlertTriangle,
          tone: "text-[#E11D48]",
          badgeBg: "bg-[#E6F7FA] text-[#0B5D6B]",
        },
      ]
    : [];

  const analytics = data?.analytics;
  const crm = data?.crmIntelligence;
  const ads = data?.adsAndPixels;
  const tips = data?.tipsDesk;
  const comp = data?.complianceAndDigio;
  const finance = data?.companyFinance;
  const pulse = data?.platformPulse;

  const maxFunnel = Math.max(1, analytics?.funnelStages[0]?.count || 1);
  const maxPackageRev = Math.max(1, ...(analytics?.packageBreakdown.map((p) => p.revenue) || [1]));

  return (
    <AdminShell>
      {/* Executive Header + Operational Launchpad */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white px-4 py-4 shadow-sm sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#0B5D6B]" />
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-7 w-1.5 rounded-full bg-[#0B5D6B]" />
              <h1 className="text-xl font-black tracking-tight text-[#0F172A] sm:text-2xl">
                Your Company Command Center
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0B5D6B]" />
                Live Unified Telemetry
              </span>
            </div>
            <p className="mt-1 pl-4 text-xs text-[#64748B] sm:text-sm">
              Advisory revenue, Lead CRM follow-ups, Ads / Pixels, Market Tips P&amp;L, and client compliance in one view.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/analyst"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] shadow-2xs transition hover:bg-[#E6F7FA]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Data Analyst
            </Link>
            <Link
              href="/admin/client-portal"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] shadow-2xs transition hover:bg-[#E6F7FA]"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Client Support
            </Link>
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadDashboard(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#0B5D6B] ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {loading || !data ? (
        <div className="mt-5 space-y-4">
          <div className="h-36 animate-pulse rounded-2xl bg-[#E2ECEF]/70" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#E2ECEF]/70" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* 1. HERO NORTH-STAR FLAT INSTITUTIONAL FINTECH LIGHT FINANCIAL, PIPELINE & TIPS STRIP */}
          {analytics && (
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-xs sm:p-6">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#0B5D6B]" />
              <div className="relative grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                <Link
                  href="/admin/finance"
                  className="group rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5 transition hover:border-[#45C4D6]"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                    <IndianRupee className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Collected Revenue</span>
                  </div>
                  <p className="tabular-nums mt-1.5 text-lg font-black tracking-tight text-[#0F172A] sm:mt-2 sm:text-2xl">
                    {formatInr(analytics.totalCollectedRevenue)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#084853]/80 sm:text-[11px]">
                    Net Operating: {formatInr(finance?.netOperatingProfitInr ?? analytics.totalCollectedRevenue)}
                  </p>
                </Link>

                <Link
                  href="/admin/finance"
                  className="group rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5 transition hover:border-[#45C4D6]"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#E11D48] uppercase sm:text-[11px]">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Contracted / Due</span>
                  </div>
                  <p className="tabular-nums mt-1.5 text-lg font-black tracking-tight text-[#0F172A] sm:mt-2 sm:text-2xl">
                    {formatInr(analytics.totalContractedValue)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#E11D48]/80 sm:text-[11px]">
                    Receivables: {formatInr(analytics.pendingReceivables)} · Avg {formatInr(analytics.avgTicketSize)}
                  </p>
                </Link>

                <Link
                  href="/admin/crm"
                  className="group rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-3.5 transition hover:border-[#45C4D6]"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                    <Briefcase className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Weighted CRM Pipeline</span>
                  </div>
                  <p className="tabular-nums mt-1.5 text-lg font-black tracking-tight text-[#0F172A] sm:mt-2 sm:text-2xl">
                    {formatInr(crm?.weightedPipelineInr ?? 0)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                    {crm?.openLeads ?? 0} open leads · {crm?.winRatePct ?? 0}% CRM win
                  </p>
                </Link>

                <Link
                  href="/admin/ads"
                  className="group rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-3.5 transition hover:border-[#45C4D6]"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Paid Ads ROAS</span>
                  </div>
                  <p className="tabular-nums mt-1.5 text-lg font-black tracking-tight text-[#0F172A] sm:mt-2 sm:text-2xl">
                    {ads?.roas ?? 0}x
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
                    Spend {formatInr(ads?.totalSpendInr ?? 0)} · {ads?.paidAdLeads ?? 0} Ad leads
                  </p>
                </Link>

                <Link
                  href="/admin/tips/performance"
                  className="col-span-2 flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5 transition hover:border-[#45C4D6] lg:col-span-1 lg:block"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
                      <Zap className="h-3.5 w-3.5 shrink-0" />
                      <span>Tips Desk P&amp;L</span>
                    </div>
                  </div>
                  <p className="tabular-nums text-lg font-black tracking-tight text-[#0F172A] lg:mt-2 lg:text-2xl">
                    {formatInrSigned(tips?.netPnlAmount ?? 0)}
                  </p>
                  <p className="hidden text-[11px] text-[#475569] lg:mt-0.5 lg:block">
                    {tips?.winRatePct ?? 0}% accuracy · {tips?.openCalls ?? 0} open calls
                  </p>
                </Link>
              </div>
            </div>
          )}

          {/* 1B. URGENT ACTION ALERTS & PLATFORM TRIAGE STRIP */}
          {pulse && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Link
                href="/admin/affiliates"
                className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-xs shadow-2xs transition hover:border-[#45C4D6]"
              >
                <div>
                  <p className="font-bold text-[#64748B] text-[10px] uppercase">Affiliate Queue</p>
                  <p className="mt-0.5 text-base font-black text-[#0B5D6B]">
                    {pulse.pendingAffiliateApprovals} Pending
                  </p>
                </div>
                <Award className="h-4 w-4 text-[#0B5D6B]" />
              </Link>
              <Link
                href="/admin/support"
                className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-xs shadow-2xs transition hover:border-[#45C4D6]"
              >
                <div>
                  <p className="font-bold text-[#64748B] text-[10px] uppercase">Support Tickets</p>
                  <p className="mt-0.5 text-base font-black text-[#0B5D6B]">
                    {pulse.openSupportThreadsCount} Open
                  </p>
                </div>
                <LifeBuoy className="h-4 w-4 text-[#0B5D6B]" />
              </Link>
              <Link
                href="/admin/pause-rules"
                className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-xs shadow-2xs transition hover:border-slate-400"
              >
                <div>
                  <p className="font-bold text-[#64748B] text-[10px] uppercase">Paused Plans</p>
                  <p className="mt-0.5 text-base font-black text-[#0F172A]">
                    {pulse.pausedSubscriptionsCount} Paused
                  </p>
                </div>
                <Clock className="h-4 w-4 text-[#475569]" />
              </Link>
              <Link
                href="/admin/lead-distribution"
                className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-xs shadow-2xs transition hover:border-[#45C4D6]"
              >
                <div>
                  <p className="font-bold text-[#64748B] text-[10px] uppercase">Unassigned Leads</p>
                  <p className="mt-0.5 text-base font-black text-[#0B5D6B]">
                    {crm?.unassignedLeads ?? 0} Ready
                  </p>
                </div>
                <Users className="h-4 w-4 text-[#0B5D6B]" />
              </Link>
              <Link
                href="/admin/hr"
                className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-xs shadow-2xs transition hover:border-[#45C4D6]"
              >
                <div>
                  <p className="font-bold text-[#64748B] text-[10px] uppercase">Pending Leaves</p>
                  <p className="mt-0.5 text-base font-black text-[#0B5D6B]">
                    {pulse.pendingLeavesCount} Requests
                  </p>
                </div>
                <Building2 className="h-4 w-4 text-[#0B5D6B]" />
              </Link>
              <Link
                href="/admin/clients?status=NEW_REGISTRATION"
                className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-xs shadow-2xs transition hover:border-[#45C4D6]"
              >
                <div>
                  <p className="font-bold text-[#64748B] text-[10px] uppercase">Admin Review</p>
                  <p className="mt-0.5 text-base font-black text-[#0B5D6B]">
                    {data.stats.pendingAdminReview} Clients
                  </p>
                </div>
                <ClipboardCheck className="h-4 w-4 text-[#0B5D6B]" />
              </Link>
            </div>
          )}

          {/* 2. 4-PILLAR MODULE PULSE STRIP (CRM, ADS & PIXELS, MARKET TIPS, DIGIO & SEBI COMPLIANCE) */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* Pillar 1: Lead CRM & Staff Follow-Ups */}
            <Link
              href="/admin/crm"
              className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#084853]/50 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F2] px-2 py-0.5 text-[10px] font-extrabold text-[#E11D48]">
                    {crm?.hotLeads ?? 0} HOT · {crm?.warmLeads ?? 0} WARM
                  </span>
                  <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">Lead CRM &amp; Telecallers</h2>
                </div>
                <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                  <Briefcase className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
                <div>
                  <p className="font-extrabold text-[#0F172A]">{crm?.totalLeads ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Total</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#E11D48]">{crm?.dueFollowUps ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Due F/Up</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{crm?.unassignedLeads ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Unassigned</p>
                </div>
              </div>
              <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
                Open CRM &amp; Staff Follow-Ups <ArrowRight className="h-3 w-3" />
              </p>
            </Link>

            {/* Pillar 2: Google Ads, Meta Ads & CAPI Pixels */}
            <Link
              href="/admin/ads"
              className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                      <ServiceLogo service="google_ads" size={11} /> {ads?.googlePixelMode || "SANDBOX"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                      <ServiceLogo service="meta_ads" size={11} /> {ads?.metaPixelMode || "SANDBOX"}
                    </span>
                  </div>
                  <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">Google, Meta &amp; Pixels</h2>
                </div>
                <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                  <MousePointerClick className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{ads?.googleLeads ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Google Ads</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{ads?.metaLeads ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Meta Ads</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{ads?.organicLeads ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Organic</p>
                </div>
              </div>
              <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
                {ads?.activeCampaigns ?? 0} Live Ads · {ads?.totalPixelEvents ?? 0} CAPI Events{" "}
                <ArrowRight className="h-3 w-3" />
              </p>
            </Link>

            {/* Pillar 3: Market Tips & Auto-Subscriber Targeting */}
            <Link
              href="/admin/tips"
              className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                    {tips?.openCalls ?? 0} LIVE OPEN · AUTO-PLAN MATCH
                  </span>
                  <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">Real-Time Market Tips</h2>
                </div>
                <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                  <Zap className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
                <div>
                  <p className="font-extrabold text-[#0F172A]">{tips?.totalCalls ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Total Calls</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{tips?.winRatePct ?? 0}%</p>
                  <p className="text-[10px] text-[#64748B]">Win Rate</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">
                    {tips?.activeSubscribersCount ?? data.stats.activeClients}
                  </p>
                  <p className="text-[10px] text-[#64748B]">Subscribers</p>
                </div>
              </div>
              <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
                Auto-Select Subscribers &amp; Broadcast <ArrowRight className="h-3 w-3" />
              </p>
            </Link>

            {/* Pillar 4: Digio + CVL KRA & SEBI 5-Year Vault */}
            <Link
              href="/admin/compliance"
              className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                      <ServiceLogo service="digio" size={11} /> Digio KYC &amp; eSign
                    </span>
                  </div>
                  <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">SEBI 5-Year Audit Vault</h2>
                </div>
                <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{comp?.digioKycCount ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">Digio KYC</p>
                </div>
                <div>
                  <p className="font-extrabold text-[#0B5D6B]">{comp?.fiveYearVaultCount ?? 0}</p>
                  <p className="text-[10px] text-[#64748B]">5-Yr Vault</p>
                </div>
                <div>
                  <p
                    className={`font-extrabold ${
                      (comp?.openComplaintsCount ?? 0) + (comp?.nismAlertsCount ?? 0) > 0
                        ? "text-[#E11D48]"
                        : "text-[#0F172A]"
                    }`}
                  >
                    {(comp?.openComplaintsCount ?? 0) + (comp?.nismAlertsCount ?? 0)}
                  </p>
                  <p className="text-[10px] text-[#64748B]">Reg Alerts</p>
                </div>
              </div>
              <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
                {comp?.researchArchiveCount ?? 0} Reports · {comp?.pendingFilingsCount ?? 0} Pending Filings{" "}
                <ArrowRight className="h-3 w-3" />
              </p>
            </Link>
          </div>

          {/* 2B. GROWTH ENGINES, HR & OUTREACH COMMAND ROW */}
          {pulse && (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Link
                href="/admin/affiliates"
                className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                      {pulse.approvedAffiliates} ACTIVE PARTNERS
                    </span>
                    <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                      Affiliate Program
                    </h2>
                  </div>
                  <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                    <Award className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569]">
                  Clicks: <strong>{pulse.affiliateClicks}</strong> · Commission:{" "}
                  <strong>{formatInr(pulse.affiliateCommissionInr)}</strong>
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
                  Manage Affiliates &amp; Banners <ArrowRight className="h-3 w-3" />
                </p>
              </Link>

              <Link
                href="/admin/scraper"
                className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#084853] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                      LEAD DISCOVERY &amp; VOICE
                    </span>
                    <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                      Data Scraper &amp; AI Voice
                    </h2>
                  </div>
                  <span className="flex gap-1 rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                    <Search className="h-4 w-4" />
                    <Bot className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569]">
                  Scrape Jobs: <strong>{pulse.scraperJobsCount}</strong> · AI Calls:{" "}
                  <strong>{pulse.voiceCallsCount}</strong>
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px] font-bold text-[#0B5D6B]">
                  <span>Scraper Desk →</span>
                </div>
              </Link>

              <Link
                href="/admin/hr"
                className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                      {pulse.activeStaffCount} STAFF · {pulse.chatGroupsCount} CHAT GROUPS
                    </span>
                    <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                      HR, Payroll &amp; Staff Chat
                    </h2>
                  </div>
                  <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                    <Building2 className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569]">
                  Base Payroll: <strong>{formatInr(pulse.monthlySalaryLiabilityInr)}</strong>/mo
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#084853] group-hover:underline">
                  Open HR &amp; Payroll Desk <ArrowRight className="h-3 w-3" />
                </p>
              </Link>

              <Link
                href="/admin/email-studio"
                className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                      BROADCAST SUITE
                    </span>
                    <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                      Email Studio &amp; Push Alerts
                    </h2>
                  </div>
                  <span className="flex gap-1 rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
                    <Mail className="h-4 w-4" />
                    <Bell className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#475569]">
                  Emails: <strong>{pulse.customEmailCampaignsCount}</strong> · Push Alerts:{" "}
                  <strong>{pulse.pushBroadcastsCount}</strong>
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
                  Launch Campaigns <ArrowRight className="h-3 w-3" />
                </p>
              </Link>
            </div>
          )}

          {/* 3. 3-COLUMN INTERACTIVE INTELLIGENCE CHARTS */}
          {analytics && (
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <InteractiveDonutChart
                title="Lead Attribution (Ads, Affiliate & Organic)"
                subtitle="Google Ads, Meta Ads, Affiliate referrals & Organic landing isolation."
                centerValue={
                  (ads?.paidAdLeads ?? 0) +
                  (ads?.affiliateLeads ?? 0) +
                  (ads?.organicLeads ?? 0)
                }
                centerLabel="CRM LEADS"
                onSelect={() => router.push("/admin/ads")}
                slices={[
                  {
                    key: "GOOGLE_ADS",
                    label: "Google Ads",
                    value: ads?.googleLeads ?? 0,
                    color: "#0B5D6B",
                  },
                  {
                    key: "META_ADS",
                    label: "Meta Ads (FB/IG)",
                    value: ads?.metaLeads ?? 0,
                    color: "#0081fb",
                  },
                  {
                    key: "AFFILIATE",
                    label: "Affiliate Partners",
                    value: ads?.affiliateLeads ?? 0,
                    color: "#0B5D6B",
                  },
                  {
                    key: "ORGANIC",
                    label: "Organic / Free Trial",
                    value: ads?.organicLeads ?? 0,
                    color: "#059669",
                  },
                ]}
              />

              <InteractiveDonutChart
                title="Onboarding & KYC Pipeline Mix"
                subtitle="Client checkpoints across Payment, PAN/KYC & Digio eSign."
                centerValue={data.stats.totalRegistrations}
                centerLabel="CLIENTS"
                onSelect={() => router.push("/admin/clients")}
                slices={[
                  {
                    key: "ACTIVE",
                    label: "Active Clients",
                    value: data.stats.activeClients,
                    color: "#059669",
                  },
                  {
                    key: "SIGNED",
                    label: "Agreement Signed",
                    value: data.stats.agreementSigned,
                    color: "#0B5D6B",
                  },
                  {
                    key: "SENT",
                    label: "Awaiting eSign",
                    value: data.stats.agreementSent,
                    color: "#45C4D6",
                  },
                  {
                    key: "KYC_PAN",
                    label: "PAN / KYC Pending",
                    value: data.stats.pendingPanVerification + data.stats.pendingKyc,
                    color: "#E11D48",
                  },
                  {
                    key: "PAY",
                    label: "Payment Pending",
                    value: data.stats.pendingPayment,
                    color: "#E11D48",
                  },
                ]}
              />

              <ClosingColumnGraph
                title="Top Advisory Plans Revenue"
                subtitle="Subscribed client count and ₹ revenue per advisory plan."
                onSelect={() => router.push("/admin/plans")}
                bars={Array.from({ length: 5 }, (_, idx) => {
                  const p = analytics.packageBreakdown[idx];
                  const colors = ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B"];
                  return p
                    ? {
                        key: p.name,
                        label: p.segment || p.name,
                        count: p.count,
                        amount: p.revenue,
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

          {/* 4. LIVE STAFF FOLLOW-UP STREAM + SWITCHABLE TIPS / PIXELS / AUDIT PANEL */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Live Staff CRM Follow-Up History Feed */}
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A] sm:text-base">
                    <History className="h-4 w-4 text-[#0B5D6B]" /> Live Staff Follow-Up Stream
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Every call, WhatsApp, Meet &amp; escalation across L1–L4 staff. Click History to inspect full trail.
                  </p>
                </div>
                <Link
                  href="/admin/crm"
                  className="shrink-0 rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#F4FAFB]"
                >
                  CRM Desk →
                </Link>
              </div>

              <div className="mt-4 space-y-2.5">
                {!crm || crm.recentActivities.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#E2ECEF] py-8 text-center text-xs text-[#64748B]">
                    No CRM follow-up logs yet. Staff calls and notes appear here live.
                  </p>
                ) : (
                  crm.recentActivities.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-xs transition hover:border-[#E2ECEF] hover:bg-white"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#0F172A]">
                            {act.lead.fullName}
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B]">
                            {act.lead.leadCode}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                              act.lead.leadTemperature === "HOT"
                                ? "bg-[#FFF1F2] text-[#E11D48]"
                                : act.lead.leadTemperature === "WARM"
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : "bg-[#E2ECEF] text-[#475569]"
                            }`}
                          >
                            {act.lead.leadTemperature}
                          </span>
                          <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[9px] font-bold text-[#0B5D6B]">
                            {act.activityType.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-[#475569]">{act.summary}</p>
                        <p className="mt-0.5 text-[10px] text-[#64748B]">
                          {act.actorAdmin
                            ? `L${act.actorAdmin.staffLevel} · ${act.actorAdmin.fullName}`
                            : "System Automation"}{" "}
                          · {new Date(act.createdAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setHistoryLeadId(act.lead.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#084853] hover:text-white"
                      >
                        <History className="h-3 w-3" /> History
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right Switchable Telemetry Panel: Tips Calls | Pixel & CAPI Events | SEBI Compliance */}
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPulseTab("TIPS")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      pulseTab === "TIPS"
                        ? "bg-[#0B5D6B] text-white shadow-2xs"
                        : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                    }`}
                  >
                    Recent Tips ({tips?.recentTips.length ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPulseTab("PIXELS")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      pulseTab === "PIXELS"
                        ? "bg-[#0B5D6B] text-white shadow-2xs"
                        : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                    }`}
                  >
                    Pixels &amp; CAPI ({ads?.recentPixelLogs.length ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPulseTab("AUDIT")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      pulseTab === "AUDIT"
                        ? "bg-[#0B5D6B] text-white shadow-2xs"
                        : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                    }`}
                  >
                    Audit Trail ({data.recentAuditLogs.length})
                  </button>
                </div>

                <Link
                  href={
                    pulseTab === "TIPS"
                      ? "/admin/tips"
                      : pulseTab === "PIXELS"
                        ? "/admin/ads"
                        : "/admin/integrations"
                  }
                  className="text-[11px] font-bold text-[#0B5D6B] hover:underline"
                >
                  Open Console →
                </Link>
              </div>

              {pulseTab === "TIPS" && (
                <div className="mt-4 space-y-2.5">
                  {!tips || tips.recentTips.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#E2ECEF] py-8 text-center text-xs text-[#64748B]">
                      No market tips dispatched yet. Launch one from Market Tips Desk.
                    </p>
                  ) : (
                    tips.recentTips.map((tip) => (
                      <div
                        key={tip.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white ${
                                tip.action === "SELL" ? "bg-[#E11D48]" : "bg-[#059669]"
                              }`}
                            >
                              {tip.action}
                            </span>
                            <span className="font-extrabold text-[#0F172A]">{tip.symbol}</span>
                            <span className="rounded bg-[#E2ECEF]/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                              {categoryLabel(tip.marketCategory)}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-[11px] text-[#64748B]">
                            {tip.tipCode} · {tip.packageName} · Delivered {tip.deliveredCount}/
                            {tip.totalRecipients}
                          </p>
                        </div>
                        <div className="text-right">
                          <StatusBadge status={tip.outcomeStatus} />
                          <p
                            className={`tabular-nums mt-1 text-xs font-extrabold ${
                              tip.outcomeStatus === "ACTIVE_OPEN"
                                ? "text-[#64748B]"
                                : tip.profitLossAmount >= 0
                                  ? "text-[#0B5D6B]"
                                  : "text-[#E11D48]"
                            }`}
                          >
                            {tip.outcomeStatus === "ACTIVE_OPEN"
                              ? "Live Open"
                              : formatInrSigned(tip.profitLossAmount)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {pulseTab === "PIXELS" && (
                <div className="mt-4 space-y-2.5">
                  {!ads || ads.recentPixelLogs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E2ECEF] py-8 text-center text-xs text-[#64748B]">
                      No Pixel / Server CAPI events logged yet. Configure keys or fire a test from{" "}
                      <Link href="/admin/ads" className="font-bold text-[#0B5D6B] underline">
                        Ads &amp; Pixels
                      </Link>
                      .
                    </div>
                  ) : (
                    ads.recentPixelLogs.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                              {ev.eventName}
                            </span>
                            <span className="truncate font-bold text-[#0F172A]">{ev.contentName}</span>
                          </div>
                          <p className="mt-1 truncate font-mono text-[10px] text-[#64748B]">
                            {ev.eventId} · {ev.maskedContact}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="tabular-nums font-extrabold text-[#0F172A]">
                            {formatInr(ev.valueInr)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#64748B]">
                            Meta: <strong>{ev.metaCapiStatus}</strong> · GA4:{" "}
                            <strong>{ev.googleMpStatus}</strong>
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {pulseTab === "AUDIT" && (
                <div className="mt-4 max-h-[300px] space-y-2 overflow-y-auto pr-1">
                  {data.recentAuditLogs.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[#64748B]">
                      No audit events recorded yet.
                    </p>
                  ) : (
                    data.recentAuditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#0F172A]">
                            {log.action.replace(/_/g, " ")}
                          </p>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#64748B] ring-1 ring-[#E2ECEF]">
                            {log.actorType}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                          {log.actorEmail ? `${log.actorEmail} · ` : ""}
                          {new Date(log.createdAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 5. 11 INTERACTIVE CLIENT ONBOARDING WORKFLOW STAGE CARDS */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold tracking-tight text-[#0F172A]">
                Client Onboarding &amp; KYC Checkpoints
              </h2>
              <Link
                href="/admin/clients"
                className="text-xs font-bold text-[#0B5D6B] hover:underline"
              >
                All Clients ({data.stats.totalRegistrations}) →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {statCards.map((c) => {
                const Icon = c.icon;
                return (
                  <Link
                    key={c.label}
                    href={c.href}
                    className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-3 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#E2ECEF] hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <p className="text-[11px] leading-tight font-semibold text-[#64748B]">
                        {c.label}
                      </p>
                      <span className={`shrink-0 rounded-lg p-1 ${c.badgeBg}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <p className={`tabular-nums text-xl font-extrabold tracking-tight ${c.tone}`}>
                        {c.val}
                      </p>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#64748B] transition-colors group-hover:text-[#084853]">
                        Open <ArrowRight className="h-2.5 w-2.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 6. COMPLIANCE FUNNEL, PACKAGE MIX & PRIORITY ACTION QUEUE */}
          {analytics && (
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">SEBI Onboarding Funnel</h2>
                  <span className="text-[11px] font-medium text-[#64748B]">End-to-end</span>
                </div>
                <div className="mt-4 space-y-3.5">
                  {analytics.funnelStages.map((stage, idx) => {
                    const pct = Math.round((stage.count / maxFunnel) * 100);
                    return (
                      <div key={stage.label}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#475569]">
                            {idx + 1}. {stage.label}
                          </span>
                          <span className="tabular-nums font-bold text-[#0F172A]">
                            {stage.count}{" "}
                            <span className="text-[11px] font-normal text-[#64748B]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                          <div
                            className="h-full rounded-full bg-[#0B5D6B] transition-all duration-500"
                            style={{ width: `${Math.max(pct, stage.count > 0 ? 6 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">Advisory Package Revenue Mix</h2>
                  <span className="text-[11px] font-medium text-[#64748B]">Booked Value</span>
                </div>
                <div className="mt-4 space-y-3.5">
                  {analytics.packageBreakdown.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#64748B]">
                      No subscriptions created yet.
                    </p>
                  ) : (
                    analytics.packageBreakdown.map((pkg) => {
                      const pct = Math.round((pkg.revenue / maxPackageRev) * 100);
                      return (
                        <div key={pkg.name}>
                          <div className="flex items-center justify-between text-xs">
                            <div className="min-w-0 pr-2">
                              <p className="truncate font-bold text-[#0F172A]">{pkg.name}</p>
                              <p className="text-[11px] text-[#64748B]">
                                {pkg.segment} · {pkg.count} client{pkg.count === 1 ? "" : "s"}
                              </p>
                            </div>
                            <span className="tabular-nums shrink-0 font-extrabold text-[#0F172A]">
                              {formatInr(pkg.revenue)}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                            <div
                              className="h-full rounded-full bg-[#0B5D6B]"
                              style={{ width: `${Math.max(pct, 8)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">Priority Action Queue</h2>
                  <span className="rounded-full bg-[#FFF1F2] px-2 py-0.5 text-[10px] font-bold text-[#E11D48] ring-1 ring-[#E11D48]/20">
                    {analytics.actionQueue.length} Pending
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {analytics.actionQueue.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E2ECEF] bg-[#E6F7FA]/40 p-5 text-center">
                      <p className="text-xs font-bold text-[#084853]">
                        All onboarding reviews cleared
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#0B5D6B]">
                        No clients awaiting immediate Admin review.
                      </p>
                    </div>
                  ) : (
                    analytics.actionQueue.map((item) => (
                      <Link
                        key={item.id}
                        href={`/admin/clients/${item.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2.5 transition hover:border-[#E2ECEF] hover:bg-white"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#0F172A]">
                            {item.fullName}{" "}
                            <span className="font-mono text-[10px] font-normal text-[#64748B]">
                              ({item.registrationId})
                            </span>
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={item.status} />
                            {item.payments[0] && item.payments[0].paymentStatus !== "PAID" && (
                              <span className="text-[10px] font-bold text-[#E11D48]">
                                Due {formatInr(item.payments[0].remainingAmount)}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white">
                          Review
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. RECENT CLIENT REGISTRATIONS & EXPIRING RENEWALS */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="min-w-0 rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs sm:p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                    Recent Client Registrations
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Latest onboarded clients across Website, Trial, Google Sheet &amp; Cashfree PG.
                  </p>
                </div>
                <Link
                  href="/admin/clients"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2ECEF] px-3 py-1.5 text-xs font-bold text-[#0B5D6B] transition hover:bg-[#F4FAFB]"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-4 space-y-2.5 md:hidden">
                {data.recentClients.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#64748B]">
                    No client registrations yet.
                  </p>
                ) : (
                  data.recentClients.map((cl) => (
                    <Link
                      key={cl.id}
                      href={`/admin/clients/${cl.id}`}
                      className="block rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3 transition hover:bg-white"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#0F172A]">{cl.fullName}</p>
                          <p className="font-mono text-[11px] text-[#64748B]">
                            {cl.registrationId} · {cl.mobile}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white">
                          Open
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={cl.status} />
                        <StatusBadge status={cl.payments[0]?.paymentStatus || "PENDING"} />
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2ECEF] text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                    <tr>
                      <th className="py-2.5 pr-3">Reg ID</th>
                      <th className="py-2.5 pr-3">Client</th>
                      <th className="py-2.5 pr-3">Plan</th>
                      <th className="py-2.5 pr-3">Payment</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECEF]">
                    {data.recentClients.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#64748B]">
                          No client registrations yet.
                        </td>
                      </tr>
                    ) : (
                      data.recentClients.map((cl) => (
                        <tr key={cl.id} className="transition hover:bg-[#F4FAFB]">
                          <td className="py-3 pr-3 font-mono font-bold text-[#0F172A]">
                            {cl.registrationId}
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-bold text-[#0F172A]">{cl.fullName}</p>
                            <p className="text-[11px] text-[#64748B]">{cl.mobile}</p>
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-[#0F172A]">
                              {cl.subscriptions[0]?.packageName || "—"}
                            </p>
                            <p className="tabular-nums text-[11px] text-[#64748B]">
                              {cl.subscriptions[0] ? formatInr(cl.subscriptions[0].totalPayable) : ""}
                            </p>
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge status={cl.payments[0]?.paymentStatus || "PENDING"} />
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge status={cl.status} />
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              href={`/admin/clients/${cl.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F4FAFB] px-2.5 py-1 font-bold text-[#0B5D6B] transition hover:bg-[#084853] hover:text-white"
                            >
                              Open
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Subscriptions Expiring Within 5 Days */}
            <div className="rounded-2xl border border-[#E11D48]/30 bg-white p-5 shadow-xs lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                    <BellRing className="h-4 w-4 text-[#E11D48]" /> Expiring Plans (5-Day Reminders)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Auto-notifies via Email, WhatsApp &amp; SMS or trigger manual follow-up.
                  </p>
                </div>
                <span className="rounded-full bg-[#FFF1F2] px-2.5 py-1 text-xs font-extrabold text-[#E11D48] ring-1 ring-[#E11D48]/20">
                  {data.expiringSubscriptions?.length ?? 0} Due
                </span>
              </div>

              {reminderNotice && (
                <div className="mt-3 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-2 text-xs font-semibold text-[#084853]">
                  {reminderNotice}
                </div>
              )}

              {!data.expiringSubscriptions || data.expiringSubscriptions.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-[#E2ECEF] py-8 text-center text-xs text-[#64748B]">
                  No active subscriptions expiring within the next 5 days.
                </p>
              ) : (
                <div className="mt-3 max-h-[340px] divide-y divide-[#E2ECEF] overflow-y-auto rounded-xl border border-[#E2ECEF]/80">
                  {data.expiringSubscriptions.map((sub) => (
                    <div
                      key={sub.subscriptionId}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/clients/${sub.clientId}`}
                            className="font-bold text-[#0F172A] hover:underline"
                          >
                            {sub.fullName}
                          </Link>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              sub.daysRemaining <= 0
                                ? "bg-[#E6F7FA] text-[#0B5D6B]"
                                : "bg-[#E6F7FA] text-[#084853]"
                            }`}
                          >
                            {sub.daysRemaining === 0
                              ? "Expires Today"
                              : sub.daysRemaining < 0
                                ? `Expired ${Math.abs(sub.daysRemaining)}d ago`
                                : `${sub.daysRemaining}d left`}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                          {sub.packageName} · Sent: {sub.expiryReminderCount}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={sendingReminderId === sub.subscriptionId}
                        onClick={() => handleSendManualReminder(sub.subscriptionId, sub.fullName)}
                        className="shrink-0 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95 disabled:opacity-50"
                      >
                        {sendingReminderId === sub.subscriptionId ? "Sending..." : "Remind"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 8. CONNECTED SERVICES & INTEGRATION HEALTH BAR (WITH BRAND LOGOS) */}
          <div className="mt-6 rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#0B5D6B]" />
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Connected Services &amp; API Health
                </h2>
              </div>
              <Link
                href="/admin/integrations"
                className="text-xs font-bold text-[#0B5D6B] hover:underline"
              >
                Manage All Integrations →
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.integrations.map((intg) => (
                <Link
                  key={intg.key}
                  href={`/admin/integrations?q=${encodeURIComponent(intg.name)}`}
                  className="flex items-center gap-2 rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3 py-1.5 text-xs transition hover:border-[#E2ECEF] hover:bg-white"
                >
                  <ServiceLogo service={intg.key} size={15} />
                  <span className="font-semibold text-[#475569]">{intg.name}</span>
                  <StatusBadge status={intg.mode} />
                </Link>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Single-Click Lead Follow-Up History Drawer from Live Stream */}
      <LeadFollowUpHistoryDrawer
        key={historyLeadId || "closed"}
        leadId={historyLeadId}
        viewerRole="admin"
        onClose={() => setHistoryLeadId(null)}
        onActivityLogged={() => loadDashboard(true)}
      />
    </AdminShell>
  );
}
