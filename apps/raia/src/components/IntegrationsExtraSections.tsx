"use client";

import React, { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { ServiceLogo } from "@/components/ServiceLogos";
import {
  Building2,
  CreditCard,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
} from "lucide-react";

export interface ExtraIntegrationItem {
  key: string;
  name: string;
  provider: string;
  mode: string;
  configured: boolean;
  missingEnvVars: string[];
  notes: string;
  values: Record<string, string | boolean>;
  secretStatus: Record<string, { hasValue: boolean; masked: string }>;
}

interface TelegramChannelRow {
  label: string;
  chatId: string;
  segment?: string;
  active?: boolean;
}

interface Props {
  viewTab: "payments" | "messaging" | "workspace_ads" | "logs";
  integrations: ExtraIntegrationItem[];
  recentNotifications: Array<{
    id: string;
    channel: string;
    templateKey: string;
    recipient: string;
    subject: string | null;
    status: string;
    failureReason: string | null;
    createdAt: string;
  }>;
  recentWebhooks: Array<{
    id: string;
    provider: string;
    eventType: string;
    status: string;
    createdAt: string;
    payloadJson: string;
  }>;
  recentPanLogs: Array<{
    id: string;
    provider: string;
    mode: string;
    status: string;
    failureReason: string | null;
    createdAt: string;
    client?: { fullName: string; registrationId: string } | null;
  }>;
  recentKycLogs: Array<{
    id: string;
    provider: string;
    action: string;
    status: string;
    rawStatusCode: string | null;
    createdAt: string;
    client?: { fullName: string; registrationId: string } | null;
  }>;
  recentTipLogs: Array<{
    id: string;
    channel: string;
    recipientTarget: string;
    status: string;
    errorMessage: string | null;
    createdAt: string;
    tip?: { tipCode: string; symbol: string } | null;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorEmail: string | null;
    action: string;
    entityType: string | null;
    createdAt: string;
  }>;
  recentVoiceLogs?: Array<{
    id: string;
    callType: string;
    recipientName: string;
    recipientMobile: string;
    provider: string;
    status: string;
    outcome: string | null;
    createdAt: string;
  }>;
  recentScraperLogs?: Array<{
    id: string;
    source: string;
    query: string;
    providerUsed: string;
    status: string;
    leadsFound: number;
    createdAt: string;
  }>;
  recentEmailLogs?: Array<{
    id: string;
    targetType: string;
    subject: string;
    formatMode: string;
    sentCount: number;
    createdAt: string;
  }>;
  recentPushLogs?: Array<{
    id: string;
    title: string;
    targetAudience: string;
    totalRecipients: number;
    createdAt: string;
  }>;
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string | null, err?: string | null) => void;
}

function getVal(
  item: ExtraIntegrationItem | undefined,
  field: string,
  fallback = ""
): string {
  const v = item?.values?.[field];
  return typeof v === "string" ? v : v === true ? "true" : fallback;
}

function parseTelegramChannels(raw: unknown): TelegramChannelRow[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function IntegrationsExtraSections({
  viewTab,
  integrations,
  recentNotifications,
  recentWebhooks,
  recentPanLogs,
  recentKycLogs,
  recentTipLogs,
  recentAuditLogs,
  recentVoiceLogs = [],
  recentScraperLogs = [],
  recentEmailLogs = [],
  recentPushLogs = [],
  onRefresh,
  onFeedback,
}: Props) {
  const findItem = (k: string) => integrations.find((i) => i.key === k);
  const cf = findItem("cashfree_pg");
  const pl = findItem("pinelabs_pg");
  const sms = findItem("sms");
  const email = findItem("email");
  const gmail = findItem("google_gmail");
  const wa = findItem("whatsapp");
  const tg = findItem("telegram");
  const gdrive = findItem("google_drive");
  const gnotes = findItem("google_notes");
  const gads = findItem("google_ads");
  const metaAds = findItem("meta_ads");
  const voiceAgent = findItem("voice_agent");
  const scraperCfg = findItem("data_scraper");

  // Local editable states initialized cleanly per render sync via overrides
  const [edits, setEdits] = useState<Record<string, Record<string, string | boolean>>>({});
  const [tgChannelsOverride, setTgChannelsOverride] = useState<TelegramChannelRow[] | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [payPolicy, setPayPolicy] = useState({
    autoSendPaymentLinkOnSave: true,
    autoIncludeKycWithPaymentLink: true,
    defaultGateway: "CASHFREE" as "CASHFREE" | "PINELABS" | "BANK_WIRE",
    bankWire: {
      accountName: "S N SHARMA RESEARCH DESK",
      bankName: "",
      accountNumber: "",
      ifscCode: "",
      branchName: "",
      upiId: "",
      instructions: "",
    },
  });

  useEffect(() => {
    if (viewTab !== "payments") return;
    fetch("/api/admin/payment-settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.policy) {
          setPayPolicy(j.policy);
        }
      })
      .catch(() => null);
  }, [viewTab]);

  const saveCompanyPaymentPolicy = async () => {
    setBusyKey("payment_policy");
    onFeedback(null, null);
    try {
      const res = await fetch("/api/admin/payment-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payPolicy),
      });
      const json = await res.json();
      if (!res.ok) {
        onFeedback(null, json.error || "Failed to save payment & bank wire policy.");
      } else {
        if (json.policy) setPayPolicy(json.policy);
        onFeedback("Auto-Send Payment Policy & Company Bank Wire details saved!", null);
      }
    } catch {
      onFeedback(null, "Network error saving payment policy.");
    } finally {
      setBusyKey(null);
    }
  };

  const [testEmailTo, setTestEmailTo] = useState("");
  const [testSmsMobile, setTestSmsMobile] = useState("");
  const [testWaMobile, setTestWaMobile] = useState("");
  const [testTgChat, setTestTgChat] = useState("");

  // Logs filter
  const [logFilter, setLogFilter] = useState<
    "ALL" | "SMS_EMAIL_WA" | "TELEGRAM" | "WEBHOOKS" | "KYC_PAN" | "AUDIT" | "VOICE_SCRAPER" | "EMAIL_PUSH"
  >("ALL");
  const [logSearch, setLogSearch] = useState("");

  const readField = (key: string, field: string, fallback = ""): string => {
    const ov = edits[key]?.[field];
    if (ov !== undefined) return String(ov);
    return getVal(findItem(key), field, fallback);
  };

  const setField = (key: string, field: string, value: string | boolean) => {
    setEdits((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [field]: value },
    }));
  };

  const saveSection = async (key: string, values: Record<string, unknown>, label: string) => {
    setBusyKey(key);
    onFeedback(null, null);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_integration",
          integrationKey: key,
          values,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onFeedback(null, json.error || `Failed to save ${label}`);
      } else {
        setEdits((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
        onFeedback(`${label} settings saved cleanly.`, null);
        await onRefresh();
      }
    } catch {
      onFeedback(null, `Network error saving ${label}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const currentTgChannels = useMemo(() => {
    if (tgChannelsOverride !== null) return tgChannelsOverride;
    return parseTelegramChannels(tg?.values?.channelsJson);
  }, [tgChannelsOverride, tg]);

  const unifiedLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    const rows: Array<{
      id: string;
      time: string;
      category: string;
      title: string;
      status: string;
      detail: string;
    }> = [];

    for (const n of recentNotifications) {
      rows.push({
        id: `n-${n.id}`,
        time: n.createdAt,
        category: n.channel === "TELEGRAM" ? "TELEGRAM" : "SMS_EMAIL_WA",
        title: `${n.channel} · ${n.templateKey} → ${n.recipient}`,
        status: n.status,
        detail: n.failureReason || n.subject || "Dispatched cleanly",
      });
    }
    for (const tl of recentTipLogs) {
      rows.push({
        id: `tl-${tl.id}`,
        time: tl.createdAt,
        category: tl.channel === "TELEGRAM" ? "TELEGRAM" : "SMS_EMAIL_WA",
        title: `TIP ${tl.tip?.tipCode || ""} (${tl.channel}) → ${tl.recipientTarget}`,
        status: tl.status,
        detail: tl.errorMessage || tl.tip?.symbol || "Broadcast",
      });
    }
    for (const w of recentWebhooks) {
      rows.push({
        id: `w-${w.id}`,
        time: w.createdAt,
        category: "WEBHOOKS",
        title: `Webhook · ${w.provider} (${w.eventType})`,
        status: w.status,
        detail: w.payloadJson.slice(0, 140),
      });
    }
    for (const p of recentPanLogs) {
      rows.push({
        id: `p-${p.id}`,
        time: p.createdAt,
        category: "KYC_PAN",
        title: `PAN Verify (${p.provider} · ${p.mode}) — ${p.client?.fullName || "Client"}`,
        status: p.status,
        detail: p.failureReason || p.client?.registrationId || "Checked",
      });
    }
    for (const k of recentKycLogs) {
      rows.push({
        id: `k-${k.id}`,
        time: k.createdAt,
        category: "KYC_PAN",
        title: `${k.provider} · ${k.action} — ${k.client?.fullName || "Client"}`,
        status: k.status,
        detail: k.rawStatusCode || k.client?.registrationId || "",
      });
    }
    for (const a of recentAuditLogs) {
      rows.push({
        id: `a-${a.id}`,
        time: a.createdAt,
        category: "AUDIT",
        title: `${a.action} (${a.entityType || "System"})`,
        status: "LOGGED",
        detail: a.actorEmail || "SYSTEM",
      });
    }
    for (const v of recentVoiceLogs) {
      rows.push({
        id: `v-${v.id}`,
        time: v.createdAt,
        category: "VOICE_SCRAPER",
        title: `AI Voice (${v.callType} · ${v.provider}) → ${v.recipientName} (${v.recipientMobile})`,
        status: v.status,
        detail: v.outcome || "Call logged",
      });
    }
    for (const sc of recentScraperLogs) {
      rows.push({
        id: `sc-${sc.id}`,
        time: sc.createdAt,
        category: "VOICE_SCRAPER",
        title: `Web Scraper (${sc.source} · ${sc.providerUsed}): "${sc.query}"`,
        status: sc.status,
        detail: `${sc.leadsFound} lead candidate(s) extracted`,
      });
    }
    for (const em of recentEmailLogs) {
      rows.push({
        id: `em-${em.id}`,
        time: em.createdAt,
        category: "EMAIL_PUSH",
        title: `Email Studio (${em.formatMode} · ${em.targetType}): ${em.subject}`,
        status: "SENT",
        detail: `${em.sentCount} email(s) dispatched`,
      });
    }
    for (const pn of recentPushLogs) {
      rows.push({
        id: `pn-${pn.id}`,
        time: pn.createdAt,
        category: "EMAIL_PUSH",
        title: `Push Notification (${pn.targetAudience}): ${pn.title}`,
        status: "DELIVERED",
        detail: `${pn.totalRecipients} recipient(s) notified`,
      });
    }

    return rows
      .filter((r) => logFilter === "ALL" || r.category === logFilter)
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.detail.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 120);
  }, [
    logFilter,
    logSearch,
    recentNotifications,
    recentTipLogs,
    recentWebhooks,
    recentPanLogs,
    recentKycLogs,
    recentAuditLogs,
    recentVoiceLogs,
    recentScraperLogs,
    recentEmailLogs,
    recentPushLogs,
  ]);

  if (viewTab === "logs") {
    return (
      <div className="mt-5 overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Unified Integration, Payment, Messaging &amp; Compliance Logs
            </h2>
            <p className="text-xs text-[#64748B]">
              Live audit feed across Cashfree, PineLabs webhooks, SMS, WhatsApp, Gmail/SMTP, Telegram channels &amp; KYC checks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
              <input
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search logs, client, mobile, status..."
                className="rounded-xl border border-[#E2ECEF] bg-white py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
            </div>
          </div>
        </div>
        <div className="p-6">

        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
          {[
            { k: "ALL", label: "All Logs" },
            { k: "SMS_EMAIL_WA", label: "SMS / Email / WhatsApp" },
            { k: "TELEGRAM", label: "Telegram Channels" },
            { k: "WEBHOOKS", label: "Cashfree / PineLabs / Digio Webhooks" },
            { k: "KYC_PAN", label: "PAN & KYC Logs" },
            { k: "VOICE_SCRAPER", label: "AI Voice & Scraper" },
            { k: "EMAIL_PUSH", label: "Email Studio & Push" },
            { k: "AUDIT", label: "Admin Audit Logs" },
          ].map((pill) => (
            <button
              key={pill.k}
              type="button"
              onClick={() => setLogFilter(pill.k as typeof logFilter)}
              className={`rounded-full px-3 py-1 font-bold transition ${
                logFilter === pill.k
                  ? "bg-[#0B5D6B] text-white"
                  : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
              <tr>
                <th className="px-3 py-2.5">Timestamp</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Event / Recipient</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {unifiedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-[#64748B]">
                    No logs matching filter criteria yet.
                  </td>
                </tr>
              ) : (
                unifiedLogs.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F4FAFB]">
                    <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap text-[#64748B]">
                      {new Date(row.time).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2 font-bold text-[#475569]">{row.category}</td>
                    <td className="px-3 py-2 font-semibold text-[#0F172A]">{row.title}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="max-w-xs truncate px-3 py-2 text-[11px] text-[#475569]">
                      {row.detail}
                    </td>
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

  return (
    <div className="mt-5 space-y-6">
      {/* 1. CASHFREE & PINELABS PAYMENT GATEWAYS */}
      {viewTab === "payments" && (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              Payments &amp; Checkout Settlement
            </p>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Payment Gateways (Cashfree &amp; PineLabs)
            </h2>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="cashfree_pg" size={26} />
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Cashfree Payment Gateway
                  </h3>
                  <p className="text-xs text-[#64748B]">{cf?.notes}</p>
                </div>
              </div>
              <StatusBadge status={cf?.mode || "SANDBOX"} />
            </div>
            <div className="p-6">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="font-bold text-[#475569]">Provider Mode</label>
              <select
                value={readField("cashfree_pg", "provider", "sandbox")}
                onChange={(e) => setField("cashfree_pg", "provider", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
              >
                <option value="sandbox">SANDBOX (Test Checkout)</option>
                <option value="cashfree">CASHFREE LIVE / TEST</option>
                <option value="none">DISABLED</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#475569]">Environment</label>
              <select
                value={readField("cashfree_pg", "environment", "sandbox")}
                onChange={(e) => setField("cashfree_pg", "environment", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
              >
                <option value="sandbox">SANDBOX</option>
                <option value="production">PRODUCTION</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#475569]">App ID</label>
              <input
                value={readField("cashfree_pg", "appId")}
                onChange={(e) => setField("cashfree_pg", "appId", e.target.value)}
                placeholder="Cashfree App ID"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">
                Secret Key {cf?.secretStatus?.secretKey?.hasValue ? `(${cf.secretStatus.secretKey.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.cashfree_pg?.secretKey ?? "")}
                onChange={(e) => setField("cashfree_pg", "secretKey", e.target.value)}
                placeholder="Blank keeps existing secret"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-[#475569]">
                Webhook Secret {cf?.secretStatus?.webhookSecret?.hasValue ? `(${cf.secretStatus.webhookSecret.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.cashfree_pg?.webhookSecret ?? "")}
                onChange={(e) => setField("cashfree_pg", "webhookSecret", e.target.value)}
                placeholder="Webhook signature secret"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={busyKey === "cashfree_pg"}
            onClick={() =>
              saveSection(
                "cashfree_pg",
                {
                  provider: readField("cashfree_pg", "provider", "sandbox"),
                  environment: readField("cashfree_pg", "environment", "sandbox"),
                  appId: readField("cashfree_pg", "appId"),
                  ...(edits.cashfree_pg?.secretKey ? { secretKey: edits.cashfree_pg.secretKey } : {}),
                  ...(edits.cashfree_pg?.webhookSecret
                    ? { webhookSecret: edits.cashfree_pg.webhookSecret }
                    : {}),
                },
                "Cashfree PG"
              )
            }
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Save Cashfree PG
          </button>
            </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
          <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B5D6B] text-white">
                <CreditCard className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  PineLabs Payment Gateway
                </h3>
                <p className="text-xs text-[#64748B]">{pl?.notes}</p>
              </div>
            </div>
            <StatusBadge status={pl?.mode || "SANDBOX"} />
          </div>
          <div className="p-6">
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="font-bold text-[#475569]">Provider Mode</label>
              <select
                value={readField("pinelabs_pg", "provider", "sandbox")}
                onChange={(e) => setField("pinelabs_pg", "provider", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
              >
                <option value="sandbox">SANDBOX (Test)</option>
                <option value="pinelabs">PINELABS LIVE</option>
                <option value="none">DISABLED</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#475569]">Environment</label>
              <select
                value={readField("pinelabs_pg", "environment", "sandbox")}
                onChange={(e) => setField("pinelabs_pg", "environment", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
              >
                <option value="sandbox">SANDBOX / UAT</option>
                <option value="production">PRODUCTION</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#475569]">Merchant ID</label>
              <input
                value={readField("pinelabs_pg", "merchantId")}
                onChange={(e) => setField("pinelabs_pg", "merchantId", e.target.value)}
                placeholder="PineLabs Merchant ID"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">
                Access Code {pl?.secretStatus?.accessCode?.hasValue ? `(${pl.secretStatus.accessCode.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.pinelabs_pg?.accessCode ?? "")}
                onChange={(e) => setField("pinelabs_pg", "accessCode", e.target.value)}
                placeholder="Blank keeps existing code"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-[#475569]">
                Secret Key {pl?.secretStatus?.secretKey?.hasValue ? `(${pl.secretStatus.secretKey.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.pinelabs_pg?.secretKey ?? "")}
                onChange={(e) => setField("pinelabs_pg", "secretKey", e.target.value)}
                placeholder="PineLabs Secret / Hashing Key"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={busyKey === "pinelabs_pg"}
            onClick={() =>
              saveSection(
                "pinelabs_pg",
                {
                  provider: readField("pinelabs_pg", "provider", "sandbox"),
                  environment: readField("pinelabs_pg", "environment", "sandbox"),
                  merchantId: readField("pinelabs_pg", "merchantId"),
                  ...(edits.pinelabs_pg?.accessCode ? { accessCode: edits.pinelabs_pg.accessCode } : {}),
                  ...(edits.pinelabs_pg?.secretKey ? { secretKey: edits.pinelabs_pg.secretKey } : {}),
                },
                "PineLabs PG"
              )
            }
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Save PineLabs PG
          </button>
          </div>
        </div>
        </div>

        {/* Auto-Send Payment Policy & Company Bank Wire Details */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#0B5D6B]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Auto-Send Payment Policy &amp; Company Bank Wire Account
                </h3>
                <p className="text-xs text-[#64748B]">
                  Controls automatic payment link dispatch when Admin saves an unpaid client + default Bank Wire details shown in Client Portal.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
              {payPolicy.autoSendPaymentLinkOnSave ? "Auto-Send ON" : "Manual Dispatch Only"}
            </span>
          </div>
          <div className="p-6 text-xs">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 font-bold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={payPolicy.autoSendPaymentLinkOnSave}
                  onChange={(e) =>
                    setPayPolicy((p) => ({ ...p, autoSendPaymentLinkOnSave: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B]"
                />
                Auto-send Payment Link on Save (if Unpaid)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 font-bold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={payPolicy.autoIncludeKycWithPaymentLink}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      autoIncludeKycWithPaymentLink: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B]"
                />
                Send KYC Link Together Automatically
              </label>
              <div>
                <label className="font-bold text-[#475569]">Default Gateway for Unpaid Clients</label>
                <select
                  value={payPolicy.defaultGateway}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      defaultGateway: e.target.value as "CASHFREE" | "PINELABS" | "BANK_WIRE",
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                >
                  <option value="CASHFREE">Cashfree Payment Link</option>
                  <option value="PINELABS">PineLabs Plural Link</option>
                  <option value="BANK_WIRE">Company Bank Wire Transfer</option>
                </select>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="font-bold text-[#475569]">Beneficiary / Account Holder Name</label>
                <input
                  value={payPolicy.bankWire.accountName}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, accountName: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Bank Name</label>
                <input
                  value={payPolicy.bankWire.bankName}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, bankName: e.target.value },
                    }))
                  }
                  placeholder="e.g. HDFC Bank Ltd."
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Bank Account Number</label>
                <input
                  value={payPolicy.bankWire.accountNumber}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, accountNumber: e.target.value },
                    }))
                  }
                  placeholder="e.g. 50200012345678"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">IFSC Code</label>
                <input
                  value={payPolicy.bankWire.ifscCode}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, ifscCode: e.target.value.toUpperCase() },
                    }))
                  }
                  placeholder="e.g. HDFC0000240"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Branch Name</label>
                <input
                  value={payPolicy.bankWire.branchName}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, branchName: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Company UPI ID (Optional)</label>
                <input
                  value={payPolicy.bankWire.upiId}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, upiId: e.target.value },
                    }))
                  }
                  placeholder="e.g. yourcompany@hdfcbank"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="font-bold text-[#475569]">Wire Transfer Instructions to Clients</label>
                <input
                  value={payPolicy.bankWire.instructions}
                  onChange={(e) =>
                    setPayPolicy((p) => ({
                      ...p,
                      bankWire: { ...p.bankWire, instructions: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={busyKey === "payment_policy"}
              onClick={() => void saveCompanyPaymentPolicy()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Save Auto-Send &amp; Company Bank Settings
            </button>
          </div>
        </div>
      </section>
      )}

      {/* 2. SMS GATEWAY & GMAIL / SMTP */}
      {viewTab === "messaging" && (
      <>
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
            Client Notifications &amp; Email Dispatch
          </p>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            SMS Gateway, Gmail &amp; SMTP Server
          </h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="sms" size={26} />
                <div>
                  <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                    SMS Gateway (OTP &amp; Alerts)
                  </h3>
                  <p className="text-xs text-[#64748B]">{sms?.notes}</p>
                </div>
              </div>
              <StatusBadge status={sms?.mode || "SANDBOX"} />
            </div>
            <div className="p-6">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="font-bold text-[#475569]">Provider Mode</label>
              <select
                value={readField("sms", "provider", "sandbox")}
                onChange={(e) => setField("sms", "provider", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
              >
                <option value="sandbox">SANDBOX</option>
                <option value="onextel">ONEXTEL SMS</option>
                <option value="http">HTTP SMS GATEWAY</option>
                <option value="none">DISABLED</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#475569]">Sender ID (DLT Header)</label>
              <input
                value={readField("sms", "senderId", "YOURCO")}
                onChange={(e) => setField("sms", "senderId", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-[#475569]">SMS API URL</label>
              <input
                value={readField("sms", "apiUrl")}
                onChange={(e) => setField("sms", "apiUrl", e.target.value)}
                placeholder="https://api.onextel.in/... or custom HTTP endpoint"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-[#475569]">
                API Key / Token {sms?.secretStatus?.apiKey?.hasValue ? `(${sms.secretStatus.apiKey.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.sms?.apiKey ?? "")}
                onChange={(e) => setField("sms", "apiKey", e.target.value)}
                placeholder="Blank preserves existing API key"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyKey === "sms"}
              onClick={() =>
                saveSection(
                  "sms",
                  {
                    provider: readField("sms", "provider", "sandbox"),
                    senderId: readField("sms", "senderId", "YOURCO"),
                    apiUrl: readField("sms", "apiUrl"),
                    ...(edits.sms?.apiKey ? { apiKey: edits.sms.apiKey } : {}),
                  },
                  "SMS Gateway"
                )
              }
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
            >
              <Save className="h-3.5 w-3.5" /> Save SMS Settings
            </button>
          </div>
          <div className="mt-3 flex gap-2 border-t border-[#E2ECEF] pt-3 text-xs">
            <input
              value={testSmsMobile}
              onChange={(e) => setTestSmsMobile(e.target.value)}
              placeholder="10-digit mobile for Test SMS"
              className="flex-1 rounded-xl border border-[#E2ECEF] px-3 py-1.5"
            />
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/admin/integrations", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "test_sms", toMobile: testSmsMobile }),
                  });
                  const j = await res.json();
                  onFeedback(
                    j.success ? `Test SMS dispatched (${j.result?.status})` : null,
                    j.success ? null : j.error || "SMS test failed"
                  );
                  await onRefresh();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <Send className="h-3 w-3" /> Test SMS
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
          <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
            <div className="flex items-center gap-3">
              <ServiceLogo service="google_gmail" size={26} />
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Gmail &amp; SMTP Outbound Mail
                </h3>
                <p className="text-xs text-[#64748B]">{email?.notes}</p>
              </div>
            </div>
            <StatusBadge status={email?.mode || "SANDBOX"} />
          </div>
          <div className="p-6">
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="font-bold text-[#475569]">Provider Mode</label>
              <select
                value={readField("email", "provider", "smtp")}
                onChange={(e) => setField("email", "provider", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
              >
                <option value="smtp">GMAIL / SMTP LIVE</option>
                <option value="sandbox">SANDBOX OUTBOX</option>
                <option value="none">DISABLED</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-[#475569]">Workspace Gmail Address</label>
              <input
                value={readField("google_gmail", "workspaceEmail", "advisory@yourcompany.com")}
                onChange={(e) => setField("google_gmail", "workspaceEmail", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">SMTP Host</label>
              <input
                value={readField("email", "smtpHost", "smtp.gmail.com")}
                onChange={(e) => setField("email", "smtpHost", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">SMTP Port</label>
              <input
                value={readField("email", "smtpPort", "587")}
                onChange={(e) => setField("email", "smtpPort", e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">SMTP User / Gmail</label>
              <input
                value={readField("email", "smtpUser")}
                onChange={(e) => setField("email", "smtpUser", e.target.value)}
                placeholder="you@gmail.com"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#475569]">
                App Password {email?.secretStatus?.smtpPass?.hasValue ? `(${email.secretStatus.smtpPass.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.email?.smtpPass ?? "")}
                onChange={(e) => setField("email", "smtpPass", e.target.value)}
                placeholder="Google App Password"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-[#475569]">
                Gmail OAuth Refresh Token {gmail?.secretStatus?.refreshToken?.hasValue ? `(${gmail.secretStatus.refreshToken.masked})` : ""}
              </label>
              <input
                type="password"
                value={String(edits.google_gmail?.refreshToken ?? "")}
                onChange={(e) => setField("google_gmail", "refreshToken", e.target.value)}
                placeholder="Optional OAuth refresh token"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setField("email", "provider", "smtp");
                setField("email", "smtpHost", "smtp.gmail.com");
                setField("email", "smtpPort", "587");
                setField("email", "smtpUser", "sapcod.com@gmail.com");
                setField("google_gmail", "workspaceEmail", "sapcod.com@gmail.com");
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#45C4D6]/60 bg-[#E6F7FA] px-3.5 py-2 text-xs font-extrabold text-[#0B5D6B] hover:bg-[#D2EFF4]"
            >
              Use sapcod.com@gmail.com
            </button>
            <button
              type="button"
              disabled={busyKey === "email"}
              onClick={async () => {
                await saveSection(
                  "google_gmail",
                  {
                    provider: "google_gmail",
                    workspaceEmail: readField("google_gmail", "workspaceEmail", "advisory@yourcompany.com"),
                    ...(edits.google_gmail?.refreshToken
                      ? { refreshToken: edits.google_gmail.refreshToken }
                      : {}),
                  },
                  "Gmail Workspace"
                );
                const smtpUserVal = readField("email", "smtpUser").trim();
                const hasPass = Boolean(edits.email?.smtpPass || email?.secretStatus?.smtpPass?.hasValue);
                const selectedProv = readField("email", "provider", "smtp");
                const effectiveProv =
                  selectedProv === "sandbox" && smtpUserVal && hasPass ? "smtp" : selectedProv;
                await saveSection(
                  "email",
                  {
                    provider: effectiveProv,
                    smtpHost: readField("email", "smtpHost", "smtp.gmail.com"),
                    smtpPort: readField("email", "smtpPort", "587"),
                    smtpUser: smtpUserVal,
                    ...(smtpUserVal ? { fromAddress: `SapCod Demo <${smtpUserVal}>` } : {}),
                    ...(edits.email?.smtpPass ? { smtpPass: edits.email.smtpPass } : {}),
                  },
                  "Gmail & SMTP"
                );
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
            >
              <Save className="h-3.5 w-3.5" /> Save Gmail &amp; SMTP
            </button>
          </div>
          <div className="mt-3 flex gap-2 border-t border-[#E2ECEF] pt-3 text-xs">
            <input
              type="email"
              value={testEmailTo}
              onChange={(e) => setTestEmailTo(e.target.value)}
              placeholder="Recipient email for Test Mail"
              className="flex-1 rounded-xl border border-[#E2ECEF] px-3 py-1.5"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/admin/integrations", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "test_email", toEmail: testEmailTo }),
                });
                const j = await res.json();
                onFeedback(
                  j.success ? `Test Email status: ${j.result?.status}` : null,
                  j.success ? null : j.error || "Email test failed"
                );
                await onRefresh();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              <Send className="h-3 w-3" /> Test Email
            </button>
          </div>
          </div>
        </div>
        </div>
      </section>

      {/* 3. WHATSAPP BUSINESS CLOUD & MULTIPLE TELEGRAM CHANNELS */}
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
            Real-Time Advisory Broadcast Channels
          </p>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            WhatsApp Business Gateway &amp; Telegram Multi-Channel
          </h2>
        </div>
      <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
          <div className="flex items-center gap-3">
            <ServiceLogo service="whatsapp" size={26} />
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                WhatsApp Business Gateway (Onboarding &amp; Trade Alerts)
              </h3>
              <p className="text-xs text-[#64748B]">
                {wa?.notes || "Configure Meta WhatsApp Cloud API, Interakt, or custom WhatsApp webhook."}
              </p>
            </div>
          </div>
          <StatusBadge status={wa?.mode || "NOT_CONFIGURED"} />
        </div>
        <div className="p-6">
        <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="font-bold text-[#475569]">Provider Mode</label>
            <select
              value={readField("whatsapp", "provider", "sandbox")}
              onChange={(e) => setField("whatsapp", "provider", e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
            >
              <option value="sandbox">SANDBOX (Test Log)</option>
              <option value="meta_cloud">META WHATSAPP CLOUD API</option>
              <option value="interakt">INTERAKT / WABA</option>
              <option value="http">CUSTOM HTTP GATEWAY</option>
              <option value="none">DISABLED</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-[#475569]">Phone Number ID</label>
            <input
              value={readField("whatsapp", "phoneNumberId")}
              onChange={(e) => setField("whatsapp", "phoneNumberId", e.target.value)}
              placeholder="e.g. 108928172..."
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="font-bold text-[#475569]">WhatsApp API URL</label>
            <input
              value={readField("whatsapp", "apiUrl")}
              onChange={(e) => setField("whatsapp", "apiUrl", e.target.value)}
              placeholder="https://graph.facebook.com/v20.0/.../messages"
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="font-bold text-[#475569]">
              API Token {wa?.secretStatus?.apiToken?.hasValue ? `(${wa.secretStatus.apiToken.masked})` : ""}
            </label>
            <input
              type="password"
              value={String(edits.whatsapp?.apiToken ?? "")}
              onChange={(e) => setField("whatsapp", "apiToken", e.target.value)}
              placeholder="Blank preserves existing token"
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-3 text-xs">
          <div className="flex flex-1 gap-2">
            <input
              value={testWaMobile}
              onChange={(e) => setTestWaMobile(e.target.value)}
              placeholder="10-digit WhatsApp mobile to test"
              className="max-w-xs flex-1 rounded-xl border border-[#E2ECEF] px-3 py-1.5"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/admin/integrations", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "test_whatsapp", toMobile: testWaMobile }),
                });
                const j = await res.json();
                onFeedback(
                  j.success ? `Test WhatsApp dispatched (${j.result?.status})` : null,
                  j.success ? null : j.error || "WhatsApp test failed"
                );
                await onRefresh();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#1EBE5D] bg-[#25D366] px-3 py-1.5 font-bold text-[#071015] transition hover:bg-[#1EBE5D]"
            >
              <Send className="h-3 w-3" /> Test WhatsApp
            </button>
          </div>
          <button
            type="button"
            disabled={busyKey === "whatsapp"}
            onClick={() =>
              saveSection(
                "whatsapp",
                {
                  provider: readField("whatsapp", "provider", "sandbox"),
                  phoneNumberId: readField("whatsapp", "phoneNumberId"),
                  apiUrl: readField("whatsapp", "apiUrl"),
                  ...(edits.whatsapp?.apiToken ? { apiToken: edits.whatsapp.apiToken } : {}),
                },
                "WhatsApp Gateway"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Save WhatsApp Settings
          </button>
        </div>
        </div>
      </div>

      {/* 4. TELEGRAM (MULTIPLE CHANNELS) */}
      <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
          <div className="flex items-center gap-3">
            <ServiceLogo service="telegram" size={26} />
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Telegram Bot &amp; Multiple Broadcast Channels
              </h3>
              <p className="text-xs text-[#64748B]">
                Configure 1 Bot Token + multiple Telegram Channel IDs (<code>-100...</code> or <code>@channel</code>) for live Trade Alerts &amp; Onboarding joins.
              </p>
            </div>
          </div>
          <StatusBadge status={tg?.mode || "NOT_CONFIGURED"} />
        </div>
        <div className="p-6">

        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
          <div>
            <label className="font-bold text-[#475569]">Mode</label>
            <select
              value={readField("telegram", "provider", "telegram")}
              onChange={(e) => setField("telegram", "provider", e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
            >
              <option value="telegram">TELEGRAM LIVE</option>
              <option value="sandbox">SANDBOX</option>
              <option value="none">DISABLED</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-[#475569]">
              Bot Token {tg?.secretStatus?.botToken?.hasValue ? `(${tg.secretStatus.botToken.masked})` : ""}
            </label>
            <input
              type="password"
              value={String(edits.telegram?.botToken ?? "")}
              onChange={(e) => setField("telegram", "botToken", e.target.value)}
              placeholder="123456:ABC..."
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="font-bold text-[#475569]">Primary / Default Channel ID</label>
            <input
              value={readField("telegram", "defaultChatId")}
              onChange={(e) => setField("telegram", "defaultChatId", e.target.value)}
              placeholder="-1001234567890"
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#0F172A]">
              Additional Telegram Channels ({currentTgChannels.length})
            </p>
            <button
              type="button"
              onClick={() =>
                setTgChannelsOverride([
                  ...currentTgChannels,
                  { label: "Nifty / Options Channel", chatId: "-100", active: true },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#084853]"
            >
              <Plus className="h-3 w-3" /> Add Channel
            </button>
          </div>
          <div className="mt-2.5 space-y-2">
            {currentTgChannels.map((ch, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2 text-xs">
                <input
                  value={ch.label}
                  onChange={(e) => {
                    const copy = [...currentTgChannels];
                    copy[idx] = { ...copy[idx], label: e.target.value };
                    setTgChannelsOverride(copy);
                  }}
                  placeholder="Channel Label (e.g. MCX Gold)"
                  className="col-span-5 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5"
                />
                <input
                  value={ch.chatId}
                  onChange={(e) => {
                    const copy = [...currentTgChannels];
                    copy[idx] = { ...copy[idx], chatId: e.target.value };
                    setTgChannelsOverride(copy);
                  }}
                  placeholder="-100... or @channel"
                  className="col-span-5 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const copy = currentTgChannels.filter((_, i) => i !== idx);
                    setTgChannelsOverride(copy);
                  }}
                  className="col-span-2 inline-flex items-center justify-center rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] py-1.5 text-[#E11D48] hover:bg-[#FFF1F2]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-1 gap-2 text-xs">
            <input
              value={testTgChat}
              onChange={(e) => setTestTgChat(e.target.value)}
              placeholder="Chat ID to test (or leave blank for default)"
              className="max-w-xs flex-1 rounded-xl border border-[#E2ECEF] px-3 py-1.5 font-mono"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/admin/integrations", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "test_telegram", chatId: testTgChat }),
                });
                const j = await res.json();
                onFeedback(
                  j.success ? `Test Telegram dispatched (${j.result?.status})` : null,
                  j.success ? null : j.error || "Telegram test failed"
                );
                await onRefresh();
              }}
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              Test Telegram
            </button>
          </div>
          <button
            type="button"
            disabled={busyKey === "telegram"}
            onClick={async () => {
              await saveSection(
                "telegram",
                {
                  provider: readField("telegram", "provider", "telegram"),
                  defaultChatId: readField("telegram", "defaultChatId"),
                  channelsJson: JSON.stringify(currentTgChannels),
                  ...(edits.telegram?.botToken ? { botToken: edits.telegram.botToken } : {}),
                },
                "Telegram Multi-Channel"
              );
              setTgChannelsOverride(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            <Save className="h-3.5 w-3.5" /> Save Telegram &amp; Channels
          </button>
        </div>
        </div>
      </div>
      </section>
      </>
      )}

      {/* 5. GOOGLE DRIVE VAULT & GOOGLE KEEP / NOTES */}
      {viewTab === "workspace_ads" && (
      <>
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
            Cloud Archive &amp; Research Workspace
          </p>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Google Drive &amp; Google Keep Notes
          </h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Google Drive */}
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="google_drive" size={26} />
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">Google Drive Vault</h3>
                  <p className="text-xs text-[#64748B]">{gdrive?.notes}</p>
                </div>
              </div>
              <StatusBadge status={gdrive?.mode || "LIVE"} />
            </div>
            <div className="p-6">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="font-bold text-[#475569]">Status</label>
                  <select
                    value={readField("google_drive", "provider", "google_drive")}
                    onChange={(e) => setField("google_drive", "provider", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                  >
                    <option value="google_drive">ENABLED (GOOGLE DRIVE)</option>
                    <option value="none">DISABLED</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Shared Drive ID</label>
                  <input
                    value={readField("google_drive", "sharedDriveId")}
                    onChange={(e) => setField("google_drive", "sharedDriveId", e.target.value)}
                    placeholder="0AO_SharedDriveId"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-[#475569]">Drive Root / Folder URL</label>
                  <input
                    value={readField("google_drive", "folderUrl", "https://drive.google.com/drive/my-drive")}
                    onChange={(e) => setField("google_drive", "folderUrl", e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Service Account Email</label>
                  <input
                    value={readField("google_drive", "clientEmail")}
                    onChange={(e) => setField("google_drive", "clientEmail", e.target.value)}
                    placeholder="drive-sync@project.iam.gserviceaccount.com"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">
                    Service Secret {gdrive?.secretStatus?.serviceSecret?.hasValue ? `(${gdrive.secretStatus.serviceSecret.masked})` : ""}
                  </label>
                  <input
                    type="password"
                    value={String(edits.google_drive?.serviceSecret ?? "")}
                    onChange={(e) => setField("google_drive", "serviceSecret", e.target.value)}
                    placeholder="Blank keeps saved key"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={busyKey === "google_drive"}
                onClick={() =>
                  saveSection(
                    "google_drive",
                    {
                      provider: readField("google_drive", "provider", "google_drive"),
                      sharedDriveId: readField("google_drive", "sharedDriveId"),
                      folderUrl: readField("google_drive", "folderUrl"),
                      clientEmail: readField("google_drive", "clientEmail"),
                      ...(edits.google_drive?.serviceSecret ? { serviceSecret: edits.google_drive.serviceSecret } : {}),
                    },
                    "Google Drive"
                  )
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                <Save className="h-3.5 w-3.5" /> Save Google Drive
              </button>
            </div>
          </div>

          {/* Google Notes */}
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="google_notes" size={26} />
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">Google Keep &amp; Notes</h3>
                  <p className="text-xs text-[#64748B]">{gnotes?.notes}</p>
                </div>
              </div>
              <StatusBadge status={gnotes?.mode || "LIVE"} />
            </div>
            <div className="p-6">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="font-bold text-[#475569]">Status</label>
                  <select
                    value={readField("google_notes", "provider", "google_notes")}
                    onChange={(e) => setField("google_notes", "provider", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                  >
                    <option value="google_notes">ENABLED (GOOGLE NOTES)</option>
                    <option value="none">DISABLED</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Default Label</label>
                  <input
                    value={readField("google_notes", "defaultLabel", "Your Company Research")}
                    onChange={(e) => setField("google_notes", "defaultLabel", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-[#475569]">Google Notes / Keep Workspace URL</label>
                  <input
                    value={readField("google_notes", "notesBoardUrl", "https://keep.google.com/")}
                    onChange={(e) => setField("google_notes", "notesBoardUrl", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={busyKey === "google_notes"}
                onClick={() =>
                  saveSection(
                    "google_notes",
                    {
                      provider: readField("google_notes", "provider", "google_notes"),
                      defaultLabel: readField("google_notes", "defaultLabel"),
                      notesBoardUrl: readField("google_notes", "notesBoardUrl"),
                    },
                    "Google Keep Notes"
                  )
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                <Save className="h-3.5 w-3.5" /> Save Google Notes
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. GOOGLE ADS & META ADS PLATFORMS */}
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
            Paid Lead Attribution &amp; Conversion Pixels
          </p>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            Google Ads &amp; Meta Ads (Facebook / Instagram)
          </h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Google Ads */}
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="google_ads" size={26} />
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">Google Ads &amp; Lead Forms</h3>
                  <p className="text-xs text-[#64748B]">{gads?.notes}</p>
                </div>
              </div>
              <StatusBadge status={gads?.mode || "SANDBOX"} />
            </div>
            <div className="p-6">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="font-bold text-[#475569]">Provider Mode</label>
                  <select
                    value={readField("google_ads", "provider", "sandbox")}
                    onChange={(e) => setField("google_ads", "provider", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                  >
                    <option value="sandbox">SANDBOX (UTM &amp; Lead Webhook)</option>
                    <option value="google_ads">GOOGLE ADS LIVE API</option>
                    <option value="none">DISABLED</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Customer ID</label>
                  <input
                    value={readField("google_ads", "customerId")}
                    onChange={(e) => setField("google_ads", "customerId", e.target.value)}
                    placeholder="123-456-7890"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Google Tag ID (GTAG)</label>
                  <input
                    value={readField("google_ads", "gtagId")}
                    onChange={(e) => setField("google_ads", "gtagId", e.target.value)}
                    placeholder="AW-XXXXXXXXXX"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">GA4 Measurement ID</label>
                  <input
                    value={readField("google_ads", "ga4MeasurementId")}
                    onChange={(e) => setField("google_ads", "ga4MeasurementId", e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Conversion Label</label>
                  <input
                    value={readField("google_ads", "conversionLabel")}
                    onChange={(e) => setField("google_ads", "conversionLabel", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">
                    Developer Token {gads?.secretStatus?.developerToken?.hasValue ? `(${gads.secretStatus.developerToken.masked})` : ""}
                  </label>
                  <input
                    type="password"
                    value={String(edits.google_ads?.developerToken ?? "")}
                    onChange={(e) => setField("google_ads", "developerToken", e.target.value)}
                    placeholder="Blank keeps saved token"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={busyKey === "google_ads"}
                onClick={() =>
                  saveSection(
                    "google_ads",
                    {
                      provider: readField("google_ads", "provider", "sandbox"),
                      customerId: readField("google_ads", "customerId"),
                      gtagId: readField("google_ads", "gtagId"),
                      ga4MeasurementId: readField("google_ads", "ga4MeasurementId"),
                      conversionLabel: readField("google_ads", "conversionLabel"),
                      ...(edits.google_ads?.developerToken ? { developerToken: edits.google_ads.developerToken } : {}),
                    },
                    "Google Ads"
                  )
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                <Save className="h-3.5 w-3.5" /> Save Google Ads Settings
              </button>
            </div>
          </div>

          {/* Meta Ads */}
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="meta_ads" size={26} />
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">Meta Ads (Facebook &amp; Instagram)</h3>
                  <p className="text-xs text-[#64748B]">{metaAds?.notes}</p>
                </div>
              </div>
              <StatusBadge status={metaAds?.mode || "SANDBOX"} />
            </div>
            <div className="p-6">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="font-bold text-[#475569]">Provider Mode</label>
                  <select
                    value={readField("meta_ads", "provider", "sandbox")}
                    onChange={(e) => setField("meta_ads", "provider", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                  >
                    <option value="sandbox">SANDBOX (Pixel + Lead Webhook)</option>
                    <option value="meta_ads">META MARKETING API LIVE</option>
                    <option value="none">DISABLED</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Ad Account ID</label>
                  <input
                    value={readField("meta_ads", "adAccountId")}
                    onChange={(e) => setField("meta_ads", "adAccountId", e.target.value)}
                    placeholder="act_1234567890"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Meta Pixel ID</label>
                  <input
                    value={readField("meta_ads", "pixelId")}
                    onChange={(e) => setField("meta_ads", "pixelId", e.target.value)}
                    placeholder="123456789012345"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Facebook Page ID</label>
                  <input
                    value={readField("meta_ads", "pageId")}
                    onChange={(e) => setField("meta_ads", "pageId", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">Webhook Verify Token</label>
                  <input
                    value={readField("meta_ads", "verifyToken", "yc-meta-verify-token")}
                    onChange={(e) => setField("meta_ads", "verifyToken", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#475569]">
                    Access Token {metaAds?.secretStatus?.accessToken?.hasValue ? `(${metaAds.secretStatus.accessToken.masked})` : ""}
                  </label>
                  <input
                    type="password"
                    value={String(edits.meta_ads?.accessToken ?? "")}
                    onChange={(e) => setField("meta_ads", "accessToken", e.target.value)}
                    placeholder="Blank keeps saved token"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={busyKey === "meta_ads"}
                onClick={() =>
                  saveSection(
                    "meta_ads",
                    {
                      provider: readField("meta_ads", "provider", "sandbox"),
                      adAccountId: readField("meta_ads", "adAccountId"),
                      pixelId: readField("meta_ads", "pixelId"),
                      pageId: readField("meta_ads", "pageId"),
                      verifyToken: readField("meta_ads", "verifyToken"),
                      ...(edits.meta_ads?.accessToken ? { accessToken: edits.meta_ads.accessToken } : {}),
                    },
                    "Meta Ads"
                  )
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                <Save className="h-3.5 w-3.5" /> Save Meta Ads Settings
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. AI VOICE TELECALLER & REAL WEB DATA SCRAPER */}
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
            Automated Telecalling &amp; Lead Extraction Engines
          </p>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            AI Voice Agent Telephony &amp; Data Scraper APIs
          </h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Voice Agent */}
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-2 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">AI Voice Agent Telecaller</h3>
                <p className="text-xs text-[#64748B]">{voiceAgent?.notes}</p>
              </div>
              <StatusBadge status={voiceAgent?.mode || "SANDBOX"} />
            </div>
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#475569]">Voice Provider</label>
                <select
                  value={readField("voice_agent", "provider", "sandbox")}
                  onChange={(e) => setField("voice_agent", "provider", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                >
                  <option value="sandbox">SANDBOX VOICE SIMULATOR</option>
                  <option value="vapi">VAPI AI VOICE</option>
                  <option value="retell">RETELL AI</option>
                  <option value="twilio">TWILIO VOICE</option>
                  <option value="exotel">EXOTEL TELEPHONY</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[#475569]">Agent / Assistant ID</label>
                <input
                  value={readField("voice_agent", "agentId")}
                  onChange={(e) => setField("voice_agent", "agentId", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Caller ID / Phone Number</label>
                <input
                  value={readField("voice_agent", "callerId")}
                  onChange={(e) => setField("voice_agent", "callerId", e.target.value)}
                  placeholder="+91..."
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">
                  API Key {voiceAgent?.secretStatus?.apiKey?.hasValue ? `(${voiceAgent.secretStatus.apiKey.masked})` : ""}
                </label>
                <input
                  type="password"
                  value={String(edits.voice_agent?.apiKey ?? "")}
                  onChange={(e) => setField("voice_agent", "apiKey", e.target.value)}
                  placeholder="Blank keeps existing secret"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={busyKey === "voice_agent"}
              onClick={() =>
                saveSection(
                  "voice_agent",
                  {
                    provider: readField("voice_agent", "provider", "sandbox"),
                    agentId: readField("voice_agent", "agentId"),
                    callerId: readField("voice_agent", "callerId"),
                    ...(edits.voice_agent?.apiKey ? { apiKey: edits.voice_agent.apiKey } : {}),
                  },
                  "AI Voice Agent"
                )
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
            >
              <Save className="h-3.5 w-3.5" /> Save AI Voice Settings
            </button>
          </div>

          {/* Data Scraper */}
          <div className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-2 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">Google &amp; LinkedIn Data Scraper</h3>
                <p className="text-xs text-[#64748B]">{scraperCfg?.notes}</p>
              </div>
              <StatusBadge status={scraperCfg?.mode || "LIVE"} />
            </div>
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#475569]">Scraper Backend</label>
                <select
                  value={readField("data_scraper", "provider", "public_web")}
                  onChange={(e) => setField("data_scraper", "provider", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                >
                  <option value="public_web">PUBLIC WEB / SEARCH EXTRACTOR</option>
                  <option value="serper">SERPER GOOGLE SEARCH API</option>
                  <option value="google_cse">GOOGLE CUSTOM SEARCH JSON API</option>
                  <option value="apify">APIFY LINKEDIN / GOOGLE ACTOR</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[#475569]">Google CSE CX / Actor ID</label>
                <input
                  value={readField("data_scraper", "searchEngineId")}
                  onChange={(e) => setField("data_scraper", "searchEngineId", e.target.value)}
                  placeholder="Optional CSE CX or Actor ID"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#475569]">
                  API Key {scraperCfg?.secretStatus?.apiKey?.hasValue ? `(${scraperCfg.secretStatus.apiKey.masked})` : ""}
                </label>
                <input
                  type="password"
                  value={String(edits.data_scraper?.apiKey ?? "")}
                  onChange={(e) => setField("data_scraper", "apiKey", e.target.value)}
                  placeholder="Optional API key for higher search quotas"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={busyKey === "data_scraper"}
              onClick={() =>
                saveSection(
                  "data_scraper",
                  {
                    provider: readField("data_scraper", "provider", "public_web"),
                    searchEngineId: readField("data_scraper", "searchEngineId"),
                    ...(edits.data_scraper?.apiKey ? { apiKey: edits.data_scraper.apiKey } : {}),
                  },
                  "Data Scraper"
                )
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
            >
              <Save className="h-3.5 w-3.5" /> Save Scraper Settings
            </button>
          </div>
        </div>
      </section>
      <SapCodDemoSyncSection onFeedback={onFeedback} />
      </>
      )}
    </div>
  );
}

interface DemoVisitorLeadRow {
  id: string;
  fullName: string | null;
  mobile: string;
  email: string;
  otpVerified: boolean;
  feedbackRating: number | null;
  feedbackTags: string | null;
  feedbackComment: string | null;
  nextStepChoice: string | null;
  sapcodSynced: boolean;
  createdAt: string;
}

function SapCodDemoSyncSection({
  onFeedback,
}: {
  onFeedback: (msg: string | null, err?: string | null) => void;
}) {
  const [leads, setLeads] = useState<DemoVisitorLeadRow[]>([]);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadDemoLeads = React.useCallback(async () => {
    try {
      const res = await fetch("/api/demo-gate/leads", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setLeads(json.leads || []);
      setWebhookUrl(json.syncConfig?.webhookUrl || "");
      setHasApiKey(Boolean(json.syncConfig?.hasApiKey));
    } catch {
      // ignore load failure
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadDemoLeads();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadDemoLeads]);

  const handleSaveSync = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/demo-gate/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim(),
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        }),
      });
      if (!res.ok) {
        onFeedback(null, "Failed to save SapCod sync webhook.");
      } else {
        setApiKey("");
        onFeedback("SapCod Demo Sync settings saved securely.");
        await loadDemoLeads();
      }
    } catch {
      onFeedback(null, "Network error while saving SapCod sync settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
        <div>
          <h3 className="text-base font-extrabold text-[#0F172A]">
            SapCod Demo Gate, Webhook Sync &amp; Visitor Feedback
          </h3>
          <p className="text-xs text-[#64748B]">
            Configure external sync to sapcod.com Admin Panel &amp; inspect all OTP-verified demo visitors and exit feedback.
          </p>
        </div>
        <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#0B5D6B]">
          {leads.length} Demo Visitors
        </span>
      </div>

      <div className="space-y-5 p-6">
        <div className="grid gap-3 text-xs sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-6">
            <label className="font-bold text-[#475569]">
              SapCod Admin Webhook URL (receives OTP leads &amp; exit feedback)
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://sapcod.com/api/demo-leads"
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="font-bold text-[#475569]">
              SapCod Bearer API Key {hasApiKey ? "(Saved)" : "(Optional)"}
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={hasApiKey ? "Leave blank to keep saved" : "Bearer token"}
              className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSync}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" /> Save Sync
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#E2ECEF]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
              <tr>
                <th className="px-4 py-3">Visitor</th>
                <th className="px-4 py-3">Mobile &amp; Email</th>
                <th className="px-4 py-3">OTP Status</th>
                <th className="px-4 py-3">Rating &amp; Next Step</th>
                <th className="px-4 py-3">Feedback Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#64748B]">
                    No demo visitors captured yet.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#F4FAFB]/70">
                    <td className="px-4 py-3 font-bold text-[#0F172A]">
                      {lead.fullName || "Demo Visitor"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-[#0B5D6B]">{lead.mobile}</p>
                      <p className="text-[11px] text-[#475569]">{lead.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          lead.otpVerified
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : "bg-[#E6F7FA] text-[#0B5D6B]"
                        }`}
                      >
                        {lead.otpVerified ? "OTP VERIFIED" : "OTP SENT"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {lead.feedbackRating ? (
                        <div>
                          <span className="font-bold text-[#0F172A]">{lead.feedbackRating}/5 ★</span>
                          {lead.nextStepChoice && (
                            <p className="text-[11px] font-semibold text-[#0B5D6B]">
                              {lead.nextStepChoice}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#64748B]">In Demo</span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[11px] text-[#475569]">
                      {lead.feedbackTags && <p className="font-semibold">{lead.feedbackTags}</p>}
                      {lead.feedbackComment && <p className="truncate">{lead.feedbackComment}</p>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
