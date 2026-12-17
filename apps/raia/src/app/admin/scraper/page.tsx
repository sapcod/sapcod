"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Filter,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";

interface ScraperJobRow {
  id: string;
  sourceType: string;
  query: string;
  location: string | null;
  segmentFocus: string | null;
  providerUsed: string;
  status: string;
  totalFound: number;
  statusMessage: string | null;
  createdAt: string;
  _count: { candidates: number };
}

interface CandidateRow {
  id: string;
  fullName: string;
  email: string | null;
  mobile: string | null;
  location: string | null;
  segmentInterest: string | null;
  sourceUrl: string | null;
  snippet: string | null;
  confidenceScore: number;
  status: string;
  importedLeadId: string | null;
  createdAt: string;
  job: { sourceType: string; query: string; location: string | null };
}

interface RowOverride {
  fullName?: string;
  mobile?: string;
  email?: string;
  location?: string;
}

const QUICK_CITIES = [
  "Mumbai",
  "Delhi NCR",
  "Ahmedabad",
  "Pune",
  "Bengaluru",
  "Surat",
  "Jaipur",
  "Hyderabad",
];

export default function AdminDataScraperPage() {
  const [jobs, setJobs] = useState<ScraperJobRow[]>([]);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<Record<string, RowOverride>>({});
  const [statusFilter, setStatusFilter] = useState<"ALL" | "NEW" | "IMPORTED">("ALL");
  const [tableSearch, setTableSearch] = useState("");
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Job Configuration State
  const [sourceType, setSourceType] = useState<
    "CUSTOM_URL" | "GOOGLE_SEARCH" | "LINKEDIN_PUBLIC"
  >("CUSTOM_URL");
  const [targetUrl, setTargetUrl] = useState("");
  const [query, setQuery] = useState("equity options trader wealth advisor");
  const [location, setLocation] = useState("Mumbai");
  const [strictLocation, setStrictLocation] = useState(true);
  const [contactMode, setContactMode] = useState<
    "MOBILE_OR_EMAIL" | "MOBILE_AND_EMAIL" | "MOBILE_ONLY"
  >("MOBILE_OR_EMAIL");
  const [segmentInterest, setSegmentInterest] = useState("Nifty & BankNifty Options");
  const [excludeKeywords, setExcludeKeywords] = useState(
    "news, article, wikipedia, template, internship, careers"
  );
  const [limit, setLimit] = useState(12);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5500);
  }, []);

  const loadData = useCallback(async (withSpinner = true) => {
    if (withSpinner) setLoading(true);
    try {
      const res = await fetch("/api/admin/scraper", { cache: "no-store" });
      const json = (await res.json()) as {
        jobs: ScraperJobRow[];
        candidates: CandidateRow[];
        error?: string;
      };
      if (!res.ok) {
        showToast("err", json.error || "Failed to load scraper data.");
        return;
      }
      setJobs(json.jobs || []);
      setCandidates(json.candidates || []);
      setSelectedIds([]);
    } catch {
      showToast("err", "Network error loading scraper records.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    if (!confirmPurge) return;
    const t = setTimeout(() => setConfirmPurge(false), 6000);
    return () => clearTimeout(t);
  }, [confirmPurge]);

  const metrics = useMemo(() => {
    const pending = candidates.filter((c) => c.status !== "IMPORTED");
    const imported = candidates.filter((c) => c.status === "IMPORTED");
    const withMobile = candidates.filter((c) => Boolean(c.mobile)).length;
    const withBoth = candidates.filter((c) => Boolean(c.mobile && c.email)).length;
    return {
      total: candidates.length,
      pendingCount: pending.length,
      importedCount: imported.length,
      withMobile,
      withBoth,
    };
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return candidates.filter((c) => {
      if (statusFilter === "NEW" && c.status === "IMPORTED") return false;
      if (statusFilter === "IMPORTED" && c.status !== "IMPORTED") return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        (c.mobile || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.location || "").toLowerCase().includes(q)
      );
    });
  }, [candidates, statusFilter, tableSearch]);

  function getRowValue(c: CandidateRow, field: keyof RowOverride): string {
    const ov = overrides[c.id];
    if (ov && ov[field] !== undefined) return ov[field] || "";
    if (field === "fullName") return c.fullName || "";
    if (field === "mobile") return c.mobile || "";
    if (field === "email") return c.email || "";
    if (field === "location") return c.location || "";
    return "";
  }

  function updateOverride(id: string, field: keyof RowOverride, val: string) {
    setOverrides((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: val },
    }));
  }

  async function runScrapeJob(e: React.FormEvent) {
    e.preventDefault();
    if (!location.trim()) {
      showToast("err", "Target City / Location is required for strict filtering.");
      return;
    }
    if (sourceType === "CUSTOM_URL" && !targetUrl.trim()) {
      showToast("err", "Enter a public directory or website URL to extract contacts.");
      return;
    }
    setRunning(true);
    try {
      const res = await fetch("/api/admin/scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run_scrape",
          sourceType,
          query,
          location,
          targetUrl,
          strictLocation,
          contactMode,
          segmentInterest,
          excludeKeywords,
          limit,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        found?: number;
        note?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", json.error || "Scrape job stopped by safety rules.");
      } else {
        showToast(
          "ok",
          json.note ||
            `Extracted ${json.found ?? 0} verified prospect contact(s) matching ${location}. Review below before sending to CRM.`
        );
      }
      await loadData();
    } catch {
      showToast("err", "Failed to execute public scrape request.");
    } finally {
      setRunning(false);
    }
  }

  async function approveToCrm(ids: string[]) {
    if (ids.length === 0) {
      showToast("err", "Select at least one prospect row to send to CRM.");
      return;
    }
    setBusyAction("import");
    try {
      const res = await fetch("/api/admin/scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "import_to_crm",
          candidateIds: ids,
          overrides,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Failed to send leads to CRM.");
        return;
      }
      showToast("ok", json.message || "Approved lead(s) saved to Lead CRM.");
      await loadData();
    } finally {
      setBusyAction(null);
    }
  }

  async function deleteSingleCandidate(candidateId: string) {
    setBusyAction(`del-${candidateId}`);
    try {
      const res = await fetch("/api/admin/scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_candidate", candidateId }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Delete failed.");
        return;
      }
      showToast("ok", json.message || "Scraped row permanently removed.");
      setCandidates((prev) => prev.filter((c) => c.id !== candidateId));
      setSelectedIds((prev) => prev.filter((id) => id !== candidateId));
    } finally {
      setBusyAction(null);
    }
  }

  async function deleteSelectedRows() {
    if (selectedIds.length === 0) return;
    setBusyAction("delete_selected");
    try {
      const res = await fetch("/api/admin/scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_selected", candidateIds: selectedIds }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Failed to delete selected rows.");
        return;
      }
      showToast("ok", json.message || "Selected rows removed.");
      await loadData();
    } finally {
      setBusyAction(null);
    }
  }

  async function purgeAllNonCrm() {
    if (!confirmPurge) {
      setConfirmPurge(true);
      return;
    }
    setBusyAction("purge");
    try {
      const res = await fetch("/api/admin/scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "purge_unimported" }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Purge failed.");
        return;
      }
      showToast(
        "ok",
        json.message ||
          "All non-CRM scraped records deleted. Leads already in Lead CRM remain untouched."
      );
      setConfirmPurge(false);
      await loadData();
    } finally {
      setBusyAction(null);
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAllFiltered() {
    const visibleIds = filteredCandidates.map((c) => c.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  return (
    <AdminShell>
        <AdminPageHeader
          title="Strict Public Lead Scraper"
          badge="Location & Contact Verified"
          badgePulse
          description="Extract only genuine Customer Name, 10-digit Mobile, and Email strictly matching your target location. News, spam, and dummy numbers are blocked."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] shadow-xs transition hover:bg-[#F4FAFB]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>

              {metrics.pendingCount > 0 && (
                <button
                  type="button"
                  disabled={busyAction === "purge"}
                  onClick={() => void purgeAllNonCrm()}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${
                    confirmPurge
                      ? "bg-[#E11D48] text-white hover:bg-[#BE123C]"
                      : "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48] hover:bg-[#FFF1F2]"
                  }`}
                >
                  {busyAction === "purge" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  {confirmPurge
                    ? `Click Again to Clear ${metrics.pendingCount} Non-CRM Row(s)`
                    : `Clear All Non-CRM Data (${metrics.pendingCount})`}
                </button>
              )}
            </div>
          }
        />

        <AdminTelemetryStrip
          tiles={[
            {
              label: "Pending Approval",
              value: metrics.pendingCount,
              sub: "Clean contacts awaiting Admin review",
              accent: "amber",
            },
            {
              label: "Saved in Lead CRM",
              value: metrics.importedCount,
              sub: "Protected — stays safe on bulk clear",
              accent: "emerald",
            },
            {
              label: "Verified 10-Digit Mobiles",
              value: metrics.withMobile,
              sub: `${metrics.withBoth} have both phone & email`,
              accent: "sky",
            },
            {
              label: "Strict Hygiene Rules",
              value: "Anti-Noise Guard On",
              sub: "Blocks news, fake numbers & wrong cities",
              accent: "cyan",
            },
          ]}
        />

        {toast && (
          <div
            className={`mt-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xs ${
              toast.type === "ok"
                ? "border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
                : "border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded-lg p-1 hover:bg-slate-900/25"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Configure & Launch Public Scrape Job + Recent Job History */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={runScrapeJob}
            className="space-y-4 rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                  Configure & Launch Public Scrape Job
                </h2>
                <p className="text-xs text-[#64748B]">
                  Extracts Name + Mobile + Email matching your exact Location. Zero fake placeholders.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B]">
                <Filter className="h-3 w-3" /> Strict Filter Active
              </span>
            </div>

            {/* Source Mode Tabs */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    id: "CUSTOM_URL",
                    title: "Public Directory URL",
                    sub: "Crawls page + contact sublinks",
                  },
                  {
                    id: "GOOGLE_SEARCH",
                    title: "Google Contact Search",
                    sub: "Location + contact dork search",
                  },
                  {
                    id: "LINKEDIN_PUBLIC",
                    title: "LinkedIn Public Profiles",
                    sub: "Public city profile contacts",
                  },
                ] as const
              ).map((src) => {
                const active = sourceType === src.id;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setSourceType(src.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-[#0B5D6B] bg-[#E6F7FA]/70 ring-1 ring-[#0B5D6B]/20"
                        : "border-[#E2ECEF] bg-[#F4FAFB] hover:bg-white"
                    }`}
                  >
                    <p
                      className={`text-xs font-extrabold ${
                        active ? "text-[#0B5D6B]" : "text-[#0F172A]"
                      }`}
                    >
                      {src.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">{src.sub}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {sourceType === "CUSTOM_URL" ? (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Public Website / Directory URL *
                  </label>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
                    <input
                      type="url"
                      required
                      value={targetUrl}
                      onChange={(e) => setTargetUrl(e.target.value)}
                      placeholder="https://example-directory.in/mumbai-advisors"
                      className="w-full rounded-xl border border-[#E2ECEF] bg-white py-2 pr-3 pl-9 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15"
                    />
                  </div>
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#475569]">
                    Target Prospect Keywords *
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
                    <input
                      type="text"
                      required
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="e.g. equity options trader wealth advisor"
                      className="w-full rounded-xl border border-[#E2ECEF] bg-white py-2 pr-3 pl-9 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Target City / State Location *
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#0B5D6B]" />
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Mumbai, Pune, Ahmedabad"
                    className="w-full rounded-xl border border-[#E2ECEF] bg-white py-2 pr-3 pl-9 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15"
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {QUICK_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setLocation(city)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                        location.toLowerCase() === city.toLowerCase()
                          ? "bg-[#0B5D6B] text-white"
                          : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E2ECEF]"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Contact Extraction Rule
                </label>
                <select
                  value={contactMode}
                  onChange={(e) =>
                    setContactMode(
                      e.target.value as
                        | "MOBILE_OR_EMAIL"
                        | "MOBILE_AND_EMAIL"
                        | "MOBILE_ONLY"
                    )
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                >
                  <option value="MOBILE_OR_EMAIL">
                    Require 10-Digit Mobile OR Valid Email
                  </option>
                  <option value="MOBILE_ONLY">
                    Strict 10-Digit Mobile Required
                  </option>
                  <option value="MOBILE_AND_EMAIL">
                    Require BOTH Mobile AND Email
                  </option>
                </select>
                <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#475569]">
                  <input
                    type="checkbox"
                    checked={strictLocation}
                    onChange={(e) => setStrictLocation(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B] focus:ring-[#0B5D6B]"
                  />
                  Strict Location Match (Reject other cities)
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  CRM Segment Tag
                </label>
                <input
                  type="text"
                  value={segmentInterest}
                  onChange={(e) => setSegmentInterest(e.target.value)}
                  placeholder="Nifty & BankNifty Options"
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Max Records (3 – 25)
                </label>
                <input
                  type="number"
                  min={3}
                  max={25}
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value) || 10)}
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Exclude Junk / Noise Terms (Comma Separated)
                </label>
                <input
                  type="text"
                  value={excludeKeywords}
                  onChange={(e) => setExcludeKeywords(e.target.value)}
                  placeholder="news, article, wikipedia, template, internship"
                  className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-medium text-[#475569] outline-none focus:border-[#0B5D6B] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] pt-3">
              <p className="text-[11px] text-[#64748B]">
                Respects anti-bot / login gates cleanly. Configure Serper or Google CSE in{" "}
                <span className="font-semibold text-[#475569]">Platform Integrations</span>{" "}
                for Google/LinkedIn search.
              </p>
              <button
                type="submit"
                disabled={running}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
              >
                {running ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {running ? "Scanning Public Sources..." : "Launch Strict Lead Scrape"}
              </button>
            </div>
          </form>

          {/* Recent Scrape Jobs */}
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs lg:col-span-4">
            <h3 className="text-sm font-extrabold text-[#0F172A]">Recent Scrape Jobs</h3>
            <p className="mb-3 text-xs text-[#64748B]">
              Strict run log & provider status
            </p>
            <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
              {jobs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E2ECEF] p-4 text-center text-xs text-[#64748B]">
                  No scrape jobs launched yet.
                </p>
              ) : (
                jobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#475569] ring-1 ring-[#E2ECEF]">
                        {job.sourceType}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          job.status === "COMPLETED"
                            ? "bg-[#E6F7FA] text-[#0B5D6B]"
                            : "bg-[#E6F7FA] text-[#084853]"
                        }`}
                      >
                        {job.status} ({job.totalFound})
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-[#0F172A]">
                      {job.query}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                      Location: {job.location || "India"} · Active rows:{" "}
                      {job._count.candidates}
                    </p>
                    {job.statusMessage && (
                      <p className="mt-1 line-clamp-2 text-[10px] text-[#64748B]">
                        {job.statusMessage}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Review & Approve Clean Contacts Table */}
        <div className="mt-5 rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-[#E2ECEF] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "ALL", label: `All (${metrics.total})` },
                  { id: "NEW", label: `Pending Approval (${metrics.pendingCount})` },
                  { id: "IMPORTED", label: `Saved in CRM (${metrics.importedCount})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    statusFilter === t.id
                      ? "bg-[#0B5D6B] text-white"
                      : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E2ECEF]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search name, mobile, email..."
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:bg-white"
                />
              </div>

              {selectedIds.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={busyAction === "import"}
                    onClick={() => void approveToCrm(selectedIds)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-95"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Approve & Send to CRM ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={busyAction === "delete_selected"}
                    onClick={() => void deleteSelectedRows()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3 py-1.5 text-xs font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Selected ({selectedIds.length})
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <button
                      type="button"
                      onClick={toggleAllFiltered}
                      title="Select all visible rows"
                      className="text-[#64748B] hover:text-[#0F172A]"
                    >
                      {filteredCandidates.length > 0 &&
                      filteredCandidates.every((c) => selectedIds.includes(c.id)) ? (
                        <CheckSquare className="h-4 w-4 text-[#0B5D6B]" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3">Customer Name</th>
                  <th className="px-3 py-3">Mobile Number</th>
                  <th className="px-3 py-3">Email ID</th>
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3">Source</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#64748B]">
                      <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#0B5D6B]" />
                      Loading scraped prospect records...
                    </td>
                  </tr>
                ) : filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#64748B]">
                      No matching verified contacts found. Launch a strict public scrape job above.
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((c) => {
                    const isImported = c.status === "IMPORTED";
                    const checked = selectedIds.includes(c.id);
                    return (
                      <tr
                        key={c.id}
                        className={`transition hover:bg-[#F4FAFB] ${
                          checked ? "bg-[#E6F7FA]/40" : ""
                        }`}
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleRow(c.id)}
                            className="text-[#64748B] hover:text-[#0F172A]"
                          >
                            {checked ? (
                              <CheckSquare className="h-4 w-4 text-[#0B5D6B]" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                        </td>

                        <td className="px-3 py-2.5">
                          {isImported ? (
                            <span className="font-bold text-[#0F172A]">{c.fullName}</span>
                          ) : (
                            <input
                              type="text"
                              value={getRowValue(c, "fullName")}
                              onChange={(e) =>
                                updateOverride(c.id, "fullName", e.target.value)
                              }
                              className="w-44 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                            />
                          )}
                        </td>

                        <td className="px-3 py-2.5">
                          {isImported ? (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0F172A]">
                              <Phone className="h-3 w-3 text-[#0B5D6B]" />
                              {c.mobile || "—"}
                            </span>
                          ) : (
                            <input
                              type="text"
                              value={getRowValue(c, "mobile")}
                              onChange={(e) =>
                                updateOverride(c.id, "mobile", e.target.value)
                              }
                              placeholder="10-digit mobile"
                              className="w-32 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                            />
                          )}
                        </td>

                        <td className="px-3 py-2.5">
                          {isImported ? (
                            <span className="inline-flex items-center gap-1 text-[#475569]">
                              <Mail className="h-3 w-3 text-[#64748B]" />
                              {c.email || "—"}
                            </span>
                          ) : (
                            <input
                              type="email"
                              value={getRowValue(c, "email")}
                              onChange={(e) =>
                                updateOverride(c.id, "email", e.target.value)
                              }
                              placeholder="email@domain.com"
                              className="w-48 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                            />
                          )}
                        </td>

                        <td className="px-3 py-2.5">
                          {isImported ? (
                            <span className="inline-flex items-center gap-1 font-medium text-[#475569]">
                              <MapPin className="h-3 w-3 text-[#0B5D6B]" />
                              {c.location || "India"}
                            </span>
                          ) : (
                            <input
                              type="text"
                              value={getRowValue(c, "location")}
                              onChange={(e) =>
                                updateOverride(c.id, "location", e.target.value)
                              }
                              className="w-28 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B]"
                            />
                          )}
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-md bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                              {c.confidenceScore}%
                            </span>
                            {c.sourceUrl && (
                              <a
                                href={c.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0B5D6B] hover:underline"
                                title={c.sourceUrl}
                              >
                                Link <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-2.5">
                          {isImported ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                              <UserCheck className="h-3 w-3" /> Saved in CRM
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[10px] font-extrabold text-[#E11D48]">
                              Pending Approval
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {!isImported && (
                              <button
                                type="button"
                                disabled={busyAction === "import"}
                                onClick={() => void approveToCrm([c.id])}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                              >
                                <UserPlus className="h-3 w-3" />
                                Approve to CRM
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyAction === `del-${c.id}`}
                              onClick={() => void deleteSingleCandidate(c.id)}
                              title="Delete scraped row (CRM leads remain safe)"
                              className="inline-flex items-center justify-center rounded-lg border border-[#E11D48]/30 bg-white p-1.5 text-[#E11D48] hover:bg-[#FFF1F2]"
                            >
                              {busyAction === `del-${c.id}` ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
    </AdminShell>
  );
}
