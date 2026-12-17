"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import { ServiceLogo } from "@/components/ServiceLogos";
import {
  FollowUpActivityItem,
  LeadFollowUpHistoryDrawer,
} from "@/components/LeadFollowUpHistoryDrawer";
import {
  BarChart3,
  CheckCircle2,
  Copy,
  History,
  IndianRupee,
  Link2,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";

interface StaffRow {
  id: string;
  fullName: string;
  email: string;
  staffLevel: number;
  department: string;
}

interface AdCampaignItem {
  id: string;
  campaignCode: string;
  platform: string;
  externalCampaignId: string | null;
  name: string;
  objective: string;
  status: string;
  syncSource: string;
  dailyBudget: number;
  spendInr: number;
  impressions: number;
  clicks: number;
  conversions: number;
  targetSegment: string | null;
  landingPath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  headline: string | null;
  adCopy: string | null;
  assignedCoordinator?: { id: string; fullName: string; staffLevel: number } | null;
  leadsCount: number;
  crmMatchedLeads: number;
  wonCount: number;
  wonRevenue: number;
  cpl: number;
  roas: number;
  ctr: number;
  trackingUrl: string;
  lastSyncedAt: string | null;
}

interface AttributedLeadItem {
  id: string;
  leadCode: string;
  fullName: string;
  mobile: string;
  email: string;
  source: string;
  status: string;
  leadTemperature: string;
  leadScore: number;
  segmentInterest: string | null;
  interestedPackageName: string | null;
  expectedValue: number;
  adPlatform: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  gclid: string | null;
  fbclid: string | null;
  landingUrl: string | null;
  assignedLevel: number;
  assignedToAdminId: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
  assignedToAdmin?: { id: string; fullName: string; staffLevel: number } | null;
  adCampaign?: { id: string; campaignCode: string; name: string; platform: string } | null;
  activities?: FollowUpActivityItem[];
  _count?: { activities: number };
}

interface AdsResponse {
  kpis: {
    totalSpend: number;
    totalClicks: number;
    totalImpressions: number;
    paidAdLeadsCount: number;
    organicLeadsCount: number;
    googleLeadsCount: number;
    googleWonCount: number;
    metaLeadsCount: number;
    metaWonCount: number;
    paidAdWonCount: number;
    paidAdRevenue: number;
    avgCpl: number;
    roas: number;
    activeCampaignsCount: number;
    totalCampaignsCount: number;
  };
  analytics: {
    originBreakdown: Array<{
      key: string;
      label: string;
      value: number;
      sublabel: string;
      color: string;
    }>;
    segmentBreakdown: Array<{ segment: string; count: number; value: number }>;
    topCampaignBars: Array<{
      key: string;
      label: string;
      count: number;
      amount: number;
      color: string;
      filterKey?: string;
    }>;
  };
  campaigns: AdCampaignItem[];
  campaignPagination: { page: number; pageSize: number; total: number; totalPages: number };
  attributedLeads: AttributedLeadItem[];
  leadPagination: { page: number; pageSize: number; total: number; totalPages: number };
  staffList: StaffRow[];
  routingConfig: {
    coordinatorAdminId: string | null;
    routeAdLeadsToCoordinator: boolean;
    routeOrganicLeadsToCoordinator: boolean;
    defaultTargetLevel: number;
  };
  modes: { googleMode: string; metaMode: string };
  pixelConfig?: {
    gtagId: string;
    conversionLabel: string;
    ga4MeasurementId: string;
    hasGa4ApiSecret: boolean;
    metaPixelId: string;
    hasMetaAccessToken: boolean;
    metaTestEventCode: string;
    googlePixelMode: string;
    metaPixelMode: string;
  };
  pixelLogs?: Array<{
    id: string;
    eventId: string;
    eventName: string;
    adPlatform: string;
    valueInr: number;
    contentName: string;
    maskedContact: string;
    metaCapiStatus: string;
    googleMpStatus: string;
    detailNote: string;
    ts: string;
  }>;
  isManager: boolean;
}

const SEG_COLORS = ["#0B5D6B", "#45C4D6", "#0081fb", "#084853", "#059669", "#64748b"];

export default function AdminAdsPage() {
  const [tab, setTab] = useState<"campaigns" | "attribution" | "setup" | "pixels">("campaigns");
  const [data, setData] = useState<AdsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showCharts, setShowCharts] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Filters & Max-20 Pagination
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [campaignFilter, setCampaignFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [assignedFilter, setAssignedFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [campPage, setCampPage] = useState(1);
  const [leadPage, setLeadPage] = useState(1);

  // Coordinator Routing State
  const [coordId, setCoordId] = useState("");
  const [routePaidToCoord, setRoutePaidToCoord] = useState(true);
  const [routeOrganicToCoord, setRouteOrganicToCoord] = useState(false);

  // Google & Meta Pixel + CAPI State
  const [gtagId, setGtagId] = useState("");
  const [conversionLabel, setConversionLabel] = useState("");
  const [ga4MeasurementId, setGa4MeasurementId] = useState("");
  const [ga4ApiSecret, setGa4ApiSecret] = useState("");
  const [metaPixelId, setMetaPixelId] = useState("");
  const [metaAccessToken, setMetaAccessToken] = useState("");
  const [metaTestEventCode, setMetaTestEventCode] = useState("");

  // Follow-up History Drawer
  const [historyLead, setHistoryLead] = useState<AttributedLeadItem | null>(null);

  // Create Ad Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newAd, setNewAd] = useState({
    platform: "GOOGLE_ADS" as "GOOGLE_ADS" | "META_ADS",
    name: "",
    objective: "LEADS" as "LEADS" | "TRAFFIC" | "CONVERSIONS",
    targetSegment: "Nifty Options",
    dailyBudget: "1500",
    landingPath: "/free-trial" as "/free-trial" | "/" | "/register",
    utmCampaign: "",
    headline: "",
    adCopy: "",
    assignedCoordinatorId: "",
  });

  const loadAds = useCallback(async () => {
    const qs = new URLSearchParams({
      campPage: String(campPage),
      leadPage: String(leadPage),
      platform: platformFilter,
      status: statusFilter,
      assignedTo: assignedFilter,
      ...(campaignFilter ? { campaignId: campaignFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    });
    try {
      const res = await fetch(`/api/admin/ads?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (json.routingConfig) {
          setCoordId(json.routingConfig.coordinatorAdminId || "");
          setRoutePaidToCoord(Boolean(json.routingConfig.routeAdLeadsToCoordinator));
          setRouteOrganicToCoord(Boolean(json.routingConfig.routeOrganicLeadsToCoordinator));
        }
        if (json.pixelConfig) {
          setGtagId(json.pixelConfig.gtagId || "");
          setConversionLabel(json.pixelConfig.conversionLabel || "");
          setGa4MeasurementId(json.pixelConfig.ga4MeasurementId || "");
          setMetaPixelId(json.pixelConfig.metaPixelId || "");
          setMetaTestEventCode(json.pixelConfig.metaTestEventCode || "");
        }
      } else {
        setErr(json.error || "Unable to load Ads Command Center.");
      }
    } catch {
      setErr("Network error while loading Ads dashboard.");
    } finally {
      setLoading(false);
    }
  }, [campPage, leadPage, platformFilter, campaignFilter, statusFilter, assignedFilter, search]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadAds();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAds]);

  const patchAds = async (payload: Record<string, unknown>, successMsg: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Update failed.");
      } else {
        setMsg(
          Array.isArray(json.notes) && json.notes.length > 0
            ? `${successMsg} (${json.notes.join(" · ")})`
            : successMsg
        );
        await loadAds();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newAd,
          dailyBudget: Number(newAd.dailyBudget) || 1500,
          assignedCoordinatorId: newAd.assignedCoordinatorId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Unable to create campaign.");
      } else {
        setMsg(`Campaign created! ${json.note || ""}`);
        setShowCreate(false);
        setNewAd({
          platform: "GOOGLE_ADS",
          name: "",
          objective: "LEADS",
          targetSegment: "Nifty Options",
          dailyBudget: "1500",
          landingPath: "/free-trial",
          utmCampaign: "",
          headline: "",
          adCopy: "",
          assignedCoordinatorId: "",
        });
        await loadAds();
      }
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const kpis = data?.kpis;
  const originUrl =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  return (
    <AdminShell>
      {/* Executive Header */}
      <AdminPageHeader
        title="Google &amp; Meta Ads Command Center"
        badge={
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <ServiceLogo service="google_ads" size={12} /> {data?.modes.googleMode || "SANDBOX"}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <ServiceLogo service="meta_ads" size={12} /> {data?.modes.metaMode || "SANDBOX"}
            </span>
          </span>
        }
        description="Create & auto-sync Google & Meta Ads, isolate Paid vs Organic landing leads, and route via Dedicated Lead Coordinator to Telecallers."
        actions={
          <>
            <button
              type="button"
              onClick={() => setTab("campaigns")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === "campaigns"
                  ? "bg-[#0B5D6B] text-white shadow-sm"
                  : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              Campaigns ({data?.campaignPagination.total ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("attribution")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === "attribution"
                  ? "bg-[#0B5D6B] text-white shadow-sm"
                  : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              Lead Attribution ({data?.leadPagination.total ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("setup")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === "setup"
                  ? "bg-[#0B5D6B] text-white shadow-sm"
                  : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              Coordinator &amp; API Setup
            </button>
            <button
              type="button"
              onClick={() => setTab("pixels")}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === "pixels"
                  ? "bg-[#0B5D6B] text-white shadow-sm"
                  : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              Pixels &amp; CAPI ({data?.pixelLogs?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setShowCharts((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" />
              {showCharts ? "Hide Charts" : "Show Charts"}
            </button>
            {data?.isManager && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    patchAds(
                      { action: "sync_platform", platform: "ALL" },
                      "Google & Meta Ads synced into CRM"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
                  Sync Google &amp; Meta Ads
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
                >
                  <Plus className="h-3.5 w-3.5" /> Create &amp; Link Ad
                </button>
              </>
            )}
          </>
        }
      />

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-semibold text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" /> {msg}
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#E11D48]">
          {err}
        </div>
      )}

      {/* TOP 6-CARD KPI INTELLIGENCE STRIP */}
      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-6">
        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#64748B] uppercase">
            <IndianRupee className="h-3.5 w-3.5 text-[#0B5D6B]" /> Total Ad Spend
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
            ₹{(kpis?.totalSpend ?? 0).toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {(kpis?.totalClicks ?? 0).toLocaleString("en-IN")} clicks ·{" "}
            {kpis?.activeCampaignsCount ?? 0} live
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPlatformFilter("GOOGLE_ADS");
            setLeadPage(1);
            setTab("attribution");
          }}
          className={`rounded-2xl border p-4 text-left transition ${
            platformFilter === "GOOGLE_ADS"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <ServiceLogo service="google_ads" size={13} /> Google Ads Leads
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {kpis?.googleLeadsCount ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
            {kpis?.googleWonCount ?? 0} converted paid
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setPlatformFilter("META_ADS");
            setLeadPage(1);
            setTab("attribution");
          }}
          className={`rounded-2xl border p-4 text-left transition ${
            platformFilter === "META_ADS"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <ServiceLogo service="meta_ads" size={13} /> Meta Ads Leads
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {kpis?.metaLeadsCount ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
            {kpis?.metaWonCount ?? 0} converted paid
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setPlatformFilter("ORGANIC_DIRECT");
            setLeadPage(1);
            setTab("attribution");
          }}
          className={`rounded-2xl border p-4 text-left transition ${
            platformFilter === "ORGANIC_DIRECT"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-[#E6F7FA] hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <Users className="h-3.5 w-3.5" /> Organic / Direct
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {kpis?.organicLeadsCount ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-[#475569]">Isolated (zero ad clash)</p>
        </button>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] uppercase">
            <MousePointerClick className="h-3.5 w-3.5" /> Cost Per Lead
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
            ₹{(kpis?.avgCpl ?? 0).toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Across {kpis?.paidAdLeadsCount ?? 0} paid leads
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <TrendingUp className="h-3.5 w-3.5" /> Ad ROAS &amp; Won
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {kpis?.roas ?? 0}x
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            ₹{(kpis?.paidAdRevenue ?? 0).toLocaleString("en-IN")} won revenue
          </p>
        </div>
      </div>

      {/* 3-COLUMN VISUAL INTELLIGENCE CHARTS */}
      {showCharts && data && (
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <InteractiveDonutChart
            title="Lead Source Isolation (Ads vs Organic)"
            subtitle="Paid Google/Meta leads vs Organic/Direct landing traffic (click to filter)."
            centerValue={(kpis?.paidAdLeadsCount ?? 0) + (kpis?.organicLeadsCount ?? 0)}
            centerLabel="Total CRM Leads"
            activeKey={platformFilter}
            onSelect={(k) => {
              setPlatformFilter(platformFilter === k ? "ALL" : k);
              setLeadPage(1);
              setTab("attribution");
            }}
            slices={data.analytics.originBreakdown}
          />

          <InteractiveDonutChart
            title="Paid Ad Segment Attribution"
            subtitle="Which research advisory segments pull the most Google/Meta leads."
            centerValue={kpis?.paidAdLeadsCount ?? 0}
            centerLabel="Paid Ad Leads"
            slices={data.analytics.segmentBreakdown.map((seg, idx) => ({
              key: seg.segment,
              label: seg.segment,
              value: seg.count,
              sublabel: `₹${(seg.value / 1000).toFixed(0)}k pipe`,
              color: SEG_COLORS[idx % SEG_COLORS.length],
            }))}
          />

          <ClosingColumnGraph
            title="Top 5 Performing Ad Campaigns"
            subtitle="Captured leads & ₹ value per campaign (click bar to filter leads)."
            bars={data.analytics.topCampaignBars}
            activeFilter={campaignFilter}
            onSelect={(k) => {
              setCampaignFilter((prev) => (prev === k ? "" : k));
              setLeadPage(1);
              setTab("attribution");
            }}
          />
        </div>
      )}

      {/* TAB 1: CAMPAIGNS & ADS MANAGER (MAX 20/PAGE) */}
      {tab === "campaigns" && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "GOOGLE_ADS", "META_ADS"] as const).map((pf) => (
                <button
                  key={pf}
                  type="button"
                  onClick={() => {
                    setPlatformFilter(pf);
                    setCampPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    platformFilter === pf
                      ? "bg-[#0B5D6B] text-white"
                      : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                  }`}
                >
                  {pf === "GOOGLE_ADS" && <ServiceLogo service="google_ads" size={13} />}
                  {pf === "META_ADS" && <ServiceLogo service="meta_ads" size={13} />}
                  {pf === "ALL" ? "All Ad Networks" : pf === "GOOGLE_ADS" ? "Google Ads" : "Meta Ads"}
                </button>
              ))}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCampPage(1);
                }}
                className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569]"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="PAUSED">PAUSED</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>
            <span className="text-[11px] font-semibold text-[#64748B]">
              Showing up to 20 campaigns per page · Auto-tracking `/free-trial` &amp; `/`
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#475569] uppercase">
                  <tr>
                    <th className="px-4 py-3">Ad Campaign &amp; Network</th>
                    <th className="px-4 py-3">Budget &amp; Spend</th>
                    <th className="px-4 py-3">Traffic &amp; CTR</th>
                    <th className="px-4 py-3">Leads · Won · CPL</th>
                    <th className="px-4 py-3">Tracking URL &amp; Coordinator</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                        Loading Google &amp; Meta campaigns...
                      </td>
                    </tr>
                  ) : !data || data.campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                        No campaigns found. Click &ldquo;Sync Google &amp; Meta Ads&rdquo; or &ldquo;Create &amp; Link Ad&rdquo; above.
                      </td>
                    </tr>
                  ) : (
                    data.campaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <ServiceLogo
                              service={camp.platform === "GOOGLE_ADS" ? "google_ads" : "meta_ads"}
                              size={18}
                            />
                            <span className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                              {camp.campaignCode}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                camp.status === "ACTIVE"
                                  ? "bg-[#E6F7FA] text-[#0B5D6B]"
                                  : "bg-[#E6F7FA] text-[#084853]"
                              }`}
                            >
                              {camp.status}
                            </span>
                          </div>
                          <p className="mt-1 font-bold text-[#0F172A]">{camp.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            Segment: {camp.targetSegment || "General"} ·{" "}
                            <span className="font-medium text-[#475569]">
                              {camp.syncSource.replace(/_/g, " ")}
                            </span>
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0F172A]">
                            Spend: ₹{camp.spendInr.toLocaleString("en-IN")}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            Daily Budget: ₹{camp.dailyBudget.toLocaleString("en-IN")}/d
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0F172A]">
                            {camp.clicks.toLocaleString("en-IN")} clicks · {camp.ctr}% CTR
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {camp.impressions.toLocaleString("en-IN")} impressions
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0F172A]">
                            {camp.leadsCount} Leads ·{" "}
                            <span className="text-[#0B5D6B]">{camp.wonCount} Won</span>
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            CPL: ₹{camp.cpl.toLocaleString("en-IN")} · ROAS:{" "}
                            <strong className="text-[#0B5D6B]">{camp.roas}x</strong>
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => copyText(camp.id, camp.trackingUrl)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                            >
                              {copiedKey === camp.id ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3 text-[#0B5D6B]" /> Copied!
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" /> Copy Ad Link
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1 text-[10px] text-[#64748B]">
                            Coordinator:{" "}
                            <strong>
                              {camp.assignedCoordinator
                                ? `${camp.assignedCoordinator.fullName} (L${camp.assignedCoordinator.staffLevel})`
                                : "Global Coordinator / L1"}
                            </strong>
                          </p>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCampaignFilter(camp.id);
                                setLeadPage(1);
                                setTab("attribution");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#084853] hover:bg-[#E6F7FA]"
                            >
                              <Users className="h-3 w-3" /> Leads ({camp.crmMatchedLeads})
                            </button>
                            {data.isManager && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  patchAds(
                                    {
                                      action: "toggle_status",
                                      campaignId: camp.id,
                                      nextStatus: camp.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                                    },
                                    `Campaign ${camp.status === "ACTIVE" ? "paused" : "activated"}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                              >
                                {camp.status === "ACTIVE" ? (
                                  <>
                                    <PauseCircle className="h-3 w-3 text-[#E11D48]" /> Pause
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="h-3 w-3 text-[#0B5D6B]" /> Resume
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Max 20 Rows Campaign Pagination */}
            {data && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs">
                <span className="font-medium text-[#475569]">
                  Showing{" "}
                  <strong>
                    {data.campaignPagination.total === 0
                      ? 0
                      : (data.campaignPagination.page - 1) * 20 + 1}
                    –{Math.min(data.campaignPagination.page * 20, data.campaignPagination.total)}
                  </strong>{" "}
                  of <strong>{data.campaignPagination.total}</strong> campaigns (max 20/page)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={data.campaignPagination.page <= 1}
                    onClick={() => setCampPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="font-mono font-bold text-[#475569]">
                    Page {data.campaignPagination.page} / {data.campaignPagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={data.campaignPagination.page >= data.campaignPagination.totalPages}
                    onClick={() =>
                      setCampPage((p) => Math.min(data.campaignPagination.totalPages, p + 1))
                    }
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DEEP LEAD ATTRIBUTION & COORDINATOR ASSIGNMENT (MAX 20/PAGE) */}
      {tab === "attribution" && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-xs">
            <div className="relative min-w-[210px] flex-1">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLeadPage(1);
                }}
                placeholder="Search lead name, mobile, UTM campaign..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-9 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={platformFilter}
              onChange={(e) => {
                setPlatformFilter(e.target.value);
                setLeadPage(1);
              }}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569]"
            >
              <option value="ALL">All Lead Origins</option>
              <option value="GOOGLE_ADS">Google Ads Only</option>
              <option value="META_ADS">Meta Ads (FB/IG) Only</option>
              <option value="ORGANIC_DIRECT">Organic / Landing Page (No Ad)</option>
            </select>

            <select
              value={assignedFilter}
              onChange={(e) => {
                setAssignedFilter(e.target.value);
                setLeadPage(1);
              }}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Staff / Telecallers</option>
              <option value="UNASSIGNED">Unassigned Only</option>
              {(data?.staffList || []).map((st) => (
                <option key={st.id} value={st.id}>
                  L{st.staffLevel} · {st.fullName}
                </option>
              ))}
            </select>

            {(platformFilter !== "ALL" || campaignFilter || assignedFilter !== "ALL" || search) && (
              <button
                type="button"
                onClick={() => {
                  setPlatformFilter("ALL");
                  setCampaignFilter("");
                  setAssignedFilter("ALL");
                  setSearch("");
                  setLeadPage(1);
                }}
                className="rounded-xl bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#475569] uppercase">
                  <tr>
                    <th className="px-4 py-3">Lead &amp; Score</th>
                    <th className="px-4 py-3">Exact Ad Attribution / Landing</th>
                    <th className="px-4 py-3">Segment &amp; ₹ Value</th>
                    <th className="px-4 py-3">Assign Coordinator / Telecaller</th>
                    <th className="px-4 py-3 text-right">Follow-up History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {!data || data.attributedLeads.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-[#64748B]">
                        No leads found for this filter.
                      </td>
                    </tr>
                  ) : (
                    data.attributedLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                              {lead.leadCode}
                            </span>
                            <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                              {lead.leadTemperature} · {lead.leadScore}
                            </span>
                          </div>
                          <p className="mt-1 font-bold text-[#0F172A]">{lead.fullName}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {lead.mobile} · {lead.status.replace(/_/g, " ")}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          {lead.adPlatform === "GOOGLE_ADS" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#084853] ring-1 ring-[#E2ECEF]">
                              <ServiceLogo service="google_ads" size={12} /> GOOGLE ADS
                            </span>
                          ) : lead.adPlatform === "META_ADS" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#084853] ring-1 ring-[#E2ECEF]">
                              <ServiceLogo service="meta_ads" size={12} /> META ADS (FB/IG)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                              ORGANIC / DIRECT LANDING
                            </span>
                          )}
                          <p className="mt-1 font-semibold text-[#0F172A]">
                            {lead.adCampaign?.name || lead.utmCampaign || `Source: ${lead.source}`}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            {lead.utmSource ? `utm_source=${lead.utmSource}` : lead.landingUrl || "/free-trial"}
                            {lead.gclid ? " · gclid ✓" : lead.fbclid ? " · fbclid ✓" : ""}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0F172A]">
                            {lead.segmentInterest || "General"}
                          </p>
                          <p className="text-[11px] font-bold text-[#0F172A]">
                            ₹{Number(lead.expectedValue || 0).toLocaleString("en-IN")}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <select
                            disabled={busy}
                            value={lead.assignedToAdminId || ""}
                            onChange={(e) =>
                              patchAds(
                                {
                                  action: "assign_telecaller",
                                  leadId: lead.id,
                                  telecallerAdminId: e.target.value || null,
                                },
                                `Assigned ${lead.fullName} to selected telecaller.`
                              )
                            }
                            className="max-w-[190px] rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A]"
                          >
                            <option value="">Unassigned Pool</option>
                            {data.staffList.map((st) => (
                              <option key={st.id} value={st.id}>
                                L{st.staffLevel} · {st.fullName}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setHistoryLead(lead)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] font-bold text-[#084853] hover:bg-[#E6F7FA]"
                          >
                            <History className="h-3 w-3" />
                            {lead._count?.activities ?? 0} Follow-ups
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Max 20 Rows Attribution Leads Pagination */}
            {data && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs">
                <span className="font-medium text-[#475569]">
                  Showing{" "}
                  <strong>
                    {data.leadPagination.total === 0 ? 0 : (data.leadPagination.page - 1) * 20 + 1}–
                    {Math.min(data.leadPagination.page * 20, data.leadPagination.total)}
                  </strong>{" "}
                  of <strong>{data.leadPagination.total}</strong> leads (max 20/page)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={data.leadPagination.page <= 1}
                    onClick={() => setLeadPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="font-mono font-bold text-[#475569]">
                    Page {data.leadPagination.page} / {data.leadPagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={data.leadPagination.page >= data.leadPagination.totalPages}
                    onClick={() =>
                      setLeadPage((p) => Math.min(data.leadPagination.totalPages, p + 1))
                    }
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DEDICATED COORDINATOR ROUTING & API SETUP GUIDE */}
      {tab === "setup" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Dedicated Coordinator Routing Card */}
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#0B5D6B]" />
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Dedicated Coordinator → Telecaller Routing
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Select the dedicated Coordinator staff user (L2/L3) who automatically receives incoming Google/Meta Ad leads and distributes them to the right Telecallers (`canReassignLeads`). Organic landing leads stay isolated as `ORGANIC_DIRECT`.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#475569]">
                  Dedicated Lead Coordinator Staff
                </label>
                <select
                  value={coordId}
                  onChange={(e) => setCoordId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
                >
                  <option value="">Least-Loaded L1/L2 Auto Round-Robin (No Dedicated Desk)</option>
                  {(data?.staffList || []).map((st) => (
                    <option key={st.id} value={st.id}>
                      Level {st.staffLevel} · {st.fullName} ({st.department})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <input
                  type="checkbox"
                  checked={routePaidToCoord}
                  onChange={(e) => setRoutePaidToCoord(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0B5D6B]"
                />
                <span>
                  <strong className="block text-[#0F172A]">
                    Route Google &amp; Meta Ad Leads to Coordinator
                  </strong>
                  All paid ad leads enter Coordinator&apos;s desk cleanly before telecaller assignment.
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <input
                  type="checkbox"
                  checked={routeOrganicToCoord}
                  onChange={(e) => setRouteOrganicToCoord(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0B5D6B]"
                />
                <span>
                  <strong className="block text-[#0F172A]">
                    Also Route Organic / Direct Landing Leads to Coordinator
                  </strong>
                  Off = Organic landing leads go directly to L1 round-robin without colliding with Ads.
                </span>
              </label>

              {data?.isManager && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    patchAds(
                      {
                        action: "save_routing_config",
                        coordinatorAdminId: coordId || null,
                        routeAdLeadsToCoordinator: routePaidToCoord,
                        routeOrganicLeadsToCoordinator: routeOrganicToCoord,
                      },
                      "Dedicated Coordinator routing saved!"
                    )
                  }
                  className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                >
                  Save Coordinator Routing Rules
                </button>
              )}
            </div>
          </div>

          {/* Google Ads & Meta Ads Setup & Webhook Guide */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ServiceLogo service="google_ads" size={24} />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A]">
                      Google Ads Setup (Search, Performance Max &amp; Lead Forms)
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Auto-fetch campaigns via Google Ads REST v18 + receive instant Lead Form webhooks.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/integrations"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <Settings className="h-3.5 w-3.5" /> Configure Keys
                </Link>
              </div>

              <div className="mt-4 space-y-2 rounded-xl bg-[#F4FAFB] p-3.5 text-xs text-[#475569]">
                <p>
                  <strong>Step 1 (Landing Page Ads):</strong> Paste the Campaign&apos;s{" "}
                  <em>Copy Ad Link</em> into your Google Ad Final URL (automatically carries{" "}
                  <code>utm_source=google&amp;utm_campaign=...&amp;gclid=...</code> to{" "}
                  <code>/free-trial</code>).
                </p>
                <p>
                  <strong>Step 2 (Google Lead Form Extension Webhook):</strong> Paste this endpoint
                  inside Google Ads Lead Form Delivery Settings:
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 font-mono text-[11px]">
                  <span className="truncate">{originUrl}/api/webhooks/ads</span>
                  <button
                    type="button"
                    onClick={() => copyText("g_wh", `${originUrl}/api/webhooks/ads`)}
                    className="shrink-0 font-sans text-xs font-bold text-[#0B5D6B]"
                  >
                    {copiedKey === "g_wh" ? "Copied ✓" : "Copy"}
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ServiceLogo service="meta_ads" size={24} />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A]">
                      Meta Ads Setup (Facebook / Instagram Instant Forms &amp; Reels)
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Sync Meta Marketing Graph API campaigns + capture FB/IG Instant Lead Ads live.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/integrations"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <Settings className="h-3.5 w-3.5" /> Configure Keys
                </Link>
              </div>

              <div className="mt-4 space-y-2 rounded-xl bg-[#F4FAFB] p-3.5 text-xs text-[#475569]">
                <p>
                  <strong>Step 1 (Website Traffic / Conversions):</strong> Use the Campaign{" "}
                  <Link2 className="inline h-3 w-3" /> link on your Meta Ad CTA button targeting{" "}
                  <code>/free-trial</code> (`fbclid` + `utm_source=meta` auto-tracked).
                </p>
                <p>
                  <strong>Step 2 (Meta Leadgen Webhook):</strong> Subscribe your Page{" "}
                  <code>leadgen</code> webhook in Meta Developer App:
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 font-mono text-[11px]">
                  <span className="truncate">{originUrl}/api/webhooks/ads</span>
                  <button
                    type="button"
                    onClick={() => copyText("m_wh", `${originUrl}/api/webhooks/ads`)}
                    className="shrink-0 font-sans text-xs font-bold text-[#0B5D6B]"
                  >
                    {copiedKey === "m_wh" ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <p className="flex items-center gap-1 text-[11px] text-[#64748B]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />
                  SEBI RA Reg 24 Compliance: Remember to record RAASB ad approvals under SEBI Audit tab.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GOOGLE & META PIXELS + SERVER CAPI TELEMETRY */}
      {tab === "pixels" && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Google Tag & GA4 Measurement Protocol Card */}
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ServiceLogo service="google_ads" size={24} />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A]">
                      Google Tag (gtag.js) &amp; GA4 Server MP
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Tracks public PageView, generate_lead, begin_checkout &amp; purchase (INR).
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#E6F7FA] px-2.5 py-1 text-[10px] font-extrabold text-[#084853] ring-1 ring-[#E2ECEF]">
                  {data?.pixelConfig?.googlePixelMode || "SANDBOX"}
                </span>
              </div>

              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">
                    Google Ads / Tag ID (`AW-...` or `G-...`)
                  </label>
                  <input
                    value={gtagId}
                    onChange={(e) => setGtagId(e.target.value)}
                    placeholder="AW-1234567890"
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">
                    Google Ads Conversion Label
                  </label>
                  <input
                    value={conversionLabel}
                    onChange={(e) => setConversionLabel(e.target.value)}
                    placeholder="AbC_dEfGhIjK"
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">
                    GA4 Measurement ID (Server MP)
                  </label>
                  <input
                    value={ga4MeasurementId}
                    onChange={(e) => setGa4MeasurementId(e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">
                    GA4 API Secret{" "}
                    {data?.pixelConfig?.hasGa4ApiSecret && (
                      <span className="text-[#0B5D6B]">(Saved ✓)</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={ga4ApiSecret}
                    onChange={(e) => setGa4ApiSecret(e.target.value)}
                    placeholder={
                      data?.pixelConfig?.hasGa4ApiSecret
                        ? "Leave blank to keep existing secret"
                        : "Enter GA4 MP API Secret"
                    }
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Meta Pixel & CAPI v21.0 Card */}
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ServiceLogo service="meta_ads" size={24} />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A]">
                      Meta Pixel (fbevents.js) &amp; Conversions API (CAPI v21)
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Browser + Server deduplication via shared `eventId` &amp; SHA-256 PII hashing.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#E6F7FA] px-2.5 py-1 text-[10px] font-extrabold text-[#084853] ring-1 ring-[#E2ECEF]">
                  {data?.pixelConfig?.metaPixelMode || "SANDBOX"}
                </span>
              </div>

              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">
                    Meta Dataset / Pixel ID
                  </label>
                  <input
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value)}
                    placeholder="123456789012345"
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">
                    Meta Test Event Code (Optional)
                  </label>
                  <input
                    value={metaTestEventCode}
                    onChange={(e) => setMetaTestEventCode(e.target.value)}
                    placeholder="TEST12345"
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-[#475569]">
                    Meta Conversions API Access Token{" "}
                    {data?.pixelConfig?.hasMetaAccessToken && (
                      <span className="text-[#0B5D6B]">(Saved ✓)</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={metaAccessToken}
                    onChange={(e) => setMetaAccessToken(e.target.value)}
                    placeholder={
                      data?.pixelConfig?.hasMetaAccessToken
                        ? "Leave blank to keep existing CAPI token"
                        : "EAAB... Conversions API System User Token"
                    }
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {data?.isManager && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-5 py-3.5">
              <p className="text-xs font-medium text-[#084853]">
                <ShieldCheck className="mr-1 inline h-4 w-4 text-[#0B5D6B]" />
                Pixels auto-fire on <code>/free-trial</code>, <code>/register</code>, and Cashfree{" "}
                <strong>InitiateCheckout / Purchase</strong>, and stay automatically disabled on{" "}
                <code>/admin/*</code> &amp; <code>/staff/*</code>.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    patchAds(
                      { action: "test_pixel_event" },
                      "Test Lead Pixel + Server CAPI event dispatched"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB] disabled:opacity-50"
                >
                  <MousePointerClick className="h-3.5 w-3.5 text-[#0B5D6B]" />
                  Send Test Pixel Event
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await patchAds(
                      {
                        action: "save_pixel_config",
                        gtagId,
                        conversionLabel,
                        ga4MeasurementId,
                        ...(ga4ApiSecret ? { ga4ApiSecret } : {}),
                        metaPixelId,
                        ...(metaAccessToken ? { metaAccessToken } : {}),
                        metaTestEventCode,
                      },
                      "Google & Meta Pixel + CAPI configuration saved!"
                    );
                    setGa4ApiSecret("");
                    setMetaAccessToken("");
                  }}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                >
                  Save Pixel &amp; CAPI Settings
                </button>
              </div>
            </div>
          )}

          {/* Server CAPI & Deduplicated Conversion Event Telemetry Table */}
          <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] bg-[#F4FAFB] px-5 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Live Pixel &amp; Server CAPI Conversion Event Log
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Every funnel conversion (`Lead`, `InitiateCheckout`, `Purchase`) with shared{" "}
                  <code>eventId</code> deduplication and SHA-256 PII masking.
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] ring-1 ring-[#E2ECEF]">
                Latest {data?.pixelLogs?.length ?? 0} Events
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#64748B] uppercase">
                  <tr>
                    <th className="px-4 py-3">Event &amp; Dedupe ID</th>
                    <th className="px-4 py-3">Origin / Content</th>
                    <th className="px-4 py-3">Contact (Masked)</th>
                    <th className="px-4 py-3">Value</th>
                    <th className="px-4 py-3">Meta CAPI v21</th>
                    <th className="px-4 py-3">Google GA4 MP</th>
                    <th className="px-4 py-3 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {(data?.pixelLogs || []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                        No conversion pixel events recorded yet. Click{" "}
                        <strong>Send Test Pixel Event</strong> above or submit a form on{" "}
                        <code>/free-trial</code>.
                      </td>
                    </tr>
                  ) : (
                    (data?.pixelLogs || []).map((ev) => (
                      <tr key={ev.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                            {ev.eventName}
                          </span>
                          <p className="mt-1 font-mono text-[10px] text-[#64748B]">{ev.eventId}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0F172A]">{ev.contentName}</p>
                          <p className="text-[11px] text-[#64748B]">{ev.adPlatform}</p>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#475569]">
                          {ev.maskedContact}
                        </td>
                        <td className="tabular-nums px-4 py-3 font-bold text-[#0F172A]">
                          ₹{ev.valueInr.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              ev.metaCapiStatus === "SENT"
                                ? "bg-[#E6F7FA] text-[#084853]"
                                : ev.metaCapiStatus === "SANDBOX"
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : ev.metaCapiStatus === "FAILED"
                                    ? "bg-[#FFF1F2] text-[#E11D48]"
                                    : "bg-[#F4FAFB] text-[#475569]"
                            }`}
                          >
                            {ev.metaCapiStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              ev.googleMpStatus === "SENT"
                                ? "bg-[#E6F7FA] text-[#084853]"
                                : ev.googleMpStatus === "SANDBOX"
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : ev.googleMpStatus === "FAILED"
                                    ? "bg-[#FFF1F2] text-[#E11D48]"
                                    : "bg-[#F4FAFB] text-[#475569]"
                            }`}
                          >
                            {ev.googleMpStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-[11px] text-[#64748B]">
                          {new Date(ev.ts).toLocaleString("en-IN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Create & Link New Google/Meta Campaign Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Create &amp; Link Google / Meta Ad Campaign
              </h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCampaign} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">Ad Platform *</label>
                  <select
                    value={newAd.platform}
                    onChange={(e) =>
                      setNewAd({ ...newAd, platform: e.target.value as "GOOGLE_ADS" | "META_ADS" })
                    }
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                  >
                    <option value="GOOGLE_ADS">Google Ads</option>
                    <option value="META_ADS">Meta Ads (FB / Instagram)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">Target Segment</label>
                  <select
                    value={newAd.targetSegment}
                    onChange={(e) => setNewAd({ ...newAd, targetSegment: e.target.value })}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  >
                    <option value="Nifty Options">Nifty Options</option>
                    <option value="Bank Nifty Options">Bank Nifty Options</option>
                    <option value="Equity Cash">Equity Cash</option>
                    <option value="Stock Options">Stock Options</option>
                    <option value="MCX Commodity">MCX Commodity</option>
                    <option value="Multi-Segment / HNI">Multi-Segment / HNI</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#475569]">Campaign Name *</label>
                <input
                  required
                  value={newAd.name}
                  onChange={(e) => setNewAd({ ...newAd, name: e.target.value })}
                  placeholder="e.g. Google Search — Nifty Weekly Options Trial"
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">Daily Budget (₹)</label>
                  <input
                    type="number"
                    min="100"
                    value={newAd.dailyBudget}
                    onChange={(e) => setNewAd({ ...newAd, dailyBudget: e.target.value })}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">Landing Page Target</label>
                  <select
                    value={newAd.landingPath}
                    onChange={(e) =>
                      setNewAd({
                        ...newAd,
                        landingPath: e.target.value as "/free-trial" | "/" | "/register",
                      })
                    }
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  >
                    <option value="/free-trial">/free-trial (Recommended Ad LP)</option>
                    <option value="/">/ (Main Advisory Homepage)</option>
                    <option value="/register">/register (Direct Plan Checkout)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#475569]">
                  Dedicated Lead Coordinator (Optional Override)
                </label>
                <select
                  value={newAd.assignedCoordinatorId}
                  onChange={(e) =>
                    setNewAd({ ...newAd, assignedCoordinatorId: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                >
                  <option value="">Use Default Coordinator Rule</option>
                  {(data?.staffList || []).map((st) => (
                    <option key={st.id} value={st.id}>
                      L{st.staffLevel} · {st.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <input
                value={newAd.headline}
                onChange={(e) => setNewAd({ ...newAd, headline: e.target.value })}
                placeholder="Ad Headline (optional)"
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
              />
              <textarea
                rows={2}
                value={newAd.adCopy}
                onChange={(e) => setNewAd({ ...newAd, adCopy: e.target.value })}
                placeholder="Ad Primary Copy & SEBI Disclaimer notes..."
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                {busy ? "Creating & Linking..." : "Create Campaign & Generate Tracking URL"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Single-Click Follow-Up History Drawer */}
      <LeadFollowUpHistoryDrawer
        key={historyLead?.id || "closed"}
        leadId={historyLead?.id || null}
        initialLead={historyLead}
        viewerRole="admin"
        onClose={() => setHistoryLead(null)}
        onActivityLogged={loadAds}
      />
    </AdminShell>
  );
}
