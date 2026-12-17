"use client";

import React, { useMemo, useState } from "react";
import {
  PAID_DURATION_OPTIONS,
  computeEndDateFromDuration,
  getTodayIsoDate,
} from "@/lib/subscription-utils";
import {
  AlertTriangle,
  Bell,
  CalendarOff,
  CheckCircle2,
  Clock,
  CreditCard,
  FileSpreadsheet,
  PhoneCall,
  Play,
  Plus,
  Send,
  Upload,
  X,
} from "lucide-react";

export interface CrmTabCounts {
  trialRunning: number;
  trialExpired: number;
  followUp: number;
  notInterested: number;
  fresh: number;
  all: number;
}

export interface CrmTrialReportView {
  id: string;
  dayNumber: number;
  reportDate: string;
  remainingDays: number;
  summaryText: string;
  emailStatus: string;
  sentAt: string;
}

export interface CrmTrialView {
  id: string;
  segment: string;
  capitalAmount?: string | null;
  startDate: string;
  endDate: string;
  workingDaysTotal: number;
  workingDaysSent: number;
  status: string;
  activatedBy?: { fullName: string } | null;
  dailyReports?: CrmTrialReportView[];
}

export interface SharedLeadLite {
  id: string;
  leadCode: string;
  fullName: string;
  mobile: string;
  email: string | null;
  status: string;
  callStatus?: string;
  capitalAmount?: string | null;
  segmentInterest?: string | null;
  value1?: string | null;
  value2?: string | null;
  value3?: string | null;
  value4?: string | null;
  value5?: string | null;
  sourcePage?: string | null;
  trials?: CrmTrialView[];
}

export interface StaffAlertItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

export interface StaffLeaveRow {
  id: string;
  staffId: string;
  fromDate: string;
  toDate: string;
  reason?: string | null;
  status: string;
  staff: {
    id: string;
    fullName: string;
    hierarchyRole?: string | null;
  };
  approvedBy?: { fullName: string } | null;
}

const SEGMENT_PRESETS = [
  "Nifty Options",
  "Bank Nifty Options",
  "Stock Options",
  "Futures & F&O",
  "Equity Cash",
  "MCX Commodity",
  "Multi-Segment Bundle",
];

/** Mobile-friendly swipeable Client & Lead Listing Tabs matching Spec Section 5.2 */
export function ClientListingTabsBar({
  activeTab,
  counts,
  onSelect,
}: {
  activeTab: string;
  counts?: CrmTabCounts | null;
  onSelect: (tabKey: string) => void;
}) {
  const tabs: Array<{ key: string; label: string; count?: number; tone: string }> = [
    { key: "TRIAL_RUNNING", label: "Trial Running", count: counts?.trialRunning ?? 0, tone: "emerald" },
    { key: "TRIAL_EXPIRED", label: "Trial Expired", count: counts?.trialExpired ?? 0, tone: "amber" },
    { key: "FOLLOW_UP", label: "Follow UP", count: counts?.followUp ?? 0, tone: "blue" },
    { key: "NOT_INTERESTED", label: "Not Interested", count: counts?.notInterested ?? 0, tone: "rose" },
    { key: "FRESH", label: "Fresh / New", count: counts?.fresh ?? 0, tone: "violet" },
    { key: "ALL", label: "All", count: counts?.all ?? 0, tone: "slate" },
  ];

  return (
    <div className="mt-4 flex gap-2 overflow-x-auto pb-1.5 [-webkit-overflow-scrolling:touch]">
      {tabs.map((t) => {
        const selected = activeTab === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onSelect(t.key)}
            className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              selected
                ? "border-[#0B5D6B] bg-[#0B5D6B] text-white shadow-xs"
                : "border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                selected ? "bg-white/20 text-white" : "bg-[#F4FAFB] text-[#475569]"
              }`}
            >
              {t.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Shows unread Duplicate Trial / Leave alerts ("This number is being given trial by TL2") */
export function StaffAlertsBanner({
  alerts,
  onMarkRead,
}: {
  alerts: StaffAlertItem[];
  onMarkRead: (alertId?: string) => void;
}) {
  if (!alerts || alerts.length === 0) return null;
  return (
    <div className="mt-4 space-y-2">
      {alerts.slice(0, 4).map((a) => (
        <div
          key={a.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#45C4D6] bg-[#E6F7FA] px-4 py-3 text-xs text-[#084853] shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
            <div>
              <p className="font-extrabold">{a.title}</p>
              <p className="mt-0.5 font-medium">{a.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onMarkRead(a.id)}
            className="rounded-lg border border-[#45C4D6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#084853] hover:bg-[#E6F7FA]"
          >
            Acknowledge
          </button>
        </div>
      ))}
    </div>
  );
}

/** Modal to mark Call Status (Interested requiring Segment + Capital, Follow Up options, Not Interested) */
export function CallStatusModal({
  lead,
  endpoint,
  onClose,
  onSaved,
}: {
  lead: SharedLeadLite;
  endpoint: "/api/admin/crm" | "/api/staff/workspace";
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [callStatus, setCallStatus] = useState(lead.callStatus || "INTERESTED");
  const [segment, setSegment] = useState(lead.segmentInterest || "Nifty Options");
  const [capitalAmount, setCapitalAmount] = useState(lead.capitalAmount || "");
  const [nextFollowUpAt, setNextFollowUpAt] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (callStatus === "INTERESTED" && (!segment.trim() || !capitalAmount.trim())) {
      setErr("Segment and Capital are required when Call Status is Interested.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const payload =
        endpoint === "/api/staff/workspace"
          ? {
              action: "update_call_status",
              leadId: lead.id,
              callStatus,
              segmentInterest: segment,
              capitalAmount,
              nextFollowUpAt: nextFollowUpAt || null,
              notes: notes || null,
            }
          : {
              action: "update_call_status",
              id: lead.id,
              callStatus,
              segmentInterest: segment,
              capitalAmount,
              nextFollowUpAt: nextFollowUpAt || null,
              notes: notes || null,
            };
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to update call status.");
      } else {
        onSaved(`Call status saved [${callStatus}] for ${lead.fullName}.`);
      }
    } catch {
      setErr("Network error while updating call status.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <PhoneCall className="h-4 w-4 text-[#0B5D6B]" /> Mark Call Outcome
            </h3>
            <p className="text-xs text-[#64748B]">
              {lead.fullName} · {lead.mobile} ({lead.leadCode})
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-[#F4FAFB]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3.5">
          {err && (
            <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-2.5 text-xs font-semibold text-[#E11D48]">
              {err}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[#475569]">Call Outcome *</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                { key: "INTERESTED", label: "Interested" },
                { key: "CALL_BACK", label: "Call Back (Follow Up)" },
                { key: "UNANSWERED", label: "Unanswered" },
                { key: "SWITCH_OFF", label: "Switch Off" },
                { key: "NOT_INTERESTED", label: "Not Interested" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setCallStatus(opt.key)}
                  className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    callStatus === opt.key
                      ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#0B5D6B]"
                      : "border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {callStatus === "INTERESTED" && (
            <div className="grid gap-3 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#475569]">Segment *</label>
                <select
                  value={SEGMENT_PRESETS.includes(segment) ? segment : "CUSTOM"}
                  onChange={(e) => setSegment(e.target.value === "CUSTOM" ? "" : e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2.5 text-xs font-semibold"
                >
                  {SEGMENT_PRESETS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value="CUSTOM">Custom Segment...</option>
                </select>
                {!SEGMENT_PRESETS.includes(segment) && (
                  <input
                    type="text"
                    placeholder="Enter custom segment"
                    value={segment}
                    onChange={(e) => setSegment(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  />
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Trading Capital *</label>
                <input
                  type="text"
                  placeholder="e.g. ₹2,50,000"
                  value={capitalAmount}
                  onChange={(e) => setCapitalAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2.5 text-xs font-semibold"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[#475569]">Next Follow-Up (optional)</label>
            <input
              type="datetime-local"
              value={nextFollowUpAt}
              onChange={(e) => setNextFollowUpAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#475569]">Call Remark / Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Client discussion summary..."
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-bold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save Call Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** 5-Working-Day Trial Modal with Duplicate Warning Confirmation & Daily Report Trigger */
export function TrialActivationModal({
  lead,
  onClose,
  onDone,
}: {
  lead: SharedLeadLite;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [segment, setSegment] = useState(lead.segmentInterest || "Nifty Options");
  const [capitalAmount, setCapitalAmount] = useState(lead.capitalAmount || "");
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [dupWarning, setDupWarning] = useState<{
    warningMessage: string;
    existingLeads: Array<{
      leadCode: string;
      fullName: string;
      assignedToName: string | null;
      callStatus: string;
      trialCount: number;
    }>;
  } | null>(null);

  const latestTrial = lead.trials?.[0] || null;

  const activate = async (confirmDuplicate = false) => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/trials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "activate",
          leadId: lead.id,
          segment,
          capitalAmount,
          startDate,
          confirmDuplicate,
        }),
      });
      const json = await res.json();
      if (res.status === 409 && json.requiresDuplicateConfirm) {
        setDupWarning(json.duplicateInfo);
        return;
      }
      if (!res.ok) {
        setErr(json.error || "Could not activate trial.");
        return;
      }
      onDone(`5-Working-Day Trial activated in ${segment} for ${lead.fullName} (Activation email queued).`);
    } catch {
      setErr("Network error activating trial.");
    } finally {
      setBusy(false);
    }
  };

  const sendDayReport = async (trialId: string, dayNum: number) => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/trials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_day_report",
          trialId,
          dayNumber: dayNum,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to send trial day report.");
        return;
      }
      onDone(`Day ${dayNum} trial work report email dispatched for ${lead.fullName}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <Play className="h-4 w-4 text-[#0B5D6B]" /> 5-Working-Day Trial Desk
            </h3>
            <p className="text-xs text-[#64748B]">
              {lead.fullName} · {lead.mobile} ({lead.email || "No email"})
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-[#F4FAFB]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {err && (
            <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-2.5 text-xs font-semibold text-[#E11D48]">
              {err}
            </div>
          )}

          {dupWarning && (
            <div className="rounded-2xl border-2 border-[#E11D48] bg-[#FFF1F2] p-4 text-xs text-[#E11D48]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
                <div>
                  <p className="font-extrabold">{dupWarning.warningMessage}</p>
                  <div className="mt-2 space-y-1 text-[11px]">
                    {dupWarning.existingLeads.map((h) => (
                      <div key={h.leadCode} className="rounded-lg bg-white/80 px-2.5 py-1.5">
                        <strong>{h.leadCode}</strong> · Owner: {h.assignedToName || "Unassigned"} · Call:{" "}
                        {h.callStatus} · Prior Trials: {h.trialCount}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void activate(true)}
                      className="rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                    >
                      Yes, Activate Anyway (Notify Previous Owner)
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-xl border border-[#45C4D6] bg-white px-3.5 py-2 text-xs font-bold text-[#084853]"
                    >
                      Leave It
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {latestTrial && (
            <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#084853]">
                  Latest Trial: {latestTrial.segment} ({latestTrial.status})
                </span>
                <span className="font-mono text-[11px] text-[#475569]">
                  {latestTrial.startDate.slice(0, 10)} → {latestTrial.endDate.slice(0, 10)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#475569]">
                Working Day Reports Sent: {latestTrial.workingDaysSent} / {latestTrial.workingDaysTotal}
              </p>
              {latestTrial.status === "RUNNING" && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {[1, 2, 3, 4, 5].map((dayNum) => {
                    const already = latestTrial.dailyReports?.some((r) => r.dayNumber === dayNum);
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        disabled={busy || already}
                        onClick={() => void sendDayReport(latestTrial.id, dayNum)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                          already
                            ? "border border-[#45C4D6] bg-white text-[#0B5D6B]"
                            : "bg-[#0B5D6B] text-white hover:bg-[#084853]"
                        }`}
                      >
                        {already ? `Day ${dayNum} Sent ✓` : `Send Day ${dayNum} Report`}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-bold text-[#475569]">Segment *</label>
              <select
                value={SEGMENT_PRESETS.includes(segment) ? segment : "Nifty Options"}
                onChange={(e) => setSegment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs font-semibold"
              >
                {SEGMENT_PRESETS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">Capital</label>
              <input
                type="text"
                value={capitalAmount}
                onChange={(e) => setCapitalAmount(e.target.value)}
                placeholder="e.g. ₹2,00,000"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">Trial Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-bold text-[#475569]"
            >
              Close
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void activate(false)}
              className="min-h-[42px] rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy ? "Activating..." : "Activate 5-Working-Day Trial"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Manual Paid Conversion Modal (works from ANY lead status, mandatory Section 7.2 form) */
export function ManualPaidConversionModal({
  lead,
  paymentSourceOptions,
  onClose,
  onConverted,
}: {
  lead: SharedLeadLite;
  paymentSourceOptions: { company: string[]; others: string[] };
  onClose: () => void;
  onConverted: (msg: string) => void;
}) {
  const today = getTodayIsoDate();
  const [paymentDate, setPaymentDate] = useState(today);
  const [amountPaid, setAmountPaid] = useState("11800");
  const [sourceCategory, setSourceCategory] = useState<"COMPANY" | "OTHERS">("COMPANY");
  const [sourceName, setSourceName] = useState(paymentSourceOptions.company[0] || "Axis");
  const [customSourceName, setCustomSourceName] = useState("");
  const [addCustomMode, setAddCustomMode] = useState(false);
  const [segment, setSegment] = useState(lead.segmentInterest || "Nifty Options");
  const [durationLabel, setDurationLabel] = useState<string>("1 Month");
  const [startDate, setStartDate] = useState(today);
  const [customEndDate, setCustomEndDate] = useState("");
  const [txRef, setTxRef] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const computedEndDate = useMemo(
    () => customEndDate || computeEndDateFromDuration(startDate, durationLabel) || startDate,
    [customEndDate, startDate, durationLabel]
  );

  const amtNum = Number(amountPaid || 0);
  const baseAmt = amtNum > 0 ? Number((amtNum / 1.18).toFixed(2)) : 0;
  const gstAmt = amtNum > 0 ? Number((amtNum - baseAmt).toFixed(2)) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSource = addCustomMode ? customSourceName.trim() : sourceName;
    if (!paymentDate || amtNum <= 0 || !finalSource || !segment || !durationLabel || !startDate) {
      setErr("All mandatory Paid Details fields are required.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mark_paid_manual",
          id: lead.id,
          paymentDate,
          amountPaid: amtNum,
          paymentSourceCategory: sourceCategory,
          paymentSourceName: finalSource,
          customSourceAdd: addCustomMode,
          segment,
          durationLabel,
          startDate,
          endDate: computedEndDate,
          transactionReference: txRef || undefined,
          notes: notes || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to mark Paid.");
        return;
      }
      onConverted(
        `Paid conversion saved for ${lead.fullName} (Reg: ${json.registrationId}). KYC & Agreement link emailed + Tax Invoice scheduled.`
      );
    } catch {
      setErr("Network error during Paid conversion.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/25 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <CreditCard className="h-4 w-4 text-[#0B5D6B]" /> Mark Paid Conversion (Manual)
            </h3>
            <p className="text-xs text-[#64748B]">
              {lead.fullName} ({lead.mobile}) · Works from any status &amp; sends KYC + Agreement link automatically
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-[#F4FAFB]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3.5">
          {err && (
            <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-2.5 text-xs font-semibold text-[#E11D48]">
              {err}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#475569]">Payment Date *</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">Amount (GST Inclusive ₹) *</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs font-bold"
              />
              <p className="mt-0.5 text-[10px] text-[#64748B]">
                Base: ₹{baseAmt.toLocaleString("en-IN")} + 18% GST: ₹{gstAmt.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#475569]">Payment Source *</label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSourceCategory("COMPANY");
                    setAddCustomMode(false);
                    setSourceName(paymentSourceOptions.company[0] || "Axis");
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    sourceCategory === "COMPANY" ? "bg-[#0B5D6B] text-white" : "bg-white text-[#475569]"
                  }`}
                >
                  Company
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceCategory("OTHERS");
                    setAddCustomMode(false);
                    setSourceName(paymentSourceOptions.others[0] || "Kisan");
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    sourceCategory === "OTHERS" ? "bg-[#0B5D6B] text-white" : "bg-white text-[#475569]"
                  }`}
                >
                  Others
                </button>
                <button
                  type="button"
                  onClick={() => setAddCustomMode((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2 py-1 text-[11px] font-bold text-[#0B5D6B]"
                >
                  <Plus className="h-3 w-3" /> Add Custom
                </button>
              </div>
            </div>

            {!addCustomMode ? (
              <select
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2.5 text-xs font-semibold"
              >
                {(sourceCategory === "COMPANY"
                  ? paymentSourceOptions.company
                  : paymentSourceOptions.others
                ).map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                placeholder={`Enter new ${sourceCategory.toLowerCase()} source name (auto-saved)`}
                value={customSourceName}
                onChange={(e) => setCustomSourceName(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2.5 text-xs font-semibold"
              />
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#475569]">Segment *</label>
              <select
                value={SEGMENT_PRESETS.includes(segment) ? segment : "Nifty Options"}
                onChange={(e) => setSegment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs font-semibold"
              >
                {SEGMENT_PRESETS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">Duration *</label>
              <select
                value={durationLabel}
                onChange={(e) => {
                  setDurationLabel(e.target.value);
                  setCustomEndDate("");
                }}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs font-semibold"
              >
                {PAID_DURATION_OPTIONS.map((dur) => (
                  <option key={dur} value={dur}>
                    {dur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-bold text-[#475569]">Start Date *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCustomEndDate("");
                }}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">End Date *</label>
              <input
                type="date"
                required
                value={computedEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">UTR / Ref (Optional)</label>
              <input
                type="text"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder="Transaction ID"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#475569]">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal remark"
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-bold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy ? "Processing..." : "Save Paid & Send KYC Link"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Staff Leave Management Panel for TL/TM requests & Manager/RA approval */
export function LeavesChuttiPanel({
  leaves,
  canApprove,
  staffOptions,
  onRefresh,
}: {
  leaves: StaffLeaveRow[];
  canApprove: boolean;
  staffOptions: Array<{ id: string; fullName: string; hierarchyRole?: string | null }>;
  onRefresh: () => void;
}) {
  const today = getTodayIsoDate();
  const [targetStaffId, setTargetStaffId] = useState("");
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const applyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(canApprove && targetStaffId ? { staffId: targetStaffId } : {}),
          fromDate,
          toDate,
          reason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Could not submit leave request.");
      } else {
        setReason("");
        setFeedback("Leave request saved successfully.");
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const updateLeaveStatus = async (id: string, status: "APPROVED" | "REJECTED" | "CANCELLED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/leaves", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-12">
      <form
        onSubmit={applyLeave}
        className="space-y-3 rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs lg:col-span-5"
      >
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
          <CalendarOff className="h-4 w-4 text-[#0B5D6B]" />
          Apply for Leave
        </h3>
        <p className="text-[11px] text-[#64748B]">
          Rule: Only when a <strong>Team Leader</strong> is on approved leave will fresh lead assignment be paused for that entire team. When an individual Team Member is on leave, leads continue flowing to the Team Leader and remaining team members.
        </p>

        {feedback && (
          <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-2.5 text-xs font-semibold text-[#084853]">
            {feedback}
          </div>
        )}

        {canApprove && staffOptions.length > 0 && (
          <div>
            <label className="text-xs font-bold text-[#475569]">
              Staff Member (Manager/RA Manual Leave)
            </label>
            <select
              value={targetStaffId}
              onChange={(e) => setTargetStaffId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
            >
              <option value="">Myself</option>
              {staffOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.hierarchyRole || "STAFF"})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-[#475569]">From Date *</label>
            <input
              type="date"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#475569]">To Date *</label>
            <input
              type="date"
              required
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#475569]">Reason</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Personal / Medical / Out of station"
            className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {canApprove ? "Save & Approve Leave" : "Submit Leave Request"}
        </button>
      </form>

      <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs lg:col-span-7">
        <h3 className="text-sm font-extrabold text-[#0F172A]">
          Leave Register ({leaves.length})
        </h3>
        <div className="mt-3 max-h-[380px] space-y-2.5 overflow-y-auto">
          {leaves.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#64748B]">No leave records yet.</p>
          ) : (
            leaves.map((lv) => (
              <div
                key={lv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0F172A]">
                    {lv.staff.fullName}{" "}
                    <span className="rounded bg-[#E2ECEF] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                      {lv.staff.hierarchyRole || "STAFF"}
                    </span>
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#475569]">
                    {lv.fromDate.slice(0, 10)} to {lv.toDate.slice(0, 10)}
                    {lv.reason ? ` · ${lv.reason}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      lv.status === "APPROVED"
                        ? "bg-[#E6F7FA] text-[#084853]"
                        : lv.status === "REJECTED"
                          ? "bg-[#FFF1F2] text-[#E11D48]"
                          : lv.status === "CANCELLED"
                            ? "bg-[#E2ECEF] text-[#475569]"
                            : "bg-[#FFF1F2] text-[#E11D48]"
                    }`}
                  >
                    {lv.status}
                  </span>
                  {canApprove && lv.status === "PENDING" && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void updateLeaveStatus(lv.id, "APPROVED")}
                        className="rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void updateLeaveStatus(lv.id, "REJECTED")}
                        className="rounded-lg bg-[#E11D48] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {lv.status === "APPROVED" && canApprove && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void updateLeaveStatus(lv.id, "CANCELLED")}
                      className="rounded-lg border border-[#E2ECEF] bg-white px-2 py-1 text-[10px] font-bold text-[#475569]"
                    >
                      End Leave
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/** Bulk Old Interested / CRM Lead Import Modal (Excel/CSV) */
export function CrmBulkImportModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (msg: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErr("Choose an Excel (.xlsx) or CSV file first.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/crm/import", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Import failed.");
      } else {
        onImported(`Imported ${json.imported} leads (${json.skipped} skipped).`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <FileSpreadsheet className="h-4 w-4 text-[#0B5D6B]" /> Old Data Bulk Import (Excel / CSV)
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-[#F4FAFB]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={upload} className="mt-4 space-y-3.5">
          {err && (
            <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-2.5 text-xs font-semibold text-[#E11D48]">
              {err}
            </div>
          )}
          <a
            href="/api/admin/crm/import?template=1"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D6B] hover:underline"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Download Sample CRM Import Excel Template
          </a>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
          />
          <p className="text-[11px] text-[#64748B]">
            Supports Full Name, Mobile, Email, Call Status (`INTERESTED`, `CALL_BACK`, etc.), Segment, Capital &amp; Value1–Value5.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-bold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white"
            >
              <Upload className="h-3.5 w-3.5" /> {busy ? "Importing..." : "Import Leads"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Small badge formatting UTM value1..value5 cleanly inside Lead cards */
export function UtmValuesBadges({ lead }: { lead: SharedLeadLite }) {
  const pairs = [
    ["v1", lead.value1],
    ["v2", lead.value2],
    ["v3", lead.value3],
    ["v4", lead.value4],
    ["v5", lead.value5],
  ].filter((p): p is [string, string] => Boolean(p[1]));
  if (pairs.length === 0 && !lead.sourcePage) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
      {lead.sourcePage && (
        <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 font-mono text-[#475569]">
          {lead.sourcePage.replace(/^https?:\/\/[^/]+/, "").slice(0, 28)}
        </span>
      )}
      {pairs.map(([k, v]) => (
        <span key={k} className="rounded bg-[#E6F7FA] px-1.5 py-0.5 font-mono text-[#084853]">
          {k}:{v.slice(0, 18)}
        </span>
      ))}
    </div>
  );
}

export function CallStatusPill({ status }: { status?: string | null }) {
  const s = (status || "FRESH").toUpperCase();
  const map: Record<string, string> = {
    FRESH: "bg-[#E6F7FA] text-[#084853]",
    INTERESTED: "bg-[#E6F7FA] text-[#084853]",
    NOT_INTERESTED: "bg-[#FFF1F2] text-[#E11D48]",
    UNANSWERED: "bg-[#FFF1F2] text-[#E11D48]",
    SWITCH_OFF: "bg-[#FFF1F2] text-[#E11D48]",
    CALL_BACK: "bg-[#E6F7FA] text-[#084853]",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${map[s] || "bg-[#F4FAFB] text-[#475569]"}`}>
      <Clock className="h-2.5 w-2.5" /> {s.replace(/_/g, " ")}
    </span>
  );
}
