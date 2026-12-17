"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import { StatusBadge } from "@/components/StatusBadge";
import {
  ChatAttachmentBubble,
  PendingAttachmentChip,
  type MessageAttachmentDTO,
  type UploadedPendingAttachment,
} from "@/components/ChatAttachmentView";
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  History,
  LifeBuoy,
  Loader2,
  Mail,
  Paperclip,
  PauseCircle,
  Phone,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Sliders,
  TrendingUp,
  X,
} from "lucide-react";

export interface PauseRulesState {
  allowClientSelfPause: boolean;
  allowClientSelfResume: boolean;
  maxPausesPerSubscription: number;
  maxTotalPausedDays: number;
  minRemainingDaysRequired: number;
  cooldownDaysBetweenPauses: number;
  requireReason: boolean;
}

export interface SupportThreadRow {
  id: string;
  subject: string;
  category: string;
  status: string;
  lastMessageAt: string;
  client: {
    id: string;
    registrationId: string;
    fullName: string;
    mobile: string;
    email: string;
    status: string;
    profileImageUrl?: string | null;
    panVerified?: boolean;
    kycCompleted?: boolean;
    agreementSigned?: boolean;
    subscriptions?: Array<{
      id: string;
      packageName: string;
      isPaused: boolean;
      endDate: string | null;
    }>;
  };
  messages: Array<{
    id: string;
    senderType: string;
    senderName: string;
    body: string;
    createdAt: string;
    attachment?: MessageAttachmentDTO | null;
  }>;
}

export interface SubscriptionPauseRow {
  id: string;
  clientId: string;
  packageName: string;
  segment: string;
  durationLabel: string;
  commencementDate: string | null;
  endDate: string | null;
  isPaused: boolean;
  pausedAt: string | null;
  pausedRemainingDays: number | null;
  pausedCount: number;
  totalPausedDays: number;
  pauseReason: string | null;
  daysRemaining: number | null;
  pauseHistory: Array<{
    action: "PAUSED" | "RESUMED";
    at: string;
    by?: string;
    reason?: string;
    remainingDaysSnapshot?: number;
    daysElapsedPaused?: number;
  }>;
  client: {
    id: string;
    registrationId: string;
    fullName: string;
    mobile: string;
    email: string;
    status: string;
    pauseLimitOverrideJson?: string | null;
  };
}

export interface JournalEntryRow {
  id: string;
  tradeDate: string;
  symbol: string;
  segment: string;
  side: string;
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  pnl: number;
  status: string;
  strategyTag?: string | null;
  tipCode?: string | null;
  notes?: string | null;
  client: { id: string; fullName: string; registrationId: string; mobile?: string };
}

export interface PauseAuditRow {
  id: string;
  action: string;
  actorEmail: string | null;
  actorType: string;
  detailsJson: string | null;
  createdAt: string;
}

export interface ClientQuickOption {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  status: string;
}

export interface ClientOpsBundle {
  pauseRules: PauseRulesState;
  supportThreads: SupportThreadRow[];
  subscriptions: SubscriptionPauseRow[];
  pauseAuditLogs: PauseAuditRow[];
  recentClientTrades: JournalEntryRow[];
  journalStats: {
    totalTrades: number;
    closedTrades: number;
    openTrades: number;
    winningTrades: number;
    losingTrades: number;
    winRatePct: number;
    totalPnl: number;
    uniqueTraders: number;
  };
  activeClients: ClientQuickOption[];
}

const DEFAULT_RULES: PauseRulesState = {
  allowClientSelfPause: true,
  allowClientSelfResume: true,
  maxPausesPerSubscription: 2,
  maxTotalPausedDays: 30,
  minRemainingDaysRequired: 3,
  cooldownDaysBetweenPauses: 7,
  requireReason: true,
};

function useClientOpsData() {
  const [data, setData] = useState<ClientOpsBundle>({
    pauseRules: DEFAULT_RULES,
    supportThreads: [],
    subscriptions: [],
    pauseAuditLogs: [],
    recentClientTrades: [],
    journalStats: {
      totalTrades: 0,
      closedTrades: 0,
      openTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRatePct: 0,
      totalPnl: 0,
      uniqueTraders: 0,
    },
    activeClients: [],
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadData = useCallback(async (withSpinner = true) => {
    if (withSpinner) setLoading(true);
    try {
      const res = await fetch("/api/admin/client-portal", { cache: "no-store" });
      const j = (await res.json()) as Partial<ClientOpsBundle> & { error?: string };
      if (!res.ok) {
        setErr(j.error || "Failed to load Client Portal management data.");
        return;
      }
      setData((prev) => ({
        pauseRules: j.pauseRules || prev.pauseRules,
        supportThreads: j.supportThreads || [],
        subscriptions: j.subscriptions || [],
        pauseAuditLogs: j.pauseAuditLogs || [],
        recentClientTrades: j.recentClientTrades || [],
        journalStats: j.journalStats || prev.journalStats,
        activeClients: j.activeClients || [],
      }));
    } catch {
      setErr("Network error loading Client Operations data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const runPatch = useCallback(
    async (payload: Record<string, unknown>, okMsg: string): Promise<boolean> => {
      setBusy(true);
      setMsg(null);
      setErr(null);
      try {
        const res = await fetch("/api/admin/client-portal", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const j = (await res.json()) as { message?: string; error?: string };
        if (!res.ok) {
          setErr(j.error || "Update failed.");
          return false;
        }
        setMsg(j.message || okMsg);
        await loadData(false);
        return true;
      } catch {
        setErr("Network error executing update.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [loadData]
  );

  return { data, loading, busy, msg, err, setMsg, setErr, loadData, runPatch };
}

function OpsFeedbackBanners({
  msg,
  err,
  onClear,
}: {
  msg: string | null;
  err: string | null;
  onClear: () => void;
}) {
  return (
    <>
      {msg && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-3 text-xs font-semibold text-[#084853] shadow-xs">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
            {msg}
          </span>
          <button type="button" onClick={onClear} className="rounded-lg p-1 hover:bg-slate-900/25">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {err && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-3 text-xs font-semibold text-[#E11D48] shadow-xs">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#E11D48]" />
            {err}
          </span>
          <button type="button" onClick={onClear} className="rounded-lg p-1 hover:bg-slate-900/25">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

const CANNED_SUPPORT_REPLIES = [
  "Thank you for contacting Your Company Support! Our desk is checking your account right now and will update you shortly.",
  "Your subscription timeline and pause preferences have been reviewed and updated on your Client Portal.",
  "Our KYC & Compliance team has been notified. You can track live status inside the KYC & Agreement tab.",
  "Happy to help! Please let us know if you need any clarification on today's research setup.",
];

export function AdminSupportDeskConsole({ hideHeader = false }: { hideHeader?: boolean }) {
  const { data, loading, busy, msg, err, setMsg, setErr, loadData, runPatch } =
    useClientOpsData();
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "IN_PROGRESS" | "RESOLVED">(
    "ALL"
  );
  const [search, setSearch] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyAttachment, setReplyAttachment] =
    useState<UploadedPendingAttachment | null>(null);
  const [uploadingReplyFile, setUploadingReplyFile] = useState(false);
  const replyFileRef = useRef<HTMLInputElement | null>(null);

  const [newOpen, setNewOpen] = useState(false);
  const [newClientId, setNewClientId] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newCategory, setNewCategory] = useState("GENERAL");
  const [newBody, setNewBody] = useState("");
  const [newAttachment, setNewAttachment] =
    useState<UploadedPendingAttachment | null>(null);
  const [uploadingNewFile, setUploadingNewFile] = useState(false);
  const newFileRef = useRef<HTMLInputElement | null>(null);

  async function uploadSupportAttachment(
    e: React.ChangeEvent<HTMLInputElement>,
    target: "reply" | "new"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr(null);
    if (file.size > 5 * 1024 * 1024) {
      setErr("Support attachment exceeds maximum limit of 5 MB.");
      return;
    }
    if (target === "reply") setUploadingReplyFile(true);
    else setUploadingNewFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/support/attachment", {
        method: "POST",
        body: fd,
      });
      const j = (await res.json()) as {
        error?: string;
        attachment?: UploadedPendingAttachment;
      };
      if (!res.ok || !j.attachment) {
        setErr(j.error || "Failed to upload support attachment.");
        return;
      }
      if (target === "reply") setReplyAttachment(j.attachment);
      else setNewAttachment(j.attachment);
    } catch {
      setErr("Network error uploading attachment.");
    } finally {
      if (target === "reply") setUploadingReplyFile(false);
      else setUploadingNewFile(false);
    }
  }

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.supportThreads.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.client.fullName.toLowerCase().includes(q) ||
        t.client.registrationId.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.client.mobile.includes(q)
      );
    });
  }, [data.supportThreads, statusFilter, search]);

  const selectedThread =
    data.supportThreads.find((t) => t.id === selectedId) || filteredThreads[0] || null;

  const counts = useMemo(() => {
    const open = data.supportThreads.filter((t) => t.status === "OPEN").length;
    const progress = data.supportThreads.filter((t) => t.status === "IN_PROGRESS").length;
    const resolved = data.supportThreads.filter((t) => t.status === "RESOLVED").length;
    return { open, progress, resolved, total: data.supportThreads.length };
  }, [data.supportThreads]);

  async function submitReply(nextStatus?: string) {
    if (!selectedThread) return;
    const ok = await runPatch(
      {
        action: "reply_support_thread",
        threadId: selectedThread.id,
        body: replyText,
        attachmentStorageKey: replyAttachment?.storageKey ?? null,
        attachmentFileName: replyAttachment?.fileName ?? null,
        attachmentMimeType: replyAttachment?.mimeType ?? null,
        attachmentSizeBytes: replyAttachment?.sizeBytes ?? null,
        ...(nextStatus ? { status: nextStatus } : {}),
      },
      nextStatus === "RESOLVED"
        ? "Ticket marked Resolved and Client notified in real time."
        : "Support reply delivered to Client Portal + Push Inbox."
    );
    if (ok) {
      setReplyText("");
      setReplyAttachment(null);
    }
  }

  async function submitNewThread(e: React.FormEvent) {
    e.preventDefault();
    const ok = await runPatch(
      {
        action: "create_admin_support_thread",
        clientId: newClientId,
        subject: newSubject,
        category: newCategory,
        body: newBody,
        attachmentStorageKey: newAttachment?.storageKey ?? null,
        attachmentFileName: newAttachment?.fileName ?? null,
        attachmentMimeType: newAttachment?.mimeType ?? null,
        attachmentSizeBytes: newAttachment?.sizeBytes ?? null,
      },
      "Started new support message and notified Client Portal."
    );
    if (ok) {
      setNewOpen(false);
      setNewSubject("");
      setNewBody("");
      setNewAttachment(null);
    }
  }

  return (
    <div>
      {!hideHeader && (
        <>
          <AdminPageHeader
            title={
              <span className="inline-flex items-center gap-2">
                <LifeBuoy className="h-6 w-6 text-[#0B5D6B]" /> Client Support Desk
              </span>
            }
            badge={`${counts.open + counts.progress} Active Tickets`}
            badgePulse
            description="Two-way support ticketing synced in real time with the Client Portal chat and instant client push notifications."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95"
                >
                  <Plus className="h-3.5 w-3.5" /> Message Client
                </button>
                <button
                  type="button"
                  onClick={() => void loadData(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            }
          />
          <AdminTelemetryStrip
            tiles={[
              {
                label: "Waiting Admin Reply",
                value: counts.open,
                sub: "Priority open client tickets",
                accent: "amber",
              },
              {
                label: "In Progress",
                value: counts.progress,
                sub: "Active ongoing conversations",
                accent: "sky",
              },
              {
                label: "Resolved Tickets",
                value: counts.resolved,
                sub: `${counts.total} total client threads`,
                accent: "emerald",
              },
              {
                label: "Client Push Auto-Sync",
                value: "Live Instant",
                sub: "Replies trigger /client/notifications",
                accent: "cyan",
              },
            ]}
          />
        </>
      )}

      <OpsFeedbackBanners
        msg={msg}
        err={err}
        onClear={() => {
          setMsg(null);
          setErr(null);
        }}
      />

      <div className="mt-5 grid min-h-[560px] overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs lg:grid-cols-12">
        {/* Left Thread Queue */}
        <div className="flex flex-col border-b border-[#E2ECEF] bg-[#F4FAFB] lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="space-y-2.5 border-b border-[#E2ECEF] bg-white p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, ID, mobile or subject..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-8 text-xs font-medium text-[#0F172A] outline-none focus:border-[#0B5D6B] focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "ALL", label: `All (${counts.total})` },
                  { id: "OPEN", label: `Open (${counts.open})` },
                  { id: "IN_PROGRESS", label: `Active (${counts.progress})` },
                  { id: "RESOLVED", label: `Resolved (${counts.resolved})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    statusFilter === f.id
                      ? "bg-[#0B5D6B] text-white"
                      : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E2ECEF]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[520px] flex-1 divide-y divide-[#E2ECEF] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#0B5D6B]" />
                Loading tickets...
              </div>
            ) : filteredThreads.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#64748B]">
                No matching support conversations.
              </p>
            ) : (
              filteredThreads.map((t) => {
                const active = selectedThread?.id === t.id;
                const lastMsg = t.messages[t.messages.length - 1];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`block w-full p-3.5 text-left transition ${
                      active ? "border-l-4 border-[#0B5D6B] bg-[#E6F7FA]/70" : "hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {t.client.profileImageUrl && (
                          <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-[#E2ECEF]">
                            <Image
                              src={t.client.profileImageUrl}
                              alt={t.client.fullName}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                        )}
                        <p className="truncate text-xs font-extrabold text-[#0F172A]">
                          {t.client.fullName}
                        </p>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-[#0F172A]">
                      {t.subject}
                    </p>
                    {lastMsg && (
                      <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                        {lastMsg.senderType === "ADMIN" ? "You: " : ""}
                        {lastMsg.body}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-[#64748B]">
                      <span>
                        {t.client.registrationId} · {t.category}
                      </span>
                      <span>{new Date(t.lastMessageAt).toLocaleDateString("en-IN")}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center Chat Stream */}
        <div className="flex flex-col border-b border-[#E2ECEF] lg:col-span-5 lg:border-r lg:border-b-0">
          {!selectedThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-xs text-[#64748B]">
              <LifeBuoy className="mb-2 h-7 w-7 text-[#E2ECEF]" />
              Select a support conversation from the left queue or start a new client message.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] bg-white px-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-extrabold text-[#0F172A]">
                      {selectedThread.subject}
                    </h3>
                    <span className="rounded-md bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                      {selectedThread.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    {selectedThread.client.fullName} · {selectedThread.messages.length} message(s)
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedThread.status !== "RESOLVED" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitReply("RESOLVED")}
                      className="rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                    >
                      Mark Resolved
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitReply("OPEN")}
                      className="rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 text-xs font-bold text-[#084853] hover:bg-[#E6F7FA]"
                    >
                      Reopen Ticket
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[380px] flex-1 space-y-2.5 overflow-y-auto bg-[#f6f9f7] p-4">
                {selectedThread.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.senderType === "ADMIN" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                        m.senderType === "ADMIN"
                          ? "rounded-br-sm bg-[#0B5D6B] text-white"
                          : "rounded-bl-sm border border-[#E2ECEF] bg-white text-[#0F172A]"
                      }`}
                    >
                      <p className="mb-1 text-[10px] font-bold opacity-80">
                        {m.senderName} · {new Date(m.createdAt).toLocaleString("en-IN")}
                      </p>
                      {m.body && <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>}
                      {m.attachment && (
                        <ChatAttachmentBubble
                          attachment={m.attachment}
                          tone={m.senderType === "ADMIN" ? "emerald" : "light"}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#E2ECEF] bg-white p-3">
                <div className="flex flex-wrap gap-1.5">
                  {CANNED_SUPPORT_REPLIES.map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setReplyText(tpl)}
                      className="rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1 text-[10px] font-semibold text-[#475569] hover:border-[#45C4D6] hover:bg-[#E6F7FA]"
                    >
                      Quick Reply #{i + 1}
                    </button>
                  ))}
                </div>
                {replyAttachment && (
                  <PendingAttachmentChip
                    attachment={replyAttachment}
                    onClear={() => setReplyAttachment(null)}
                  />
                )}
                <div className="flex items-end gap-2">
                  <input
                    ref={replyFileRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx"
                    onChange={(e) => void uploadSupportAttachment(e, "reply")}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={busy || uploadingReplyFile}
                    onClick={() => replyFileRef.current?.click()}
                    title="Attach file (max 5 MB)"
                    className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 text-xs font-bold text-[#475569] hover:border-[#084853] hover:bg-[#E6F7FA] hover:text-[#084853] disabled:opacity-50"
                  >
                    {uploadingReplyFile ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Paperclip className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">5MB</span>
                  </button>
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply directly to client portal & trigger live push alert..."
                    className="flex-1 resize-none rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busy || uploadingReplyFile || (!replyText.trim() && !replyAttachment)}
                    onClick={() => void submitReply("IN_PROGRESS")}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 text-xs font-bold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> Reply
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Client Dossier Context */}
        <div className="bg-[#F4FAFB] p-4 lg:col-span-3">
          {!selectedThread ? (
            <p className="text-xs text-[#64748B]">Client context appears here.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] text-xs font-black text-[#0B5D6B]">
                  {selectedThread.client.profileImageUrl ? (
                    <Image
                      src={selectedThread.client.profileImageUrl}
                      alt={selectedThread.client.fullName}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    selectedThread.client.fullName.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                    Client Dossier
                  </p>
                  <p className="mt-0.5 truncate text-sm font-black text-[#0F172A]">
                    {selectedThread.client.fullName}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-[#0B5D6B]">
                    {selectedThread.client.registrationId}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 space-y-1.5 text-[#475569]">
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#64748B]" />
                  <a
                    href={`tel:${selectedThread.client.mobile}`}
                    className="font-mono font-semibold hover:text-[#084853]"
                  >
                    {selectedThread.client.mobile}
                  </a>
                </p>
                <p className="flex items-center gap-1.5 truncate">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                  <span className="truncate">{selectedThread.client.email}</span>
                </p>
              </div>

              <div className="rounded-xl border border-[#E2ECEF] bg-white p-3 space-y-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                  Compliance &amp; Plan Sync
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedThread.client.panVerified
                        ? "bg-[#E6F7FA] text-[#0B5D6B]"
                        : "bg-[#E6F7FA] text-[#084853]"
                    }`}
                  >
                    PAN: {selectedThread.client.panVerified ? "Verified" : "Pending"}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedThread.client.kycCompleted
                        ? "bg-[#E6F7FA] text-[#0B5D6B]"
                        : "bg-[#E6F7FA] text-[#084853]"
                    }`}
                  >
                    KYC: {selectedThread.client.kycCompleted ? "Complete" : "Pending"}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedThread.client.agreementSigned
                        ? "bg-[#E6F7FA] text-[#0B5D6B]"
                        : "bg-[#E6F7FA] text-[#084853]"
                    }`}
                  >
                    eSign: {selectedThread.client.agreementSigned ? "Signed" : "Pending"}
                  </span>
                </div>
                {selectedThread.client.subscriptions?.[0] && (
                  <div className="border-t border-[#E2ECEF] pt-2 text-[11px]">
                    <p className="font-bold text-[#0F172A]">
                      {selectedThread.client.subscriptions[0].packageName}
                    </p>
                    <p className="text-[#64748B]">
                      State:{" "}
                      {selectedThread.client.subscriptions[0].isPaused ? "PAUSED" : "ACTIVE"}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3 text-[11px] text-[#084853]">
                <p className="flex items-center gap-1 font-extrabold">
                  <BellRing className="h-3.5 w-3.5 text-[#0B5D6B]" /> Real-Time Push Active
                </p>
                <p className="mt-1 leading-relaxed text-[#084853]/80">
                  Every reply automatically sends a Push Notification to this client&apos;s inbox.
                </p>
              </div>

              <Link
                href={`/admin/clients/${selectedThread.client.id}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white hover:bg-[#084853]"
              >
                Open Full Client Dossier <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Modal to Start Proactive Support Chat */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <form
            onSubmit={submitNewThread}
            className="w-full max-w-lg space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Start New Client Support Message
              </h3>
              <button type="button" onClick={() => setNewOpen(false)}>
                <X className="h-4 w-4 text-[#64748B]" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">Select Client *</label>
              <select
                required
                value={newClientId}
                onChange={(e) => setNewClientId(e.target.value)}
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
              >
                <option value="">-- Choose client --</option>
                {data.activeClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.registrationId}) — {c.mobile}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
                >
                  <option value="GENERAL">General</option>
                  <option value="KYC">KYC / Agreement</option>
                  <option value="PLAN_PAUSE">Plan Pause / Validity</option>
                  <option value="BILLING">Billing / GST Invoice</option>
                  <option value="RESEARCH">Advisory / Tips</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">Subject *</label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g. Action needed on KYC"
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#475569]">Message</label>
              <textarea
                rows={3}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Write a clear message to appear inside Client Support Chat..."
                className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <input
                ref={newFileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx"
                onChange={(e) => void uploadSupportAttachment(e, "new")}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingNewFile}
                onClick={() => newFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#475569] hover:border-[#084853] hover:bg-[#E6F7FA] hover:text-[#084853]"
              >
                {uploadingNewFile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Paperclip className="h-3.5 w-3.5" />
                )}
                {uploadingNewFile ? "Uploading..." : "Attach File (Max 5 MB)"}
              </button>
              {newAttachment && (
                <PendingAttachmentChip
                  attachment={newAttachment}
                  onClear={() => setNewAttachment(null)}
                />
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-bold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  busy ||
                  uploadingNewFile ||
                  !newClientId ||
                  newSubject.trim().length < 3 ||
                  (!newBody.trim() && !newAttachment)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Send &amp; Notify Client
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminPauseRulesConsole({ hideHeader = false }: { hideHeader?: boolean }) {
  const { data, loading, busy, msg, err, setMsg, setErr, loadData, runPatch } =
    useClientOpsData();
  const [rulesDraft, setRulesDraft] = useState<PauseRulesState | null>(null);
  const [subFilter, setSubFilter] = useState<"ALL" | "PAUSED" | "ACTIVE">("ALL");
  const [subSearch, setSubSearch] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [overrideTarget, setOverrideTarget] = useState<SubscriptionPauseRow | null>(null);
  const [overrideForm, setOverrideForm] = useState<Partial<PauseRulesState>>({});

  const rules = rulesDraft || data.pauseRules;

  const pausedNow = useMemo(
    () => data.subscriptions.filter((s) => s.isPaused).length,
    [data.subscriptions]
  );
  const totalPausedDaysLogged = useMemo(
    () => data.subscriptions.reduce((acc, s) => acc + (s.totalPausedDays || 0), 0),
    [data.subscriptions]
  );

  const filteredSubs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return data.subscriptions.filter((s) => {
      if (subFilter === "PAUSED" && !s.isPaused) return false;
      if (subFilter === "ACTIVE" && s.isPaused) return false;
      if (!q) return true;
      return (
        s.client.fullName.toLowerCase().includes(q) ||
        s.client.registrationId.toLowerCase().includes(q) ||
        s.packageName.toLowerCase().includes(q)
      );
    });
  }, [data.subscriptions, subFilter, subSearch]);

  async function saveGlobalRules(e: React.FormEvent) {
    e.preventDefault();
    const ok = await runPatch(
      { action: "save_pause_rules", rules },
      "Global Client Self-Pause conditions saved and enforced immediately on Client Portal."
    );
    if (ok) setRulesDraft(null);
  }

  return (
    <div>
      {!hideHeader && (
        <>
          <AdminPageHeader
            title={
              <span className="inline-flex items-center gap-2">
                <PauseCircle className="h-6 w-6 text-[#0B5D6B]" /> Client Pause Rules &amp;
                Subscription Control
              </span>
            }
            badge={rules.allowClientSelfPause ? "Self-Pause Enforced" : "Admin Only Mode"}
            badgePulse
            description="Configure self-pause rules synced live to Client Portal, view active & paused plans, and execute Admin Pause/Resume or client overrides."
            actions={
              <button
                type="button"
                onClick={() => void loadData(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            }
          />
          <AdminTelemetryStrip
            tiles={[
              {
                label: "Client Self-Pause",
                value: rules.allowClientSelfPause ? "Active (Rule-Gated)" : "Locked (Admin Only)",
                sub: rules.allowClientSelfResume
                  ? "Client self-resume enabled"
                  : "Resume requires Admin",
                accent: "emerald",
              },
              {
                label: "Currently Paused Plans",
                value: pausedNow,
                sub: `${data.subscriptions.length} total non-draft plans`,
                accent: "amber",
              },
              {
                label: "Max Pauses / Days Cap",
                value: `${rules.maxPausesPerSubscription}x / ${rules.maxTotalPausedDays}d`,
                sub: `Min ${rules.minRemainingDaysRequired}d left · ${rules.cooldownDaysBetweenPauses}d cooldown`,
                accent: "sky",
              },
              {
                label: "Cumulative Days Frozen",
                value: `${totalPausedDaysLogged} Days`,
                sub: "Tracked across client & admin actions",
                accent: "cyan",
              },
            ]}
          />
        </>
      )}

      <OpsFeedbackBanners
        msg={msg}
        err={err}
        onClear={() => {
          setMsg(null);
          setErr(null);
        }}
      />

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Global Rule Editor */}
        <form
          onSubmit={saveGlobalRules}
          className="space-y-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 text-xs shadow-xs lg:col-span-5"
        >
          <div className="border-b border-[#E2ECEF] pb-3">
            <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
              Global Self-Pause Eligibility Conditions
            </h2>
            <p className="mt-0.5 text-[#64748B]">
              Verified automatically in real time whenever a client clicks Pause or Resume in their Portal.
            </p>
          </div>

          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 font-bold text-[#0F172A]">
              <span>Allow Clients to Self-Pause Plans</span>
              <input
                type="checkbox"
                checked={rules.allowClientSelfPause}
                onChange={(e) =>
                  setRulesDraft({ ...rules, allowClientSelfPause: e.target.checked })
                }
                className="h-4 w-4 accent-[#0B5D6B]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 font-bold text-[#0F172A]">
              <span>Allow Clients to Self-Resume Plans</span>
              <input
                type="checkbox"
                checked={rules.allowClientSelfResume}
                onChange={(e) =>
                  setRulesDraft({ ...rules, allowClientSelfResume: e.target.checked })
                }
                className="h-4 w-4 accent-[#0B5D6B]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 font-bold text-[#0F172A]">
              <span>Require Reason Before Pausing</span>
              <input
                type="checkbox"
                checked={rules.requireReason}
                onChange={(e) => setRulesDraft({ ...rules, requireReason: e.target.checked })}
                className="h-4 w-4 accent-[#0B5D6B]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#475569]">Max Pauses / Plan</label>
              <input
                type="number"
                min={0}
                max={20}
                value={rules.maxPausesPerSubscription}
                onChange={(e) =>
                  setRulesDraft({
                    ...rules,
                    maxPausesPerSubscription: Number(e.target.value || 0),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">Max Total Paused Days</label>
              <input
                type="number"
                min={0}
                max={365}
                value={rules.maxTotalPausedDays}
                onChange={(e) =>
                  setRulesDraft({
                    ...rules,
                    maxTotalPausedDays: Number(e.target.value || 0),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">Min Remaining Days</label>
              <input
                type="number"
                min={1}
                max={60}
                value={rules.minRemainingDaysRequired}
                onChange={(e) =>
                  setRulesDraft({
                    ...rules,
                    minRemainingDaysRequired: Number(e.target.value || 1),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">Cooldown Days</label>
              <input
                type="number"
                min={0}
                max={90}
                value={rules.cooldownDaysBetweenPauses}
                onChange={(e) =>
                  setRulesDraft({
                    ...rules,
                    cooldownDaysBetweenPauses: Number(e.target.value || 0),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-95 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Global Pause Rules
          </button>
        </form>

        {/* Subscription Pause Monitor & Admin Override Queue */}
        <div className="space-y-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                Live Client Plans &amp; Pause Status
              </h2>
              <p className="text-xs text-[#64748B]">
                Pausing or resuming here updates Client Portal + sends a live notification immediately.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "PAUSED", "ACTIVE"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSubFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    subFilter === f
                      ? "bg-[#0B5D6B] text-white"
                      : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E2ECEF]"
                  }`}
                >
                  {f === "ALL" ? "All" : f === "PAUSED" ? `Paused (${pausedNow})` : "Active"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Filter by client, reg ID or package..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-8 text-xs outline-none focus:border-[#0B5D6B] focus:bg-white"
              />
            </div>
            <input
              type="text"
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="Optional reason note when pausing/resuming..."
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs outline-none focus:border-[#0B5D6B] focus:bg-white"
            />
          </div>

          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {filteredSubs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E2ECEF] p-8 text-center text-xs text-[#64748B]">
                No matching subscriptions found.
              </p>
            ) : (
              filteredSubs.map((s) => (
                <div
                  key={s.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    s.isPaused
                      ? "border-[#E11D48]/30 bg-[#FFF1F2]/50"
                      : "border-[#E2ECEF] bg-[#F4FAFB]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-[#0F172A]">
                        {s.client.fullName}{" "}
                        <span className="ml-1 font-mono text-[10px] text-[#64748B]">
                          {s.client.registrationId}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                        {s.packageName} · {s.durationLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {s.client.pauseLimitOverrideJson && (
                        <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                          Custom Override
                        </span>
                      )}
                      <StatusBadge status={s.isPaused ? "PAUSED" : "ACTIVE"} />
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                    <span>
                      Pauses: <strong>{s.pausedCount}</strong>/{rules.maxPausesPerSubscription} ·
                      Frozen Days: <strong>{s.totalPausedDays}</strong> · Remaining:{" "}
                      <strong>{s.daysRemaining ?? "—"}d</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOverrideTarget(s);
                          try {
                            setOverrideForm(
                              s.client.pauseLimitOverrideJson
                                ? (JSON.parse(s.client.pauseLimitOverrideJson) as Partial<PauseRulesState>)
                                : { ...rules }
                            );
                          } catch {
                            setOverrideForm({ ...rules });
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[10px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                      >
                        <Sliders className="h-3 w-3" /> Client Limit
                      </button>

                      {s.isPaused ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void runPatch(
                              {
                                action: "admin_resume_subscription",
                                subscriptionId: s.id,
                                reason: actionReason || "Resumed by Admin",
                              },
                              "Subscription resumed and Client notified."
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[10px] font-bold text-white hover:opacity-95"
                        >
                          <PlayCircle className="h-3 w-3" /> Admin Resume
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void runPatch(
                              {
                                action: "admin_pause_subscription",
                                subscriptionId: s.id,
                                reason: actionReason || "Paused by Admin",
                              },
                              "Subscription paused and Client notified."
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] px-2.5 py-1 text-[10px] font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
                        >
                          <PauseCircle className="h-3 w-3" /> Admin Pause
                        </button>
                      )}
                    </div>
                  </div>

                  {s.isPaused && s.pauseReason && (
                    <p className="mt-1.5 text-[11px] text-[#E11D48]">
                      <Clock className="mr-1 inline h-3 w-3" />
                      Reason: {s.pauseReason}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Pause Audit Feed */}
      <div className="mt-5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
          <History className="h-4 w-4 text-[#0B5D6B]" /> Recent Plan Pause / Resume Audit Trail
        </h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.pauseAuditLogs.length === 0 ? (
            <p className="text-xs text-[#64748B]">No pause/resume audit events recorded yet.</p>
          ) : (
            data.pauseAuditLogs.slice(0, 9).map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#0F172A]">{a.action.replaceAll("_", " ")}</span>
                  <span className="text-[10px] text-[#64748B]">
                    {new Date(a.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <p className="mt-0.5 text-[#475569]">
                  By {a.actorType}: {a.actorEmail || "Portal"}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Custom Client Pause Override Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Custom Pause Limit Override
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {overrideTarget.client.fullName} ({overrideTarget.client.registrationId})
                </p>
              </div>
              <button type="button" onClick={() => setOverrideTarget(null)}>
                <X className="h-4 w-4 text-[#64748B]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#475569]">Max Pauses Allowed</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={overrideForm.maxPausesPerSubscription ?? rules.maxPausesPerSubscription}
                  onChange={(e) =>
                    setOverrideForm({
                      ...overrideForm,
                      maxPausesPerSubscription: Number(e.target.value || 0),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Max Total Paused Days</label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={overrideForm.maxTotalPausedDays ?? rules.maxTotalPausedDays}
                  onChange={(e) =>
                    setOverrideForm({
                      ...overrideForm,
                      maxTotalPausedDays: Number(e.target.value || 0),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 font-semibold text-[#475569]">
              <input
                type="checkbox"
                checked={overrideForm.allowClientSelfPause ?? rules.allowClientSelfPause}
                onChange={(e) =>
                  setOverrideForm({ ...overrideForm, allowClientSelfPause: e.target.checked })
                }
                className="h-4 w-4 accent-[#0B5D6B]"
              />
              Allow self-pause for this client
            </label>

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runPatch(
                    {
                      action: "save_client_pause_override",
                      clientId: overrideTarget.clientId,
                      resetToDefault: true,
                    },
                    "Reset client back to global pause rules."
                  ).then((ok) => ok && setOverrideTarget(null))
                }
                className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3 py-2 font-bold text-[#E11D48]"
              >
                Reset to Global
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runPatch(
                    {
                      action: "save_client_pause_override",
                      clientId: overrideTarget.clientId,
                      override: overrideForm,
                    },
                    "Custom client pause limit saved."
                  ).then((ok) => ok && setOverrideTarget(null))
                }
                className="rounded-xl bg-[#0B5D6B] px-4 py-2 font-bold text-white hover:opacity-95"
              >
                Save Override
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminTradeJournalsConsole({ hideHeader = false }: { hideHeader?: boolean }) {
  const { data, loading, msg, err, setMsg, setErr, loadData } = useClientOpsData();
  const [search, setSearch] = useState("");
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CLOSED" | "OPEN">("ALL");
  const [inspectRow, setInspectRow] = useState<JournalEntryRow | null>(null);

  const segments = useMemo(() => {
    const s = new Set<string>();
    for (const r of data.recentClientTrades) {
      if (r.segment) s.add(r.segment);
    }
    return Array.from(s);
  }, [data.recentClientTrades]);

  const filteredTrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.recentClientTrades.filter((t) => {
      if (segmentFilter !== "ALL" && t.segment !== segmentFilter) return false;
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.symbol.toLowerCase().includes(q) ||
        t.client.fullName.toLowerCase().includes(q) ||
        t.client.registrationId.toLowerCase().includes(q) ||
        (t.strategyTag || "").toLowerCase().includes(q)
      );
    });
  }, [data.recentClientTrades, segmentFilter, statusFilter, search]);

  function exportCsv() {
    const headers = [
      "Trade Date",
      "Client",
      "Reg ID",
      "Symbol",
      "Side",
      "Segment",
      "Qty",
      "Entry Price",
      "Exit Price",
      "P&L (INR)",
      "Status",
      "Strategy",
      "Tip Code",
    ];
    const rows = filteredTrades.map((t) => [
      new Date(t.tradeDate).toISOString().slice(0, 10),
      t.client.fullName,
      t.client.registrationId,
      t.symbol,
      t.side,
      t.segment,
      String(t.quantity),
      String(t.entryPrice),
      t.exitPrice ? String(t.exitPrice) : "",
      String(t.pnl),
      t.status,
      t.strategyTag || "",
      t.tipCode || "",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yourcompany_client_trade_journals_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      {!hideHeader && (
        <>
          <AdminPageHeader
            title={
              <span className="inline-flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-[#0B5D6B]" /> Client Trade Journals &amp; P&amp;L
              </span>
            }
            badge={`${data.journalStats.totalTrades} Entries`}
            badgePulse
            description="Monitor self-logged client trades synced from the Client Portal Trade Journal, track realized win rates, and export analytics."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => void loadData(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            }
          />
          <AdminTelemetryStrip
            tiles={[
              {
                label: "Total Journal Trades",
                value: data.journalStats.totalTrades,
                sub: `${data.journalStats.closedTrades} closed · ${data.journalStats.openTrades} open`,
                accent: "emerald",
              },
              {
                label: "Closed Win Accuracy",
                value: `${data.journalStats.winRatePct}%`,
                sub: `${data.journalStats.winningTrades} winning vs ${data.journalStats.losingTrades} loss`,
                accent: "sky",
              },
              {
                label: "Net Client P&L",
                value: `₹${Math.round(data.journalStats.totalPnl).toLocaleString("en-IN")}`,
                sub: "Aggregate self-logged P&L",
                accent: data.journalStats.totalPnl >= 0 ? "emerald" : "rose",
              },
              {
                label: "Active Traders",
                value: data.journalStats.uniqueTraders,
                sub: "Clients actively journaling trades",
                accent: "amber",
              },
            ]}
          />
        </>
      )}

      <OpsFeedbackBanners
        msg={msg}
        err={err}
        onClear={() => {
          setMsg(null);
          setErr(null);
        }}
      />

      <div className="mt-5 rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] p-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "CLOSED", "OPEN"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === s
                    ? "bg-[#0B5D6B] text-white"
                    : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E2ECEF]"
                }`}
              >
                {s}
              </button>
            ))}
            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-semibold text-[#475569] outline-none focus:border-[#0B5D6B]"
            >
              <option value="ALL">All Segments</option>
              {segments.map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, symbol or tag..."
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#0B5D6B] focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-extrabold uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Symbol &amp; Segment</th>
                <th className="px-4 py-3">Qty &amp; Strategy</th>
                <th className="px-4 py-3">Entry → Exit</th>
                <th className="px-4 py-3">Realized P&amp;L</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-[#64748B]">
                    No client trade journal entries match this filter.
                  </td>
                </tr>
              ) : (
                filteredTrades.map((tr) => (
                  <tr key={tr.id} className="hover:bg-[#F4FAFB]">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#475569]">
                      {new Date(tr.tradeDate).toISOString().slice(0, 10)}
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/admin/clients/${tr.client.id}`}
                        className="font-bold text-[#0F172A] hover:text-[#084853]"
                      >
                        {tr.client.fullName}
                      </Link>
                      <p className="text-[10px] text-[#64748B]">{tr.client.registrationId}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-bold text-[#0F172A]">{tr.symbol}</p>
                      <p className="text-[10px] text-[#64748B]">
                        {tr.side} · {tr.segment}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[#0F172A]">Qty {tr.quantity}</p>
                      {tr.strategyTag && (
                        <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                          {tr.strategyTag}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      ₹{tr.entryPrice} → {tr.exitPrice ? `₹${tr.exitPrice}` : "Open"}
                    </td>
                    <td
                      className={`px-4 py-2.5 font-extrabold tabular-nums ${
                        tr.pnl >= 0 ? "text-[#0B5D6B]" : "text-[#0B5D6B]"
                      }`}
                    >
                      ₹{tr.pnl.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={tr.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setInspectRow(tr)}
                        className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:border-[#084853]"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {inspectRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">{inspectRow.symbol}</h3>
                <p className="text-[11px] text-[#64748B]">
                  {inspectRow.client.fullName} ({inspectRow.client.registrationId})
                </p>
              </div>
              <button type="button" onClick={() => setInspectRow(null)}>
                <X className="h-4 w-4 text-[#64748B]" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F4FAFB] p-3">
              <div>
                <span className="text-[#64748B]">Side &amp; Segment</span>
                <p className="font-bold text-[#0F172A]">
                  {inspectRow.side} · {inspectRow.segment}
                </p>
              </div>
              <div>
                <span className="text-[#64748B]">Net P&amp;L</span>
                <p
                  className={`font-black ${
                    inspectRow.pnl >= 0 ? "text-[#0B5D6B]" : "text-[#0B5D6B]"
                  }`}
                >
                  ₹{inspectRow.pnl.toLocaleString("en-IN")}
                </p>
              </div>
              <div>
                <span className="text-[#64748B]">Strategy Tag</span>
                <p className="font-bold text-[#0F172A]">{inspectRow.strategyTag || "—"}</p>
              </div>
              <div>
                <span className="text-[#64748B]">Tip Code</span>
                <p className="font-mono font-bold text-[#0F172A]">{inspectRow.tipCode || "—"}</p>
              </div>
            </div>
            <div>
              <span className="font-bold text-[#475569]">Client Journal Notes</span>
              <p className="mt-1 rounded-xl border border-[#E2ECEF] bg-white p-3 text-[#475569]">
                {inspectRow.notes || "No trade commentary recorded by client."}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Link
                href={`/admin/clients/${inspectRow.client.id}`}
                className="rounded-xl bg-[#0B5D6B] px-4 py-2 font-bold text-white"
              >
                Open Client Profile
              </Link>
              <button
                type="button"
                onClick={() => setInspectRow(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-bold text-[#475569]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminClientPortalCombinedTabs({
  initialTab = "support",
}: {
  initialTab?: "support" | "pause" | "journal";
}) {
  const [tab, setTab] = useState<"support" | "pause" | "journal">(initialTab);
  return (
    <div>
      <AdminPageHeader
        title="Client Portal Operations Suite"
        badge="Support · Pause Rules · Journals"
        badgePulse
        description="Unified management for Client Support Desk, Self-Pause rules & active plan freeze controls, and Client Trade Journal monitoring."
      />
      <div className="mt-5 inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-1.5 shadow-xs">
        {[
          { k: "support" as const, label: "Support Desk", icon: LifeBuoy },
          { k: "pause" as const, label: "Pause Rules & Plans", icon: PauseCircle },
          { k: "journal" as const, label: "Trade Journals", icon: TrendingUp },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.k}
              type="button"
              onClick={() => setTab(t.k)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.k
                  ? "bg-[#0B5D6B] text-white shadow-xs"
                  : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "support" && <AdminSupportDeskConsole hideHeader />}
      {tab === "pause" && <AdminPauseRulesConsole hideHeader />}
      {tab === "journal" && <AdminTradeJournalsConsole hideHeader />}
    </div>
  );
}
