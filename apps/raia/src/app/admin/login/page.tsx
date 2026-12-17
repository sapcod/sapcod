"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { DEMO_ADMINS } from "@/lib/demo-credentials";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Briefcase,
  Lock,
  ShieldCheck,
  Terminal,
  Users,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (emailVal: string, passVal: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailVal, password: passVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed. Check credentials.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader />

      <main className="flex flex-1 items-center py-12">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white shadow-lg lg:grid-cols-12">
          {/* Left Institutional Light Command Overview */}
          <div className="flex flex-col justify-between border-b border-[#E2ECEF] bg-[#F4FAFB] p-8 sm:p-10 lg:col-span-6 lg:border-r lg:border-b-0">
            <div>
              <BrandLogo tone="light" size="lg" subtitle="Executive Admin Console" />

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                Operations, Finance &amp; Compliance Control
              </div>

              <h1 className="mt-4 text-3xl leading-tight font-black text-[#0F172A] sm:text-4xl">
                Unified{" "}
                <span className="text-[#0B5D6B]">Command Desk</span>{" "}
                <span className="text-[#0F172A]">for Your Company</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                Inspect live CRM leads, dispatch market research signals, issue payment links &amp;
                tax invoices, audit KYC/eSign compliance, and monitor HR &amp; staff chat in real
                time.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#E2ECEF] bg-white p-3">
                  <Users className="h-4 w-4 text-[#0B5D6B]" />
                  <p className="mt-1.5 font-extrabold text-[#0F172A]">CRM &amp; Clients</p>
                  <p className="text-[11px] text-[#64748B]">KYC links &amp; payment logs</p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF] bg-white p-3">
                  <BarChart3 className="h-4 w-4 text-[#059669]" />
                  <p className="mt-1.5 font-extrabold text-[#0F172A]">Tips &amp; P&amp;L</p>
                  <p className="text-[11px] text-[#64748B]">Broadcast + outcome sync</p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF] bg-white p-3">
                  <Briefcase className="h-4 w-4 text-[#059669]" />
                  <p className="mt-1.5 font-extrabold text-[#0F172A]">Staff &amp; HR Chat</p>
                  <p className="text-[11px] text-[#64748B]">Online status &amp; file sharing</p>
                </div>
                <div className="rounded-xl border border-[#E2ECEF] bg-white p-3">
                  <Terminal className="h-4 w-4 text-[#0B5D6B]" />
                  <p className="mt-1.5 font-extrabold text-[#0F172A]">CMS &amp; Gateways</p>
                  <p className="text-[11px] text-[#64748B]">Cashfree, PineLabs &amp; Wire</p>
                </div>
              </div>
            </div>

            {/* 1-Click Demo Admin Credentials */}
            <div className="mt-8 rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-black tracking-wider text-[#475569] uppercase">
                1-Click Demo Admin Access
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_ADMINS.map((adm) => (
                  <button
                    key={adm.email}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setEmail(adm.email);
                      setPassword(adm.password);
                      performLogin(adm.email, adm.password);
                    }}
                    className="flex flex-col items-start rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-left transition hover:border-[#084853] hover:bg-[#D2F0F6]/70"
                  >
                    <span className="text-xs font-extrabold text-[#0F172A]">{adm.label}</span>
                    <span className="mt-0.5 font-mono text-[10px] font-bold text-[#0B5D6B]">
                      {adm.email}
                    </span>
                    <span className="mt-1 rounded bg-[#E2ECEF]/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#475569]">
                      Pass: {adm.password} · {adm.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="flex flex-col justify-center bg-white p-8 text-[#0F172A] sm:p-10 lg:col-span-6">
            <div className="h-1.5 w-20 rounded-full bg-[#0B5D6B]" />
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl font-black tracking-tight text-[#0F172A]">
                  Admin Sign In
                </h2>
                <p className="text-xs text-[#64748B]">
                  Authorized Your Company Console authentication
                </p>
              </div>
            </div>

            {error && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold tracking-wide text-[#475569] uppercase">
                  Admin Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourcompany.com"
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
                {loading ? "Signing In..." : "Sign In to Admin Panel"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs text-[#475569]">
              <span>Assigned Staff (Level 1–4)?</span>
              <Link href="/staff/login" className="font-extrabold text-[#0B5D6B] hover:underline">
                Open Staff Level Login →
              </Link>
            </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] pt-4 text-xs font-semibold text-[#64748B]">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 font-bold text-[#475569] transition hover:text-[#084853]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Return to Public Website
                </Link>
                <Link href="/login" className="font-extrabold text-[#0B5D6B] hover:underline">
                  All-in-One Login &amp; Register →
                </Link>
              </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
