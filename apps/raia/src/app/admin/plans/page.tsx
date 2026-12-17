"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import { STANDARD_PLAN_DURATIONS, type PlanTier } from "@/lib/package-utils";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ImagePlus,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  BarChart3,
  TrendingUp,
  Users,
  Search,
  RotateCcw,
} from "lucide-react";

interface AdminPlanItem {
  id: string;
  code: string;
  name: string;
  segment: string;
  durationLabel: string;
  baseFee: number;
  gstRate: number;
  description: string | null;
  badgeText: string | null;
  highlights: string[];
  tiers: PlanTier[];
  imageSrc: string | null;
  imageUrl: string | null;
  hasUploadedImage: boolean;
  sortOrder: number;
  isActive: boolean;
  subscriptionCount: number;
  registrationCount: number;
}

function buildDefaultTiers(): PlanTier[] {
  return [
    { months: 1, label: "1 Month", price: 5000, enabled: true },
    { months: 3, label: "3 Months", price: 13500, enabled: true },
    { months: 6, label: "6 Months", price: 25000, enabled: true },
    { months: 12, label: "12 Months", price: 45000, enabled: true },
  ];
}

function mergeWithStandardTiers(existing?: PlanTier[]): PlanTier[] {
  return STANDARD_PLAN_DURATIONS.map((std) => {
    const found = existing?.find((t) => t.months === std.months);
    return found
      ? { ...found }
      : { months: std.months, label: std.label, price: 0, enabled: false };
  });
}

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<AdminPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Per-card dropdown duration selection for preview
  const [selectedDurations, setSelectedDurations] = useState<Record<string, number>>({});
  const [showCharts, setShowCharts] = useState(true);
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [visibilityFilter, setVisibilityFilter] = useState<"ALL" | "LIVE" | "HIDDEN">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminPlanItem | null>(null);
  const [name, setName] = useState("");
  const [segment, setSegment] = useState("");
  const [code, setCode] = useState("");
  const [badgeText, setBadgeText] = useState("");
  const [description, setDescription] = useState("");
  const [gstRate, setGstRate] = useState("18");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [clearPhotoRequested, setClearPhotoRequested] = useState(false);
  const [highlightsText, setHighlightsText] = useState("");
  const [tiers, setTiers] = useState<PlanTier[]>(buildDefaultTiers);

  const loadPlans = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/packages", { cache: "no-store" });
      const json = await res.json();
      setPlans(json.packages || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setName("");
    setSegment("Nifty Options");
    setCode("");
    setBadgeText("");
    setDescription("");
    setGstRate("18");
    setSortOrder(String(plans.length));
    setIsActive(true);
    setImageUrl("");
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setClearPhotoRequested(false);
    setHighlightsText(
      "Daily curated setups with strict stop-loss\nTelegram, WhatsApp & Email real-time alerts\nSEBI RA (DEMO-RA-2026001) compliant research"
    );
    setTiers(buildDefaultTiers());
    setErr(null);
    setModalOpen(true);
  };

  const openEditModal = (plan: AdminPlanItem) => {
    setEditingPlan(plan);
    setName(plan.name);
    setSegment(plan.segment);
    setCode(plan.code);
    setBadgeText(plan.badgeText || "");
    setDescription(plan.description || "");
    setGstRate(String(plan.gstRate));
    setSortOrder(String(plan.sortOrder));
    setIsActive(plan.isActive);
    setImageUrl(plan.imageUrl || "");
    setPhotoFile(null);
    setPhotoPreviewUrl(plan.imageSrc);
    setClearPhotoRequested(false);
    setHighlightsText(plan.highlights.join("\n"));
    setTiers(mergeWithStandardTiers(plan.tiers));
    setErr(null);
    setModalOpen(true);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setClearPhotoRequested(false);
    const localUrl = URL.createObjectURL(file);
    setPhotoPreviewUrl(localUrl);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const highlights = highlightsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const payload = {
        code: editingPlan ? editingPlan.code : code || undefined,
        name,
        segment,
        description,
        badgeText: badgeText || null,
        imageUrl: clearPhotoRequested ? null : imageUrl || null,
        gstRate: Number(gstRate) || 18,
        sortOrder: Number(sortOrder) || 0,
        isActive,
        highlights,
        tiers: tiers.map((t) => ({
          ...t,
          price: Number(t.price) || 0,
        })),
      };

      const res = await fetch(
        editingPlan ? `/api/admin/packages/${editingPlan.id}` : "/api/admin/packages",
        {
          method: editingPlan ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to save plan.");
        return;
      }

      const savedId = json.package?.id || editingPlan?.id;

      if (savedId && clearPhotoRequested && !photoFile) {
        await fetch(`/api/admin/packages/${savedId}/image`, { method: "DELETE" });
      }

      if (savedId && photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile);
        const imgRes = await fetch(`/api/admin/packages/${savedId}/image`, {
          method: "POST",
          body: fd,
        });
        if (!imgRes.ok) {
          const imgJson = await imgRes.json();
          setErr(imgJson.error || "Plan saved, but photo upload failed.");
          await loadPlans();
          return;
        }
      }

      setModalOpen(false);
      setMsg(
        editingPlan
          ? `"${name}" updated — changes are now live on the main website.`
          : `"${name}" created — live on the main website.`
      );
      await loadPlans();
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (plan: AdminPlanItem) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch(`/api/admin/packages/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !plan.isActive }),
      });
      if (res.ok) {
        setMsg(`"${plan.name}" is now ${!plan.isActive ? "Visible on website" : "Hidden"}.`);
        await loadPlans();
      }
    } finally {
      setBusy(false);
    }
  };

  const removePlan = async (plan: AdminPlanItem) => {
    if (
      !window.confirm(
        plan.subscriptionCount > 0 || plan.registrationCount > 0
          ? `"${plan.name}" has existing client records, so it will be archived/hidden from the public website. Continue?`
          : `Delete "${plan.name}" permanently?`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/packages/${plan.id}`, { method: "DELETE" });
      const json = await res.json();
      if (res.ok) {
        setMsg(
          json.archived
            ? `"${plan.name}" archived (preserved for existing clients).`
            : `"${plan.name}" deleted.`
        );
        await loadPlans();
      } else {
        setErr(json.error || "Could not remove plan.");
      }
    } finally {
      setBusy(false);
    }
  };

  const updateTier = (months: number, patch: Partial<PlanTier>) => {
    setTiers((prev) =>
      prev.map((t) => (t.months === months ? { ...t, ...patch } : t))
    );
  };

  const planMetrics = useMemo(() => {
    const livePlans = plans.filter((p) => p.isActive);
    const hiddenPlans = plans.filter((p) => !p.isActive);
    const totalSubscriptions = plans.reduce((acc, p) => acc + (p.subscriptionCount || 0), 0);
    const totalRegistrations = plans.reduce((acc, p) => acc + (p.registrationCount || 0), 0);
    const estPlanRevenue = plans.reduce(
      (acc, p) => acc + (p.subscriptionCount || 0) * (p.baseFee || 0),
      0
    );
    const positiveLiveFees = livePlans.map((p) => p.baseFee).filter((f) => f > 0);
    const avgBaseFee =
      positiveLiveFees.length > 0
        ? Math.round(positiveLiveFees.reduce((a, b) => a + b, 0) / positiveLiveFees.length)
        : 0;
    const minEntryFee = positiveLiveFees.length > 0 ? Math.min(...positiveLiveFees) : 0;

    const segMap = new Map<string, { segment: string; count: number; subs: number }>();
    for (const p of plans) {
      const seg = (p.segment || "General").trim();
      const prev = segMap.get(seg) || { segment: seg, count: 0, subs: 0 };
      prev.count += 1;
      prev.subs += p.subscriptionCount || 0;
      segMap.set(seg, prev);
    }
    const bySegment = Array.from(segMap.values())
      .sort((a, b) => b.count - a.count || b.subs - a.subs)
      .slice(0, 6);

    const topPlans = [...plans]
      .sort((a, b) => b.subscriptionCount - a.subscriptionCount || b.baseFee - a.baseFee)
      .slice(0, 5);

    return {
      livePlans,
      hiddenPlans,
      totalSubscriptions,
      totalRegistrations,
      estPlanRevenue,
      avgBaseFee,
      minEntryFee,
      bySegment,
      topPlans,
    };
  }, [plans]);

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plans.filter((p) => {
      if (visibilityFilter === "LIVE" && !p.isActive) return false;
      if (visibilityFilter === "HIDDEN" && p.isActive) return false;
      if (segmentFilter !== "ALL" && p.segment !== segmentFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.code.toLowerCase().includes(q) &&
        !p.segment.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [plans, visibilityFilter, segmentFilter, searchQuery]);

  const PLAN_PALETTE = ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B", "#64748b"];

  return (
    <AdminShell>
      {/* Header */}
      <AdminPageHeader
        title="Research Advisory Plans"
        badge={`${plans.filter((p) => p.isActive).length} Live`}
        badgePulse
        description="Create, customize photos, details, highlights & 1, 3, 6, 12-month pricing tiers synced directly with the main website."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowCharts((s) => !s)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" />
              {showCharts ? "Hide Charts" : "Show Analytics"}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5" /> Create New Plan
            </button>
          </>
        }
      />

      {/* TOP 6-CARD KPI INTELLIGENCE STRIP */}
      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => setVisibilityFilter(visibilityFilter === "LIVE" ? "ALL" : "LIVE")}
          className={`rounded-2xl border p-4 text-left transition ${
            visibilityFilter === "LIVE"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-[#E6F7FA] hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <Eye className="h-3.5 w-3.5" /> Live Plans
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {planMetrics.livePlans.length}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
            of {plans.length} catalog plans
          </p>
        </button>

        <button
          type="button"
          onClick={() => setVisibilityFilter(visibilityFilter === "HIDDEN" ? "ALL" : "HIDDEN")}
          className={`rounded-2xl border p-4 text-left transition ${
            visibilityFilter === "HIDDEN"
              ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
              : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
          }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <EyeOff className="h-3.5 w-3.5" /> Hidden / Draft
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
            {planMetrics.hiddenPlans.length}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#0B5D6B]">
            Archived or internal only
          </p>
        </button>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <TrendingUp className="h-3.5 w-3.5" /> Plan Value Est.
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            ₹{planMetrics.estPlanRevenue.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Based on base subscriptions</p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] uppercase">
            <Users className="h-3.5 w-3.5" /> Enrolled Clients
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
            {planMetrics.totalSubscriptions}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {planMetrics.totalRegistrations} checkout registrations
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Avg Base Fee</p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            ₹{planMetrics.avgBaseFee.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Across live advisory plans</p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Entry Tier</p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            ₹{planMetrics.minEntryFee.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Lowest active 1-mo fee</p>
        </div>
      </div>

      {/* 3-COLUMN VISUAL INTELLIGENCE ANALYTICS ROW */}
      {showCharts && plans.length > 0 && (
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <InteractiveDonutChart
            title="Catalog Visibility Split"
            subtitle="Click Live or Hidden slice to filter plans below."
            centerValue={plans.length}
            centerLabel="Total Plans"
            activeKey={visibilityFilter}
            onSelect={(k) =>
              setVisibilityFilter(
                visibilityFilter === k ? "ALL" : (k as "LIVE" | "HIDDEN")
              )
            }
            slices={[
              {
                key: "LIVE",
                label: "Live on Website",
                value: planMetrics.livePlans.length,
                sublabel: `${planMetrics.livePlans.reduce((a, p) => a + p.subscriptionCount, 0)} subs`,
                color: "#059669",
              },
              {
                key: "HIDDEN",
                label: "Hidden / Archived",
                value: planMetrics.hiddenPlans.length,
                sublabel: "Internal only",
                color: "#64748b",
              },
            ]}
          />

          <InteractiveDonutChart
            title="Plans by Market Segment"
            subtitle="Click any market segment slice to filter advisory cards."
            centerValue={planMetrics.bySegment.length}
            centerLabel="Segments"
            activeKey={segmentFilter}
            onSelect={(k) => setSegmentFilter(segmentFilter === k ? "ALL" : k)}
            slices={planMetrics.bySegment.map((seg, idx) => ({
              key: seg.segment,
              label: seg.segment,
              value: seg.count,
              sublabel: `${seg.subs} active subs`,
              color: PLAN_PALETTE[idx % PLAN_PALETTE.length],
            }))}
          />

          <ClosingColumnGraph
            title="Top 5 Plans (Subscriptions & Fee)"
            subtitle="Subscriber count & base fee across highest-traction plans (click to filter)."
            bars={planMetrics.topPlans.map((p, idx) => ({
              key: p.id,
              label: p.name.length > 14 ? `${p.name.slice(0, 12)}…` : p.name,
              count: p.subscriptionCount,
              amount: p.baseFee,
              color: PLAN_PALETTE[idx % PLAN_PALETTE.length],
              filterKey: p.name,
            }))}
            activeFilter={searchQuery}
            onSelect={(k) => setSearchQuery((prev) => (prev === k ? "" : k))}
          />
        </div>
      )}

      {/* Search & Filter Strip */}
      {plans.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plan name, code, or segment..."
              className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-9 text-xs font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
            >
              <option value="ALL">All Segments</option>
              {Array.from(new Set(plans.map((p) => p.segment))).map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>
            {(visibilityFilter !== "ALL" || segmentFilter !== "ALL" || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setVisibilityFilter("ALL");
                  setSegmentFilter("ALL");
                  setSearchQuery("");
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#E6F7FA] px-3 py-2 text-xs font-semibold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                <RotateCcw className="h-3 w-3" /> Reset ({filteredPlans.length}/{plans.length})
              </button>
            )}
          </div>
        </div>
      )}

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3 text-sm text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <span>{msg}</span>
        </div>
      )}
      {err && !modalOpen && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-sm text-[#E11D48]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Plans Grid */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl bg-[#E2ECEF]/70" />
          ))}
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#E2ECEF] bg-white p-12 text-center">
          <Layers className="mx-auto h-10 w-10 text-[#E2ECEF]" />
          <p className="mt-3 text-base font-bold text-[#0F172A]">
            {plans.length === 0 ? "No Advisory Plans Created" : "No Plans Match Current Filters"}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {plans.length === 0
              ? 'Click "Create New Plan" to publish plans with custom photo & 1/3/6/12-month pricing.'
              : "Reset filters or search criteria above to view all advisory packages."}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredPlans.map((plan) => {
            const enabledTiers = plan.tiers.filter((t) => t.enabled && t.price > 0);
            const activeMonths =
              selectedDurations[plan.id] ?? enabledTiers[0]?.months ?? 1;
            const currentTier =
              enabledTiers.find((t) => t.months === activeMonths) ||
              enabledTiers[0] || {
                months: 1,
                label: plan.durationLabel,
                price: plan.baseFee,
                enabled: true,
              };

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-xs transition hover:shadow-md ${
                  plan.isActive ? "border-[#E2ECEF]/90" : "border-[#E2ECEF] opacity-75"
                }`}
              >
                <div>
                  {/* Cover Photo */}
                  <div className="relative h-44 w-full overflow-hidden border-b border-[#E2ECEF] bg-[#E6F7FA]">
                    {plan.imageSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={plan.imageSrc}
                        alt={plan.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-[#0B5D6B]">
                        <Sparkles className="h-8 w-8 text-[#0B5D6B]" />
                        <span className="mt-1.5 text-xs font-semibold text-[#084853]">
                          {plan.segment}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                      <span className="rounded-full bg-[#0B5D6B] px-2.5 py-1 text-[10px] font-semibold text-white">
                        {plan.segment}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          plan.isActive
                            ? "bg-[#0B5D6B] text-white"
                            : "border border-[#E2ECEF] bg-white text-[#475569]"
                        }`}
                      >
                        {plan.isActive ? "LIVE" : "HIDDEN"}
                      </span>
                    </div>
                    {plan.badgeText && (
                      <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B5D6B] shadow-sm ring-1 ring-[#0B5D6B]/20">
                        {plan.badgeText}
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-[#0F172A]">{plan.name}</h2>
                        <p className="font-mono text-[10px] text-[#64748B]">
                          {plan.code} · Order #{plan.sortOrder}
                        </p>
                      </div>
                    </div>

                    {plan.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#475569]">
                        {plan.description}
                      </p>
                    )}

                    {/* Highlights preview */}
                    <ul className="mt-3 space-y-1 text-[11px] text-[#475569]">
                      {plan.highlights.slice(0, 3).map((hl) => (
                        <li key={hl} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#0B5D6B]" />
                          <span className="line-clamp-1">{hl}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Duration Dropdown Pricing Preview */}
                    <div className="mt-3.5 rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-semibold text-[#64748B]">
                          Tenure
                        </label>
                        <select
                          value={currentTier.months}
                          onChange={(e) =>
                            setSelectedDurations((prev) => ({
                              ...prev,
                              [plan.id]: Number(e.target.value),
                            }))
                          }
                          className="rounded-lg border border-[#E2ECEF] bg-white px-2 py-1 text-xs font-semibold text-[#0F172A]"
                        >
                          {enabledTiers.map((t) => (
                            <option key={t.months} value={t.months}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="mt-2">
                        <p className="tabular-nums text-lg font-bold text-[#0F172A]">
                          ₹{currentTier.price.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          + {plan.gstRate}% GST (Total ₹
                          {Math.round(
                            currentTier.price * (1 + plan.gstRate / 100)
                          ).toLocaleString("en-IN")}
                          )
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="grid grid-cols-3 gap-1.5 border-t border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(plan)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0B5D6B] py-1.5 text-[11px] font-semibold text-white hover:opacity-95"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleActive(plan)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E2ECEF] bg-white py-1.5 text-[11px] font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                  >
                    {plan.isActive ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Show
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removePlan(plan)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E11D48]/30 bg-white py-1.5 text-[11px] font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
                  >
                    <Trash2 className="h-3 w-3" /> Del
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Customize Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-3 backdrop-blur-[2px] sm:p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-[#E2ECEF]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2ECEF] bg-[#0B5D6B] px-5 py-4 text-white sm:px-6">
              <div>
                <h2 className="text-base font-bold">
                  {editingPlan ? `Customize "${editingPlan.name}"` : "Create Research Advisory Plan"}
                </h2>
                <p className="text-xs text-[#E2ECEF]">
                  Photo, details & 1, 3, 6, 12-month pricing sync instantly to the public site.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#E2ECEF] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-5 p-5 text-sm sm:p-6">
              {err && (
                <div className="flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-medium text-[#E11D48]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{err}</span>
                </div>
              )}

              {/* Photo Upload + Image URL */}
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4">
                <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
                  Plan Cover Photo
                </h3>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#0B5D6B] sm:w-44">
                    {photoPreviewUrl && !clearPhotoRequested ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photoPreviewUrl}
                        alt="Plan preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#E2ECEF]">
                        No photo uploaded
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95">
                        <ImagePlus className="h-3.5 w-3.5 text-[#E6F7FA]" />
                        <span>Upload Photo (JPG / PNG / WebP)</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoSelect}
                          className="hidden"
                        />
                      </label>
                      {(photoPreviewUrl || imageUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoFile(null);
                            setPhotoPreviewUrl(null);
                            setImageUrl("");
                            setClearPhotoRequested(true);
                          }}
                          className="rounded-xl border border-[#E11D48]/30 bg-white px-3 py-2 text-xs font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        if (!photoFile && e.target.value.trim()) {
                          setPhotoPreviewUrl(e.target.value.trim());
                          setClearPhotoRequested(false);
                        }
                      }}
                      placeholder="Or paste external image URL (optional)"
                      className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Core Plan Info */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#475569]">Plan Title *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nifty Options Pro"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#475569]">Segment *</label>
                  <input
                    required
                    value={segment}
                    onChange={(e) => setSegment(e.target.value)}
                    placeholder="e.g. Nifty Options / Equity Cash"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#475569]">
                    Highlight Badge (Optional)
                  </label>
                  <input
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g. Most Popular / Institutional"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-[#475569]">GST Rate (%)</label>
                    <input
                      type="number"
                      value={gstRate}
                      onChange={(e) => setGstRate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#475569]">Sort Order</label>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#475569]">Plan Summary</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short overview shown on plan card..."
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#475569]">
                    Key Deliverables / Bullet Points (1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    placeholder="Daily index calls with target & SL&#10;Telegram & WhatsApp alerts&#10;Weekly portfolio review"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* 1, 3, 6, 12 Months Dropdown Price Matrix */}
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold tracking-wider text-[#475569] uppercase">
                      Duration Dropdown Pricing (1, 3, 6, 12 Months)
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Set price (excl. GST) for each tenure shown in the public website dropdown.
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {tiers.map((tier) => (
                    <div
                      key={tier.months}
                      className={`rounded-xl border p-3 transition ${
                        tier.enabled
                          ? "border-[#E2ECEF] bg-white"
                          : "border-[#E2ECEF] bg-[#F4FAFB] opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0F172A]">{tier.label}</span>
                        <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#475569]">
                          <input
                            type="checkbox"
                            checked={tier.enabled}
                            onChange={(e) =>
                              updateTier(tier.months, { enabled: e.target.checked })
                            }
                          />
                          Enabled
                        </label>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#64748B]">₹</span>
                        <input
                          type="number"
                          min={0}
                          disabled={!tier.enabled}
                          value={tier.price}
                          onChange={(e) =>
                            updateTier(tier.months, { price: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded-lg border border-[#E2ECEF] px-2.5 py-1.5 text-sm font-semibold disabled:bg-[#F4FAFB]"
                        />
                      </div>
                      {tier.enabled && tier.price > 0 && (
                        <p className="mt-1 text-[10px] text-[#64748B]">
                          Incl. {gstRate}% GST: ₹
                          {Math.round(
                            tier.price * (1 + (Number(gstRate) || 18) / 100)
                          ).toLocaleString("en-IN")}{" "}
                          (₹{Math.round(tier.price / tier.months).toLocaleString("en-IN")}/mo)
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Publish live on public website & registration form
              </label>

              <div className="flex justify-end gap-3 border-t border-[#E2ECEF] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {busy ? "Saving..." : editingPlan ? "Save & Publish Changes" : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
