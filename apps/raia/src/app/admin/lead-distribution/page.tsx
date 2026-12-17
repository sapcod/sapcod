"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { CrmFreshTrackerTab, type FreshTrackerData } from "@/components/CrmFreshTrackerTab";
import { CalendarOff, CheckCircle2, History, Save, Sliders, Zap } from "lucide-react";

interface StaffMember {
  id: string;
  fullName: string;
  staffLevel: number;
  hierarchyRole?: string | null;
  onLeaveToday?: boolean;
  isActive: boolean;
  openLeads?: number;
}

export default function AdminLeadDistributionPage() {
  const [tab, setTab] = useState<"history" | "rules">("history");
  const [tracker, setTracker] = useState<FreshTrackerData | null>(null);
  const [teamMembers, setTeamMembers] = useState<StaffMember[]>([]);
  const [staffList, setStaffList] = useState<Array<{ id: string; fullName: string; staffLevel: number }>>([]);
  const [isManager, setIsManager] = useState(true);

  const [allocationMode, setAllocationMode] = useState<"COUNT" | "PERCENTAGE">("COUNT");
  const [quotaOverflowMode, setQuotaOverflowMode] = useState<"CYCLE_BY_WEIGHT" | "STOP_AT_CAP">(
    "CYCLE_BY_WEIGHT"
  );
  const [respectHolidaysAndLeaves, setRespectHolidaysAndLeaves] = useState(true);
  const [staffQuotas, setStaffQuotas] = useState<
    Array<{ staffId: string; quotaCount: number; quotaPercent?: number; enabled: boolean }>
  >([]);
  const [skipSundays, setSkipSundays] = useState(false);
  const [holidayDates, setHolidayDates] = useState<Array<{ date: string; label: string }>>([]);
  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [newHolidayLabel, setNewHolidayLabel] = useState("");
  const [holidayStatus, setHolidayStatus] = useState<{
    isHoliday: boolean;
    reason: string | null;
  } | null>(null);

  const [trackerFrom, setTrackerFrom] = useState("");
  const [trackerTo, setTrackerTo] = useState("");
  const [trackerStaff, setTrackerStaff] = useState("ALL");
  const [trackerMethod, setTrackerMethod] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const params = new URLSearchParams({ page: "1", pageSize: "10" });
    if (trackerFrom) params.set("trackerFrom", trackerFrom);
    if (trackerTo) params.set("trackerTo", trackerTo);
    if (trackerStaff !== "ALL") params.set("trackerStaff", trackerStaff);
    if (trackerMethod !== "ALL") params.set("trackerMethod", trackerMethod);

    try {
      const [crmRes, teamRes] = await Promise.all([
        fetch(`/api/admin/crm?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/team", { cache: "no-store" }),
      ]);
      if (crmRes.ok) {
        const j = await crmRes.json();
        setIsManager(Boolean(j.isManager));
        setStaffList(j.staffList || []);
        if (j.freshTracker) setTracker(j.freshTracker);
        if (j.freshAssignRules) {
          setAllocationMode(
            j.freshAssignRules.allocationMode === "PERCENTAGE" ? "PERCENTAGE" : "COUNT"
          );
          setQuotaOverflowMode(
            j.freshAssignRules.overflowMode === "STOP_AT_CAP" ? "STOP_AT_CAP" : "CYCLE_BY_WEIGHT"
          );
          setRespectHolidaysAndLeaves(j.freshAssignRules.respectHolidaysAndLeaves !== false);
          setStaffQuotas(j.freshAssignRules.quotas || []);
        }
        if (j.companyHolidays) {
          setSkipSundays(Boolean(j.companyHolidays.skipSundays));
          setHolidayDates(j.companyHolidays.holidayDates || []);
        }
        if (j.holidayStatus) {
          setHolidayStatus(j.holidayStatus);
        }
      }
      if (teamRes.ok) {
        const t = await teamRes.json();
        setTeamMembers(t.members || []);
      }
    } finally {
      setLoading(false);
    }
  }, [trackerFrom, trackerTo, trackerStaff, trackerMethod]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const activeStaffRows = teamMembers.filter((m) => m.isActive);
  const readyPool = tracker?.totalUnassignedFreshNow ?? 0;
  const mergedList = activeStaffRows.map((m) => {
    const f = staffQuotas.find((q) => q.staffId === m.id);
    return {
      member: m,
      enabled: f ? f.enabled : true,
      quotaCount: f ? f.quotaCount : 5,
      quotaPercent: f?.quotaPercent ?? 0,
    };
  });
  const totalEnabledCount = mergedList
    .filter((x) => x.enabled)
    .reduce((acc, x) => acc + (x.quotaCount || 0), 0);
  const totalEnabledPct = mergedList
    .filter((x) => x.enabled)
    .reduce((acc, x) => acc + (x.quotaPercent || 0), 0);

  const upsertQuota = (
    staffId: string,
    patch: { quotaCount?: number; quotaPercent?: number; enabled?: boolean }
  ) => {
    setStaffQuotas((prev) => {
      const idx = prev.findIndex((x) => x.staffId === staffId);
      const baseItem =
        idx >= 0 ? prev[idx] : { staffId, quotaCount: 5, quotaPercent: 0, enabled: true };
      const nextItem = { ...baseItem, ...patch };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextItem;
        return copy;
      }
      return [...prev, nextItem];
    });
  };

  const buildPayloadQuotas = () =>
    mergedList.map((row) => ({
      staffId: row.member.id,
      quotaCount: row.quotaCount,
      quotaPercent: Number((row.quotaPercent || 0).toFixed(2)),
      enabled: row.enabled,
    }));

  const handleSaveRules = async (andDistribute: boolean) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const quotas = buildPayloadQuotas();
      await Promise.all([
        fetch("/api/admin/crm", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_fresh_assign_rules",
            allocationMode,
            overflowMode: quotaOverflowMode,
            respectHolidaysAndLeaves,
            quotas,
          }),
        }),
        fetch("/api/admin/crm", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_company_holidays",
            skipSundays,
            holidayDates,
          }),
        }),
      ]);

      if (!andDistribute) {
        setMsg("Lead distribution rules and holiday calendar saved.");
        await loadData();
        return;
      }

      const distRes = await fetch("/api/admin/crm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign_by_admin_quota_rule" }),
      });
      const j = await distRes.json();
      if (!distRes.ok) {
        setErr(j.error || "Auto-assignment paused or failed.");
      } else {
        const br = Array.isArray(j.breakdown)
          ? j.breakdown
              .map(
                (b: { fullName: string; count: number; sharePct?: number }) =>
                  `${b.fullName} (${b.count}${b.sharePct !== undefined ? ` / ${b.sharePct}%` : ""})`
              )
              .join(", ")
          : "";
        setMsg(
          `Assigned ${j.routed ?? 0} of ${j.totalFreshAvailable ?? 0} fresh leads${br ? `: ${br}` : ""}.`
        );
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAutoAssignOnly = async () => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign_by_admin_quota_rule" }),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Auto-assignment paused or failed.");
      } else {
        const br = Array.isArray(j.breakdown)
          ? j.breakdown
              .map(
                (b: { fullName: string; count: number; sharePct?: number }) =>
                  `${b.fullName} (${b.count}${b.sharePct !== undefined ? ` / ${b.sharePct}%` : ""})`
              )
              .join(", ")
          : "";
        const sk =
          Array.isArray(j.skippedOnLeave) && j.skippedOnLeave.length > 0
            ? ` · Skipped on Leave: ${j.skippedOnLeave.join(", ")}`
            : "";
        setMsg(
          `Assigned ${j.routed ?? 0} of ${j.totalFreshAvailable ?? 0} fresh leads${br ? `: ${br}` : ""}${sk}.`
        );
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <AdminPageHeader
        title="Lead Distribution &amp; Assignment History"
        badge={
          holidayStatus?.isHoliday
            ? `Paused: ${holidayStatus.reason}`
            : allocationMode === "PERCENTAGE"
              ? "Percentage (%) Split Active"
              : "Number + % Quota Active"
        }
        badgePulse={!holidayStatus?.isHoliday}
        description="Configure staff fresh lead quotas by number or percentage, manage holidays & team leave rules, run auto-assign, and audit or export simple assignment history."
        actions={
          isManager ? (
            <>
              <button
                type="button"
                onClick={() => setTab(tab === "rules" ? "history" : "rules")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
              >
                <Sliders className="h-3.5 w-3.5 text-[#0B5D6B]" />
                {tab === "rules" ? "Back to History" : "Set Quotas & Holidays"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleAutoAssignOnly}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5" /> Auto-Assign Now ({readyPool} Ready)
              </button>
            </>
          ) : null
        }
      />

      {/* Light Summary Strip */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-sm sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
            <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
              Fresh Leads Today
            </p>
            <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-2xl">
              {tracker?.todayArrivedCount ?? 0}
            </p>
            <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
              Arrived on {tracker?.todayIso || "Today"}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3">
            <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
              Unassigned Ready Pool
            </p>
            <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-2xl">
              {readyPool}
            </p>
            <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
              Waiting for distribution now
            </p>
          </div>
          <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
            <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
              Assigned Today
            </p>
            <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-2xl">
              {tracker?.todayAssignedCount ?? 0}
            </p>
            <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
              Pending from today: {tracker?.todayUnassignedArrivedCount ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
            <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase sm:text-[11px]">
              Active Rule Mode
            </p>
            <p className="mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-xl">
              {allocationMode === "PERCENTAGE" ? "Percentage (%)" : "Number + % Share"}
            </p>
            <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">
              Leave &amp; Holiday Guard: {respectHolidaysAndLeaves ? "Enabled" : "Off"}
            </p>
          </div>
        </div>
      </div>

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-semibold text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#E11D48]">
          {err}
        </div>
      )}

      {/* Navigation Switcher */}
      <div className="mt-5 inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === "history"
              ? "bg-[#0B5D6B] text-white shadow-xs"
              : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
          }`}
        >
          <History className="h-3.5 w-3.5" /> Date Tracker &amp; Simple History
        </button>
        {isManager && (
          <button
            type="button"
            onClick={() => setTab("rules")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "rules"
                ? "bg-[#0B5D6B] text-white shadow-xs"
                : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
            }`}
          >
            <Sliders className="h-3.5 w-3.5" /> Staff Quota Rules &amp; Holidays
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-5 rounded-2xl border border-[#E2ECEF] bg-white p-12 text-center text-sm text-[#64748B]">
          Loading lead distribution data...
        </div>
      ) : tab === "history" ? (
        <div className="mt-5">
          <CrmFreshTrackerTab
            tracker={tracker}
            staffList={staffList}
            trackerFrom={trackerFrom}
            trackerTo={trackerTo}
            trackerStaff={trackerStaff}
            trackerMethod={trackerMethod}
            onChangeFrom={setTrackerFrom}
            onChangeTo={setTrackerTo}
            onChangeStaff={setTrackerStaff}
            onChangeMethod={setTrackerMethod}
          />
        </div>
      ) : (
        <div className="mt-5 space-y-5 text-xs">
          {/* Mode & Leave Guard Settings */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              1. Distribution Mode &amp; Leave Guard
            </h2>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Choose exact lead count or percentage share per staff member. When a Team Leader has approved leave, both the TL and their Team Members are skipped automatically.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <label className="text-[11px] font-bold text-[#475569]">Allocation Method</label>
                <select
                  value={allocationMode}
                  onChange={(e) => setAllocationMode(e.target.value as "COUNT" | "PERCENTAGE")}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-2 font-bold text-[#0B5D6B]"
                >
                  <option value="COUNT">Exact Lead Count (No. + % Share)</option>
                  <option value="PERCENTAGE">Percentage (%) → Auto Split Pool</option>
                </select>
              </div>
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <label className="text-[11px] font-bold text-[#475569]">
                  When Extra Leads Remain
                </label>
                <select
                  value={quotaOverflowMode}
                  onChange={(e) =>
                    setQuotaOverflowMode(e.target.value as "CYCLE_BY_WEIGHT" | "STOP_AT_CAP")
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="CYCLE_BY_WEIGHT">Continue weighted cycle until empty</option>
                  <option value="STOP_AT_CAP">Stop exactly at quota / % cap</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={respectHolidaysAndLeaves}
                  onChange={(e) => setRespectHolidaysAndLeaves(e.target.checked)}
                  className="h-4 w-4 accent-[#0B5D6B]"
                />
                Skip Staff/Teams on Leave &amp; Holidays
              </label>
            </div>

            {allocationMode === "PERCENTAGE" && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-3.5 py-2.5">
                <p className="font-semibold text-[#0F172A]">
                  Total Configured Percentage:{" "}
                  <strong
                    className={
                      Math.abs(totalEnabledPct - 100) < 0.5 ? "text-[#0B5D6B]" : "text-[#0B5D6B]"
                    }
                  >
                    {totalEnabledPct.toFixed(1)}%
                  </strong>{" "}
                  <span className="text-[#475569]">
                    ({Math.abs(totalEnabledPct - 100) < 0.5 ? "Balanced at 100%" : "Auto-normalized on assign"})
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const enabledRows = mergedList.filter((r) => r.enabled);
                    if (enabledRows.length === 0) return;
                    const equal = Number((100 / enabledRows.length).toFixed(1));
                    setStaffQuotas(
                      mergedList.map((r) => ({
                        staffId: r.member.id,
                        quotaCount: r.quotaCount,
                        quotaPercent: r.enabled ? equal : 0,
                        enabled: r.enabled,
                      }))
                    );
                  }}
                  className="rounded-lg border border-[#45C4D6] bg-white px-3 py-1 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                >
                  Split Equally (100%)
                </button>
              </div>
            )}

            {/* Staff Quotas Table */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2ECEF]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
                  <tr>
                    <th className="px-3.5 py-2.5">Staff / Manager / TL</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Include</th>
                    <th className="px-3.5 py-2.5">Lead Count (No.)</th>
                    <th className="px-3.5 py-2.5">Share (%)</th>
                    <th className="px-3.5 py-2.5">Preview on {readyPool} Queue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {mergedList.map(({ member: m, enabled, quotaCount, quotaPercent }) => {
                    const sharePctFromCount =
                      enabled && totalEnabledCount > 0
                        ? Number(((quotaCount / totalEnabledCount) * 100).toFixed(1))
                        : 0;
                    const effectivePct =
                      allocationMode === "PERCENTAGE"
                        ? enabled && totalEnabledPct > 0
                          ? Number(((quotaPercent / totalEnabledPct) * 100).toFixed(1))
                          : 0
                        : sharePctFromCount;
                    const estQueueLeads =
                      !enabled || m.onLeaveToday
                        ? 0
                        : allocationMode === "PERCENTAGE"
                          ? Math.round((readyPool * effectivePct) / 100)
                          : quotaOverflowMode === "STOP_AT_CAP"
                            ? Math.min(quotaCount, readyPool)
                            : Math.round((readyPool * sharePctFromCount) / 100);

                    return (
                      <tr key={m.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-3.5 py-2.5">
                          <p className="font-bold text-[#0F172A]">{m.fullName}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {(m.hierarchyRole || "TEAM_MEMBER").replace(/_/g, " ")} · L{m.staffLevel} · Open:{" "}
                            {m.openLeads ?? 0}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5">
                          {m.onLeaveToday ? (
                            <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                              ON LEAVE
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(e) => upsertQuota(m.id, { enabled: e.target.checked })}
                            className="h-4 w-4 accent-[#0B5D6B]"
                          />
                        </td>
                        <td className="px-3.5 py-2.5">
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={allocationMode === "PERCENTAGE" ? estQueueLeads : quotaCount}
                            disabled={!enabled || allocationMode === "PERCENTAGE"}
                            onChange={(e) => {
                              const nextCount = Math.max(0, Number(e.target.value) || 0);
                              const syncPct =
                                readyPool > 0
                                  ? Number(((nextCount / readyPool) * 100).toFixed(1))
                                  : quotaPercent;
                              upsertQuota(m.id, {
                                quotaCount: nextCount,
                                quotaPercent: Math.min(100, syncPct),
                              });
                            }}
                            className="w-20 rounded-lg border border-[#E2ECEF] px-2 py-1 text-center font-bold disabled:bg-[#F4FAFB] disabled:opacity-70"
                          />
                        </td>
                        <td className="px-3.5 py-2.5">
                          {allocationMode === "PERCENTAGE" ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step="0.5"
                                value={quotaPercent}
                                disabled={!enabled}
                                onChange={(e) => {
                                  const nextPct = Math.max(
                                    0,
                                    Math.min(100, Number(e.target.value) || 0)
                                  );
                                  const approxCount =
                                    readyPool > 0
                                      ? Math.round((readyPool * nextPct) / 100)
                                      : quotaCount;
                                  upsertQuota(m.id, {
                                    quotaPercent: nextPct,
                                    quotaCount: approxCount,
                                  });
                                }}
                                className="w-20 rounded-lg border border-[#E2ECEF] px-2 py-1 text-center font-bold text-[#0B5D6B] disabled:opacity-40"
                              />
                              <span className="font-bold text-[#64748B]">%</span>
                            </div>
                          ) : (
                            <span className="inline-flex rounded-full bg-[#E6F7FA] px-2.5 py-0.5 font-extrabold text-[#0B5D6B]">
                              {sharePctFromCount}%
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold text-[#475569]">
                          {m.onLeaveToday ? (
                            <span className="text-[#0B5D6B]">0 (On Leave)</span>
                          ) : (
                            <span>
                              ~<strong>{estQueueLeads}</strong> ({effectivePct}%)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Holidays Calendar */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarOff className="h-4 w-4 text-[#0B5D6B]" />
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  2. Company Holidays Calendar
                </h2>
              </div>
              <label className="flex items-center gap-1.5 font-semibold text-[#475569]">
                <input
                  type="checkbox"
                  checked={skipSundays}
                  onChange={(e) => setSkipSundays(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#0B5D6B]"
                />
                Automatically pause auto-assign on Sundays
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="date"
                value={newHolidayDate}
                onChange={(e) => setNewHolidayDate(e.target.value)}
                className="rounded-lg border border-[#E2ECEF] px-3 py-1.5"
              />
              <input
                value={newHolidayLabel}
                onChange={(e) => setNewHolidayLabel(e.target.value)}
                placeholder="Holiday name (e.g. Republic Day, Diwali)"
                className="min-w-[220px] flex-1 rounded-lg border border-[#E2ECEF] px-3 py-1.5"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newHolidayDate) return;
                  setHolidayDates((prev) => [
                    ...prev.filter((h) => h.date !== newHolidayDate),
                    { date: newHolidayDate, label: newHolidayLabel || "Holiday" },
                  ]);
                  setNewHolidayDate("");
                  setNewHolidayLabel("");
                }}
                className="rounded-lg bg-[#0B5D6B] px-4 py-1.5 font-bold text-white hover:bg-[#084853]"
              >
                + Add Holiday
              </button>
            </div>
            {holidayDates.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {holidayDates.map((h) => (
                  <span
                    key={h.date}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#084853]"
                  >
                    {h.date} ({h.label})
                    <button
                      type="button"
                      onClick={() =>
                        setHolidayDates((prev) => prev.filter((x) => x.date !== h.date))
                      }
                      className="text-[#0B5D6B] hover:text-[#084853]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSaveRules(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-5 py-2.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Save Rules Only
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSaveRules(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-6 py-2.5 font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5" /> Save &amp; Auto-Assign ({readyPool} Ready)
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
