"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getPackageSlug, type SerializedPackageView } from "@/lib/package-utils";
import type { TipsPerformanceSummary } from "@/lib/tips-performance";
import { formatInrSigned } from "@/lib/tips-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import {
  ClientRegistrationSection,
  type SelectedPlanChoice,
} from "@/components/ClientRegistrationSection";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileSignature,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";

function classifyServiceTab(pkg: SerializedPackageView): "Options" | "Futures" | "Cash & MCX" {
  const hay = `${pkg.name} ${pkg.segment}`.toLowerCase();
  if (hay.includes("future")) return "Futures";
  if (
    hay.includes("cash") ||
    hay.includes("swing") ||
    hay.includes("commodity") ||
    hay.includes("mcx") ||
    hay.includes("hni") ||
    hay.includes("portfolio")
  ) {
    return "Cash & MCX";
  }
  return "Options";
}

function getTierMeta(pkg: SerializedPackageView) {
  const hay = `${pkg.name} ${pkg.segment}`.toLowerCase();
  if (hay.includes("nifty") && hay.includes("option") && !hay.includes("bank")) {
    return { tag: "Index Options", rr: "1:2.5", timeframe: "Intraday & Expiry Special" };
  }
  if (hay.includes("bank") && hay.includes("option")) {
    return { tag: "High-Beta Index", rr: "1:2.5+", timeframe: "Intraday Scalps & Swings" };
  }
  if (hay.includes("future")) {
    return { tag: "Index / Stock Futures", rr: "1:2.2", timeframe: "Positional & Intraday" };
  }
  if (hay.includes("commodity") || hay.includes("mcx")) {
    return { tag: "MCX Gold & Crude", rr: "1:2.0", timeframe: "5:00 PM - 11:30 PM" };
  }
  if (hay.includes("cash") || hay.includes("swing") || hay.includes("equity")) {
    return { tag: "Delivery & Swing", rr: "1:3.0+", timeframe: "Delivery & Short Swing" };
  }
  if (hay.includes("hni")) {
    return { tag: "Bespoke Desk", rr: "Asymmetric Alpha", timeframe: "Bespoke Multi-Leg" };
  }
  return { tag: pkg.segment, rr: "1:2.5", timeframe: "Intraday & Swing" };
}

export function YourCompanyHomeLanding({
  packages,
  perf,
  config = DEFAULT_WEBSITE_CONFIG,
}: {
  packages: SerializedPackageView[];
  perf: TipsPerformanceSummary;
  config?: WebsiteConfig;
}) {
  const [heroSignalMode, setHeroSignalMode] = useState<"BUY" | "SELL">("BUY");
  const [serviceTab, setServiceTab] = useState<"ALL" | "Options" | "Futures" | "Cash & MCX">("ALL");
  const [featuredPackageId, setFeaturedPackageId] = useState<string>(packages[0]?.id || "");
  const [selectedRegPlans, setSelectedRegPlans] = useState<SelectedPlanChoice[]>(() => {
    if (packages.length === 0) return [];
    const first = packages[0];
    const enabled = first.tiers.filter((t) => t.enabled && t.price > 0);
    return [{ packageId: first.id, durationLabel: enabled[0]?.label || first.durationLabel }];
  });

  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [faqCat, setFaqCat] = useState("All Questions");
  const [openFaq, setOpenFaq] = useState<string>(config.faqs[0]?.num || "01");
  const [showDemoPopup, setShowDemoPopup] = useState(false);
  const [demoCountdown, setDemoCountdown] = useState(5);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      try {
        if (localStorage.getItem("yc_demo_visitor_verified_v1")) {
          setShowDemoPopup(true);
        }
      } catch {
        // ignore storage read
      }
    }, 0);
    const handleUnlocked = () => {
      setDemoCountdown(5);
      setShowDemoPopup(true);
    };
    window.addEventListener("yc_demo_unlocked", handleUnlocked);
    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener("yc_demo_unlocked", handleUnlocked);
    };
  }, []);

  useEffect(() => {
    if (!showDemoPopup) return;
    const intervalId = window.setInterval(() => {
      setDemoCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    const timeoutId = window.setTimeout(() => {
      setShowDemoPopup(false);
    }, 5000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDemoPopup(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showDemoPopup]);

  const filteredServices = useMemo(() => {
    if (serviceTab === "ALL") return packages;
    return packages.filter((p) => classifyServiceTab(p) === serviceTab);
  }, [packages, serviceTab]);

  const featuredPkg = useMemo(
    () => packages.find((p) => p.id === featuredPackageId) || packages[0] || null,
    [packages, featuredPackageId]
  );

  const faqCategories = useMemo(
    () => ["All Questions", ...Array.from(new Set((config.faqs || []).map((f) => f.category)))],
    [config.faqs]
  );

  const filteredFaqs = useMemo(() => {
    const list = config.faqs || [];
    if (faqCat === "All Questions") return list;
    return list.filter((f) => f.category === faqCat);
  }, [config.faqs, faqCat]);

  const addPlanAndScroll = (pkg: SerializedPackageView, durationLabel?: string) => {
    const enabled = pkg.tiers.filter((t) => t.enabled && t.price > 0);
    const chosenDur = durationLabel || enabled[0]?.label || pkg.durationLabel;
    setSelectedRegPlans((prev) => {
      const exists = prev.some((x) => x.packageId === pkg.id);
      if (exists) {
        return prev.map((x) =>
          x.packageId === pkg.id ? { packageId: pkg.id, durationLabel: chosenDur } : x
        );
      }
      return [...prev, { packageId: pkg.id, durationLabel: chosenDur }];
    });
    const el = document.getElementById("registration-form");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const activeTestimonial =
    (config.testimonials || [])[testimonialIdx] || (config.testimonials || [])[0];

  const isBuy = heroSignalMode === "BUY";

  return (
    <main className="min-h-screen yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      {/* PREMIUM AUTO-CLOSING DEMO NOTICE POPUP WITH LIVE MOTION GRAPHICS (5s) */}
      {showDemoPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-showcase-popup-title"
          onClick={() => setShowDemoPopup(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071015]/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#45C4D6]/50 bg-white text-[#0F172A] shadow-2xl"
          >
            <div className="h-1.5 w-full bg-[#0B5D6B]" />

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Live Motion Graphic Stage */}
              <div className="relative flex flex-col justify-between overflow-hidden border-b border-[#45C4D6]/20 bg-[#071015] p-6 text-[#F8FAFC] md:col-span-5 md:border-r md:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6]/30 bg-[#0E1F28] px-2.5 py-1 text-[10px] font-black tracking-wider text-[#45C4D6] uppercase">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#059669] opacity-80" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#059669]" />
                    </span>
                    Live Architecture
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[#94A3B8]">SANDBOX</span>
                </div>

                {/* Animated SVG Brand Hub & Module Sync Diagram */}
                <div className="my-5 flex items-center justify-center">
                  <svg
                    viewBox="0 0 240 165"
                    className="h-40 w-full max-w-[230px]"
                    aria-hidden="true"
                  >
                    {/* Animated Flow Connectors */}
                    <line
                      x1="120"
                      y1="78"
                      x2="45"
                      y2="30"
                      stroke="#45C4D6"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      strokeOpacity="0.7"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="16"
                        to="0"
                        dur="1.4s"
                        repeatCount="indefinite"
                      />
                    </line>
                    <line
                      x1="120"
                      y1="78"
                      x2="195"
                      y2="30"
                      stroke="#059669"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      strokeOpacity="0.8"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="16"
                        to="0"
                        dur="1.4s"
                        repeatCount="indefinite"
                      />
                    </line>
                    <line
                      x1="120"
                      y1="78"
                      x2="45"
                      y2="128"
                      stroke="#059669"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      strokeOpacity="0.8"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="16"
                        to="0"
                        dur="1.4s"
                        repeatCount="indefinite"
                      />
                    </line>
                    <line
                      x1="120"
                      y1="78"
                      x2="195"
                      y2="128"
                      stroke="#45C4D6"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      strokeOpacity="0.7"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="16"
                        to="0"
                        dur="1.4s"
                        repeatCount="indefinite"
                      />
                    </line>

                    {/* Pulsing Outer Ring */}
                    <circle
                      cx="120"
                      cy="78"
                      r="34"
                      fill="none"
                      stroke="#45C4D6"
                      strokeWidth="1"
                      strokeOpacity="0.35"
                    >
                      <animate
                        attributeName="r"
                        values="30;40;30"
                        dur="2.4s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="stroke-opacity"
                        values="0.5;0.1;0.5"
                        dur="2.4s"
                        repeatCount="indefinite"
                      />
                    </circle>

                    {/* Central Brand Hub */}
                    <circle
                      cx="120"
                      cy="78"
                      r="27"
                      fill="#0B5D6B"
                      stroke="#45C4D6"
                      strokeWidth="2"
                    />
                    <text
                      x="120"
                      y="75"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="8.5"
                      fontWeight="800"
                    >
                      YOUR
                    </text>
                    <text
                      x="120"
                      y="86"
                      textAnchor="middle"
                      fill="#E6F7FA"
                      fontSize="8.5"
                      fontWeight="800"
                    >
                      BRAND
                    </text>

                    {/* 4 Satellite Nodes */}
                    <rect
                      x="8"
                      y="14"
                      width="74"
                      height="26"
                      rx="8"
                      fill="#0E1F28"
                      stroke="#45C4D6"
                      strokeOpacity="0.45"
                    />
                    <text
                      x="45"
                      y="30"
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      Logo &amp; Theme
                    </text>

                    <rect
                      x="158"
                      y="14"
                      width="74"
                      height="26"
                      rx="8"
                      fill="#0E1F28"
                      stroke="#059669"
                      strokeOpacity="0.6"
                    />
                    <text
                      x="195"
                      y="30"
                      textAnchor="middle"
                      fill="#ECFDF5"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      KYC &amp; eSign
                    </text>

                    <rect
                      x="8"
                      y="116"
                      width="74"
                      height="26"
                      rx="8"
                      fill="#0E1F28"
                      stroke="#059669"
                      strokeOpacity="0.6"
                    />
                    <text
                      x="45"
                      y="132"
                      textAnchor="middle"
                      fill="#ECFDF5"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      Billing &amp; Plans
                    </text>

                    <rect
                      x="158"
                      y="116"
                      width="74"
                      height="26"
                      rx="8"
                      fill="#0E1F28"
                      stroke="#45C4D6"
                      strokeOpacity="0.45"
                    />
                    <text
                      x="195"
                      y="132"
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      3 Live Portals
                    </text>
                  </svg>
                </div>

                {/* Animated Live Signal Sparkline Footer */}
                <div className="rounded-xl border border-[#45C4D6]/20 bg-[#0E1F28] p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-[#94A3B8]">CUSTOMIZATION ENGINE</span>
                    <span className="text-[#059669]">100% READY</span>
                  </div>
                  <svg viewBox="0 0 200 28" className="mt-1.5 h-6 w-full" aria-hidden="true">
                    <polyline
                      fill="none"
                      stroke="#45C4D6"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points="4,22 28,18 52,20 76,12 104,15 132,7 162,10 192,4"
                    />
                    <circle cx="192" cy="4" r="3" fill="#059669">
                      <animate
                        attributeName="r"
                        values="2.5;5;2.5"
                        dur="1.2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  </svg>
                </div>
              </div>

              {/* Right Message & Actions */}
              <div className="flex flex-col justify-between p-6 sm:p-7 md:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3 py-1 text-[10.5px] font-black tracking-wider text-[#0B5D6B] uppercase">
                      <Sparkles className="h-3.5 w-3.5 text-[#059669]" />
                      Demo Purpose Showcase
                    </span>

                    <div className="flex items-center gap-2">
                      {/* Circular Countdown Ring */}
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
                        <svg viewBox="0 0 24 24" className="h-4 w-4 -rotate-90" aria-hidden="true">
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            fill="none"
                            stroke="#E2ECEF"
                            strokeWidth="2.5"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            fill="none"
                            stroke="#0B5D6B"
                            strokeWidth="2.5"
                            strokeDasharray="56.55"
                            strokeDashoffset={56.55 * (1 - demoCountdown / 5)}
                            className="transition-all duration-1000 ease-linear"
                          />
                        </svg>
                        <span className="font-mono tabular-nums">{demoCountdown}s</span>
                      </div>

                      <button
                        type="button"
                        aria-label="Close demo notice"
                        onClick={() => setShowDemoPopup(false)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] transition hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h2
                    id="demo-showcase-popup-title"
                    className="mt-4 text-2xl leading-tight font-black tracking-tight text-[#0F172A]"
                  >
                    Built for Demo —{" "}
                    <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-2 underline-offset-4">
                      Fully Customizable
                    </span>{" "}
                    for Your Brand
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                    Welcome! This live platform demonstrates our end-to-end Advisory &amp; FinTech
                    architecture. Your{" "}
                    <strong className="text-[#0F172A]">
                      logo, brand name, colors, plans, KYC/eSign, payment gateways, and Client,
                      Staff &amp; Admin panels
                    </strong>{" "}
                    will be customized 100% for your business.
                  </p>

                  <div className="mt-4 space-y-2 text-xs font-semibold text-[#0F172A]">
                    <div className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                      <span>Complete White-Label Branding, Domain &amp; Custom Plans</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
                      <span>All Demo Accounts Ready in Unified Login Hub (`/login`)</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6F7FA]">
                    <div
                      className="h-full rounded-full bg-[#0B5D6B] transition-all duration-1000 ease-linear"
                      style={{ width: `${(demoCountdown / 5) * 100}%` }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                    <Link
                      href="/login"
                      onClick={() => setShowDemoPopup(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-2.5 text-xs font-extrabold text-[#0B5D6B] transition hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA]"
                    >
                      All-in-One Login Hub
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowDemoPopup(false)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[#084853]"
                    >
                      Explore Live Demo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. INSTITUTIONAL FINTECH LIGHT SPLIT HERO (ZERO GRADIENTS) */}
      <section className="border-b border-[#E2ECEF] bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Typography + Actions */}
            <div className="lg:col-span-6">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3.5 py-1.5 text-[11px] font-extrabold tracking-wider uppercase">
                <span className="h-2 w-2 rounded-full bg-[#059669]" />
                <span className="text-[#0B5D6B]">{config.heroBadge}</span>
                <span className="text-[#45C4D6]">•</span>
                <span className="text-[#475569]">Institutional Desk</span>
              </div>

              <h1 className="mt-6 text-4xl leading-[1.06] font-black tracking-tight text-[#0F172A] sm:text-5xl lg:text-[3.5rem]">
                {config.heroTitleStart}{" "}
                <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-4 underline-offset-[6px]">
                  {config.heroTitleHighlight}
                </span>{" "}
                <span className="text-[#0F172A]">{config.heroTitleEnd}</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569]">
                {config.heroSubtitle}
              </p>

              {/* Solid Action Buttons: Coastal Teal Primary + Elevated Portal Outline */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#registration-form"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-6 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#084853]"
                >
                  {config.heroPrimaryCta}
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/client/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-6 py-3.5 text-sm font-black text-[#0F172A] shadow-2xs transition hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                >
                  <Terminal className="h-4 w-4 text-[#0B5D6B]" />
                  Launch Client Demo
                </Link>
              </div>

                {/* Compact 3-Column Metrics */}
              <div className="mt-9 grid grid-cols-3 gap-3 border-t border-[#E2ECEF] pt-6">
                <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5]/70 p-3">
                  <p className="text-[10px] font-bold tracking-wider text-[#059669] uppercase">
                    Demo Net P&amp;L
                  </p>
                  <p className="mt-1 text-lg font-black text-[#0F172A] tabular-nums sm:text-xl">
                    {formatInrSigned(perf.netProfitLossAmount)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#45C4D6]/40 bg-[#E6F7FA]/80 p-3">
                  <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                    Risk Stop-Loss
                  </p>
                  <p className="mt-1 text-lg font-black text-[#0F172A] tabular-nums sm:text-xl">
                    100% Defined
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                  <p className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                    Active Plans
                  </p>
                  <p className="mt-1 text-lg font-black text-[#0B5D6B] tabular-nums sm:text-xl">
                    {packages.length} Tiers
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Flat Institutional Signal Card */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-[#E2ECEF] bg-[#F4FAFB] shadow-lg">
                <div className="h-1.5 w-full bg-[#0B5D6B]" />
                <div className="p-5 sm:p-6">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-4">
                    <div>
                      <p className="text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                        Interactive Trade Signal Terminal
                      </p>
                      <h2 className="mt-0.5 text-base font-black text-[#0F172A]">
                        Your Company Live Execution Preview
                      </h2>
                    </div>

                    <div className="inline-flex rounded-xl border border-[#E2ECEF] bg-white p-1 text-xs font-extrabold">
                      <button
                        type="button"
                        onClick={() => setHeroSignalMode("BUY")}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          isBuy
                            ? "bg-[#059669] text-white shadow-2xs"
                            : "text-[#475569] hover:text-[#059669]"
                        }`}
                      >
                        BUY SETUP
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroSignalMode("SELL")}
                        className={`rounded-lg px-3 py-1.5 transition ${
                          !isBuy
                            ? "bg-[#E11D48] text-white shadow-2xs"
                            : "text-[#475569] hover:text-[#E11D48]"
                        }`}
                      >
                        HEDGE / SHORT
                      </button>
                    </div>
                  </div>

                  {/* Active Signal Showcase */}
                  <div
                    className={`mt-4 rounded-2xl border bg-white p-4 transition-colors ${
                      isBuy ? "border-[#059669]/30" : "border-[#E11D48]/30"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase ${
                            isBuy
                              ? "bg-[#059669] text-white"
                              : "bg-[#E11D48] text-white"
                          }`}
                        >
                          {isBuy ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {isBuy ? "BUY CALL" : "SHORT / HEDGE"}
                        </span>
                        <span className="text-sm font-black text-[#0F172A]">
                          {isBuy ? "NIFTY 24,650 CE (Weekly)" : "BANKNIFTY 52,900 PE (Weekly)"}
                        </span>
                      </div>
                      <span className="rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0B5D6B]">
                        DEMO-SIG-{isBuy ? "01" : "02"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2.5">
                        <p className="text-[10px] font-bold text-[#64748B] uppercase">Entry Zone</p>
                        <p className="mt-1 font-mono text-sm font-black text-[#0F172A]">
                          {isBuy ? "₹138 – 144" : "₹280 – 292"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-2.5">
                        <p className="text-[10px] font-bold text-[#E11D48] uppercase">
                          Strict Stop-Loss
                        </p>
                        <p className="mt-1 font-mono text-sm font-black text-[#E11D48]">
                          {isBuy ? "₹112" : "₹235"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5] p-2.5">
                        <p className="text-[10px] font-bold text-[#059669] uppercase">Target 1</p>
                        <p className="mt-1 font-mono text-sm font-black text-[#059669]">
                          {isBuy ? "₹178" : "₹345"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5] p-2.5">
                        <p className="text-[10px] font-bold text-[#059669] uppercase">Target 2</p>
                        <p className="mt-1 font-mono text-sm font-black text-[#059669]">
                          {isBuy ? "₹214" : "₹410"}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-[11px] text-[#475569]">
                      Synchronized automatically to Client Trade Journal &amp; Equity Curve upon
                      delivery.
                    </p>
                  </div>

                  {/* Quick 3-Portal Demo Access Links inside Light Hero Card */}
                  <div className="mt-4">
                    <p className="text-[10px] font-extrabold tracking-wider text-[#64748B] uppercase">
                      Explore All 3 Live Demo Panels (Pre-Loaded Credentials)
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <Link
                        href="/client/login"
                        className="group flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 transition hover:border-[#45C4D6] hover:bg-[#E6F7FA]"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#0B5D6B]">Client Portal</p>
                          <p className="text-[10px] text-[#64748B]">Tips, Journal &amp; KYC</p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#0B5D6B] transition group-hover:translate-x-0.5" />
                      </Link>
                      <Link
                        href="/staff/login"
                        className="group flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 transition hover:border-[#059669] hover:bg-[#ECFDF5]/70"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#0F172A]">Staff Panel</p>
                          <p className="text-[10px] text-[#64748B]">L1–L4 CRM &amp; Chat</p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#059669] transition group-hover:translate-x-0.5" />
                      </Link>
                      <Link
                        href="/admin/login"
                        className="group flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 transition hover:border-slate-500 hover:bg-[#F4FAFB]"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#0F172A]">Admin Console</p>
                          <p className="text-[10px] text-[#475569]">Full Ops &amp; Finance</p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-[#475569] transition group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INSTITUTIONAL WORKFLOW ARCHITECTURE (ABOUT) */}
      <section id="about" className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" /> {config.aboutBadge}
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
              {config.aboutTitleStart}{" "}
              <span className="text-[#0B5D6B]">{config.aboutTitleHighlight}</span>{" "}
              <span className="text-[#059669]">{config.aboutTitleEnd}</span>
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-[#475569]">
            {config.aboutDescription}
          </p>
        </div>

        {/* 4 Bento Workflow Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#0B5D6B]">
              <UserCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">
              1. PAN &amp; KRA Verification
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              Instant PAN validation, duplicate checks, and KYC onboarding steps integrated inside a
              dedicated Client Onboarding Wizard.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#059669]/30 hover:shadow-md">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <FileSignature className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">
              2. Digital Agreement &amp; Logs
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              Automated 12-page client agreement generation, Aadhaar-style eSign demo flow, and
              tamper-evident checksum verification.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#0B5D6B]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">
              3. Payment Links &amp; Invoices
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              Cashfree, PineLabs, and direct Bank Wire payment links with full transaction event logs
              and automated A4 Tax Invoice PDFs.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#059669]/30 hover:shadow-md">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">
              4. Live Tips &amp; Trade Journal
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              Multi-channel trade call broadcasting linked directly to each client&apos;s Personal
              Trade Journal and real-time Equity Curve.
            </p>
          </div>
        </div>
      </section>

      {/* 4. SERVICES & PRICING MATRIX */}
      <section
        id="services"
        className="border-y border-[#E2ECEF] bg-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/30 bg-[#ECFDF5] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#059669] uppercase">
                {config.packagesBadge}
              </span>
              <h2 className="mt-2.5 text-3xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
                {config.servicesTitleStart}{" "}
                <span className="text-[#0B5D6B]">{config.servicesTitleHighlight}</span>
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#475569]">{config.servicesSubtitle}</p>
            </div>

            {/* Category Filter Tabs */}
            <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-1.5">
              {(["ALL", "Options", "Futures", "Cash & MCX"] as const).map((tab) => {
                const active = serviceTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setServiceTab(tab)}
                    className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                      active
                        ? "bg-[#0B5D6B] text-white shadow-xs"
                        : "text-[#475569] hover:bg-white hover:text-[#084853]"
                    }`}
                  >
                    {tab === "ALL" ? `All Plans (${packages.length})` : tab}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Light Featured Spotlight */}
          {featuredPkg && (
            <div className="mt-8 overflow-hidden rounded-3xl border border-[#E2ECEF] bg-[#F4FAFB] shadow-sm">
              <div className="h-1.5 w-full bg-[#0B5D6B]" />
              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:items-center lg:p-8">
                <div className="lg:col-span-5">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#0B5D6B] px-3 py-0.5 text-[10px] font-black text-white uppercase">
                      Spotlight Plan
                    </span>
                    <span className="rounded-full border border-[#059669]/30 bg-[#ECFDF5] px-3 py-0.5 text-[10px] font-extrabold text-[#059669]">
                      {featuredPkg.segment}
                    </span>
                  </div>
                  <h3 className="mt-3 text-2xl font-black text-[#0F172A]">{featuredPkg.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
                    {featuredPkg.description ||
                      "Structured research calls with strict stop-loss, entry range, and multi-target exits."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#475569]">
                    <span className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1">
                      R:R Target:{" "}
                      <strong className="text-[#0B5D6B]">{getTierMeta(featuredPkg).rr}</strong>
                    </span>
                    <span className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1">
                      Horizon:{" "}
                      <strong className="text-[#059669]">{getTierMeta(featuredPkg).timeframe}</strong>
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {featuredPkg.tiers
                      .filter((t) => t.enabled && t.price > 0)
                      .map((tier) => (
                        <button
                          key={tier.label}
                          type="button"
                          onClick={() => addPlanAndScroll(featuredPkg, tier.label)}
                          className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-white p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-[#45C4D6]"
                        >
                          <span className="text-[11px] font-bold text-[#64748B] uppercase">
                            {tier.label}
                          </span>
                          <span className="mt-2 text-lg font-black text-[#0F172A] tabular-nums">
                            ₹{tier.price.toLocaleString("en-IN")}
                          </span>
                          <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#0B5D6B]">
                            Select Plan <ArrowRight className="h-3 w-3" />
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Plan Cards Grid */}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((pkg, idx) => {
              const meta = getTierMeta(pkg);
              const enabledTiers = pkg.tiers.filter((t) => t.enabled && t.price > 0);
              const basePrice = enabledTiers[0]?.price ?? pkg.baseFee;
              const isPrimaryAccent = idx % 2 === 0;
              return (
                <div
                  key={pkg.id}
                  onMouseEnter={() => setFeaturedPackageId(pkg.id)}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#45C4D6] hover:shadow-md"
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-1 ${
                      isPrimaryAccent ? "bg-[#0B5D6B]" : "bg-[#059669]"
                    }`}
                  />
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          isPrimaryAccent
                            ? "bg-[#E6F7FA] text-[#0B5D6B]"
                            : "bg-[#ECFDF5] text-[#059669]"
                        }`}
                      >
                        {meta.tag}
                      </span>
                      <span className="rounded-lg bg-[#F4FAFB] px-2 py-0.5 font-mono text-[10px] font-bold text-[#475569]">
                        R:R {meta.rr}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-black text-[#0F172A]">{pkg.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#475569]">
                      {pkg.description ||
                        "Disciplined setups with pre-market levels and strict risk protection."}
                    </p>

                    <div className="mt-4 flex items-baseline gap-1.5 border-t border-[#E2ECEF] pt-3">
                      <span className="text-2xl font-black text-[#0F172A] tabular-nums">
                        ₹{basePrice.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs font-semibold text-[#64748B]">
                        / {enabledTiers[0]?.label || pkg.durationLabel} (+18% GST)
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-xs text-[#475569]">
                      <li className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isPrimaryAccent ? "text-[#0B5D6B]" : "text-[#059669]"
                          }`}
                        />
                        <span>{meta.timeframe}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isPrimaryAccent ? "text-[#0B5D6B]" : "text-[#059669]"
                          }`}
                        />
                        <span>Live Portal + WhatsApp + Trade Journal Sync</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addPlanAndScroll(pkg)}
                      className="flex-1 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#084853]"
                    >
                      Select for Demo
                    </button>
                    <Link
                      href={`/plans/${getPackageSlug(pkg)}`}
                      className="rounded-xl border border-[#E2ECEF] px-3 py-2.5 text-xs font-bold text-[#475569] transition hover:bg-[#F4FAFB] hover:text-[#084853]"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. LIGHT PERFORMANCE LEDGER & 3-PORTAL DEMO LAUNCHER */}
      <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/30 bg-[#ECFDF5] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#059669] uppercase">
                <BarChart3 className="h-3.5 w-3.5 text-[#059669]" /> Demo Performance &amp; P&amp;L
                Ledger
              </span>
              <h2 className="mt-3 text-2xl font-black tracking-tight text-[#0F172A] sm:text-3xl">
                Transparent{" "}
                <span className="text-[#0B5D6B]">Profit &amp; Loss</span> Tracking
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
                Inspect every historical call outcome across Stock Cash, Index Options, Futures &amp;
                Commodity setups synced live with our Trade Journal engine.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-[#059669]/30 bg-[#ECFDF5] px-4 py-3.5">
                <p className="text-[10px] font-bold text-[#059669] uppercase">Net P&amp;L</p>
                <p className="mt-1 text-base font-black text-[#059669] tabular-nums sm:text-xl">
                  {formatInrSigned(perf.netProfitLossAmount)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-3.5">
                <p className="text-[10px] font-bold text-[#0B5D6B] uppercase">Gross Profit</p>
                <p className="mt-1 text-base font-black text-[#0F172A] tabular-nums sm:text-xl">
                  +₹{Math.round(perf.grossProfitAmount).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3.5">
                <p className="text-[10px] font-bold text-[#475569] uppercase">Audited Calls</p>
                <p className="mt-1 text-base font-black text-[#0F172A] tabular-nums sm:text-xl">
                  {perf.totalCalls}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] pt-5">
            <span className="text-xs text-[#475569]">
              Filter demo calls live by segment, horizon (Intraday / Delivery / BTST / STBT) &amp;
              date range.
            </span>
            <Link
              href="/performance"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-[#084853]"
            >
              Open Full Performance Ledger
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Dedicated 3-Portal Demo Walkthrough Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[10px] font-black text-[#0B5D6B] uppercase">
                Client Experience
              </span>
              <Users className="h-5 w-5 text-[#0B5D6B]" />
            </div>
            <h3 className="mt-3 text-lg font-black text-[#0F172A]">Client Advisory Terminal</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              View live market tips, auto-updated Personal Trade Journal &amp; Equity Curve, KYC
              status, eSign agreement, invoices, affiliate stats, and support chat.
            </p>
            <Link
              href="/client/login"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#084853]"
            >
              Sign In to Client Demo <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[10px] font-black text-[#059669] uppercase">
                Staff Experience
              </span>
              <Briefcase className="h-5 w-5 text-[#059669]" />
            </div>
            <h3 className="mt-3 text-lg font-black text-[#0F172A]">Staff CRM &amp; Chat Desk</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              Test L1–L4 level-gated staff permissions, live lead follow-ups, real-time online
              presence status, 5MB chat file attachments, and avatar sync.
            </p>
            <Link
              href="/staff/login"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#047857]"
            >
              Sign In to Staff Demo <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#F4FAFB] px-3 py-1 text-[10px] font-black text-[#0F172A] uppercase">
                Admin Experience
              </span>
              <Lock className="h-5 w-5 text-[#0F172A]" />
            </div>
            <h3 className="mt-3 text-lg font-black text-[#0F172A]">Executive Admin Console</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              Manage CRM pipelines, broadcast tips, generate Cashfree/PineLabs/Bank Wire payment
              links, inspect audit reports, HR payroll, and CMS settings.
            </p>
            <Link
              href="/admin/login"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-2 text-xs font-extrabold text-[#0F172A] transition hover:bg-[#084853] hover:border-[#084853] hover:text-white"
            >
              Sign In to Admin Demo <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. EMBEDDED DEMO REGISTRATION SECTION */}
      <ClientRegistrationSection
        packages={packages}
        controlledPlans={selectedRegPlans}
        onChangePlans={setSelectedRegPlans}
      />

      {/* 7. TESTIMONIALS */}
      {(config.testimonials || []).length > 0 && activeTestimonial && (
        <section className="border-t border-[#E2ECEF] bg-white py-14">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-extrabold text-[#0B5D6B] uppercase">
                  Client Feedback
                </span>
                <h2 className="mt-2 text-2xl font-black text-[#0F172A] sm:text-3xl">
                  Trusted Demo Workflows at <span className="text-[#0B5D6B]">Your Company</span>
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialIdx((prev) =>
                      prev === 0 ? config.testimonials.length - 1 : prev - 1
                    )
                  }
                  aria-label="Previous testimonial"
                  className="rounded-xl border border-[#E2ECEF] p-2.5 text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialIdx((prev) => (prev + 1) % config.testimonials.length)
                  }
                  aria-label="Next testimonial"
                  className="rounded-xl border border-[#E2ECEF] p-2.5 text-[#0B5D6B] hover:bg-[#E6F7FA]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {config.testimonials.slice(0, 4).map((t, idx) => (
                <div
                  key={t.id}
                  className={`rounded-2xl border p-6 transition ${
                    idx === testimonialIdx
                      ? "border-[#45C4D6] bg-[#E6F7FA]/40 shadow-sm"
                      : "border-[#E2ECEF] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-black text-white ${
                          idx % 2 === 0 ? "bg-[#0B5D6B]" : "bg-[#059669]"
                        }`}
                      >
                        {t.initials}
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-[#0F172A]">{t.name}</p>
                        <p className="text-[11px] font-medium text-[#64748B]">{t.role}</p>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#45C4D6]/30 bg-[#E6F7FA] px-2 py-1 text-[#0B5D6B]">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#475569] sm:text-sm">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. CATEGORIZED FAQ ACCORDION */}
      {(config.faqs || []).length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-extrabold text-[#059669] uppercase">
                Frequently Asked Questions
              </span>
              <h2 className="mt-2 text-2xl font-black text-[#0F172A] sm:text-3xl">
                Everything About <span className="text-[#0B5D6B]">Your Company</span>
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {faqCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFaqCat(c)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    faqCat === c
                      ? "bg-[#0B5D6B] text-white"
                      : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB] hover:text-[#084853]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredFaqs.map((item) => {
              const isOpen = openFaq === item.num;
              return (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border bg-white transition ${
                    isOpen ? "border-[#45C4D6] shadow-sm" : "border-[#E2ECEF]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? "" : item.num)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${
                          isOpen
                            ? "bg-[#0B5D6B] text-white"
                            : "bg-[#F4FAFB] text-[#475569]"
                        }`}
                      >
                        {item.num}
                      </span>
                      <span className="text-sm font-bold text-[#0F172A]">{item.q}</span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                        isOpen ? "rotate-180 text-[#0B5D6B]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#E2ECEF] bg-[#F4FAFB] px-5 py-3.5 text-xs leading-relaxed text-[#475569]">
                      <div className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                        <span>{item.a}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
