"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClientShell } from "@/components/ClientShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import {
  formatDate,
  formatDateTime,
  isTipOpenStatus,
  type ClientNotificationItem,
  type PortalResponse,
} from "@/types/client-portal";
import {
  ArrowRight,
  Bell,
  CheckCheck,
  Clock,
  ExternalLink,
  LifeBuoy,
  Megaphone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";

const CATEGORY_META: Record<
  string,
  { label: string; border: string; pill: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  TRADE_ALERT: {
    label: "Live Trade Alert",
    border: "border-l-[#0B5D6B]",
    pill: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#E2ECEF]",
    Icon: Zap,
  },
  MARKET_UPDATE: {
    label: "Market Desk",
    border: "border-l-[#0B5D6B]",
    pill: "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]",
    Icon: TrendingUp,
  },
  PLAN_ALERT: {
    label: "Plan & Renewal",
    border: "border-l-[#45C4D6]",
    pill: "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]",
    Icon: Wallet,
  },
  ANNOUNCEMENT: {
    label: "Announcement",
    border: "border-l-[#0B5D6B]",
    pill: "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]",
    Icon: Megaphone,
  },
  PROMO: {
    label: "Special Offer",
    border: "border-l-[#0B5D6B]",
    pill: "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]",
    Icon: Sparkles,
  },
};

function getCategoryStyle(category: string, priority: string) {
  const key = String(category || "").toUpperCase();
  const base = CATEGORY_META[key] || {
    label: key ? key.replace(/_/g, " ") : "Update",
    border: "border-l-slate-500",
    pill: "bg-[#F4FAFB] text-[#475569] ring-1 ring-[#E2ECEF]",
    Icon: Bell,
  };
  if (priority === "URGENT" || priority === "HIGH") {
    return {
      ...base,
      border: "border-l-[#0B5D6B]",
    };
  }
  return base;
}

export default function ClientNotificationsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [portal, setPortal] = useState<PortalResponse | null>(null);
  const [filterMode, setFilterMode] = useState<"ALL" | "UNREAD" | "HIGH" | "READ">("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [lastSyncedIst, setLastSyncedIst] = useState("Live");
  const [busy, setBusy] = useState(false);

  const loadNotifications = useCallback(
    async (withSpinner = false) => {
      if (withSpinner) setRefreshing(true);
      try {
        const res = await fetch("/api/client/portal", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/client/login");
          return;
        }
        const j = (await res.json()) as PortalResponse;
        if (res.ok) {
          setPortal(j);
          setLastSyncedIst(
            new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              timeZone: "Asia/Kolkata",
            })
          );
        }
      } finally {
        setLoading(false);
        if (withSpinner) setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadNotifications(false);
    }, 0);
    return () => clearTimeout(id);
  }, [loadNotifications]);

  // Real-time notification polling every 5 seconds
  useEffect(() => {
    const id = setInterval(() => {
      void loadNotifications(false);
    }, 5000);
    return () => clearInterval(id);
  }, [loadNotifications]);

  const markRead = async (recipientId?: string) => {
    setBusy(true);
    try {
      await fetch("/api/notifications/push", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          recipientId ? { action: "mark_read", recipientId } : { action: "mark_all_read" }
        ),
      });
      await loadNotifications(false);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/client/auth", { method: "DELETE" });
    router.replace("/client/login");
  };

  const items: ClientNotificationItem[] = useMemo(() => portal?.notifications || [], [portal]);
  const unreadCount = items.filter((i) => !i.isRead).length;
  const readCount = items.length - unreadCount;
  const urgentCount = items.filter((i) => i.priority === "URGENT" || i.priority === "HIGH").length;
  const tradeAlertCount = items.filter(
    (i) => i.category === "TRADE_ALERT" || i.category === "MARKET_UPDATE"
  ).length;
  const readRatePct = items.length > 0 ? Math.round((readCount / items.length) * 100) : 100;

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const k = String(item.category || "GENERAL").toUpperCase();
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([category, count]) => ({
        category,
        count,
        pct: items.length > 0 ? Math.round((count / items.length) * 100) : 0,
        meta: getCategoryStyle(category, "NORMAL"),
      }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      if (filterMode === "UNREAD" && n.isRead) return false;
      if (filterMode === "READ" && !n.isRead) return false;
      if (filterMode === "HIGH" && n.priority !== "URGENT" && n.priority !== "HIGH") return false;
      if (categoryFilter !== "ALL" && String(n.category).toUpperCase() !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.message.toLowerCase().includes(q) &&
        !n.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, filterMode, categoryFilter, search]);

  if (loading || !portal?.client) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7f9]">
        <div className="flex items-center gap-3 rounded-3xl border border-[#E2ECEF]/80 bg-white px-6 py-4 shadow-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0B5D6B]" /> <span className="text-sm font-medium text-[#475569]">
            Loading Push Notifications Inbox...
          </span>
        </div>
      </div>
    );
  }

  const { client, subscriptions, tips, supportThreads } = portal;
  const openTips = tips.filter((t) => isTipOpenStatus(t.outcomeStatus));
  const openSupport = supportThreads.filter((s) => s.status !== "RESOLVED");
  const activeSubs = subscriptions.filter((s) => !s.isDraft);
  const nearestSub = activeSubs
    .filter((s) => !s.isPaused && s.daysRemaining !== null)
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999))[0];
  const latestTip = openTips[0] || tips[0] || null;

  return (
    <ClientShell
      client={client}
      activeSection="notifications"
      badges={{
        openTipsCount: openTips.length,
        openSupportCount: openSupport.length,
        unreadNotifications: unreadCount,
      }}
      onLogout={handleLogout}
    >
      <div className="space-y-5">
        <AdminPageHeader
          title="Real-Time Push Notifications & Alert Center"
          badge={unreadCount > 0 ? `${unreadCount} Unread Alerts` : "All Alerts Caught Up"}
          badgePulse={unreadCount > 0}
          description="Live trade call dispatches, SL/target follow-up pushes, subscription renewal alerts, and official SEBI announcements synced from Admin."
          actions={
            <>
              <Link
                href="/client?tab=tips"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] shadow-2xs hover:bg-[#E6F7FA]"
              >
                <Zap className="h-3.5 w-3.5" />
                Live Tips ({openTips.length} Open)
              </Link>
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void loadNotifications(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#0B5D6B] ${refreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void markRead()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#084853] disabled:opacity-60"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark All Read ({unreadCount})
                </button>
              )}
            </>
          }
        />

        <AdminTelemetryStrip
          tiles={[
            {
              label: "Total Inbox Alerts",
              value: items.length,
              sub: `${readCount} read · ${unreadCount} unread`,
              accent: "emerald",
            },
            {
              label: "Unread Action Alerts",
              value: unreadCount,
              sub: `${readRatePct}% inbox acknowledgment rate`,
              accent: unreadCount > 0 ? "amber" : "emerald",
            },
            {
              label: "High / Urgent Alerts",
              value: urgentCount,
              sub: "Time-sensitive advisory pushes",
              accent: urgentCount > 0 ? "rose" : "sky",
            },
            {
              label: "Trade & Market Alerts",
              value: tradeAlertCount,
              sub: `${openTips.length} active calls live`,
              accent: "cyan",
            },
            {
              label: "Real-Time Heartbeat",
              value: "Live 5s",
              sub: `Last sync: ${lastSyncedIst} IST`,
              accent: "emerald",
            },
          ]}
        />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Left 8 Cols: Searchable Multi-Filter Alert Feed */}
          <div className="space-y-4 xl:col-span-8">
            <div className="space-y-3 rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { k: "ALL" as const, label: `All (${items.length})` },
                    { k: "UNREAD" as const, label: `Unread (${unreadCount})` },
                    { k: "HIGH" as const, label: `High / Urgent (${urgentCount})` },
                    { k: "READ" as const, label: `Read (${readCount})` },
                  ].map((p) => (
                    <button
                      key={p.k}
                      type="button"
                      onClick={() => setFilterMode(p.k)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        filterMode === p.k
                          ? "bg-[#0B5D6B] text-white shadow-2xs"
                          : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title or message..."
                    className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {categoryBreakdown.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E2ECEF] pt-2.5">
                  <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Categories:
                  </span>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("ALL")}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                      categoryFilter === "ALL"
                        ? "bg-[#0B5D6B] text-white"
                        : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E2ECEF]"
                    }`}
                  >
                    All Types
                  </button>
                  {categoryBreakdown.map((c) => (
                    <button
                      key={c.category}
                      type="button"
                      onClick={() => setCategoryFilter(c.category)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        categoryFilter === c.category
                          ? "bg-[#0B5D6B] text-white"
                          : "bg-[#F4FAFB] text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
                      }`}
                    >
                      {c.meta.label} ({c.count})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E2ECEF] bg-white p-12 text-center">
                <Bell className="mx-auto h-8 w-8 text-[#E2ECEF]" />
                <p className="mt-2 text-sm font-bold text-[#475569]">
                  No notifications match your filter
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {items.length === 0
                    ? "Live market calls, plan reminders, and Admin broadcasts will appear here in real time."
                    : "Try resetting your search query or status filter above."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((n) => {
                  const style = getCategoryStyle(n.category, n.priority);
                  const CatIcon =
                    n.priority === "URGENT" || n.priority === "HIGH" ? ShieldAlert : style.Icon;
                  return (
                    <div
                      key={n.recipientId}
                      className={`rounded-2xl border border-l-4 bg-white p-4 shadow-2xs transition hover:shadow-sm ${style.border} ${
                        n.isRead
                          ? "border-[#E2ECEF]/90"
                          : "border-[#45C4D6] ring-1 ring-[#E2ECEF]/80"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              n.priority === "URGENT" || n.priority === "HIGH"
                                ? "bg-[#FFF1F2] text-[#E11D48]"
                                : "bg-[#E6F7FA] text-[#0B5D6B]"
                            }`}
                          >
                            <CatIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              {!n.isRead && (
                                <span
                                  className="h-2 w-2 animate-pulse rounded-full bg-[#0B5D6B]" title="Unread Alert"
                                />
                              )}
                              <h2 className="text-sm font-extrabold text-[#0F172A]">{n.title}</h2>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${style.pill}`}>
                                {style.label}
                              </span>
                              {(n.priority === "URGENT" || n.priority === "HIGH") && (
                                <span className="rounded-full bg-[#FFF1F2] px-2 py-0.5 text-[10px] font-extrabold text-[#E11D48]">
                                  {n.priority}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                              <Clock className="h-3 w-3" />
                              {formatDateTime(n.deliveredAt)} IST
                              {n.readAt ? ` · Read ${formatDateTime(n.readAt)}` : ""}
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap rounded-xl bg-[#F4FAFB] px-3.5 py-2.5 text-xs leading-relaxed text-[#475569]">
                        {n.message}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <div>
                          {n.ctaUrl && (
                            <Link
                              href={n.ctaUrl}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6F7FA] px-3 py-1.5 text-[11px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF] transition hover:bg-[#E6F7FA]"
                            >
                              {n.ctaLabel || "Open Related Section"}
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                        {!n.isRead ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void markRead(n.recipientId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA] disabled:opacity-60"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark as Read
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B]">
                            <CheckCheck className="h-3.5 w-3.5" />
                            Acknowledged
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 4 Cols: Informational Alert Breakdown & Live Account Watchlist */}
          <div className="space-y-4 xl:col-span-4">
            {/* Category Breakdown & Read Rate */}
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0F172A]">Alert Distribution Digest</h3>
                <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
                  {readRatePct}% Read
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                <div
                  className="h-full rounded-full bg-[#0B5D6B] transition-all"
                  style={{ width: `${readRatePct}%` }}
                />
              </div>

              <div className="mt-4 space-y-2.5">
                {categoryBreakdown.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No alert categories logged yet.</p>
                ) : (
                  categoryBreakdown.map((c) => (
                    <div key={c.category} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#475569]">{c.meta.label}</span>
                        <span className="font-mono font-bold text-[#0F172A]">
                          {c.count} ({c.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                        <div
                          className="h-full rounded-full bg-[#0B5D6B]"
                          style={{ width: `${c.pct}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            {/* Latest Live Market Tip Watch Card */}
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                  <Zap className="h-4 w-4 text-[#0B5D6B]" />
                  Latest Advisory Signal
                </h3>
                <Link
                  href="/client?tab=tips"
                  className="text-xs font-bold text-[#0B5D6B] hover:underline"
                >
                  Open Tips →
                </Link>
              </div>
              {latestTip ? (
                <div className="mt-3 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-[#0F172A]">
                      {latestTip.action} {latestTip.symbol}
                    </span>
                    <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                      {latestTip.outcomeStatus.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#475569]">
                    Entry: ₹{latestTip.entryPrice ?? "—"} · SL: ₹{latestTip.stopLoss ?? "—"} · T1: ₹
                    {latestTip.target1 ?? "—"}
                  </p>
                  <p className="mt-1 text-[10px] text-[#64748B]">
                    {latestTip.tipCode} · {formatDateTime(latestTip.dispatchedAt)}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#64748B]">No active research calls yet.</p>
              )}
            </div>

            {/* Account Compliance & Subscription Reminder Watchlist */}
            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-extrabold text-[#0F172A]">Account &amp; Plan Watchlist</h3>
              <div className="mt-3 space-y-2.5 text-xs">
                <Link
                  href="/client?tab=plans"
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3.5 py-2.5 transition hover:border-[#084853]"
                >
                  <div className="flex items-center gap-2.5">
                    <Wallet className="h-4 w-4 text-[#0B5D6B]" />
                    <div>
                      <p className="font-bold text-[#0F172A]">
                        {nearestSub ? nearestSub.packageName : "Subscription Plans"}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {nearestSub
                          ? `Ends ${formatDate(nearestSub.endDate)} (${Math.max(0, nearestSub.daysRemaining ?? 0)}d left)`
                          : `${activeSubs.length} subscribed plan(s)`}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" />
                </Link>

                <Link
                  href="/client?tab=kyc"
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3.5 py-2.5 transition hover:border-[#084853]"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck
                      className={`h-4 w-4 ${
                        client.kycCompleted && client.agreementSigned
                          ? "text-[#0B5D6B]"
                          : "text-[#0B5D6B]"
                      }`}
                    />
                    <div>
                      <p className="font-bold text-[#0F172A]">SEBI KYC &amp; Agreement</p>
                      <p className="text-[11px] text-[#64748B]">
                        {client.kycCompleted && client.agreementSigned
                          ? "Verified & signed cleanly"
                          : "Review KYC or agreement status"}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" />
                </Link>

                <Link
                  href="/client?tab=support"
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3.5 py-2.5 transition hover:border-[#084853]"
                >
                  <div className="flex items-center gap-2.5">
                    <LifeBuoy className="h-4 w-4 text-[#0B5D6B]" />
                    <div>
                      <p className="font-bold text-[#0F172A]">Client Support Desk</p>
                      <p className="text-[11px] text-[#64748B]">
                        {openSupport.length > 0
                          ? `${openSupport.length} active conversation(s)`
                          : "Direct chat with Advisory Team"}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ClientShell>
  );
}
