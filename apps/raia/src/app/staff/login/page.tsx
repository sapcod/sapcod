"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { DEMO_STAFF_ACCOUNTS } from "@/lib/demo-credentials";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Crown,
  Layers,
  Lock,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";

const STAFF_LEVEL_CARDS = [
  {
    level: 1,
    badge: "LEVEL 1",
    name: "Lead Call & Follow-Up Desk",
    desc: "Manage assigned CRM leads, log follow-ups, & submit client onboarding details.",
    demoEmail: "neha.l1@yourcompany.com",
    icon: UserCheck,
  },
  {
    level: 2,
    badge: "LEVEL 2",
    name: "Senior Relationship & Trial Desk",
    desc: "Assign leads, activate free trials, manage subscription plans, & export reports.",
    demoEmail: "rohit.l2@yourcompany.com",
    icon: Users,
  },
  {
    level: 3,
    badge: "LEVEL 3",
    name: "Desk Manager & Revenue Ops",
    desc: "Oversee team pipelines, invoices, KYC compliance checks, and research feeds.",
    demoEmail: "vikram.l3@yourcompany.com",
    icon: TrendingUp,
  },
  {
    level: 4,
    badge: "LEVEL 4",
    name: "Director & Executive Governance",
    desc: "Full administrative escalation access across client ops & multi-channel staff chat.",
    demoEmail: "admin@yourcompany.com",
    icon: Crown,
  },
];

export default function StaffLoginPage() {
  const router = useRouter();
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (emailVal: string, passVal: string, lvl: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/staff/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailVal,
          password: passVal,
          selectedLevel: lvl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid staff credentials or level mismatch.");
        return;
      }
      router.replace("/staff");
      router.refresh();
    } catch {
      setError("Network error while connecting to Staff Panel.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password, selectedLevel);
  };

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader />

      <main className="flex flex-1 items-center py-12">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white shadow-lg lg:grid-cols-12">
            {/* Left Light Clearance Matrix */}
            <div className="flex flex-col justify-between border-b border-[#E2ECEF] bg-[#F4FAFB] p-8 sm:p-10 lg:col-span-6 lg:border-r lg:border-b-0">
              <div>
                <BrandLogo tone="light" size="lg" subtitle="Staff Level Workspace" />

                <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#059669]/30 bg-[#ECFDF5] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#059669] uppercase">
                  <Layers className="h-3.5 w-3.5 text-[#0B5D6B]" />
                  Level-Gated Staff Access (L1–L4)
                </div>

                <h1 className="mt-4 text-3xl leading-tight font-black text-[#0F172A]">
                  Select Your{" "}
                  <span className="text-[#0B5D6B]">Clearance</span>{" "}
                  <span className="text-[#059669]">Level</span>
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
                  Click a card below to switch level or launch its matching Demo account instantly
                  (Password: <code className="rounded border border-[#E2ECEF] bg-white px-1.5 py-0.5 font-mono font-bold text-[#0B5D6B]">Demo@2026</code>).
                </p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STAFF_LEVEL_CARDS.map((item) => {
                    const Icon = item.icon;
                    const active = selectedLevel === item.level;
                    return (
                      <div
                        key={item.level}
                        onClick={() => setSelectedLevel(item.level)}
                        className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                          active
                            ? "border-[#0B5D6B] bg-white shadow-sm ring-1 ring-[#E2ECEF]"
                            : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                              active
                                ? "bg-[#0B5D6B] text-white"
                                : "bg-[#F4FAFB] text-[#475569]"
                            }`}
                          >
                            {item.badge}
                          </span>
                          <Icon
                            className={`h-4 w-4 ${active ? "text-[#0B5D6B]" : "text-[#64748B]"}`}
                          />
                        </div>
                        <p className="mt-2 text-xs font-extrabold text-[#0F172A]">{item.name}</p>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-[#64748B]">
                          {item.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* All 6 Seeded Staff Demo Credentials */}
                <div className="mt-5 rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-black tracking-wider text-[#0B5D6B] uppercase">
                      All Staff Demo Accounts (1-Click Launch)
                    </p>
                    <span className="rounded bg-[#E6F7FA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0B5D6B]">
                      Pass: Demo@2026
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {DEMO_STAFF_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setSelectedLevel(acc.level);
                          setEmail(acc.email);
                          setPassword(acc.password);
                          performLogin(acc.email, acc.password, acc.level);
                        }}
                        className="flex flex-col items-start rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2.5 text-left transition hover:border-[#0B5D6B] hover:bg-[#E6F7FA]/80"
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-[#0F172A]">
                            {acc.fullName}
                          </span>
                          <span className="rounded bg-[#0B5D6B] px-1.5 py-0.5 text-[9px] font-black text-white">
                            {acc.badge}
                          </span>
                        </div>
                        <span className="mt-0.5 font-mono text-[10px] font-bold text-[#0B5D6B]">
                          {acc.email}
                        </span>
                        <span className="mt-0.5 text-[10px] text-[#64748B]">
                          {acc.roleTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Login Form */}
            <div className="flex flex-col justify-center bg-white p-8 text-[#0F172A] sm:p-10 lg:col-span-6">
              <div className="h-1.5 w-20 rounded-full bg-[#0B5D6B]" />
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-[#0F172A] sm:text-2xl">
                    Level {selectedLevel}{" "}
                    <span className="text-[#0B5D6B]">Staff Panel</span>
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Credentials must match your assigned Staff Level
                  </p>
                </div>
              </div>

              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#059669]/30 bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#059669]">
                <ShieldCheck className="h-4 w-4 text-[#059669]" />
                Staff Live Online Presence &amp; 5MB Chat Attachments Included
              </div>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                    Staff Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@yourcompany.com"
                    className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                >
                  {loading
                    ? `Verifying Level ${selectedLevel} Access...`
                    : `Sign In to Level ${selectedLevel} Staff Desk`}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-4 text-xs font-semibold text-[#64748B]">
                <Link href="/" className="inline-flex items-center gap-1 hover:text-[#084853]">
                  <ArrowLeft className="h-3.5 w-3.5" /> Public Home
                </Link>
                <div className="flex items-center gap-3">
                  <Link href="/login" className="font-extrabold text-[#0B5D6B] hover:underline">
                    Unified Hub
                  </Link>
                  <span>·</span>
                  <Link href="/admin/login" className="font-extrabold text-[#0B5D6B] hover:underline">
                    Admin Console →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
