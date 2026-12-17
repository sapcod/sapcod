"use client";

import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Search, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

function computeIstDatePreset(days: number): { start: string; today: string } {
  const now = new Date();
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const startDt = new Date(now);
  startDt.setDate(startDt.getDate() - days);
  const start = startDt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return { start, today };
}

export interface FreshTrackerData {
  todayIso: string;
  fromDate: string;
  toDate: string;
  totalUnassignedFreshNow: number;
  todayArrivedCount: number;
  todayAssignedCount: number;
  todayUnassignedArrivedCount: number;
  rangeArrivedCount: number;
  rangeUnassignedCount: number;
  rangeAssignedCount: number;
  dateWiseSummary: Array<{
    date: string;
    arrivedCount: number;
    unassignedCount: number;
    assignedCount: number;
    byStaff: Array<{
      staffId: string;
      fullName: string;
      hierarchyRole: string;
      assignedCount: number;
      sharePct: number;
    }>;
  }>;
  staffVerificationSummary: Array<{
    staffId: string;
    fullName: string;
    hierarchyRole: string;
    assignedCount: number;
    actualSharePct: number;
    configuredCount: number;
    configuredPercent: number;
    targetSharePct: number;
  }>;
  assignmentHistory: Array<{
    id: string;
    leadId: string;
    leadCode: string;
    leadName: string;
    leadMobile: string;
    leadStatus: string;
    createdAt: string;
    actorName: string;
    method: string;
    assigneeId: string | null;
    assigneeName: string;
    assigneeRole: string;
    previousAssigneeName: string;
    ruleDetail: string;
    summary: string;
  }>;
}

interface Props {
  tracker: FreshTrackerData | null;
  staffList: Array<{ id: string; fullName: string; staffLevel: number }>;
  trackerFrom: string;
  trackerTo: string;
  trackerStaff: string;
  trackerMethod: string;
  onChangeFrom: (v: string) => void;
  onChangeTo: (v: string) => void;
  onChangeStaff: (v: string) => void;
  onChangeMethod: (v: string) => void;
}

const METHOD_LABELS: Record<string, string> = {
  ADMIN_QUOTA_RULE: "Admin Quota Rule",
  MANUAL: "Manual Assign",
  ROUND_ROBIN: "Round Robin",
  SMART_RULE: "Smart Rule",
  BULK_AUTO: "Bulk Auto",
  ESCALATION: "Hot Escalation",
  LEVEL_AUTO: "Level Auto",
};

export function CrmFreshTrackerTab({
  tracker,
  staffList,
  trackerFrom,
  trackerTo,
  trackerStaff,
  trackerMethod,
  onChangeFrom,
  onChangeTo,
  onChangeStaff,
  onChangeMethod,
}: Props) {
  const [historySearch, setHistorySearch] = useState("");

  const filteredHistory = useMemo(() => {
    const list = tracker?.assignmentHistory || [];
    const q = historySearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (row) =>
        row.leadName.toLowerCase().includes(q) ||
        row.leadCode.toLowerCase().includes(q) ||
        row.leadMobile.includes(q) ||
        row.assigneeName.toLowerCase().includes(q) ||
        row.actorName.toLowerCase().includes(q)
    );
  }, [tracker, historySearch]);

  const setPreset = (days: number) => {
    const { start, today } = computeIstDatePreset(days);
    onChangeFrom(start);
    onChangeTo(today);
  };

  const exportParams = new URLSearchParams({
    section: "assign_history",
    ...(trackerFrom ? { from: trackerFrom } : {}),
    ...(trackerTo ? { to: trackerTo } : {}),
    ...(trackerStaff && trackerStaff !== "ALL" ? { staffId: trackerStaff } : {}),
    ...(trackerMethod && trackerMethod !== "ALL" ? { method: trackerMethod } : {}),
  });

  return (
    <div className="space-y-5">
      {/* Simple Filter & Download Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-xs shadow-xs">
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="flex gap-1">
            {[
              { label: "Today", days: 0 },
              { label: "7 Days", days: 6 },
              { label: "30 Days", days: 29 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setPreset(p.days)}
                className="rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 font-bold text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#64748B] uppercase">From</label>
            <input
              type="date"
              value={trackerFrom || tracker?.fromDate || ""}
              onChange={(e) => onChangeFrom(e.target.value)}
              className="mt-0.5 rounded-lg border border-[#E2ECEF] px-2.5 py-1.5 font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#64748B] uppercase">To</label>
            <input
              type="date"
              value={trackerTo || tracker?.toDate || ""}
              onChange={(e) => onChangeTo(e.target.value)}
              className="mt-0.5 rounded-lg border border-[#E2ECEF] px-2.5 py-1.5 font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#64748B] uppercase">Staff</label>
            <select
              value={trackerStaff}
              onChange={(e) => onChangeStaff(e.target.value)}
              className="mt-0.5 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold"
            >
              <option value="ALL">All Staff</option>
              {staffList.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#64748B] uppercase">Method</label>
            <select
              value={trackerMethod}
              onChange={(e) => onChangeMethod(e.target.value)}
              className="mt-0.5 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold"
            >
              <option value="ALL">All Methods</option>
              <option value="ADMIN_QUOTA_RULE">Admin Quota Rule</option>
              <option value="MANUAL">Manual Assign</option>
              <option value="ROUND_ROBIN">Round Robin</option>
              <option value="SMART_RULE">Smart Rule</option>
              <option value="BULK_AUTO">Bulk Auto</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/admin/crm/export?${exportParams.toString()}&format=xlsx`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 font-bold text-white shadow-xs hover:opacity-95"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Download Excel
          </a>
          <a
            href={`/api/admin/crm/export?${exportParams.toString()}&format=csv`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
          >
            <Download className="h-3.5 w-3.5" /> Download CSV
          </a>
        </div>
      </div>

      {/* Simple 2-Column Overview: Staff Summary & Date-wise Arrivals */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Staff Summary Card */}
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
            <ShieldCheck className="h-4 w-4 text-[#0B5D6B]" />
            Who Got How Many Leads ({tracker?.rangeAssignedCount ?? 0} Assigned)
          </h2>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Actual leads received vs configured share across the selected dates.
          </p>
          <div className="mt-3 space-y-2">
            {!tracker || tracker.staffVerificationSummary.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No lead assignments in this date range.
              </p>
            ) : (
              tracker.staffVerificationSummary.map((s) => (
                <div
                  key={s.staffId}
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">{s.fullName}</p>
                    <p className="text-[11px] text-[#64748B]">
                      Rule: {s.configuredCount} leads / {s.targetSharePct}% target
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-[#0B5D6B]">
                      {s.assignedCount} leads
                    </p>
                    <p className="text-[11px] font-semibold text-[#475569]">
                      {s.actualSharePct}% share
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Date-wise Summary Card */}
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-sm font-extrabold text-[#0F172A]">
            Date-wise Fresh Lead Summary
          </h2>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Daily fresh arrivals, pending unassigned count, and per-staff split.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Arrived</th>
                  <th className="px-3 py-2">Pending</th>
                  <th className="px-3 py-2">Assigned</th>
                  <th className="px-3 py-2">Staff Breakdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {!tracker || tracker.dateWiseSummary.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-[#64748B]">
                      No fresh leads recorded in this date range.
                    </td>
                  </tr>
                ) : (
                  tracker.dateWiseSummary.map((row) => (
                    <tr key={row.date} className="hover:bg-[#F4FAFB]">
                      <td className="px-3 py-2.5 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#0F172A]">{row.arrivedCount}</td>
                      <td className="px-3 py-2.5 font-bold text-[#0B5D6B]">
                        {row.unassignedCount}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#0B5D6B]">{row.assignedCount}</td>
                      <td className="px-3 py-2.5">
                        {row.byStaff.length === 0 ? (
                          <span className="text-[#64748B]">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {row.byStaff.map((st) => (
                              <span
                                key={st.staffId}
                                className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[11px] font-semibold text-[#0B5D6B] ring-1 ring-[#E2ECEF]"
                              >
                                {st.fullName}: {st.assignedCount} ({st.sharePct}%)
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Ultra-Simple Assignment History Ledger */}
      <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              Simple Assignment History ({filteredHistory.length})
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Clear chronological record showing which lead went to whom, when, and by which rule.
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-3 h-3.5 w-3.5 text-[#64748B]" />
            <input
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search lead name, mobile, staff..."
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
              <tr>
                <th className="px-3 py-2">Date &amp; Time</th>
                <th className="px-3 py-2">Lead Name &amp; Mobile</th>
                <th className="px-3 py-2">Assigned To</th>
                <th className="px-3 py-2">Previously With</th>
                <th className="px-3 py-2">Rule / Method</th>
                <th className="px-3 py-2">Assigned By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-[#64748B]">
                    No assignment history found for the selected filters.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-[#F4FAFB]">
                    <td className="px-3 py-2.5 text-[11px] whitespace-nowrap text-[#475569]">
                      {new Date(h.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#0F172A]">
                        {h.leadName}{" "}
                        <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                          {h.leadCode}
                        </span>
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#64748B]">
                        <span>{h.leadMobile}</span>
                        <StatusBadge status={h.leadStatus} />
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#0B5D6B]">{h.assigneeName}</p>
                      <p className="text-[10px] text-[#64748B]">
                        {h.assigneeRole.replace(/_/g, " ")}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-[#64748B]">
                      {h.previousAssigneeName}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                        {METHOD_LABELS[h.method] || h.method}
                      </span>
                      {h.ruleDetail !== h.method && (
                        <p className="mt-0.5 text-[11px] text-[#64748B]">{h.ruleDetail}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[#475569]">{h.actorName}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
