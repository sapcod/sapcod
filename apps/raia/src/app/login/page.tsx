"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ClientRegistrationSection } from "@/components/ClientRegistrationSection";
import {
  DEMO_ADMINS,
  DEMO_CLIENTS,
  DEMO_STAFF_ACCOUNTS,
} from "@/lib/demo-credentials";
import type { SerializedPackageView } from "@/lib/package-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
  UserPlus,
  Users,
} from "lucide-react";

type PortalTab = "client" | "staff" | "admin" | "register";

function UnifiedLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const initialTab: PortalTab =
    initialTabParam === "staff" ||
    initialTabParam === "admin" ||
    initialTabParam === "register"
      ? initialTabParam
      : "client";

  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab);
  const [packages, setPackages] = useState<SerializedPackageView[]>([]);
  const [config, setConfig] = useState<WebsiteConfig>(DEFAULT_WEBSITE_CONFIG);
  const [packagesLoaded, setPackagesLoaded] = useState(false);

  // Client auth state
  const [clientIdentifier, setClientIdentifier] = useState("");
  const [clientMobile, setClientMobile] = useState("");

  // Staff auth state
  const [staffLevel, setStaffLevel] = useState<1 | 2 | 3 | 4>(1);
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  // Admin auth state
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/website", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.packages)) setPackages(json.packages);
        if (json.config) setConfig(json.config);
      })
      .catch(() => {})
      .finally(() => setPackagesLoaded(true));
  }, []);

  const switchTab = (tab: PortalTab) => {
    setActiveTab(tab);
    setError(null);
  };

  const loginClient = async (identifier: string, mobile: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/client/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          mobile: mobile.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Client login failed. Check Registration ID / Email and Mobile.");
        return;
      }
      router.replace("/client");
      router.refresh();
    } catch {
      setError("Network error while signing in to Client Portal.");
    } finally {
      setLoading(false);
    }
  };

  const loginStaff = async (email: string, password: string, level: 1 | 2 | 3 | 4) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/staff/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          selectedLevel: level,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Staff login failed or Staff Level mismatch.");
        return;
      }
      router.replace("/staff");
      router.refresh();
    } catch {
      setError("Network error while signing in to Staff Panel.");
    } finally {
      setLoading(false);
    }
  };

  const loginAdmin = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Admin login failed. Check credentials.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in to Admin Console.");
    } finally {
      setLoading(false);
    }
  };

  const tabs: Array<{
    id: PortalTab;
    label: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "client", label: "Client Portal", sub: "Signals, KYC & Billing", icon: Terminal },
    { id: "staff", label: "Staff Panel (L1–L4)", sub: "CRM, Trials & Chat", icon: Layers },
    { id: "admin", label: "Admin Console", sub: "Full Ops & Finance", icon: ShieldCheck },
    { id: "register", label: "New Registration", sub: "Subscribe / Free Trial", icon: UserPlus },
  ];

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader packages={packages} config={config} />

      {/* Top Unified Access Header & Tab Switcher */}
      <section className="border-b border-[#E2ECEF] bg-white py-8 text-[#0F172A] sm:py-10">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                <KeyRound className="h-3.5 w-3.5 text-[#059669]" />
                All-in-One Demo Access &amp; Onboarding Hub
              </div>
              <h1 className="mt-3 text-3xl leading-tight font-black tracking-tight text-[#0F172A] sm:text-4xl">
                Unified{" "}
                <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-4 underline-offset-4">
                  Login &amp; Registration
                </span>{" "}
                Portal
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#475569]">
                Sign in directly to Client Terminal, Staff Workspace (Level 1–4), or Admin Console
                using 1-click demo accounts, or register a brand-new client subscription below.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
                <Link
                  href="/client/login"
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[#475569] transition hover:border-[#0B5D6B]/40 hover:text-[#0B5D6B]"
                >
                  Dedicated Client Login ↗
                </Link>
                <Link
                  href="/staff/login"
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[#475569] transition hover:border-[#0B5D6B]/40 hover:text-[#0B5D6B]"
                >
                  Dedicated Staff Login ↗
                </Link>
                <Link
                  href="/admin/login"
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[#475569] transition hover:border-[#0B5D6B]/40 hover:text-[#0B5D6B]"
                >
                  Dedicated Admin Login ↗
                </Link>
              </div>
            </div>

            {/* Live Multi-Portal Motion Graphic Widget */}
            <div className="rounded-2xl border border-[#45C4D6]/30 bg-[#071015] p-4 text-[#F8FAFC] shadow-md lg:col-span-5">
              <div className="flex items-center justify-between text-[10px] font-black tracking-wider uppercase">
                <span className="inline-flex items-center gap-1.5 text-[#45C4D6]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#059669]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#059669]" />
                  </span>
                  Unified Auth Telemetry
                </span>
                <span className="font-mono text-[#94A3B8]">3 PORTALS LIVE</span>
              </div>
              <svg viewBox="0 0 320 92" className="mt-2 h-24 w-full" aria-hidden="true">
                <line
                  x1="54"
                  y1="46"
                  x2="160"
                  y2="46"
                  stroke="#45C4D6"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                >
                  <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.3s" repeatCount="indefinite" />
                </line>
                <line
                  x1="160"
                  y1="46"
                  x2="266"
                  y2="46"
                  stroke="#059669"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                >
                  <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.3s" repeatCount="indefinite" />
                </line>
                <rect x="10" y="24" width="84" height="44" rx="10" fill="#0E1F28" stroke="#45C4D6" strokeOpacity="0.5" />
                <text x="52" y="43" textAnchor="middle" fill="#E6F7FA" fontSize="9" fontWeight="800">CLIENT</text>
                <text x="52" y="56" textAnchor="middle" fill="#94A3B8" fontSize="7.5">Terminal</text>

                <circle cx="160" cy="46" r="26" fill="#0B5D6B" stroke="#45C4D6" strokeWidth="1.5">
                  <animate attributeName="r" values="24;27;24" dur="2.2s" repeatCount="indefinite" />
                </circle>
                <text x="160" y="44" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">STAFF</text>
                <text x="160" y="55" textAnchor="middle" fill="#E6F7FA" fontSize="7.5">L1 – L4</text>

                <rect x="226" y="24" width="84" height="44" rx="10" fill="#0E1F28" stroke="#059669" strokeOpacity="0.7" />
                <text x="268" y="43" textAnchor="middle" fill="#ECFDF5" fontSize="9" fontWeight="800">ADMIN</text>
                <text x="268" y="56" textAnchor="middle" fill="#94A3B8" fontSize="7.5">Full Ops</text>
              </svg>
            </div>
          </div>

          {/* 4-Portal Switcher */}
          <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {tabs.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                    isActive
                      ? "border-[#0B5D6B] bg-[#0B5D6B] text-white shadow-sm"
                      : "border-[#E2ECEF] bg-[#F4FAFB] text-[#0F172A] hover:border-[#45C4D6] hover:bg-[#E6F7FA]/60"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isActive ? "bg-white/15 text-white" : "bg-white text-[#0B5D6B] ring-1 ring-[#E2ECEF]"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-black">{t.label}</p>
                    <p
                      className={`truncate text-[11px] font-medium ${
                        isActive ? "text-[#E6F7FA]" : "text-[#64748B]"
                      }`}
                    >
                      {t.sub}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 py-8 sm:py-10">
        {activeTab === "register" ? (
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
            {packagesLoaded ? (
              <ClientRegistrationSection packages={packages} />
            ) : (
              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-12 text-center text-sm font-medium text-[#64748B]">
                Loading advisory registration plans...
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left: Active Portal Sign-In Form */}
              <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
                <div className="h-1.5 w-16 rounded-full bg-[#0B5D6B]" />

                {activeTab === "client" && (
                  <>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]">
                        <Terminal className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black text-[#0F172A]">Client Portal Login</h2>
                        <p className="text-xs text-[#64748B]">
                          Registration ID / Email + 10-Digit Mobile (no password needed)
                        </p>
                      </div>
                    </div>

                    {error && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void loginClient(clientIdentifier, clientMobile);
                      }}
                      className="mt-6 space-y-4"
                    >
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          Registration ID or Email
                        </label>
                        <input
                          type="text"
                          required
                          value={clientIdentifier}
                          onChange={(e) => setClientIdentifier(e.target.value)}
                          placeholder="YC-2026-000001 or rohan.sharma@example.com"
                          className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          10-Digit Registered Mobile
                        </label>
                        <input
                          type="tel"
                          required
                          value={clientMobile}
                          onChange={(e) => setClientMobile(e.target.value)}
                          placeholder="9811001101"
                          className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                      >
                        {loading ? "Signing In..." : "Enter Client Portal"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                )}

                {activeTab === "staff" && (
                  <>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black text-[#0F172A]">Staff Panel Login</h2>
                        <p className="text-xs text-[#64748B]">
                          Select matching Staff Level (L1–L4) + Email &amp; Password
                        </p>
                      </div>
                    </div>

                    {error && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void loginStaff(staffEmail, staffPassword, staffLevel);
                      }}
                      className="mt-6 space-y-4"
                    >
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          Clearance Level
                        </label>
                        <div className="mt-1.5 grid grid-cols-4 gap-2">
                          {([1, 2, 3, 4] as const).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setStaffLevel(lvl)}
                              className={`rounded-xl border py-2 text-xs font-black transition ${
                                staffLevel === lvl
                                  ? "border-[#0B5D6B] bg-[#0B5D6B] text-white"
                                  : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:border-[#45C4D6]"
                              }`}
                            >
                              LEVEL {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          Staff Email
                        </label>
                        <input
                          type="email"
                          required
                          value={staffEmail}
                          onChange={(e) => setStaffEmail(e.target.value)}
                          placeholder="neha.l1@yourcompany.com"
                          className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          value={staffPassword}
                          onChange={(e) => setStaffPassword(e.target.value)}
                          placeholder="Demo@2026"
                          className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                      >
                        {loading ? "Verifying Level..." : `Sign In as Level ${staffLevel} Staff`}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                )}

                {activeTab === "admin" && (
                  <>
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]">
                        <Lock className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black text-[#0F172A]">Admin Console Login</h2>
                        <p className="text-xs text-[#64748B]">
                          Super Admin &amp; Compliance Officer authentication
                        </p>
                      </div>
                    </div>

                    {error && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void loginAdmin(adminEmail, adminPassword);
                      }}
                      className="mt-6 space-y-4"
                    >
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          Admin Email
                        </label>
                        <input
                          type="email"
                          required
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          placeholder="admin@yourcompany.com"
                          className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          placeholder="Demo@2026"
                          className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                      >
                        {loading ? "Signing In..." : "Enter Admin Console"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                )}

                <div className="mt-6 flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                    Want to create a new client?
                  </span>
                  <button
                    type="button"
                    onClick={() => switchTab("register")}
                    className="font-extrabold text-[#0B5D6B] hover:underline"
                  >
                    Open Registration →
                  </button>
                </div>
              </div>

              {/* Right: Complete Demo Credentials Quick-Launch Directory */}
              <div className="space-y-6 lg:col-span-7">
                {/* 1. Admin Demo Accounts */}
                <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
                    <div>
                      <h3 className="text-sm font-black text-[#0F172A]">
                        1. Admin Panel Accounts (`/admin/login`)
                      </h3>
                      <p className="text-[11px] text-[#64748B]">
                        Full command, finance, KYC &amp; gateway administration
                      </p>
                    </div>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0B5D6B]">
                      Password: Demo@2026
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {DEMO_ADMINS.map((adm) => (
                      <button
                        key={adm.email}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setActiveTab("admin");
                          setAdminEmail(adm.email);
                          setAdminPassword(adm.password);
                          void loginAdmin(adm.email, adm.password);
                        }}
                        className="flex flex-col items-start rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-left transition hover:border-[#0B5D6B] hover:bg-[#E6F7FA]/80"
                      >
                        <span className="text-xs font-extrabold text-[#0F172A]">{adm.label}</span>
                        <span className="mt-0.5 font-mono text-[11px] font-bold text-[#0B5D6B]">
                          {adm.email}
                        </span>
                        <span className="mt-1 text-[10px] text-[#64748B]">
                          {adm.role} · Click to Login →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Staff L1-L4 Demo Accounts */}
                <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
                    <div>
                      <h3 className="text-sm font-black text-[#0F172A]">
                        2. Staff Panel Accounts (`/staff/login`)
                      </h3>
                      <p className="text-[11px] text-[#64748B]">
                        Auto-selects exact Level (L1–L4) &amp; launches Staff CRM directly
                      </p>
                    </div>
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#059669]">
                      Password: Demo@2026
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {DEMO_STAFF_ACCOUNTS.map((st) => (
                      <button
                        key={st.email}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setActiveTab("staff");
                          setStaffLevel(st.level);
                          setStaffEmail(st.email);
                          setStaffPassword(st.password);
                          void loginStaff(st.email, st.password, st.level);
                        }}
                        className="flex flex-col items-start rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-left transition hover:border-[#0B5D6B] hover:bg-[#E6F7FA]/80"
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-[#0F172A]">
                            {st.fullName}
                          </span>
                          <span className="rounded bg-[#0B5D6B] px-1.5 py-0.5 text-[9px] font-black text-white">
                            {st.badge}
                          </span>
                        </div>
                        <span className="mt-0.5 truncate font-mono text-[10px] font-bold text-[#0B5D6B]">
                          {st.email}
                        </span>
                        <span className="mt-1 text-[10px] text-[#64748B]">{st.roleTitle}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Client Portal Demo Accounts */}
                <div className="rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECEF] pb-3">
                    <div>
                      <h3 className="text-sm font-black text-[#0F172A]">
                        3. Client Portal Accounts (`/client/login`)
                      </h3>
                      <p className="text-[11px] text-[#64748B]">
                        Registration ID / Email + 10-Digit Mobile (1-Click Terminal Sign In)
                      </p>
                    </div>
                    <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                      4 Demo Clients
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {DEMO_CLIENTS.map((cl) => (
                      <button
                        key={cl.regId}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setActiveTab("client");
                          setClientIdentifier(cl.regId);
                          setClientMobile(cl.mobile);
                          void loginClient(cl.regId, cl.mobile);
                        }}
                        className="flex flex-col items-start rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-left transition hover:border-[#0B5D6B] hover:bg-[#E6F7FA]/80"
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-[#0F172A]">{cl.name}</span>
                          <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-bold text-[#059669]">
                            {cl.status}
                          </span>
                        </div>
                        <span className="mt-0.5 font-mono text-[10px] font-bold text-[#0B5D6B]">
                          {cl.regId} · {cl.mobile}
                        </span>
                        <span className="mt-0.5 truncate text-[10px] text-[#64748B]">
                          {cl.email}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter packages={packages} config={config} />
    </div>
  );
}

export default function UnifiedLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-sm font-medium text-[var(--text-muted)]">
          Loading Unified Portal Login...
        </div>
      }
    >
      <UnifiedLoginContent />
    </Suspense>
  );
}
