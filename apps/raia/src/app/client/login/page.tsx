"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { DEMO_CLIENTS } from "@/lib/demo-credentials";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

export default function ClientPortalLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (identVal: string, mobVal: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/client/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identVal.trim(),
          mobile: mobVal.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to sign in. Please check your registered details.");
        return;
      }
      router.replace("/client");
      router.refresh();
    } catch {
      setError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(identifier, mobile);
  };

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader />

      <main className="flex flex-1 items-center py-12">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white shadow-lg lg:grid-cols-12">
          {/* Left Institutional Light Showcase */}
          <div className="flex flex-col justify-between border-b border-[#E2ECEF] bg-[#F4FAFB] p-8 sm:p-10 lg:col-span-6 lg:border-r lg:border-b-0">
            <div>
              <BrandLogo tone="light" size="lg" subtitle="Client Advisory Terminal" />

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Live Client Demo Sandbox
              </div>

              <h1 className="mt-4 text-3xl leading-tight font-black text-[#0F172A] sm:text-4xl">
                Track Signals,{" "}
                <span className="text-[#0B5D6B]">Equity Curve &amp; KYC</span>{" "}
                <span className="text-[#0F172A]">in One Terminal</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                Sign in with your Client Registration ID / Email and 10-digit Mobile Number, or use
                one of our instant Demo Clients below to explore the portal right away.
              </p>

              {/* Portal Capability Grid */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-2xs">
                  <TrendingUp className="h-4 w-4 text-[#059669]" />
                  <p className="mt-2 text-xs font-extrabold text-[#0F172A]">Live Market Signals</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Entry zones, strict SL &amp; targets synced in real time
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-2xs">
                  <BarChart3 className="h-4 w-4 text-[#0B5D6B]" />
                  <p className="mt-2 text-xs font-extrabold text-[#0F172A]">Auto Trade Journal</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Dynamic cumulative equity curve &amp; INR P&amp;L history
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-2xs">
                  <CreditCard className="h-4 w-4 text-[#0B5D6B]" />
                  <p className="mt-2 text-xs font-extrabold text-[#0F172A]">Billing &amp; GST PDFs</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Cashfree, PineLabs, Bank Wire &amp; A4 Tax Invoices
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-2xs">
                  <ShieldCheck className="h-4 w-4 text-[#059669]" />
                  <p className="mt-2 text-xs font-extrabold text-[#0F172A]">KYC &amp; 24x7 Support</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Digital eSign agreement &amp; 5MB ticket attachments
                  </p>
                </div>
              </div>
            </div>

            {/* 1-Click Demo Client Switcher */}
            <div className="mt-8 rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-black tracking-wider text-[#0B5D6B] uppercase">
                1-Click Demo Client Sign-In
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_CLIENTS.map((dc) => (
                  <button
                    key={dc.regId}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setIdentifier(dc.regId);
                      setMobile(dc.mobile);
                      performLogin(dc.regId, dc.mobile);
                    }}
                    className="flex flex-col items-start rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-left transition hover:border-[#084853] hover:bg-[#D2F0F6]/70"
                  >
                    <span className="text-xs font-extrabold text-[#0F172A]">{dc.name}</span>
                    <span className="mt-0.5 font-mono text-[10px] font-bold text-[#0B5D6B]">
                      {dc.regId} · {dc.mobile}
                    </span>
                    <span className="mt-0.5 truncate text-[10px] text-[#475569]">{dc.email}</span>
                    <span className="mt-1 rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-bold text-[#059669]">
                      {dc.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Light Form Card */}
          <div className="flex flex-col justify-center bg-white p-8 text-[#0F172A] sm:p-10 lg:col-span-6">
            <div className="h-1.5 w-20 rounded-full bg-[#0B5D6B]" />
            <h2 className="mt-4 text-2xl font-black tracking-tight text-[#0F172A]">
              Client Portal Sign In
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Access your Your Company subscription dashboard, live tips &amp; invoices.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                  Registration ID or Registered Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. YC-2026-000001 or rohan.sharma@example.com"
                  className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] transition focus:border-[#0B5D6B] focus:bg-white focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                  10-Digit Registered Mobile
                </label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-sm font-medium text-[#0F172A] transition focus:border-[#0B5D6B] focus:bg-white focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
              >
                {loading ? "Authenticating Client..." : "Enter Client Terminal"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs text-[#475569]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                <span>New to Your Company?</span>
              </div>
              <Link href="/register" className="font-extrabold text-[#0B5D6B] hover:underline">
                Register Demo Plan →
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-4 text-xs font-semibold text-[#64748B]">
              <Link href="/login" className="font-extrabold text-[#0B5D6B] hover:underline">
                Unified Login &amp; Register
              </Link>
              <div className="flex items-center gap-3">
                <Link href="/staff/login" className="hover:text-[#084853]">
                  Staff Portal →
                </Link>
                <Link href="/admin/login" className="hover:text-[#0F172A]">
                  Admin Console →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
