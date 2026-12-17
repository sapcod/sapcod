"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { SerializedPackageView } from "@/lib/package-utils";
import type { WebsiteConfig } from "@/lib/website-config";
import {
  ClientRegistrationSection,
  type SelectedPlanChoice,
} from "@/components/ClientRegistrationSection";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  PhoneCall,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

const GOLDEN_RULES = [
  {
    num: "01",
    tag: "Market Analysis",
    title: "Research the Market",
    desc: "Keep a close watch on sector trends and stock momentum. Understand underlying setups before initiating any position.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "02",
    tag: "Risk Control",
    title: "Diversify Your Investments",
    desc: "Never deploy your entire capital into one position. Spreading allocation across disciplined setups minimizes drawdown.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "03",
    tag: "Expert Guidance",
    title: "Seek Expert Advice",
    desc: "Rely on SEBI-registered structured research for validated entry bands, realistic targets, and exit alerts.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "04",
    tag: "Trading Psychology",
    title: "Control Your Emotions",
    desc: "Stay calm and rule-driven. Emotional decisions cause impulsive entries and preventable stop-loss slips.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "05",
    tag: "Compliance",
    title: "Address Issues Promptly",
    desc: "Keep your KYC and agreements current and reach our support desk promptly for any billing or alert query.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "06",
    tag: "Risk Control",
    title: "Use Stop Loss",
    desc: "Always execute the pre-defined system stop-loss level. A mental stop cannot safeguard capital in sudden spikes.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "07",
    tag: "Trading Psychology",
    title: "Trade Wisely, Not Greedily",
    desc: "Follow planned Target 1 and Target 2 trailing bookings steadily instead of chasing reckless greed.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
  {
    num: "08",
    tag: "Market Analysis",
    title: "Avoid Trading on Rumors",
    desc: "Only act on data-verified research setups with clear Risk-to-Reward rather than unverified social tips.",
    dotColor: "bg-[#0B5D6B]",
    tagBg: "bg-[#E6F7FA] text-[#0B5D6B]",
  },
];

function getSampleSignalForPlan(pkg: SerializedPackageView) {
  const hay = `${pkg.name} ${pkg.segment}`.toLowerCase();
  if (hay.includes("commodity") || hay.includes("mcx") || hay.includes("gold") || hay.includes("crude")) {
    return {
      ticker: "CRUDEOIL DEC FUT",
      badge: "MCX • INTRADAY / SWING",
      entry: "₹6,240",
      t1: "₹6,315",
      t2: "₹6,390",
      sl: "₹6,185",
      rr: "1:2.7+",
      heroSub: "Precision MCX Bullion, Energy & Base Metals Research",
    };
  }
  if (hay.includes("bank") && hay.includes("nifty")) {
    return {
      ticker: "BANKNIFTY 52400 CE",
      badge: "NFO • INDEX DERIVATIVES",
      entry: "₹240.00",
      t1: "₹310.00",
      t2: "₹385.00",
      sl: "₹195.00",
      rr: "1:3.2+",
      heroSub: "High-Momentum Institutional Bank Nifty Setups",
    };
  }
  if (hay.includes("nifty")) {
    return {
      ticker: "NIFTY 24500 CE",
      badge: "NFO • INDEX OPTIONS",
      entry: "₹142.00",
      t1: "₹175.00",
      t2: "₹215.00",
      sl: "₹118.00",
      rr: "1:3.0+",
      heroSub: "Disciplined Intraday & Expiry Options Precision",
    };
  }
  if (hay.includes("future")) {
    return {
      ticker: "RELIANCE DEC FUT",
      badge: "NFO • POSITIONAL FUTURES",
      entry: "₹1,320.00",
      t1: "₹1,368.00",
      t2: "₹1,415.00",
      sl: "₹1,292.00",
      rr: "1:3.3+",
      heroSub: "Trend-Following Futures Research with Defined Risk",
    };
  }
  if (hay.includes("stock") && hay.includes("option")) {
    return {
      ticker: "TCS 4100 CE",
      badge: "NFO • STOCK OPTIONS",
      entry: "₹74.00",
      t1: "₹96.00",
      t2: "₹122.00",
      sl: "₹61.00",
      rr: "1:3.1+",
      heroSub: "Liquid Stock Options Momentum Calls",
    };
  }
  return {
    ticker: "HDFCBANK.CASH",
    badge: "NSE CASH • SWING",
    entry: "₹1,642.50",
    t1: "₹1,695.00",
    t2: "₹1,750.00",
    sl: "₹1,608.00",
    rr: "1:3.0+",
    heroSub: "Steady Capital Growth with Disciplined Delivery",
  };
}

const MOTION_STEPS = [
  {
    num: "01",
    tag: "STEP 01 • SECTOR & SETUP",
    title: "Industry-Leading Research",
    desc: "We screen liquidity, institutional volume spikes, VWAP structure, and open-interest buildup across Indian markets before selecting any setup.",
    pillA: "SEBI Reg. DEMO-RA-2026001",
    pillB: "15+ Yrs Experience",
  },
  {
    num: "02",
    tag: "STEP 02 • DISCIPLINED ENTRY",
    title: "Pre-Calculated Entry & Targets",
    desc: "Every recommendation ships with an exact entry zone, realistic Target 1 & Target 2 milestones, and a non-negotiable Stop Loss.",
    pillA: "Exact Entry Range",
    pillB: "Strict Stop-Loss",
  },
  {
    num: "03",
    tag: "STEP 03 • ZERO-DELAY DISPATCH",
    title: "Real-Time Multi-Channel Alerts",
    desc: "Instant fan-out across Telegram, WhatsApp, SMS & Email simultaneously so active subscribers never miss a single entry.",
    pillA: "9:15 AM – 11:30 PM Active",
    pillB: "ALL Channels Synced",
  },
  {
    num: "04",
    tag: "STEP 04 • OPEN P&L AUDIT",
    title: "Transparent INR P&L Ledger",
    desc: "Every call outcome and realized profit or loss in INR is tracked publicly inside our Performance & P&L Ledger.",
    pillA: "Verified Outcomes",
    pillB: "INR Audit Trail",
  },
];

export function PlanDetailView({
  pkg,
  allPackages,
  config,
}: {
  pkg: SerializedPackageView;
  allPackages: SerializedPackageView[];
  config: WebsiteConfig;
}) {
  const signal = getSampleSignalForPlan(pkg);
  const [activeStep, setActiveStep] = useState(0);

  const enabledTiers = useMemo(() => {
    const valid = pkg.tiers.filter((t) => t.enabled && t.price > 0);
    return valid.length > 0
      ? valid
      : [{ months: 1, label: pkg.durationLabel, price: pkg.baseFee, enabled: true }];
  }, [pkg]);

  const [selectedPlans, setSelectedPlans] = useState<SelectedPlanChoice[]>([
    {
      packageId: pkg.id,
      durationLabel: enabledTiers[0].label,
    },
  ]);

  const handleSelectTierAndScroll = (durationLabel: string) => {
    setSelectedPlans((prev) => {
      const exists = prev.some((s) => s.packageId === pkg.id);
      if (exists) {
        return prev.map((s) => (s.packageId === pkg.id ? { ...s, durationLabel } : s));
      }
      return [...prev, { packageId: pkg.id, durationLabel }];
    });
    const el = document.getElementById("register-form");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const telHref = `tel:${config.expertPhone.replace(/[^+\d]/g, "") || "+91 9000000000"}`;
  const monthlyBase = enabledTiers[0]?.price || pkg.baseFee;
  const heroBgSrc = pkg.imageSrc || "";

  return (
    <main className="yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      {/* 1. Breadcrumb + Institutional FinTech Light Showcase Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#E2ECEF] bg-white py-8 text-[#0F172A] sm:py-12 lg:py-14">
        {heroBgSrc ? (
          <div className="pointer-events-none absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroBgSrc}
              alt={pkg.name}
              className="h-full w-full object-cover object-center opacity-10"
            />
          </div>
        ) : null}

        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#64748B]">
            <Link href="/" className="hover:text-[#084853]">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
            <Link href="/#services" className="hover:text-[#084853]">
              Our Packages
            </Link>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
            <span className="font-bold text-[#0F172A]">{pkg.name}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            {/* Left Editorial Hero */}
            <div className="rounded-3xl border border-[#E2ECEF] bg-[#F4FAFB] p-6 shadow-xs sm:p-10 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#059669]" />
                {config.heroBadge}
              </div>

              <h1 className="mt-5 text-3xl leading-[1.1] font-black tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
                {pkg.name}.{" "}
                <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-4 underline-offset-4">
                  {signal.heroSub}.
                </span>
              </h1>

              <p className="mt-4 text-base leading-relaxed text-[#475569]">
                {pkg.description ||
                  `At Your Company, our ${pkg.name} advisory combines disciplined technical levels, institutional order flow, and strict stop-loss management across ${pkg.segment}.`}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#plan-packages"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#084853]"
                >
                  View {pkg.name} Packages
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href={telHref}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F4FAFB]"
                >
                  <PhoneCall className="h-4 w-4 text-[#0B5D6B]" />
                  Talk to Expert ({config.expertPhone})
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#E2ECEF] pt-5 text-xs font-semibold text-[#475569] sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0B5D6B]" /> Pre-Calculated Entry &amp;
                  Targets
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669]" /> Strict Stop-Loss Protection
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0B5D6B]" /> Multi-Channel Zero-Delay
                  Alerts
                </span>
              </div>
            </div>

            {/* Right Floating Motion-Graphic Live Signal Card */}
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="animate-float-slow w-full max-w-sm rounded-3xl border border-[#E2ECEF] bg-white/95 p-6 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#45C4D6]" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-[#0B5D6B]" />
                    </span>
                    <span className="font-mono text-sm font-extrabold text-[#0F172A]">
                      {signal.ticker}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20">
                    {signal.badge}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#64748B]">BUY LEVEL:</span>
                    <span className="tabular-nums font-mono font-bold text-[#0F172A]">
                      {signal.entry}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#64748B]">TARGET 1:</span>
                    <span className="tabular-nums font-mono font-extrabold text-[#0B5D6B]">
                      {signal.t1}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#64748B]">TARGET 2:</span>
                    <span className="tabular-nums font-mono font-extrabold text-[#0B5D6B]">
                      {signal.t2}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#64748B]">STOP LOSS:</span>
                    <span className="tabular-nums font-mono font-bold text-[#E11D48]">
                      {signal.sl}
                    </span>
                  </div>
                </div>

                {/* Live Animated Momentum Shimmer Bar */}
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                  <div className="animate-shimmer h-full w-1/2 rounded-full bg-[#0B5D6B]" />
                </div>
                <div className="mt-3 flex items-center justify-between pt-1 text-xs font-bold">
                  <span className="text-[#475569]">Risk-to-Reward: {signal.rr}</span>
                  <span className="inline-flex items-center gap-1 text-[#0B5D6B]">
                    <ShieldCheck className="h-3.5 w-3.5" /> SEBI Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Motion-Graphic Strategy Chart & 4-Step Execution Flow */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-md sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
                  WHY CHOOSE US
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                  Why Trade <span className="italic text-[#0B5D6B]">{pkg.name}</span> with Your Company?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
                  Every trade setup is engineered around strict risk-to-reward precision, institutional
                  breakout confirmation, and immediate multi-channel execution.
                </p>

                {/* Live Institutional Chart Preview */}
                <div className="mt-6 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-5 text-[#0F172A] shadow-2xs">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#0F172A]">
                    <span>{pkg.name} · LIVE STRATEGY TRAJECTORY</span>
                    <span className="font-mono text-[#059669]">{signal.rr} R:R</span>
                  </div>

                  <svg viewBox="0 0 420 150" className="mt-3 h-36 w-full overflow-visible">
                    <path
                      d="M15 120 Q 95 110, 140 85 T 260 55 T 395 22 L 395 145 L 15 145 Z"
                      fill="#0B5D6B"
                      fillOpacity="0.09"
                    />
                    <path
                      d="M15 120 Q 95 110, 140 85 T 260 55 T 395 22"
                      fill="none"
                      stroke="#0B5D6B"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      className="animate-chart-draw"
                    />
                    <circle cx="15" cy="120" r="5" fill="#E11D48" />
                    <circle cx="140" cy="85" r="5" fill="#0B5D6B" />
                    <circle cx="260" cy="55" r="5" fill="#0B5D6B" />
                    <circle cx="395" cy="22" r="6" fill="#059669" />
                  </svg>

                  <div className="mt-2 grid grid-cols-4 gap-2 text-center text-[11px] font-bold">
                    <div className="rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] py-1.5 text-[#E11D48]">SL: {signal.sl}</div>
                    <div className="rounded-lg border border-[#E2ECEF] bg-white py-1.5 text-[#0F172A]">
                      Entry: {signal.entry}
                    </div>
                    <div className="rounded-lg border border-[#059669]/30 bg-[#ECFDF5] py-1.5 text-[#059669]">
                      T1: {signal.t1}
                    </div>
                    <div className="rounded-lg border border-[#059669]/30 bg-[#ECFDF5] py-1.5 font-bold text-[#059669]">
                      T2: {signal.t2}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Interactive 4-Step Animated Strategy Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                {MOTION_STEPS.map((st, idx) => {
                  const isActive = activeStep === idx;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                        isActive
                          ? "border-[#0B5D6B] bg-[#E6F7FA]/60 shadow-md ring-1 ring-[#0B5D6B]"
                          : "border-[#E2ECEF] bg-[#F4FAFB] hover:border-[#45C4D6] hover:bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                            {st.tag}
                          </span>
                          <span className="rounded-lg bg-[#0B5D6B] px-2 py-0.5 font-mono text-xs font-bold text-white">
                            #{st.num}
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold text-[#0F172A]">{st.title}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{st.desc}</p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#E2ECEF]/70 pt-3">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] ring-1 ring-[#E2ECEF]">
                          {st.pillA}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                          {st.pillB}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Service Highlights + Tailored Desk Showcase */}
      <section className="py-6 sm:py-10">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
                OUR SERVICE
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                Maximize Your Returns with{" "}
                <span className="italic text-[#0B5D6B]">Expert {pkg.name}</span> at Your Company!
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
                Each research alert is backed by disciplined risk allocation, live market monitoring,
                and instant Telegram, WhatsApp, SMS &amp; Email delivery.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4">
                  <span className="rounded bg-[#0B5D6B] px-2 py-0.5 font-mono text-xs font-bold text-white">
                    01
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-[#0F172A]">
                    Expert Insights &amp; Setups
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-[#475569]">
                    {pkg.highlights.slice(0, 3).map((hl) => (
                      <li key={hl} className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4">
                  <span className="rounded bg-[#0B5D6B] px-2 py-0.5 font-mono text-xs font-bold text-white">
                    02
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-[#0F172A]">
                    Tailored Risk &amp; Sizing
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-[#475569]">
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                      <span>Pre-defined Entry &amp; Stop Loss</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                      <span>Zero-delay Multi-Channel Alerts</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                      <span>5-Day Auto Renewal Reminders</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-[#E2ECEF] bg-[#0B5D6B] lg:col-span-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroBgSrc}
                alt={pkg.name}
                className="h-72 w-full object-cover opacity-85 sm:h-96"
              />
              <div className="animate-float-slow absolute right-4 bottom-4 left-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/25 bg-white/95 p-4 text-xs shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#0B5D6B]" />
                  <span className="font-bold text-[#0F172A]">
                    Active Signal · {signal.ticker} Target Hit
                  </span>
                </div>
                <span className="font-mono font-bold text-[#0B5D6B]">SEBI DEMO-RA-2026001</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 4-Column Exclusive Packages Section */}
      <section
        id="plan-packages"
        className="scroll-mt-24 border-y border-[#E2ECEF] bg-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-1 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
              EXPLORE OUR EXCLUSIVE PACKAGES!
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              Maximize Your Profits – Select the{" "}
              <span className="italic text-[#0B5D6B]">{pkg.name}</span> Package Today!
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#475569] sm:text-base">
              Pick Monthly, Quarterly, Half Yearly, or Yearly tenure below — prices reflect exact
              subscription fees set in Admin.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { match: 1, title: "Monthly", days: "22 Trading Days", badge: null },
              { match: 3, title: "Quarterly", days: "66 Trading Days", badge: null },
              {
                match: 6,
                title: "Half Yearly",
                days: "132 Trading Days",
                badge: "⭐ Most Popular",
              },
              { match: 12, title: "Yearly", days: "264 Trading Days", badge: "💎 Best Value" },
            ].map((meta, idx) => {
              const tier =
                enabledTiers.find((t) => t.months === meta.match) ||
                enabledTiers[Math.min(enabledTiers.length - 1, idx)] || {
                  months: meta.match,
                  label: `${meta.match} Month${meta.match > 1 ? "s" : ""}`,
                  price: monthlyBase * meta.match,
                  enabled: true,
                };
              const isPopular = meta.match === 6;
              const perMonth = Math.round(tier.price / Math.max(1, tier.months));
              const savings = Math.max(0, monthlyBase * tier.months - tier.price);

              return (
                <div
                  key={meta.title}
                  className={`flex flex-col justify-between rounded-3xl p-6 transition hover:-translate-y-1 ${
                    isPopular
                      ? "border-2 border-[#0B5D6B] bg-[#E6F7FA]/20 shadow-xl"
                      : "border border-[#E2ECEF] bg-white shadow-xs hover:shadow-md"
                  }`}
                >
                  <div>
                    {meta.badge && (
                      <span
                        className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${
                          isPopular
                            ? "bg-[#0B5D6B] text-white"
                            : "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20"
                        }`}
                      >
                        {meta.badge}
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold text-[#0F172A]">{meta.title}</h3>
                    <p className="text-xs font-medium text-[#64748B]">{meta.days}</p>

                    <div className="mt-4">
                      <p className="tabular-nums text-3xl font-extrabold text-[#0F172A]">
                        ₹{tier.price.toLocaleString("en-IN")}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        ₹{perMonth.toLocaleString("en-IN")} / mo · + {pkg.gstRate}% GST
                      </p>
                      {savings > 0 && (
                        <span className="mt-2 inline-block rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-xs font-bold text-[#0B5D6B]">
                          Save ₹{savings.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <ul className="mt-5 space-y-2.5 border-t border-[#E2ECEF] pt-4 text-sm text-[#475569]">
                      {[
                        `${pkg.name} setups`,
                        "Expert technical analysis",
                        "Pre-defined Entry, SL & Targets",
                        "ALL channels instant dispatch",
                        `${meta.days} full coverage`,
                      ].map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectTierAndScroll(tier.label)}
                    className={`mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-3 text-sm font-bold transition ${
                      isPopular
                        ? "bg-[#0B5D6B] text-white shadow-md hover:opacity-95"
                        : "border border-[#E2ECEF] bg-white text-[#0F172A] hover:border-[#084853] hover:text-[#084853]"
                    }`}
                  >
                    Get Started Now! <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. 8 Must-Follow Golden Rules for Stock Market Success (Pinned Cards) */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-white px-3.5 py-1 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
              RULES FOR STOCK MARKET SUCCESS
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              8 Must-Follow Rules for{" "}
              <span className="italic text-[#0B5D6B]">Stock Market Success!</span>
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#475569] sm:text-base">
              Follow these 8 essential rules to navigate the stock market successfully and make
              smarter, disciplined trading decisions.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {GOLDEN_RULES.map((rule) => (
              <div
                key={rule.num}
                className="relative flex flex-col justify-between rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-xs transition duration-300 hover:-translate-y-1.5 hover:border-[#084853]/40 hover:shadow-lg"
              >
                {/* Decorative Pinned Dot */}
                <span
                  className={`mx-auto mb-3 h-3 w-3 rounded-full shadow-xs ring-4 ring-[#E2ECEF] ${rule.dotColor}`}
                />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-2xl font-extrabold text-[#0F172A]">
                      {rule.num}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${rule.tagBg}`}>
                      {rule.tag}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-[#0F172A]">{rule.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">{rule.desc}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E2ECEF] pt-3 text-[11px] font-semibold text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${rule.dotColor}`} />
                    Your Company Rule
                  </span>
                  <span className="font-mono">Rule #{rule.num}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Direct Integrated Client Registration Section pre-selected with this Plan */}
      <ClientRegistrationSection
        packages={allPackages}
        controlledPlans={selectedPlans}
        onChangePlans={setSelectedPlans}
      />
    </main>
  );
}
