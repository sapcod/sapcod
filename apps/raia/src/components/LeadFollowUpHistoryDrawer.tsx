"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ServiceLogo } from "@/components/ServiceLogos";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Layers,
  Mail,
  MessageCircle,
  PhoneCall,
  Plus,
  Send,
  Sparkles,
  UserCheck,
  Video,
  X,
} from "lucide-react";

export interface FollowUpActivityItem {
  id: string;
  activityType: string;
  summary: string;
  details?: string | null;
  createdAt: string;
  actorAdmin?: {
    id?: string;
    fullName: string;
    staffLevel: number;
    department?: string;
  } | null;
}

export interface LeadHistoryBreakdown {
  totalCount: number;
  callCount: number;
  whatsappCount: number;
  emailCount: number;
  meetingCount: number;
  stageChangeCount: number;
  noteCount: number;
  firstActivityAt: string | null;
  latestActivityAt: string | null;
}

export interface LeadHistoryDetail {
  id: string;
  leadCode: string;
  fullName: string;
  mobile: string;
  email: string | null;
  source: string;
  status: string;
  priority: string;
  leadTemperature: string;
  leadScore: number;
  segmentInterest: string | null;
  interestedPackageName: string | null;
  preferredDuration?: string | null;
  expectedValue: number;
  expectedCloseDate: string | null;
  nextFollowUpAt: string | null;
  assignedLevel: number;
  assignedToAdmin?: {
    id: string;
    fullName: string;
    staffLevel: number;
    department?: string;
  } | null;
  notes?: string | null;
  createdAt: string;
}

interface LeadFollowUpHistoryDrawerProps {
  leadId: string | null;
  /** Optional optimistic preview data before full history finishes fetching */
  initialLead?: Partial<LeadHistoryDetail> | null;
  viewerRole: "admin" | "staff";
  onClose: () => void;
  onActivityLogged?: () => Promise<void> | void;
}

function getChannelVisual(type: string) {
  const up = (type || "").toUpperCase();
  if (up === "CALL") {
    return {
      label: "Phone Call",
      badgeCls: "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <PhoneCall className="h-3.5 w-3.5" />,
    };
  }
  if (up === "WHATSAPP") {
    return {
      label: "WhatsApp",
      badgeCls: "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <MessageCircle className="h-3.5 w-3.5" />,
    };
  }
  if (up === "EMAIL") {
    return {
      label: "Email",
      badgeCls: "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <Mail className="h-3.5 w-3.5" />,
    };
  }
  if (up === "MEET" || up === "MEETING") {
    return {
      label: "Google Meet / Demo",
      badgeCls: "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <Video className="h-3.5 w-3.5" />,
    };
  }
  if (up === "CONVERSION") {
    return {
      label: "Converted Paid",
      badgeCls: "bg-[#E6F7FA] text-[#084853] ring-[#45C4D6]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    };
  }
  if (up === "ASSIGNMENT") {
    return {
      label: "Staff Assigned",
      badgeCls: "bg-[#E6F7FA] text-[#084853] ring-[#E2ECEF]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <UserCheck className="h-3.5 w-3.5" />,
    };
  }
  if (up === "STAGE_CHANGE") {
    return {
      label: "Stage Update",
      badgeCls: "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]",
      nodeCls: "bg-[#0B5D6B] text-white ring-[#E2ECEF]",
      icon: <Layers className="h-3.5 w-3.5" />,
    };
  }
  return {
    label: "Follow-up Note",
    badgeCls: "bg-[#F4FAFB] text-[#475569] ring-[#E2ECEF]",
    nodeCls: "bg-slate-700 text-white ring-[#E2ECEF]",
    icon: <FileText className="h-3.5 w-3.5" />,
  };
}

export function LeadFollowUpHistoryDrawer({
  leadId,
  initialLead,
  viewerRole,
  onClose,
  onActivityLogged,
}: LeadFollowUpHistoryDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lead, setLead] = useState<LeadHistoryDetail | null>(
    (initialLead as LeadHistoryDetail) || null
  );
  const [activities, setActivities] = useState<FollowUpActivityItem[]>([]);
  const [breakdown, setBreakdown] = useState<LeadHistoryBreakdown | null>(null);
  const [channelFilter, setChannelFilter] = useState<
    "ALL" | "CALL" | "WHATSAPP" | "EMAIL_MEET" | "SYSTEM"
  >("ALL");

  // Quick inline follow-up logger
  const [showComposer, setShowComposer] = useState(false);
  const [actType, setActType] = useState("CALL");
  const [actOutcome, setActOutcome] = useState("INTERESTED");
  const [actNextFollowUp, setActNextFollowUp] = useState("");
  const [actSummary, setActSummary] = useState("");
  const [actDetails, setActDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/crm/leads/${encodeURIComponent(leadId)}/activities`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to fetch follow-up history.");
      } else {
        setLead(json.lead || null);
        setActivities(json.activities || []);
        setBreakdown(json.breakdown || null);
      }
    } catch {
      setError("Network error while loading follow-up history.");
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    if (!leadId) return;
    const t = setTimeout(() => {
      setChannelFilter("ALL");
      setShowComposer(false);
      setSaveNotice(null);
      if (initialLead) setLead(initialLead as LeadHistoryDetail);
      void fetchHistory();
    }, 0);
    return () => clearTimeout(t);
  }, [leadId, initialLead, fetchHistory]);

  const filteredActivities = useMemo(() => {
    return activities.filter((a) => {
      const t = a.activityType.toUpperCase();
      if (channelFilter === "CALL") return t === "CALL";
      if (channelFilter === "WHATSAPP") return t === "WHATSAPP";
      if (channelFilter === "EMAIL_MEET") return t === "EMAIL" || t === "MEET" || t === "MEETING";
      if (channelFilter === "SYSTEM") {
        return ["STAGE_CHANGE", "ASSIGNMENT", "CONVERSION", "NOTE"].includes(t);
      }
      return true;
    });
  }, [activities, channelFilter]);

  if (!leadId) return null;

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actSummary.trim() || saving) return;
    setSaving(true);
    setError(null);
    setSaveNotice(null);
    try {
      const endpoint = viewerRole === "staff" ? "/api/staff/workspace" : "/api/admin/crm";
      const payload =
        viewerRole === "staff"
          ? {
              action: "log_activity",
              leadId,
              activityType: actType,
              callOutcome: actOutcome,
              activitySummary: actSummary.trim(),
              activityDetails: actDetails.trim() || undefined,
              nextFollowUpAt: actNextFollowUp || undefined,
            }
          : {
              id: leadId,
              action: "log_activity",
              activityType: actType,
              callOutcome: actOutcome,
              activitySummary: actSummary.trim(),
              activityDetails: actDetails.trim() || undefined,
              nextFollowUpAt: actNextFollowUp || undefined,
            };

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to save follow-up log.");
      } else {
        setActSummary("");
        setActDetails("");
        setActNextFollowUp("");
        setShowComposer(false);
        setSaveNotice("Follow-up logged & timeline updated.");
        await fetchHistory();
        if (onActivityLogged) await onActivityLogged();
      }
    } catch {
      setError("Network error while saving follow-up log.");
    } finally {
      setSaving(false);
    }
  };

  const totalCount = breakdown?.totalCount ?? activities.length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-2xl flex-col bg-[#FFFFFF] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Institutional FinTech Light Header */}
        <div className="border-b border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-[#E6F7FA]/70 px-6 py-5 text-[#0F172A]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E2ECEF] bg-white px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                  <History className="h-3 w-3" /> Complete Follow-Up Dossier
                </span>
                {lead?.leadCode && (
                  <span className="rounded-md border border-[#E2ECEF] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#475569]">
                    {lead.leadCode}
                  </span>
                )}
                {lead?.leadTemperature && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      lead.leadTemperature === "HOT"
                        ? "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                        : lead.leadTemperature === "WARM"
                          ? "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                          : "border border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
                    }`}
                  >
                    {lead.leadTemperature} · Score {lead.leadScore ?? 0}/100
                  </span>
                )}
              </div>

              <h2 className="mt-2 truncate text-xl font-extrabold tracking-tight text-[#0F172A]">
                {lead?.fullName || "Loading Lead..."}
              </h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                <span>📱 {lead?.mobile || "—"}</span>
                {lead?.email && <span>✉️ {lead.email}</span>}
                <span>
                  📌 {lead?.segmentInterest || "General"}
                  {lead?.interestedPackageName ? ` (${lead.interestedPackageName})` : ""}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Follow-Up History"
              className="rounded-xl border border-[#E2ECEF] bg-white p-2 text-[#475569] transition hover:bg-[#E6F7FA] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Info & Action Bar inside Header */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-3.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 font-semibold text-[#0F172A]">
                Status: <strong>{lead?.status?.replace(/_/g, " ") || "—"}</strong>
              </span>
              <span className="rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1 font-semibold text-[#084853]">
                Est. ₹{Number(lead?.expectedValue || 0).toLocaleString("en-IN")}
              </span>
              <span className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 font-medium text-[#475569]">
                Owner:{" "}
                <strong className="text-[#0F172A]">
                  {lead?.assignedToAdmin
                    ? `${lead.assignedToAdmin.fullName} (L${lead.assignedToAdmin.staffLevel})`
                    : `Level ${lead?.assignedLevel ?? 1} Pool`}
                </strong>
              </span>
            </div>

            {lead?.mobile && (
              <div className="flex items-center gap-1.5">
                <a
                  href={`tel:+91${lead.mobile}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                >
                  <PhoneCall className="h-3 w-3" /> Call
                </a>
                <a
                  href={`https://wa.me/91${lead.mobile}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#084853]"
                >
                  <ServiceLogo service="whatsapp" size={13} /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setShowComposer((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#45C4D6] px-2.5 py-1 text-[11px] font-extrabold text-[#0F172A] hover:bg-[#45C4D6]"
                >
                  <Plus className="h-3 w-3" /> Log Follow-Up
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Body Scroll Container */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* 5-Card Follow-Up Summary Strip */}
          <div className="grid grid-cols-5 gap-2">
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3 shadow-xs">
              <p className="text-[10px] font-bold text-[#0B5D6B] uppercase">Total</p>
              <p className="tabular-nums mt-0.5 text-xl font-extrabold text-[#0F172A]">
                {totalCount}
              </p>
              <p className="text-[10px] text-[#64748B]">Follow-ups</p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3 shadow-xs">
              <p className="text-[10px] font-bold text-[#64748B] uppercase">Calls</p>
              <p className="tabular-nums mt-0.5 text-xl font-extrabold text-[#0B5D6B]">
                {breakdown?.callCount ?? 0}
              </p>
              <p className="text-[10px] text-[#64748B]">Logged calls</p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3 shadow-xs">
              <p className="text-[10px] font-bold text-[#64748B] uppercase">WhatsApp</p>
              <p className="tabular-nums mt-0.5 text-xl font-extrabold text-[#0B5D6B]">
                {breakdown?.whatsappCount ?? 0}
              </p>
              <p className="text-[10px] text-[#64748B]">Messages</p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3 shadow-xs">
              <p className="text-[10px] font-bold text-[#64748B] uppercase">Email/Meet</p>
              <p className="tabular-nums mt-0.5 text-xl font-extrabold text-[#0B5D6B]">
                {(breakdown?.emailCount ?? 0) + (breakdown?.meetingCount ?? 0)}
              </p>
              <p className="text-[10px] text-[#64748B]">Touchpoints</p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3 shadow-xs">
              <p className="text-[10px] font-bold text-[#64748B] uppercase">Stages</p>
              <p className="tabular-nums mt-0.5 text-xl font-extrabold text-[#0B5D6B]">
                {(breakdown?.stageChangeCount ?? 0) + (breakdown?.noteCount ?? 0)}
              </p>
              <p className="text-[10px] text-[#64748B]">Updates/Notes</p>
            </div>
          </div>

          {/* Schedule & Audit Metadata Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-white px-4 py-2.5 text-[11px] text-[#475569]">
            <span className="flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Next Scheduled:{" "}
              <strong className="text-[#0F172A]">
                {lead?.nextFollowUpAt
                  ? new Date(lead.nextFollowUpAt).toLocaleString("en-IN")
                  : "Not Scheduled"}
              </strong>
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#64748B]" />
              Last Touch:{" "}
              <strong className="text-[#0F172A]">
                {breakdown?.latestActivityAt
                  ? new Date(breakdown.latestActivityAt).toLocaleString("en-IN")
                  : "—"}
              </strong>
            </span>
          </div>

          {saveNotice && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-2 text-xs font-semibold text-[#084853]">
              <CheckCircle2 className="h-4 w-4 text-[#0B5D6B]" /> {saveNotice}
            </div>
          )}

          {error && (
            <div className="mt-3 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3.5 py-2 text-xs font-semibold text-[#E11D48]">
              {error}
            </div>
          )}

          {/* Collapsible Inline Follow-up Composer */}
          {showComposer && (
            <form
              onSubmit={handleSaveFollowUp}
              className="mt-4 rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B5D6B] uppercase">
                  <Sparkles className="h-3.5 w-3.5" /> Record Follow-Up #{totalCount + 1}
                </p>
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="text-[11px] font-semibold text-[#64748B] hover:text-[#475569]"
                >
                  Cancel
                </button>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-semibold"
                >
                  <option value="CALL">Phone Call</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="EMAIL">Email</option>
                  <option value="MEET">Google Meet / Demo</option>
                  <option value="NOTE">Internal Note</option>
                </select>
                <select
                  value={actOutcome}
                  onChange={(e) => setActOutcome(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-semibold"
                >
                  <option value="INTERESTED">Outcome: Interested</option>
                  <option value="CALLBACK">Outcome: Call Back</option>
                  <option value="PAYMENT_LINK_SENT">Payment Link Sent</option>
                  <option value="CONVERTED">Converted Paid</option>
                  <option value="NO_ANSWER">No Answer</option>
                  <option value="NOT_INTERESTED">Not Interested</option>
                </select>
                <input
                  type="datetime-local"
                  value={actNextFollowUp}
                  onChange={(e) => setActNextFollowUp(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs"
                />
              </div>
              <input
                required
                type="text"
                value={actSummary}
                onChange={(e) => setActSummary(e.target.value)}
                placeholder="Headline summary (e.g. Explained 3-Month Nifty Options plan & shared sample track record)"
                className="mt-2.5 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
              <textarea
                rows={2}
                value={actDetails}
                onChange={(e) => setActDetails(e.target.value)}
                placeholder="Complete discussion details, client feedback, capital size, objections & commitment..."
                className="mt-2 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
              <div className="mt-2.5 flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !actSummary.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save to Follow-Up History"}
                </button>
              </div>
            </form>
          )}

          {/* Filter Pills */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: "ALL", label: `All History (${activities.length})` },
                  { key: "CALL", label: `Calls (${breakdown?.callCount ?? 0})` },
                  { key: "WHATSAPP", label: `WhatsApp (${breakdown?.whatsappCount ?? 0})` },
                  {
                    key: "EMAIL_MEET",
                    label: `Email & Meet (${(breakdown?.emailCount ?? 0) + (breakdown?.meetingCount ?? 0)})`,
                  },
                  {
                    key: "SYSTEM",
                    label: `Stages & Notes (${(breakdown?.stageChangeCount ?? 0) + (breakdown?.noteCount ?? 0)})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setChannelFilter(tab.key)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    channelFilter === tab.key
                      ? "bg-[#0B5D6B] text-white shadow-xs"
                      : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vertical Numbered Follow-Up Timeline */}
          <div className="mt-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#E2ECEF]/70" />
                ))}
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E2ECEF] bg-white p-10 text-center">
                <History className="mx-auto h-8 w-8 text-[#E2ECEF]" />
                <p className="mt-2 text-sm font-bold text-[#0F172A]">
                  No Follow-Up Logs Found
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Click &ldquo;+ Log Follow-Up&rdquo; above to record the first outreach for this lead.
                </p>
              </div>
            ) : (
              <div className="relative space-y-4 pl-6 before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-0.5 before:bg-[#45C4D6]">
                {filteredActivities.map((act, idx) => {
                  const visual = getChannelVisual(act.activityType);
                  const followUpNumber =
                    channelFilter === "ALL"
                      ? activities.length - idx
                      : filteredActivities.length - idx;
                  return (
                    <div key={act.id} className="relative">
                      {/* Numbered Circle Node */}
                      <span
                        className={`absolute -left-6 top-3 flex h-8 w-8 items-center justify-center rounded-full ring-4 shadow-xs ${visual.nodeCls}`}
                        title={visual.label}
                      >
                        {visual.icon}
                      </span>

                      <div className="ml-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs transition hover:border-[#E2ECEF]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[#0B5D6B] px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                              #{followUpNumber}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ring-1 ${visual.badgeCls}`}
                            >
                              {visual.label}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-[#64748B]">
                            {new Date(act.createdAt).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <p className="mt-2 text-xs font-bold leading-relaxed text-[#0F172A]">
                          {act.summary}
                        </p>

                        {act.details && (
                          <div className="mt-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[11px] leading-relaxed whitespace-pre-line text-[#475569]">
                            {act.details}
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-2 text-[11px] text-[#64748B]">
                          <span>
                            By:{" "}
                            <strong className="text-[#475569]">
                              {act.actorAdmin
                                ? `${act.actorAdmin.fullName} (L${act.actorAdmin.staffLevel})`
                                : "System / Lead Capture"}
                            </strong>
                          </span>
                          {act.actorAdmin?.department && (
                            <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                              {act.actorAdmin.department}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
