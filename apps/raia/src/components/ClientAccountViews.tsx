"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import type { PortalResponse, PortalSection, SubscriptionItem } from "@/types/client-portal";
import {
  formatDate,
  formatDateTime,
  formatInr,
  formatInrSigned,
  isTipOpenStatus,
} from "@/types/client-portal";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  IndianRupee,
  Layers,
  LifeBuoy,
  Loader2,
  Lock,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Wallet,
  Zap,
} from "lucide-react";

type SectionSetter = (section: Exclude<PortalSection, "notifications">) => void;

export function EquityCurveSvg({
  points,
}: {
  points: PortalResponse["tradeJournalStats"]["equityCurve"];
}) {
  const svg = useMemo(() => {
    if (!points || points.length === 0) return null;
    const width = 580;
    const height = 148;
    const vals = [0, ...points.map((p) => p.cumulativePnl)];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const padX = 14;
    const padY = 16;
    const coords = vals.map((v, idx) => {
      const x =
        vals.length === 1 ? width / 2 : (idx / (vals.length - 1)) * (width - padX * 2) + padX;
      const y = height - padY - ((v - min) / span) * (height - padY * 2);
      return { x, y };
    });
    const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const zeroY = height - padY - ((0 - min) / span) * (height - padY * 2);
    const areaPath = [
      `M ${coords[0].x.toFixed(1)},${height - padY}`,
      ...coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`),
      `L ${coords[coords.length - 1].x.toFixed(1)},${height - padY}`,
      "Z",
    ].join(" ");
    const lastVal = vals[vals.length - 1];
    return {
      width,
      height,
      polyPoints,
      areaPath,
      zeroY,
      isPositive: lastVal >= 0,
      lastPoint: coords[coords.length - 1],
    };
  }, [points]);

  if (!svg) {
    return (
      <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[#E2ECEF] bg-[#F4FAFB] text-xs text-[#64748B]">
        Log closed trades in your Trade Journal to plot your personal equity curve.
      </div>
    );
  }

  const strokeColor = svg.isPositive ? "#059669" : "#E11D48";

  return (
    <svg
      viewBox={`0 0 ${svg.width} ${svg.height}`}
      className="h-36 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2"
    >
      <line
        x1="14"
        y1={svg.zeroY}
        x2={svg.width - 14}
        y2={svg.zeroY}
        stroke="#e2e8f0"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <path d={svg.areaPath} fill={strokeColor} fillOpacity="0.12" />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={svg.polyPoints}
      />
      <circle
        cx={svg.lastPoint.x}
        cy={svg.lastPoint.y}
        r="4"
        fill={strokeColor}
        stroke="#ffffff"
        strokeWidth="2"
      />
    </svg>
  );
}

export function ClientOverviewView({
  data,
  refreshing,
  onRefresh,
  onNavigate,
}: {
  data: PortalResponse;
  refreshing: boolean;
  onRefresh: () => void;
  onNavigate: SectionSetter;
}) {
  const { client, pauseRules, tradeJournalStats, paymentsSummary } = data;
  const activeSubs = useMemo(
    () => data.subscriptions.filter((s) => !s.isDraft),
    [data.subscriptions]
  );
  const runningSubs = activeSubs.filter((s) => !s.isPaused && (s.daysRemaining ?? 0) >= 0);
  const pausedSubs = activeSubs.filter((s) => s.isPaused);
  const nearestSub = runningSubs
    .filter((s) => s.daysRemaining !== null)
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999))[0];

  const openTipsCount = data.tips.filter((t) => isTipOpenStatus(t.outcomeStatus)).length;
  const bookedTipsCount = data.tips.filter((t) =>
    ["TARGET_1_HIT", "TARGET_2_HIT", "PROFIT_BOOKED"].includes(t.outcomeStatus)
  ).length;
  const followUpsCount = data.tips.reduce((acc, t) => acc + (t.followUps?.length || 0), 0);
  const openThreads = data.supportThreads.filter((t) => t.status !== "RESOLVED");

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={`Welcome, ${client.fullName}`}
        badge={`SEBI Account · ${client.registrationId}`}
        badgePulse
        description="Unified client command view — live market tips, active plans & pause controls, KYC & executed agreement vault, personal trade journal, and affiliate rewards."
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate("tips")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] shadow-2xs transition hover:bg-[#E6F7FA]"
            >
              <Zap className="h-3.5 w-3.5" />
              Live Tips ({data.tips.length})
            </button>
            <Link
              href="/client/notifications"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB]"
            >
              <Bell className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Alerts
              {data.unreadNotificationsCount > 0 && (
                <span className="rounded-full bg-[#45C4D6] px-1.5 py-0.5 text-[10px] font-black text-[#0F172A]">
                  {data.unreadNotificationsCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#0B5D6B] ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </>
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Active Advisory Plans",
            value: `${runningSubs.length} / ${activeSubs.length}`,
            sub: nearestSub
              ? `Next expiry in ${Math.max(0, nearestSub.daysRemaining ?? 0)} days`
              : pausedSubs.length > 0
                ? `${pausedSubs.length} paused plan(s)`
                : "No running subscription",
            accent: "emerald",
          },
          {
            label: "Net Paid & GST Vault",
            value: formatInr(paymentsSummary.netPaid),
            sub: `${data.invoices.length} verified GST invoices · ${paymentsSummary.paymentsCount} txns`,
            accent: "amber",
          },
          {
            label: "Journal Realized P&L",
            value: formatInrSigned(tradeJournalStats.totalPnl),
            sub: `${tradeJournalStats.winRatePct}% win rate · ${tradeJournalStats.totalTrades} trades`,
            accent: tradeJournalStats.totalPnl >= 0 ? "sky" : "rose",
          },
          {
            label: "Market Tips & Updates",
            value: `${data.tips.length} Calls`,
            sub: `${openTipsCount} open · ${followUpsCount} live follow-up alerts`,
            accent: "cyan",
          },
          {
            label: "Affiliate Earnings",
            value: data.affiliate ? formatInr(data.affiliate.totalCommissionEarned) : "Join 1-Click",
            sub: data.affiliate
              ? `${data.affiliate.status} · ${data.affiliate.completeRegistrations} conversions`
              : "15% partner referral program",
            accent: "emerald",
          },
        ]}
      />

      {/* Urgent Action Triage Strip — Identical Admin Dashboard Pattern */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => onNavigate("kyc")}
          className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-left text-xs shadow-2xs transition hover:border-[#45C4D6]"
        >
          <div>
            <p className="text-[10px] font-bold uppercase text-[#64748B]">SEBI KYC</p>
            <p
              className={`mt-0.5 text-sm font-black ${
                client.kycCompleted ? "text-[#0B5D6B]" : "text-[#0B5D6B]"
              }`}
            >
              {client.kycCompleted ? "Verified" : "Pending"}
            </p>
          </div>
          <ShieldCheck
            className={`h-4 w-4 ${client.kycCompleted ? "text-[#0B5D6B]" : "text-[#0B5D6B]"}`}
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("kyc")}
          className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-left text-xs shadow-2xs transition hover:border-[#45C4D6]"
        >
          <div>
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Agreement</p>
            <p
              className={`mt-0.5 text-sm font-black ${
                client.agreementSigned ? "text-[#0B5D6B]" : "text-[#0B5D6B]"
              }`}
            >
              {client.agreementSigned
                ? `Signed v${data.agreement?.currentVersion || 1}`
                : "Pending"}
            </p>
          </div>
          <FileCheck2 className="h-4 w-4 text-[#0B5D6B]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("plans")}
          className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-left text-xs shadow-2xs transition hover:border-slate-400"
        >
          <div>
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Self Pause</p>
            <p className="mt-0.5 text-sm font-black text-[#0F172A]">
              {pausedSubs.length > 0
                ? `${pausedSubs.length} Paused`
                : pauseRules.allowClientSelfPause
                  ? "Enabled"
                  : "Admin Only"}
            </p>
          </div>
          <PauseCircle className="h-4 w-4 text-[#475569]" />
        </button>

        <Link
          href="/client/notifications"
          className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-left text-xs shadow-2xs transition hover:border-[#45C4D6]"
        >
          <div>
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Push Alerts</p>
            <p className="mt-0.5 text-sm font-black text-[#0B5D6B]">
              {data.unreadNotificationsCount} Unread
            </p>
          </div>
          <Bell className="h-4 w-4 text-[#0B5D6B]" />
        </Link>

        <button
          type="button"
          onClick={() => onNavigate("support")}
          className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-left text-xs shadow-2xs transition hover:border-[#45C4D6]"
        >
          <div>
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Support Desk</p>
            <p className="mt-0.5 text-sm font-black text-[#0B5D6B]">
              {openThreads.length > 0 ? `${openThreads.length} Open` : "24×7 Ready"}
            </p>
          </div>
          <LifeBuoy className="h-4 w-4 text-[#0B5D6B]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("affiliate")}
          className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-left text-xs shadow-2xs transition hover:border-[#45C4D6]"
        >
          <div>
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Affiliate</p>
            <p className="mt-0.5 text-sm font-black text-[#0B5D6B]">
              {data.affiliate ? data.affiliate.status : "Join 1-Click"}
            </p>
          </div>
          <Award className="h-4 w-4 text-[#0B5D6B]" />
        </button>
      </div>

      {/* 4-Pillar Client Pulse Cards — Identical Admin Module Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("plans")}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#084853]/50 hover:shadow-md"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                {runningSubs.length} RUNNING · {pausedSubs.length} PAUSED
              </span>
              <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                Advisory Plans &amp; Pause
              </h2>
            </div>
            <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 grid w-full grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
            <div>
              <p className="font-extrabold text-[#0F172A]">{activeSubs.length}</p>
              <p className="text-[10px] text-[#64748B]">Total</p>
            </div>
            <div>
              <p className="font-extrabold text-[#0B5D6B]">
                {nearestSub ? `${Math.max(0, nearestSub.daysRemaining ?? 0)}d` : "—"}
              </p>
              <p className="text-[10px] text-[#64748B]">Days Left</p>
            </div>
            <div>
              <p className="font-extrabold text-[#E11D48]">{pauseRules.maxPausesPerSubscription}</p>
              <p className="text-[10px] text-[#64748B]">Max Pauses</p>
            </div>
          </div>
          <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
            Manage Plans &amp; Pause Rules <ArrowRight className="h-3 w-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("tips")}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#0B5D6B]">
                {openTipsCount} OPEN · {followUpsCount} UPDATES
              </span>
              <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">Live Market Tips</h2>
            </div>
            <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
              <Zap className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 grid w-full grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
            <div>
              <p className="font-extrabold text-[#0F172A]">{data.tips.length}</p>
              <p className="text-[10px] text-[#64748B]">Signals</p>
            </div>
            <div>
              <p className="font-extrabold text-[#0B5D6B]">{bookedTipsCount}</p>
              <p className="text-[10px] text-[#64748B]">Targets Hit</p>
            </div>
            <div>
              <p className="font-extrabold text-[#0B5D6B]">{followUpsCount}</p>
              <p className="text-[10px] text-[#64748B]">Follow-Ups</p>
            </div>
          </div>
          <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
            View Timestamped Signals &amp; Logs <ArrowRight className="h-3 w-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("journal")}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                {tradeJournalStats.winRatePct}% WIN RATE
              </span>
              <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">Trade Journal Ledger</h2>
            </div>
            <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 grid w-full grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
            <div>
              <p className="font-extrabold text-[#0F172A]">{tradeJournalStats.totalTrades}</p>
              <p className="text-[10px] text-[#64748B]">Trades</p>
            </div>
            <div>
              <p className="font-extrabold text-[#0B5D6B]">{tradeJournalStats.winningTrades}</p>
              <p className="text-[10px] text-[#64748B]">Wins</p>
            </div>
            <div>
              <p className="font-extrabold text-[#E11D48]">{tradeJournalStats.losingTrades}</p>
              <p className="text-[10px] text-[#64748B]">Losses</p>
            </div>
          </div>
          <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
            Log Trades &amp; Equity Curve <ArrowRight className="h-3 w-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("billing")}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                {data.invoices.length} GST INVOICES READY
              </span>
              <h2 className="mt-2 text-sm font-extrabold text-[#0F172A]">SEBI Vault &amp; Billing</h2>
            </div>
            <span className="rounded-xl bg-[#E6F7FA] p-2 text-[#0B5D6B]">
              <FileText className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 grid w-full grid-cols-3 gap-2 rounded-xl bg-[#F4FAFB] p-2.5 text-center text-[11px]">
            <div>
              <p className="font-extrabold text-[#0B5D6B]">
                {client.panVerified ? "YES" : "NO"}
              </p>
              <p className="text-[10px] text-[#64748B]">PAN OK</p>
            </div>
            <div>
              <p className="font-extrabold text-[#0B5D6B]">
                {client.agreementSigned ? "SIGNED" : "PENDING"}
              </p>
              <p className="text-[10px] text-[#64748B]">Agreement</p>
            </div>
            <div>
              <p className="font-extrabold text-[#0F172A]">{data.invoices.length}</p>
              <p className="text-[10px] text-[#64748B]">PDFs</p>
            </div>
          </div>
          <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] group-hover:underline">
            Download GST PDFs &amp; Receipts <ArrowRight className="h-3 w-3" />
          </p>
        </button>
      </div>

      {/* Two-Column Executive Analytics + Activity Feed Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          {/* Personal Equity Performance Card */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Personal Trade Journal Performance
                </h3>
                <p className="text-xs text-[#64748B]">
                  Best trade: {formatInr(tradeJournalStats.bestTradePnl)} · Worst:{" "}
                  {formatInr(tradeJournalStats.worstTradePnl)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("journal")}
                className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                Open Journal →
              </button>
            </div>
            <div className="mt-3">
              <EquityCurveSvg points={tradeJournalStats.equityCurve} />
            </div>
          </div>

          {/* Latest Market Tips Preview */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Recent Live Advisory Signals
                </h3>
                <p className="text-xs text-[#64748B]">
                  Latest calls matched to your active research plans
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("tips")}
                className="text-xs font-bold text-[#0B5D6B] hover:underline"
              >
                All {data.tips.length} Calls →
              </button>
            </div>

            {data.tips.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-[#E2ECEF] p-6 text-center text-xs text-[#64748B]">
                No market tips dispatched for your subscribed plans yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.tips.slice(0, 3).map((tip) => {
                  const latestFu = tip.followUps?.[0];
                  return (
                    <div
                      key={tip.id}
                      className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-black text-white ${
                              tip.action === "BUY" ? "bg-[#059669]" : "bg-[#E11D48]"
                            }`}
                          >
                            {tip.action}
                          </span>
                          <span className="font-extrabold text-[#0F172A]">{tip.symbol}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#475569] ring-1 ring-[#E2ECEF]">
                            {tip.packageName}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          {formatDateTime(tip.dispatchedAt)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#475569]">
                        <span>
                          Entry:{" "}
                          <strong>
                            {tip.entryRangeText || (tip.entryPrice ? `₹${tip.entryPrice}` : "—")}
                          </strong>
                        </span>
                        <span className="text-[#E11D48]">
                          SL: <strong>{tip.stopLoss ? `₹${tip.stopLoss}` : "—"}</strong>
                        </span>
                        <span className="text-[#059669]">
                          Target:{" "}
                          <strong>
                            {tip.target1 ? `₹${tip.target1}` : "—"}
                            {tip.target2 ? ` / ₹${tip.target2}` : ""}
                          </strong>
                        </span>
                        <span>
                          Status: <strong>{tip.outcomeStatus.replace(/_/g, " ")}</strong>
                        </span>
                      </div>
                      {latestFu && (
                        <p className="mt-2 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] font-semibold text-[#0B5D6B]">
                          Latest Update ({formatDateTime(latestFu.createdAt)}): {latestFu.headline} —{" "}
                          {latestFu.message}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Subscription Countdown, Profile Summary & Notifications */}
        <div className="space-y-5 xl:col-span-5">
          {data.activePaymentLink &&
            (data.activePaymentLink.paymentStatus !== "PAID" ||
              data.activePaymentLink.postSuccessFailed) && (
              <div
                className={`rounded-2xl border p-5 shadow-xs ${
                  data.activePaymentLink.postSuccessFailed ||
                  data.activePaymentLink.paymentStatus === "FAILED"
                    ? "border-[#E11D48]/30 bg-[#FFF1F2]"
                    : "border-[#45C4D6] bg-[#E6F7FA]"
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    data.activePaymentLink.postSuccessFailed ||
                    data.activePaymentLink.paymentStatus === "FAILED"
                      ? "bg-[#FFF1F2] text-[#E11D48]"
                      : "bg-[#E6F7FA] text-[#0B5D6B]"
                  }`}
                >
                  <IndianRupee className="h-3 w-3" />
                  {data.activePaymentLink.postSuccessFailed
                    ? "POST-SUCCESS PAYMENT FAILURE"
                    : `${data.activePaymentLink.gatewayProvider || "ADMIN"} PAYMENT REQUEST`}
                </span>
                <h3 className="mt-2 text-sm font-black text-[#0F172A]">
                  Payable Fee: {formatInr(data.activePaymentLink.remainingAmount || 0)}
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Status:{" "}
                  <strong>
                    {data.activePaymentLink.paymentLinkStatus || data.activePaymentLink.paymentStatus}
                  </strong>
                  {data.activePaymentLink.failureReason
                    ? ` · ${data.activePaymentLink.failureReason}`
                    : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {data.activePaymentLink.paymentLinkUrl && (
                    <a
                      href={data.activePaymentLink.paymentLinkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#084853]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {data.activePaymentLink.gatewayProvider === "BANK_WIRE"
                        ? "View Bank Wire & Submit UTR"
                        : "Pay Now"}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate("billing")}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                  >
                    Billing &amp; Logs →
                  </button>
                </div>
              </div>
            )}

          {(data.activeOnboardingLink ||
            (!client.kycCompleted && data.kyc?.authorizationUrl) ||
            (!client.agreementSigned && data.agreement?.signingUrl)) && (
            <div className="rounded-2xl border border-[#45C4D6] bg-[#E6F7FA] p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#084853]">
                    <ShieldCheck className="h-3 w-3" />
                    ADMIN KYC / ONBOARDING LINK ACTIVE
                  </span>
                  <h3 className="mt-2 text-sm font-black text-[#0F172A]">
                    Complete KYC &amp; Verification Directly
                  </h3>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Your verification link is synced directly from Admin — open below without
                    searching emails or WhatsApp.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.activeOnboardingLink && (
                  <a
                    href={data.activeOnboardingLink.path}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#084853]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open KYC &amp; Onboarding Portal
                  </a>
                )}
                {!client.kycCompleted && data.kyc?.authorizationUrl && (
                  <a
                    href={data.kyc.authorizationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D48] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#BE123C]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Direct DigiLocker KYC
                  </a>
                )}
                {!client.agreementSigned && data.agreement?.signingUrl && (
                  <a
                    href={data.agreement.signingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-white px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Sign Agreement Now
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate("kyc")}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  Open KYC Vault →
                </button>
              </div>
            </div>
          )}

          {/* Quick Profile & Compliance Summary Card */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]">
                  {client.profileImageUrl ? (
                    <Image
                      src={client.profileImageUrl}
                      alt={client.fullName}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm font-black text-[#0B5D6B]">
                      {client.fullName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F172A]">{client.fullName}</h3>
                  <p className="text-[11px] text-[#64748B]">
                    {client.email} · {client.mobile}
                  </p>
                  <p className="text-[11px] font-semibold text-[#0B5D6B]">
                    PAN: {client.panMasked || "Pending"} · Category: {client.clientCategory}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("profile")}
                className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
              >
                Edit Profile
              </button>
            </div>
          </div>

          {/* Active Subscriptions Validity Countdown */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0F172A]">Plan Validity &amp; Pause</h3>
              <button
                type="button"
                onClick={() => onNavigate("plans")}
                className="text-xs font-bold text-[#0B5D6B] hover:underline"
              >
                Manage Plans →
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {activeSubs.length === 0 ? (
                <p className="text-xs text-[#64748B]">No active plans yet.</p>
              ) : (
                activeSubs.slice(0, 4).map((s) => {
                  const expired = !s.isPaused && s.daysRemaining !== null && s.daysRemaining < 0;
                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">{s.packageName}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            s.isPaused
                              ? "bg-[#FFF1F2] text-[#E11D48]"
                              : expired
                                ? "bg-[#E2ECEF] text-[#475569]"
                                : "bg-[#E6F7FA] text-[#084853]"
                          }`}
                        >
                          {s.isPaused
                            ? "PAUSED"
                            : expired
                              ? "EXPIRED"
                              : `${Math.max(0, s.daysRemaining ?? 0)}d left`}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        {formatDate(s.startDate)} → {formatDate(s.endDate)} · Pauses:{" "}
                        {s.pausedCount}/{pauseRules.maxPausesPerSubscription}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Recent Alerts & Support Pulse */}
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0F172A]">Recent Push Alerts</h3>
              <Link href="/client/notifications" className="text-xs font-bold text-[#0B5D6B] hover:underline">
                View Inbox →
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {data.notifications.length === 0 ? (
                <p className="text-xs text-[#64748B]">No push notifications yet.</p>
              ) : (
                data.notifications.slice(0, 3).map((n) => (
                  <div
                    key={n.recipientId}
                    className={`rounded-xl border px-3 py-2.5 text-xs ${
                      n.isRead
                        ? "border-[#E2ECEF]/70 bg-[#F4FAFB]"
                        : "border-[#45C4D6] bg-[#E6F7FA]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0F172A] truncate">{n.title}</span>
                      <span className="text-[10px] text-[#64748B] shrink-0">
                        {formatDate(n.deliveredAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#475569] line-clamp-2">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientProfileView({
  data,
  fullNameEdit,
  setFullNameEdit,
  categoryEdit,
  setCategoryEdit,
  addressEdit,
  setAddressEdit,
  uploadingPhoto,
  busyAction,
  fileInputRef,
  onPhotoUpload,
  onSaveProfile,
  onNavigate,
}: {
  data: PortalResponse;
  fullNameEdit: string;
  setFullNameEdit: (v: string) => void;
  categoryEdit: string;
  setCategoryEdit: (v: string) => void;
  addressEdit: string;
  setAddressEdit: (v: string) => void;
  uploadingPhoto: boolean;
  busyAction: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSaveProfile: () => void;
  onNavigate: SectionSetter;
}) {
  const { client } = data;
  const [copiedId, setCopiedId] = useState(false);

  const activePlansCount = useMemo(
    () =>
      data.subscriptions.filter(
        (s) => !s.isDraft && !s.isPaused && (s.daysRemaining === null || s.daysRemaining >= 0)
      ).length,
    [data.subscriptions]
  );

  const checklist = useMemo(
    () => [
      { label: "Profile Portrait", done: Boolean(client.profileImageUrl), note: client.profileImageUrl ? "Uploaded" : "Upload photo" },
      { label: "PAN Identity", done: client.panVerified, note: client.panMasked || "Pending PAN" },
      { label: "SEBI KYC Archive", done: client.kycCompleted, note: client.kycCompleted ? "Completed" : "In progress" },
      { label: "Advisory eSign", done: client.agreementSigned, note: client.agreementSigned ? "Executed" : "Awaiting sign" },
      { label: "GST Billing Address", done: Boolean(addressEdit.trim() || client.address), note: (addressEdit.trim() || client.address) ? "On record" : "Add address" },
      { label: "Advisory Subscription", done: activePlansCount > 0, note: activePlansCount > 0 ? `${activePlansCount} active` : "No running plan" },
    ],
    [client, addressEdit, activePlansCount]
  );

  const doneChecklistCount = checklist.filter((c) => c.done).length;
  const readinessPct = Math.round((doneChecklistCount / checklist.length) * 100);
  const categoryLabels: Record<string, string> = {
    Individual: "Individual (SEBI Cap ₹1.51L/yr)",
    HUF: "HUF (SEBI Cap ₹1.51L/yr)",
    "Non-individual": "Non-individual / Corporate",
    "Accredited Investor": "Accredited Investor",
    Institutional: "Institutional Client",
    QIB: "Qualified Institutional Buyer",
    RETAIL: "Retail Individual",
    HNI: "HNI Trader",
    INTRADAY: "Intraday Active Trader",
    POS: "Positional / Swing",
  };

  function handleCopyClientId() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(client.registrationId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Personal & Advisory Profile"
        badge={client.panVerified ? "PAN Verified Identity" : "Identity Pending"}
        badgePulse={client.panVerified}
        description="Manage your verified client identity card, trader classification, portrait photo, and GST billing correspondence address."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("kyc")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />
              KYC &amp; Agreement →
            </button>
            <button
              type="button"
              onClick={() => onNavigate("support")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#084853]"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Desk Support
            </button>
          </div>
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Account Status",
            value: client.status,
            sub: `Joined ${formatDate(client.createdAt)}`,
            accent: client.status === "ACTIVE" ? "emerald" : "amber",
          },
          {
            label: "Dossier Readiness",
            value: `${readinessPct}%`,
            sub: `${doneChecklistCount} of ${checklist.length} onboarding checks`,
            accent: readinessPct === 100 ? "emerald" : "sky",
          },
          {
            label: "Trader Segment",
            value: client.clientCategory || "RETAIL",
            sub: categoryLabels[client.clientCategory] || "Advisory Member",
            accent: "cyan",
          },
          {
            label: "Running Plans & Billing",
            value: `${activePlansCount} Active`,
            sub: `Net settled: ${formatInr(data.paymentsSummary.netPaid)}`,
            accent: "emerald",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#0F172A]">Profile Photograph</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  client.panVerified
                    ? "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#E2ECEF]"
                    : "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#E2ECEF]"
                }`}
              >
                {client.panVerified ? "SEBI Verified" : "Pending PAN"}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Crisp JPG, PNG, or WebP portrait (max 3 MB) displayed across portal badges.
            </p>
            <div className="mt-5 flex flex-col items-center gap-4">
              <div className="relative h-32 w-32 overflow-hidden rounded-2xl border-2 border-[#E2ECEF] bg-[#E6F7FA] shadow-inner">
                {client.profileImageUrl ? (
                  <Image
                    src={client.profileImageUrl}
                    alt={client.fullName}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl font-black text-[#0B5D6B]">
                    {client.fullName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onPhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#084853] disabled:opacity-60"
              >
                {uploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                {uploadingPhoto ? "Uploading..." : "Upload / Update Photo"}
              </button>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#E2ECEF] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B]">Client ID</span>
                <button
                  type="button"
                  onClick={handleCopyClientId}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F4FAFB] px-2 py-0.5 font-mono font-bold text-[#0F172A] hover:bg-[#E6F7FA] hover:text-[#084853]"
                >
                  {client.registrationId}
                  {copiedId ? (
                    <Check className="h-3 w-3 text-[#0B5D6B]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#64748B]" />
                  )}
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">PAN Masked</span>
                <span className="font-mono font-semibold text-[#0F172A]">
                  {client.panMasked || "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Joined</span>
                <span className="font-semibold text-[#0F172A]">{formatDate(client.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Activated</span>
                <span className="font-semibold text-[#0F172A]">{formatDate(client.activatedAt)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#475569]">
                Account Readiness Checklist
              </h3>
              <span className="text-xs font-black text-[#0B5D6B]">{readinessPct}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
              <div
                className="h-full rounded-full bg-[#0B5D6B] transition-all"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
            <div className="mt-3.5 space-y-2">
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    {item.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                    )}
                    <span className="font-semibold text-[#0F172A]">{item.label}</span>
                  </div>
                  <span
                    className={`text-[11px] font-bold ${
                      item.done ? "text-[#0B5D6B]" : "text-[#0B5D6B]"
                    }`}
                  >
                    {item.note}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2ECEF] pb-4">
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Registration &amp; Contact Dossier
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  PAN-verified legal names and primary credentials are locked for SEBI compliance;
                  trader classification and GST correspondence address can be updated anytime.
                </p>
              </div>
              {(client.panVerified || client.agreementSigned) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F4FAFB] px-3 py-1 text-[11px] font-bold text-[#475569]">
                  <Lock className="h-3 w-3 text-[#0B5D6B]" />
                  Legal Identity Locked
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-bold text-[#475569]">
                  <span>Full Legal Name</span>
                  {(client.panVerified || client.agreementSigned) && (
                    <span className="text-[10px] font-semibold text-[#0B5D6B]">PAN Matched</span>
                  )}
                </label>
                <input
                  type="text"
                  value={fullNameEdit}
                  disabled={client.panVerified || client.agreementSigned}
                  onChange={(e) => setFullNameEdit(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0B5D6B] focus:outline-none disabled:bg-[#F4FAFB] disabled:text-[#64748B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Trader Category
                </label>
                <select
                  value={categoryEdit}
                  onChange={(e) => setCategoryEdit(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0B5D6B] focus:outline-none"
                >
                  <option value="Individual">Individual</option>
                  <option value="HUF">HUF</option>
                  <option value="Non-individual">Non-individual</option>
                  <option value="Accredited Investor">Accredited Investor</option>
                  <option value="Institutional">Institutional</option>
                  <option value="QIB">QIB</option>
                  {["RETAIL", "HNI", "INTRADAY", "POS"].includes(categoryEdit) && (
                    <option value={categoryEdit}>{categoryLabels[categoryEdit] || categoryEdit}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Registered Email
                </label>
                <input
                  type="text"
                  value={client.email}
                  disabled
                  className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-sm text-[#475569]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Registered Mobile
                </label>
                <input
                  type="text"
                  value={client.mobile}
                  disabled
                  className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-sm text-[#475569]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#475569]">
                  Correspondence &amp; GST Billing Address
                </label>
                <textarea
                  rows={3}
                  value={addressEdit}
                  onChange={(e) => setAddressEdit(e.target.value)}
                  placeholder="Enter city, state & full billing address (printed on 18% GST tax invoices)"
                  className="w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm focus:border-[#0B5D6B] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] pt-4">
              <p className="text-[11px] text-[#64748B]">
                To change registered email or mobile number under SEBI rules, raise a request via{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("support")}
                  className="font-bold text-[#0B5D6B] underline"
                >
                  Support Desk
                </button>
                .
              </p>
              <button
                type="button"
                disabled={busyAction === "profile"}
                onClick={onSaveProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#084853] disabled:opacity-60"
              >
                {busyAction === "profile" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                Save Profile Changes
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate("plans")}
              className="group rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:border-[#45C4D6] hover:bg-[#D2F0F6]/40"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Subscriptions
              </p>
              <p className="mt-1 text-sm font-black text-[#0F172A] group-hover:text-[#084853]">
                Plans &amp; Self-Pause →
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                {activePlansCount} running advisory plan(s)
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("billing")}
              className="group rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:border-[#45C4D6] hover:bg-[#D2F0F6]/40"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Tax Records
              </p>
              <p className="mt-1 text-sm font-black text-[#0F172A] group-hover:text-[#084853]">
                GST Tax Invoices →
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                {data.invoices.length} downloadable tax PDFs
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("affiliate")}
              className="group rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 text-left shadow-xs transition hover:border-[#45C4D6] hover:bg-[#D2F0F6]/40"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Partner Program
              </p>
              <p className="mt-1 text-sm font-black text-[#0F172A] group-hover:text-[#084853]">
                Affiliate Studio →
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                {data.affiliate ? `Code ${data.affiliate.affiliateCode}` : "Join in 1 click"}
              </p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientKycVaultView({
  data,
  onNavigate,
}: {
  data: PortalResponse;
  onNavigate?: SectionSetter;
}) {
  const { client } = data;
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const milestones = useMemo(
    () => [
      {
        title: "Account Created",
        done: true,
        detail: formatDate(client.createdAt),
      },
      {
        title: "PAN Verified",
        done: client.panVerified,
        detail: client.panVerified
          ? formatDate(client.panVerifiedAt)
          : client.panMasked || "Pending PAN check",
      },
      {
        title: "KRA / DigiLocker KYC",
        done: client.kycCompleted,
        detail: client.kycCompleted
          ? formatDate(data.kyc?.completedAt || client.kycCompletedAt)
          : data.kyc?.newKycStatus || "Pending verification",
      },
      {
        title: "Agreement Executed",
        done: client.agreementSigned,
        detail: client.agreementSigned
          ? formatDate(data.agreement?.signedAt || client.agreementSignedAt)
          : data.agreement?.status || "Awaiting eSign",
      },
      {
        title: "Account Activated",
        done: Boolean(client.activatedAt),
        detail: client.activatedAt ? formatDate(client.activatedAt) : "Awaiting final activation",
      },
    ],
    [client, data.kyc, data.agreement]
  );

  const doneCount = milestones.filter((m) => m.done).length;
  const progressPct = Math.round((doneCount / milestones.length) * 100);

  function copyRef(key: string, value: string | null | undefined) {
    if (!value || typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="SEBI KYC & Executed Agreement Vault"
        badge={
          client.kycCompleted && client.agreementSigned
            ? "5-Year Audit Ready"
            : "Verification In Progress"
        }
        badgePulse={client.kycCompleted && client.agreementSigned}
        description="Inspect verified PAN, CVL KRA / DigiLocker compliance milestones, archived KYC proof documents, and signed Digio eSign agreements."
        actions={
          onNavigate && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("profile")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Profile Dossier →
              </button>
              <button
                type="button"
                onClick={() => onNavigate("support")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#084853]"
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                Compliance Support
              </button>
            </div>
          )
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "PAN Status",
            value: client.panVerified ? "Verified" : "Pending",
            sub: client.panMasked || "Not linked",
            accent: client.panVerified ? "emerald" : "amber",
          },
          {
            label: "KRA Verification",
            value: data.kyc?.kraStatus || "—",
            sub: data.kyc?.kraProvider || "CVL KRA",
            accent: "sky",
          },
          {
            label: "Digital KYC Method",
            value: data.kyc?.newKycMethod || "—",
            sub: data.kyc?.newKycStatus || "Pending",
            accent: "cyan",
          },
          {
            label: "Advisory Agreement",
            value: client.agreementSigned
              ? `Signed v${data.agreement?.currentVersion || 1}`
              : data.agreement?.status || "Pending",
            sub: data.agreement?.agreementCode || "Awaiting issuance",
            accent: client.agreementSigned ? "emerald" : "amber",
          },
          {
            label: "Archived KYC Docs",
            value: data.kyc?.documents.length || 0,
            sub: "Signed downloadable archive",
            accent: "emerald",
          },
        ]}
      />

      {/* SEBI Compliance Verification Timeline */}
      <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              SEBI Onboarding &amp; Verification Timeline
            </h2>
            <p className="text-xs text-[#64748B]">
              Immutable audit trail retained for 5 years per SEBI Research Analyst regulations.
            </p>
          </div>
          <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-extrabold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
            {doneCount} / {milestones.length} Verified ({progressPct}%)
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
          <div
            className="h-full rounded-full bg-[#0B5D6B] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
          {milestones.map((step, idx) => (
            <div
              key={step.title}
              className={`rounded-xl border p-3 text-xs ${
                step.done
                  ? "border-[#E2ECEF] bg-[#E6F7FA]/60"
                  : "border-[#E2ECEF] bg-[#F4FAFB]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Step {idx + 1}
                </span>
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#0B5D6B]" />
                ) : (
                  <Clock className="h-4 w-4 text-[#0B5D6B]" />
                )}
              </div>
              <p className="mt-1 font-extrabold text-[#0F172A]">{step.title}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#475569]">{step.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Direct Admin-Sent KYC, DigiLocker & eSign Verification Links */}
      {(data.activeOnboardingLink ||
        (!client.kycCompleted && data.kyc?.authorizationUrl) ||
        (!client.agreementSigned && data.agreement?.signingUrl)) && (
        <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                  LIVE ADMIN LINK
                </span>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Direct Admin-Sent KYC &amp; Onboarding Links
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#475569]">
                Whenever Admin dispatches or resends your KYC / Agreement verification link, it
                appears directly here for immediate completion.
              </p>
            </div>
            {data.activeOnboardingLink && (
              <span className="rounded-full border border-[#E2ECEF] bg-white px-3 py-1 text-[11px] font-bold text-[#0B5D6B]">
                Expires: {formatDateTime(data.activeOnboardingLink.expiresAt)}
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {data.activeOnboardingLink && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2ECEF] bg-white p-3.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#0F172A]">
                    SEBI Onboarding &amp; KYC Portal Link
                    {data.activeOnboardingLink.resendCount > 0 && (
                      <span className="ml-2 rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                        Resent {data.activeOnboardingLink.resendCount}×
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#0B5D6B]">
                    {data.activeOnboardingLink.url}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyRef("onbLink", data.activeOnboardingLink?.url)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                  >
                    {copiedField === "onbLink" ? (
                      <Check className="h-3.5 w-3.5 text-[#0B5D6B]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedField === "onbLink" ? "Copied" : "Copy Link"}
                  </button>
                  <a
                    href={data.activeOnboardingLink.path}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B5D6B] px-3.5 py-1.5 font-bold text-white hover:bg-[#084853]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Complete KYC Now
                  </a>
                </div>
              </div>
            )}

            {!client.kycCompleted && data.kyc?.authorizationUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2ECEF] bg-white p-3.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#0F172A]">Direct Digio / DigiLocker KYC Gateway</p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#084853]">
                    {data.kyc.authorizationUrl}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyRef("digioKycUrl", data.kyc?.authorizationUrl)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                  >
                    {copiedField === "digioKycUrl" ? (
                      <Check className="h-3.5 w-3.5 text-[#0B5D6B]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedField === "digioKycUrl" ? "Copied" : "Copy"}
                  </button>
                  <a
                    href={data.kyc.authorizationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 py-1.5 font-bold text-[#0F172A] hover:bg-[#BE123C]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Verify on DigiLocker
                  </a>
                </div>
              </div>
            )}

            {!client.agreementSigned && data.agreement?.signingUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2ECEF] bg-white p-3.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#0F172A]">
                    Active Aadhaar eSign Link ({data.agreement.agreementCode})
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#084853]">
                    {data.agreement.signingUrl}
                  </p>
                </div>
                <a
                  href={data.agreement.signingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B5D6B] px-3.5 py-1.5 font-bold text-white hover:bg-[#084853]"
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Sign MITC Agreement
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <ShieldCheck className="h-5 w-5 text-[#0B5D6B]" />
              PAN &amp; SEBI KYC Verification
            </h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                client.kycCompleted
                  ? "bg-[#E6F7FA] text-[#084853]"
                  : "bg-[#E6F7FA] text-[#084853]"
              }`}
            >
              {client.kycCompleted ? "COMPLETED" : "PENDING"}
            </span>
          </div>

          <div className="mt-4 space-y-3 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">PAN Number</span>
              <span className="font-mono font-bold text-[#0F172A]">{client.panMasked || "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">PAN Verification</span>
              <span className="font-semibold text-[#0F172A]">
                {client.panVerified ? `Verified (${formatDate(client.panVerifiedAt)})` : "Pending"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">KRA / KYC Provider</span>
              <span className="font-semibold text-[#0F172A]">
                {data.kyc?.kraProvider || "—"} ({data.kyc?.kraStatus || "—"})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">Digital KYC (DigiLocker)</span>
              <span className="font-semibold text-[#0F172A]">
                {data.kyc?.newKycMethod || "—"} ({data.kyc?.newKycStatus || "—"})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#64748B]">KRA Reference ID</span>
              {data.kyc?.kraReference ? (
                <button
                  type="button"
                  onClick={() => copyRef("kra", data.kyc?.kraReference)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#0F172A] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA] hover:text-[#084853]"
                >
                  {data.kyc.kraReference}
                  {copiedField === "kra" ? (
                    <Check className="h-3 w-3 text-[#0B5D6B]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#64748B]" />
                  )}
                </button>
              ) : (
                <span className="font-mono text-xs text-[#64748B]">—</span>
              )}
            </div>
          </div>

          <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Archived KYC Documents ({data.kyc?.documents.length || 0})
          </h3>
          {!data.kyc?.documents.length ? (
            <div className="mt-2 rounded-xl border border-dashed border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs text-[#64748B]">
              No downloadable KYC documents archived yet. Once CVL KRA or DigiLocker sync finishes,
              verified PDFs appear here automatically.
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              {data.kyc.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs hover:bg-[#F4FAFB]"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">{doc.label}</p>
                    <p className="text-[#64748B]">
                      {doc.fileName} · {formatDateTime(doc.createdAt)}
                    </p>
                  </div>
                  {doc.downloadUrl && (
                    <a
                      href={doc.downloadUrl}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#E6F7FA] px-3 py-1.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <FileCheck2 className="h-5 w-5 text-[#0B5D6B]" />
                Signed Advisory Agreement
              </h2>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  client.agreementSigned
                    ? "bg-[#E6F7FA] text-[#084853]"
                    : "bg-[#E6F7FA] text-[#084853]"
                }`}
              >
                {client.agreementSigned ? "SIGNED" : data.agreement?.status || "PENDING"}
              </span>
            </div>

            {data.agreement ? (
              <div className="mt-4 space-y-3 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Agreement Code</span>
                  <button
                    type="button"
                    onClick={() => copyRef("agreementCode", data.agreement?.agreementCode)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-mono font-bold text-[#0F172A] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA] hover:text-[#084853]"
                  >
                    {data.agreement.agreementCode}
                    {copiedField === "agreementCode" ? (
                      <Check className="h-3 w-3 text-[#0B5D6B]" />
                    ) : (
                      <Copy className="h-3 w-3 text-[#64748B]" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Document Version</span>
                  <span className="font-semibold">v{data.agreement.currentVersion}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Issued Date</span>
                  <span className="font-semibold">{formatDate(data.agreement.agreementDate)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Signed Timestamp</span>
                  <span className="font-semibold">{formatDateTime(data.agreement.signedAt)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Digio eSign Reference</span>
                  {data.agreement.digioDocumentId ? (
                    <button
                      type="button"
                      onClick={() => copyRef("digio", data.agreement?.digioDocumentId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#475569] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA] hover:text-[#084853]"
                    >
                      {data.agreement.digioDocumentId}
                      {copiedField === "digio" ? (
                        <Check className="h-3 w-3 text-[#0B5D6B]" />
                      ) : (
                        <Copy className="h-3 w-3 text-[#64748B]" />
                      )}
                    </button>
                  ) : (
                    <span className="font-mono text-xs text-[#64748B]">—</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs text-[#64748B]">
                No executed agreement record found yet. Complete onboarding via your registration
                eSign link or contact Compliance Support.
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              {data.agreement?.downloadUrl && (
                <a
                  href={data.agreement.downloadUrl}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#084853]"
                >
                  <Download className="h-4 w-4" />
                  Download Executed Agreement PDF
                </a>
              )}
              {data.agreement?.auditTrailUrl && (
                <a
                  href={data.agreement.auditTrailUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-white px-4 py-2.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <FileText className="h-4 w-4" />
                  View eSign Audit Trail
                </a>
              )}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3.5 text-[11px] leading-relaxed text-[#084853]">
            <strong>SEBI Compliance Protection:</strong> All KYC verification records, consent logs,
            and Aadhaar/Digio eSign timestamps are cryptographically archived for 5 years. Need to
            update residential details? Edit your billing address in Profile or open a Support ticket.
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientPlansView({
  data,
  busyAction,
  onOpenPauseModal,
  onResumePlan,
  onNavigate,
}: {
  data: PortalResponse;
  busyAction: string | null;
  onOpenPauseModal: (sub: SubscriptionItem) => void;
  onResumePlan: (subId: string) => void;
  onNavigate: SectionSetter;
}) {
  const { pauseRules } = data;
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED" | "EXPIRED">("ALL");

  const activeSubs = useMemo(
    () => data.subscriptions.filter((s) => !s.isDraft),
    [data.subscriptions]
  );

  const runningCount = activeSubs.filter((s) => !s.isPaused && (s.daysRemaining ?? 0) >= 0).length;
  const pausedCount = activeSubs.filter((s) => s.isPaused).length;
  const expiredCount = activeSubs.filter(
    (s) => !s.isPaused && s.daysRemaining !== null && s.daysRemaining < 0
  ).length;
  const totalPausedDays = activeSubs.reduce((acc, s) => acc + (s.totalPausedDays || 0), 0);

  const filteredSubs = useMemo(() => {
    return activeSubs.filter((s) => {
      const isExpired = !s.isPaused && s.daysRemaining !== null && s.daysRemaining < 0;
      if (statusFilter === "ACTIVE") return !s.isPaused && !isExpired;
      if (statusFilter === "PAUSED") return s.isPaused;
      if (statusFilter === "EXPIRED") return isExpired;
      return true;
    });
  }, [activeSubs, statusFilter]);

  const subscribedNames = useMemo(
    () => new Set(activeSubs.filter((s) => s.isPaused || (s.daysRemaining ?? 0) >= 0).map((s) => s.packageName.toLowerCase())),
    [activeSubs]
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Active Plans & Self-Pause Control"
        badge={pauseRules.allowClientSelfPause ? "Self-Pause Enabled" : "Admin-Managed Pause"}
        badgePulse={runningCount > 0}
        description="Inspect active and historical advisory subscriptions, remaining validity bars, pause/resume audit logs, and explore available advisory packages."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("tips")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#084853]"
            >
              <Zap className="h-3.5 w-3.5" />
              Live Market Tips →
            </button>
            <button
              type="button"
              onClick={() => onNavigate("billing")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
            >
              <IndianRupee className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Payments &amp; GST Invoices →
            </button>
          </div>
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Running Plans",
            value: runningCount,
            sub: `${activeSubs.length} total subscribed plans`,
            accent: "emerald",
          },
          {
            label: "Currently Paused",
            value: pausedCount,
            sub: pauseRules.allowClientSelfResume ? "Self-resume allowed" : "Resume via Admin/Support",
            accent: "amber",
          },
          {
            label: "Max Pauses / Plan",
            value: pauseRules.maxPausesPerSubscription,
            sub: `Cooldown: ${pauseRules.cooldownDaysBetweenPauses} days`,
            accent: "sky",
          },
          {
            label: "Max Paused Days",
            value: `${pauseRules.maxTotalPausedDays}d`,
            sub: `Used lifetime: ${totalPausedDays} days`,
            accent: "cyan",
          },
          {
            label: "Min Remaining Days",
            value: `${pauseRules.minRemainingDaysRequired}d`,
            sub: pauseRules.requireReason ? "Reason required" : "Reason optional",
            accent: "emerald",
          },
        ]}
      />

      {/* Admin-Configured Policy Strip */}
      <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-4 text-xs text-[#084853]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-extrabold uppercase tracking-wide text-[#0F172A]">
            Self-Service Plan Pause Policy (Synced with Admin Panel)
          </p>
          <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20">
            {pauseRules.allowClientSelfPause ? "Client Self-Pause Active" : "Paused via Admin Only"}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#E2ECEF]/70">
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Max Pauses / Plan</p>
            <p className="mt-0.5 text-sm font-black text-[#0F172A]">
              {pauseRules.maxPausesPerSubscription} times
            </p>
          </div>
          <div className="rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#E2ECEF]/70">
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Max Paused Days</p>
            <p className="mt-0.5 text-sm font-black text-[#0F172A]">
              {pauseRules.maxTotalPausedDays} days
            </p>
          </div>
          <div className="rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#E2ECEF]/70">
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Min Days Left</p>
            <p className="mt-0.5 text-sm font-black text-[#0F172A]">
              {pauseRules.minRemainingDaysRequired} days
            </p>
          </div>
          <div className="rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#E2ECEF]/70">
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Cooldown Gap</p>
            <p className="mt-0.5 text-sm font-black text-[#0F172A]">
              {pauseRules.cooldownDaysBetweenPauses} days
            </p>
          </div>
          <div className="rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#E2ECEF]/70">
            <p className="text-[10px] font-bold uppercase text-[#64748B]">Self-Resume</p>
            <p className="mt-0.5 text-sm font-black text-[#0F172A]">
              {pauseRules.allowClientSelfResume ? "Allowed" : "Admin Only"}
            </p>
          </div>
        </div>
      </div>

      {/* Subscriptions Cards with Filters & Validity Bars */}
      <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A]">Your Advisory Subscriptions</h2>
            <p className="text-xs text-[#64748B]">
              Remaining days extend automatically whenever a paused plan is resumed.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", `All (${activeSubs.length})`],
                ["ACTIVE", `Active (${runningCount})`],
                ["PAUSED", `Paused (${pausedCount})`],
                ["EXPIRED", `Expired (${expiredCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === key
                    ? "bg-[#0B5D6B] text-white shadow-2xs"
                    : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {filteredSubs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2ECEF] bg-[#F4FAFB] p-6 text-center text-xs text-[#64748B]">
              No subscriptions match the selected filter.
            </div>
          ) : (
            filteredSubs.map((sub) => {
              const isExpired =
                !sub.isPaused && sub.daysRemaining !== null && sub.daysRemaining < 0;
              const totalTermDays =
                sub.startDate && sub.endDate
                  ? Math.max(
                      1,
                      Math.round(
                        (new Date(sub.endDate).getTime() - new Date(sub.startDate).getTime()) /
                          86400000
                      )
                    )
                  : null;
              const remDays =
                sub.isPaused && sub.pausedRemainingDays !== null
                  ? sub.pausedRemainingDays
                  : Math.max(0, sub.daysRemaining ?? 0);
              const validityPct =
                totalTermDays !== null
                  ? Math.min(100, Math.max(0, Math.round((remDays / totalTermDays) * 100)))
                  : isExpired
                    ? 0
                    : 100;
              const pauseQuotaPct =
                pauseRules.maxPausesPerSubscription > 0
                  ? Math.min(
                      100,
                      Math.round((sub.pausedCount / pauseRules.maxPausesPerSubscription) * 100)
                    )
                  : 0;
              const pauseDaysPct =
                pauseRules.maxTotalPausedDays > 0
                  ? Math.min(
                      100,
                      Math.round((sub.totalPausedDays / pauseRules.maxTotalPausedDays) * 100)
                    )
                  : 0;

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-[#E2ECEF]/90 bg-[#F4FAFB] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-black text-[#0F172A]">{sub.packageName}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            sub.isPaused
                              ? "bg-[#FFF1F2] text-[#E11D48]"
                              : isExpired
                                ? "bg-[#E2ECEF] text-[#475569]"
                                : "bg-[#E6F7FA] text-[#084853]"
                          }`}
                        >
                          {sub.isPaused ? "PAUSED" : isExpired ? "EXPIRED" : "ACTIVE"}
                        </span>
                        {!sub.isPaused && !isExpired && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              sub.canSelfPause
                                ? "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#E2ECEF]"
                                : "bg-[#F4FAFB] text-[#475569]"
                            }`}
                          >
                            {sub.canSelfPause ? "Self-Pause Eligible" : "Pause Locked"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-[#475569]">
                        Fee: <strong>{formatInr(sub.amount)}</strong> · Tenure:{" "}
                        <strong>{sub.durationLabel}</strong> · Start: {formatDate(sub.startDate)} ·
                        End: <strong>{formatDate(sub.endDate)}</strong>
                      </p>
                      {sub.isPaused && sub.pauseReason && (
                        <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#FFF1F2] px-2.5 py-1 text-xs font-semibold text-[#E11D48] ring-1 ring-[#E11D48]/30">
                          <Clock className="h-3.5 w-3.5" />
                          Pause Reason: {sub.pauseReason} (since {formatDate(sub.pausedAt)})
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!sub.isPaused && !isExpired && (
                        <button
                          type="button"
                          disabled={!sub.canSelfPause || busyAction === `pause-${sub.id}`}
                          onClick={() => onOpenPauseModal(sub)}
                          title={sub.pauseBlockReason || "Pause this subscription"}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3.5 py-2 text-xs font-bold text-[#E11D48] transition hover:bg-[#FFF1F2] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <PauseCircle className="h-4 w-4" />
                          Pause Plan
                        </button>
                      )}
                      {sub.isPaused && (
                        <button
                          type="button"
                          disabled={!sub.canSelfResume || busyAction === `resume-${sub.id}`}
                          onClick={() => onResumePlan(sub.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#084853] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <PlayCircle className="h-4 w-4" />
                          {sub.canSelfResume ? "Resume Plan" : "Resume Locked (Contact Support)"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Validity & Pause Usage Bars */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#E2ECEF]/80 bg-white p-3 text-xs">
                      <div className="flex justify-between font-semibold text-[#475569]">
                        <span>{sub.isPaused ? "Frozen Days Saved" : "Validity Remaining"}</span>
                        <span className="font-black text-[#0F172A]">
                          {sub.daysRemaining !== null || sub.pausedRemainingDays !== null
                            ? `${remDays}d`
                            : "—"}
                          {totalTermDays ? ` / ${totalTermDays}d` : ""}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                        <div
                          className={`h-full rounded-full ${
                            sub.isPaused
                              ? "bg-[#E11D48]"
                              : isExpired
                                ? "bg-[#64748B]"
                                : "bg-[#0B5D6B]"
                          }`}
                          style={{ width: `${validityPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E2ECEF]/80 bg-white p-3 text-xs">
                      <div className="flex justify-between font-semibold text-[#475569]">
                        <span>Pause Count Quota</span>
                        <span className="font-black text-[#0F172A]">
                          {sub.pausedCount} / {pauseRules.maxPausesPerSubscription}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                        <div
                          className="h-full rounded-full bg-[#0B5D6B]"
                          style={{ width: `${pauseQuotaPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E2ECEF]/80 bg-white p-3 text-xs">
                      <div className="flex justify-between font-semibold text-[#475569]">
                        <span>Paused Days Used</span>
                        <span className="font-black text-[#0F172A]">
                          {sub.totalPausedDays} / {pauseRules.maxTotalPausedDays}d
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                        <div
                          className="h-full rounded-full bg-[#0B5D6B]"
                          style={{ width: `${pauseDaysPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {!sub.isPaused && !isExpired && !sub.canSelfPause && sub.pauseBlockReason && (
                    <p className="mt-3 rounded-lg bg-[#F4FAFB] px-3 py-1.5 text-xs text-[#475569]">
                      Pause restriction: {sub.pauseBlockReason}
                    </p>
                  )}

                  {sub.pauseHistory && sub.pauseHistory.length > 0 && (
                    <div className="mt-3 border-t border-[#E2ECEF]/80 pt-3">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B]">
                        Pause &amp; Resume Audit History ({sub.pauseHistory.length})
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {sub.pauseHistory.map((h, i) => (
                          <div
                            key={`${sub.id}-h-${i}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-[11px] ring-1 ring-[#E2ECEF]/70"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  h.action === "PAUSED"
                                    ? "bg-[#FFF1F2] text-[#E11D48]"
                                    : "bg-[#E6F7FA] text-[#084853]"
                                }`}
                              >
                                {h.action}
                              </span>
                              <span className="font-semibold text-[#0F172A]">{h.by}</span>
                              {h.reason && <span className="text-[#475569]">— {h.reason}</span>}
                            </div>
                            <span className="text-[#64748B]">{formatDateTime(h.at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Advisory Segment Discovery from Live Catalog */}
      {data.packages && data.packages.length > 0 && (
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <Layers className="h-4 w-4 text-[#0B5D6B]" />
                Advisory Segments &amp; Upgrade Catalog ({data.packages.length})
              </h2>
              <p className="text-xs text-[#64748B]">
                Active SEBI-registered research segments currently offered across Your Company.
              </p>
            </div>
            <Link
              href="/#plans"
              className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              View Public Plans →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.packages.map((pkg) => {
              const isSubscribed = subscribedNames.has(pkg.name.toLowerCase());
              return (
                <div
                  key={pkg.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-xs ${
                    isSubscribed
                      ? "border-[#E2ECEF] bg-[#E6F7FA]/50"
                      : "border-[#E2ECEF] bg-[#F4FAFB]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#475569] ring-1 ring-[#E2ECEF]">
                        {pkg.segment}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          isSubscribed
                            ? "bg-[#E6F7FA] text-[#084853]"
                            : "bg-[#E6F7FA] text-[#0B5D6B]"
                        }`}
                      >
                        {isSubscribed ? "SUBSCRIBED" : "AVAILABLE"}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm font-black text-[#0F172A]">{pkg.name}</p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#E2ECEF]/70">
                    {isSubscribed ? (
                      <button
                        type="button"
                        onClick={() => onNavigate("tips")}
                        className="inline-flex items-center gap-1 font-bold text-[#0B5D6B] hover:underline"
                      >
                        View Dispatched Tips <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate("support")}
                        className="inline-flex items-center gap-1 font-bold text-[#475569] hover:text-[#084853]"
                      >
                        Request Segment Upgrade <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function ClientBillingView({
  data,
  busyAction,
  onSubmitWireUtr,
  onNavigate,
}: {
  data: PortalResponse;
  busyAction?: string | null;
  onSubmitWireUtr?: (paymentId: string, utrNumber: string, notes: string) => void;
  onNavigate: SectionSetter;
}) {
  const [paySearch, setPaySearch] = useState("");
  const [payFilter, setPayFilter] = useState<"ALL" | "PAID" | "OTHER">("ALL");
  const [invSearch, setInvSearch] = useState("");
  const [logFilter, setLogFilter] = useState<"ALL" | "FAILURES" | "SUCCESS">("ALL");
  const [copiedOrder, setCopiedOrder] = useState<string | null>(null);
  const [wireUtrInput, setWireUtrInput] = useState("");
  const [wireNotesInput, setWireNotesInput] = useState("");

  const activeLinkPay = data.activePaymentLink || null;
  const txLogs = useMemo(() => data.paymentTxLogs || [], [data.paymentTxLogs]);
  const postSuccessFailureCount = txLogs.filter(
    (l) => l.wasPreviouslyPaid || l.eventType === "POST_SUCCESS_FAILURE"
  ).length;
  const filteredTxLogs = useMemo(() => {
    return txLogs.filter((l) => {
      if (logFilter === "FAILURES") {
        return (
          l.status.includes("FAIL") ||
          l.eventType.includes("FAIL") ||
          l.wasPreviouslyPaid
        );
      }
      if (logFilter === "SUCCESS") {
        return l.status === "PAID" || l.eventType === "PAYMENT_SUCCESS" || l.eventType.includes("WIRE");
      }
      return true;
    });
  }, [txLogs, logFilter]);

  const gstTotals = useMemo(() => {
    const totalBase = data.invoices.reduce((acc, inv) => acc + (inv.baseAmount || 0), 0);
    const totalGst = data.invoices.reduce((acc, inv) => acc + (inv.gstAmount || 0), 0);
    const totalBilled = data.invoices.reduce((acc, inv) => acc + (inv.totalAmount || 0), 0);
    const basePct = totalBilled > 0 ? Math.round((totalBase / totalBilled) * 100) : 85;
    return { totalBase, totalGst, totalBilled, basePct, gstPct: 100 - basePct };
  }, [data.invoices]);

  const paymentModes = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    data.payments.forEach((p) => {
      const mode = p.paymentMode || "OTHER";
      const prev = map.get(mode) || { count: 0, total: 0 };
      prev.count += 1;
      prev.total += p.amountPaid || 0;
      map.set(mode, prev);
    });
    return Array.from(map.entries());
  }, [data.payments]);

  const filteredPayments = useMemo(() => {
    const q = paySearch.trim().toLowerCase();
    return data.payments.filter((p) => {
      if (payFilter === "PAID" && p.paymentStatus !== "PAID") return false;
      if (payFilter === "OTHER" && p.paymentStatus === "PAID") return false;
      if (!q) return true;
      return (
        p.orderId.toLowerCase().includes(q) ||
        p.paymentMode.toLowerCase().includes(q) ||
        p.paymentStatus.toLowerCase().includes(q)
      );
    });
  }, [data.payments, payFilter, paySearch]);

  const filteredInvoices = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return data.invoices;
    return data.invoices.filter((inv) => inv.invoiceNumber.toLowerCase().includes(q));
  }, [data.invoices, invSearch]);

  function copyId(val: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(val);
      setCopiedOrder(val);
      setTimeout(() => setCopiedOrder(null), 1600);
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Payments Ledger & GST Invoices"
        badge={`${data.invoices.length} Verified Tax PDFs`}
        badgePulse={data.invoices.length > 0}
        description="Complete payment transaction history, 18% GST tax component split, mode summary, and verified PDF invoice downloads."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("plans")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs hover:bg-[#F4FAFB]"
            >
              <Wallet className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Active Plans &amp; Pause →
            </button>
            <button
              type="button"
              onClick={() => onNavigate("support")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#084853]"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Billing Help
            </button>
          </div>
        }
      />

      <AdminTelemetryStrip
        tiles={[
          {
            label: "Total Collected",
            value: formatInr(data.paymentsSummary.totalPaid),
            sub: `${data.paymentsSummary.paymentsCount} transactions recorded`,
            accent: "emerald",
          },
          {
            label: "Total Refunded",
            value: formatInr(data.paymentsSummary.totalRefunded),
            sub: "Credited refunds if any",
            accent: data.paymentsSummary.totalRefunded > 0 ? "rose" : "amber",
          },
          {
            label: "Net Settled Amount",
            value: formatInr(data.paymentsSummary.netPaid),
            sub: "Inclusive of 18% GST",
            accent: "sky",
          },
          {
            label: "Verified GST Invoices",
            value: data.invoices.length,
            sub: `18% GST total: ${formatInr(gstTotals.totalGst)}`,
            accent: "cyan",
          },
        ]}
      />

      {/* Active Admin Payment Link & Bank Wire Transfer Hub */}
      {activeLinkPay &&
        (activeLinkPay.paymentStatus !== "PAID" ||
          activeLinkPay.postSuccessFailed ||
          Boolean(activeLinkPay.paymentLinkUrl) ||
          Boolean(activeLinkPay.wireDetails)) && (
          <div
            className={`rounded-2xl border p-6 shadow-xs ${
              activeLinkPay.postSuccessFailed || activeLinkPay.paymentStatus === "FAILED"
                ? "border-[#E11D48]/30 bg-[#FFF1F2]"
                : "border-[#E2ECEF] bg-[#E6F7FA]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      activeLinkPay.postSuccessFailed
                        ? "bg-[#E11D48] text-white"
                        : activeLinkPay.paymentStatus === "FAILED"
                          ? "bg-[#FFF1F2] text-[#E11D48]"
                          : activeLinkPay.paymentStatus === "PAID"
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : "bg-[#0B5D6B] text-white"
                    }`}
                  >
                    {activeLinkPay.postSuccessFailed
                      ? "POST-SUCCESS PAYMENT FAILURE"
                      : activeLinkPay.paymentLinkStatus || activeLinkPay.paymentStatus}
                  </span>
                  <h2 className="text-base font-black text-[#0F172A]">
                    {activeLinkPay.gatewayProvider === "BANK_WIRE"
                      ? "Admin Bank Wire Transfer Details"
                      : `${activeLinkPay.gatewayProvider || "Gateway"} Live Payment Link`}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  Order Ref: <span className="font-mono font-bold">{activeLinkPay.orderId}</span> ·
                  Mode: <strong>{activeLinkPay.paymentMode}</strong> ·{" "}
                  {activeLinkPay.paymentStatus === "PAID" && !activeLinkPay.postSuccessFailed
                    ? `Paid: ${formatInr(activeLinkPay.amountPaid)}`
                    : `Payable: ${formatInr(activeLinkPay.remainingAmount || 0)}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeLinkPay.paymentLinkUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => copyId(activeLinkPay.paymentLinkUrl!)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      {copiedOrder === activeLinkPay.paymentLinkUrl ? (
                        <Check className="h-3.5 w-3.5 text-[#059669]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedOrder === activeLinkPay.paymentLinkUrl ? "Copied URL" : "Copy URL"}
                    </button>
                    {activeLinkPay.paymentStatus !== "PAID" && (
                      <a
                        href={activeLinkPay.paymentLinkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#084853]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {activeLinkPay.gatewayProvider === "BANK_WIRE"
                          ? "Open Wire Payment Page"
                          : "Pay Now"}
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>

            {(activeLinkPay.postSuccessFailed || activeLinkPay.paymentStatus === "FAILED") &&
              activeLinkPay.failureReason && (
                <div className="mt-3 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-3 text-xs text-[#E11D48]">
                  <p className="font-extrabold">
                    {activeLinkPay.postSuccessFailed
                      ? "Post-Settlement Failure / Reversal Reason:"
                      : "Payment Failure Reason:"}{" "}
                    <span className="font-mono">{activeLinkPay.failureCode || "FAILED"}</span>
                  </p>
                  <p className="mt-0.5">{activeLinkPay.failureReason}</p>
                </div>
              )}

            {activeLinkPay.wireDetails && (
              <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-white p-4 text-xs">
                <p className="font-extrabold text-[#0F172A]">
                  Company Bank Account / UPI Details for Wire Transfer
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    ["Account Holder", activeLinkPay.wireDetails.accountName],
                    ["Bank", activeLinkPay.wireDetails.bankName],
                    ["Account Number", activeLinkPay.wireDetails.accountNumber],
                    ["IFSC Code", activeLinkPay.wireDetails.ifscCode],
                    ["Branch", activeLinkPay.wireDetails.branchName],
                    ["UPI ID", activeLinkPay.wireDetails.upiId],
                  ]
                    .filter(([, v]) => Boolean(v))
                    .map(([label, val]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between rounded-lg border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase text-[#64748B]">
                            {label}
                          </span>
                          <p className="truncate font-mono font-bold text-[#0F172A]">{val}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyId(val)}
                          className="ml-2 text-[#64748B] hover:text-[#084853]"
                        >
                          {copiedOrder === val ? (
                            <Check className="h-3.5 w-3.5 text-[#0B5D6B]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                </div>
                {activeLinkPay.wireDetails.instructions && (
                  <p className="mt-2.5 text-[11px] text-[#475569]">
                    {activeLinkPay.wireDetails.instructions}
                  </p>
                )}

                {activeLinkPay.wireUtrNumber && (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#E6F7FA] px-3 py-1.5 font-semibold text-[#084853]">
                    Submitted UTR:{" "}
                    <span className="font-mono font-bold">{activeLinkPay.wireUtrNumber}</span>
                    {activeLinkPay.paymentStatus !== "PAID" ? " (Awaiting Admin Verification)" : ""}
                  </p>
                )}

                {activeLinkPay.paymentStatus !== "PAID" && onSubmitWireUtr && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E2ECEF] pt-3">
                    <input
                      type="text"
                      value={wireUtrInput}
                      onChange={(e) => setWireUtrInput(e.target.value)}
                      placeholder="Enter UTR / IMPS / NEFT Ref..."
                      className="min-w-[200px] flex-1 rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={wireNotesInput}
                      onChange={(e) => setWireNotesInput(e.target.value)}
                      placeholder="Bank / Remark (optional)"
                      className="min-w-[160px] flex-1 rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyAction === "submit-wire" || wireUtrInput.trim().length < 5}
                      onClick={() => {
                        onSubmitWireUtr(activeLinkPay.id, wireUtrInput.trim(), wireNotesInput.trim());
                        setWireUtrInput("");
                        setWireNotesInput("");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                    >
                      {busyAction === "submit-wire" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      Submit UTR to Admin
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      {/* GST Split + Payment Modes + Billing Entity Digest */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs text-xs">
          <p className="font-extrabold uppercase tracking-wider text-[#64748B]">
            18% GST Invoice Tax Summary
          </p>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-[#475569]">Taxable Base Fee</span>
            <span className="text-sm font-black text-[#0F172A]">
              {formatInr(gstTotals.totalBase)}
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-[#475569]">IGST / CGST+SGST (18%)</span>
            <span className="text-sm font-black text-[#0B5D6B]">
              {formatInr(gstTotals.totalGst)}
            </span>
          </div>
          <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[#E6F7FA]">
            <div className="bg-[#0B5D6B]" style={{ width: `${gstTotals.basePct}%` }} />
            <div className="bg-[#45C4D6]" style={{ width: `${gstTotals.gstPct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-[#64748B]">
            <span>Base ({gstTotals.basePct}%)</span>
            <span>GST ({gstTotals.gstPct}%)</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs text-xs">
          <p className="font-extrabold uppercase tracking-wider text-[#64748B]">
            Payment Mode Breakdown
          </p>
          {paymentModes.length === 0 ? (
            <p className="mt-3 text-[#64748B]">No completed payment gateway settlements yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {paymentModes.map(([mode, info]) => (
                <div
                  key={mode}
                  className="flex items-center justify-between rounded-xl bg-[#F4FAFB] px-3 py-2"
                >
                  <div>
                    <span className="font-bold text-[#0F172A]">{mode}</span>
                    <span className="ml-1.5 text-[11px] text-[#64748B]">({info.count})</span>
                  </div>
                  <span className="font-black text-[#0F172A]">{formatInr(info.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs text-xs">
          <div>
            <p className="font-extrabold uppercase tracking-wider text-[#64748B]">
              GST Billing Entity Details
            </p>
            <p className="mt-2.5 text-sm font-black text-[#0F172A]">{data.client.fullName}</p>
            <p className="mt-0.5 font-mono text-[11px] text-[#475569]">
              PAN: {data.client.panMasked || "Pending"} · Client {data.client.registrationId}
            </p>
            <p className="mt-2 line-clamp-2 text-[11px] text-[#475569]">
              {data.client.address || "No billing address saved yet."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("profile")}
            className="mt-3 inline-flex items-center gap-1 self-start text-[11px] font-bold text-[#0B5D6B] hover:underline"
          >
            Update Billing Address in Profile →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <IndianRupee className="h-4 w-4 text-[#0B5D6B]" />
              Payment Transactions Ledger ({filteredPayments.length})
            </h2>
            <span className="text-xs font-bold text-[#0B5D6B]">
              Net: {formatInr(data.paymentsSummary.netPaid)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={paySearch}
                onChange={(e) => setPaySearch(e.target.value)}
                placeholder="Search order ID or mode..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex gap-1">
              {(["ALL", "PAID", "OTHER"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPayFilter(f)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    payFilter === f
                      ? "bg-[#0B5D6B] text-white"
                      : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                <tr>
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Settled At</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F4FAFB]">
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => copyId(p.orderId)}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#0F172A] hover:text-[#084853]"
                        title="Copy Order ID"
                      >
                        {p.orderId}
                        {copiedOrder === p.orderId ? (
                          <Check className="h-3 w-3 text-[#0B5D6B]" />
                        ) : (
                          <Copy className="h-3 w-3 text-[#64748B]" />
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3 text-[#475569]">
                      {formatDateTime(p.completedAt || p.createdAt)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[#475569]">{p.paymentMode}</td>
                    <td className="py-2.5 pr-3">
                      <span className="font-bold text-[#0F172A]">{formatInr(p.amountPaid)}</span>
                      {p.refundedAmount > 0 && (
                        <span className="ml-1.5 rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                          -{formatInr(p.refundedAmount)} ref
                        </span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.paymentStatus === "PAID"
                            ? "bg-[#E6F7FA] text-[#084853]"
                            : "bg-[#F4FAFB] text-[#475569]"
                        }`}
                      >
                        {p.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredPayments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#64748B]">
                      No payments match your search/filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <FileText className="h-4 w-4 text-[#0B5D6B]" />
              Verified GST Tax Invoices ({filteredInvoices.length})
            </h2>
          </div>

          {data.invoices.length > 0 && (
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Search invoice number..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pl-8 pr-3 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div className="mt-4 space-y-2.5">
            {filteredInvoices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E2ECEF] bg-[#F4FAFB] p-5 text-center text-xs text-[#64748B]">
                <p>No verified GST invoices match yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate("support")}
                  className="mt-2 font-bold text-[#0B5D6B] hover:underline"
                >
                  Request Invoice Copy from Billing Support →
                </button>
              </div>
            ) : (
              filteredInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 text-xs hover:bg-[#F4FAFB]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => copyId(inv.invoiceNumber)}
                        className="inline-flex items-center gap-1 font-mono font-bold text-[#0F172A] hover:text-[#084853]"
                      >
                        {inv.invoiceNumber}
                        {copiedOrder === inv.invoiceNumber ? (
                          <Check className="h-3 w-3 text-[#0B5D6B]" />
                        ) : (
                          <Copy className="h-3 w-3 text-[#64748B]" />
                        )}
                      </button>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {formatDate(inv.paymentDate)} · {inv.status}
                      </p>
                    </div>
                    {inv.downloadUrl && (
                      <a
                        href={inv.downloadUrl}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 font-bold text-white hover:bg-[#084853]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </a>
                    )}
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-white p-2 text-[11px] ring-1 ring-[#E2ECEF]/70">
                    <div>
                      <span className="text-[#64748B]">Base</span>
                      <p className="font-bold text-[#0F172A]">{formatInr(inv.baseAmount)}</p>
                    </div>
                    <div>
                      <span className="text-[#64748B]">18% GST</span>
                      <p className="font-bold text-[#0B5D6B]">{formatInr(inv.gstAmount)}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[#64748B]">Total</span>
                      <p className="font-black text-[#0F172A]">{formatInr(inv.totalAmount)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Complete Payment Gateway, Wire & Post-Success Failure Logs */}
      <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Complete Payment Transaction &amp; Failure Audit Logs ({filteredTxLogs.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Full chronological log across Cashfree, PineLabs, and Bank Wire — including post-success
              reversals or gateway failure codes synced with Admin Panel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {postSuccessFailureCount > 0 && (
              <span className="rounded-full bg-[#FFF1F2] px-2.5 py-1 text-[10px] font-extrabold text-[#E11D48]">
                {postSuccessFailureCount} Post-Success Failure(s)
              </span>
            )}
            {(
              [
                ["ALL", `All (${txLogs.length})`],
                ["FAILURES", "Failures & Reversals"],
                ["SUCCESS", "Success & Wire"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setLogFilter(k)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                  logFilter === k
                    ? "bg-[#0B5D6B] text-white"
                    : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] text-[#64748B]">
              <tr>
                <th className="py-2 pr-3">Event</th>
                <th className="py-2 pr-3">Gateway &amp; Ref</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2 pr-3">Status &amp; Details</th>
                <th className="py-2">Time (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {filteredTxLogs.map((log) => {
                const isPostSuccess =
                  log.wasPreviouslyPaid || log.eventType === "POST_SUCCESS_FAILURE";
                const isFailure = log.status.includes("FAIL") || log.eventType.includes("FAIL");
                return (
                  <tr
                    key={log.id}
                    className={
                      isPostSuccess
                        ? "bg-[#FFF1F2]/70"
                        : isFailure
                          ? "bg-[#FFF1F2]/40"
                          : "hover:bg-[#F4FAFB]"
                    }
                  >
                    <td className="py-2.5 pr-3">
                      <span className="font-bold text-[#0F172A]">
                        {log.eventType.replace(/_/g, " ")}
                      </span>
                      {isPostSuccess && (
                        <span className="ml-1.5 rounded bg-[#E11D48] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          AFTER SUCCESS
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold text-[#0F172A]">{log.gateway}</span>
                      {(log.orderId || log.gatewayRef) && (
                        <p className="font-mono text-[10px] text-[#64748B]">
                          {log.orderId || ""} {log.gatewayRef ? `· ${log.gatewayRef}` : ""}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-[#0F172A]">
                      {formatInr(log.amount)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isFailure || isPostSuccess
                            ? "bg-[#FFF1F2] text-[#E11D48]"
                            : log.status === "PAID" || log.status === "SUCCESS"
                              ? "bg-[#E6F7FA] text-[#084853]"
                              : "bg-[#F4FAFB] text-[#475569]"
                        }`}
                      >
                        {log.status}
                      </span>
                      {log.failureReason && (
                        <p className="mt-1 text-[11px] font-medium text-[#E11D48]">
                          {log.failureCode ? `[${log.failureCode}] ` : ""}
                          {log.failureReason}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 text-[11px] text-[#64748B]">
                      {formatDateTime(log.createdAt)}
                      {log.actorLabel && (
                        <p className="text-[10px] text-[#64748B]">{log.actorLabel}</p>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredTxLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#64748B]">
                    No transaction logs match this filter yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
