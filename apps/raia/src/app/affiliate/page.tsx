"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { buildAffiliateEmbedHtml } from "@/lib/affiliate-html";

interface LookupResult {
  partner: {
    id: string;
    affiliateCode: string;
    fullName: string;
    email: string;
    mobile: string;
    source: string;
    status: string;
    commissionType: string;
    commissionRate: number;
    approvedAt: string | null;
    rejectionReason: string | null;
    pixelUrl: string | null;
    payoutMethod: string | null;
    payoutDetails: string | null;
  };
  stats: {
    clicks: number;
    impressions: number;
    incompleteRegistrations: number;
    completeRegistrations: number;
    paidConversions: number;
    totalCommission: number;
    paidCommission: number;
  };
  assets: Array<{
    id: string;
    title: string;
    assetType: string;
    bannerText: string | null;
    bannerCtaText?: string | null;
    imageUrl?: string | null;
    targetUrl: string;
    bannerWidth?: number;
    bannerHeight?: number;
    dimensions: string | null;
  }>;
  recentClicks: Array<{
    id: string;
    eventType: string;
    ipAddress: string | null;
    registrationStage: string;
    createdAt: string;
  }>;
}

const formatInr = (val: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val || 0);

export default function PublicAffiliatePage() {
  const [mode, setMode] = useState<"join" | "dashboard">("join");

  // Signup form state
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    websiteOrSocial: "",
    promotionPlan: "",
    payoutMethod: "UPI" as "UPI" | "BANK_TRANSFER",
    payoutDetails: "",
    pixelUrl: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitRes, setSubmitRes] = useState<{
    type: "ok" | "err";
    text: string;
    code?: string;
    status?: string;
  } | null>(null);

  // Lookup state
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupMobile, setLookupMobile] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupErr, setLookupErr] = useState("");
  const [lookupData, setLookupData] = useState<LookupResult | null>(null);
  const [copiedMsg, setCopiedMsg] = useState("");

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitRes(null);
    try {
      const res = await fetch("/api/affiliates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        partner?: { affiliateCode: string; status: string };
      };
      if (!res.ok) {
        setSubmitRes({ type: "err", text: json.error || "Unable to submit application." });
        return;
      }
      setSubmitRes({
        type: "ok",
        text: json.message || "Affiliate application submitted.",
        code: json.partner?.affiliateCode,
        status: json.partner?.status,
      });
    } catch {
      setSubmitRes({ type: "err", text: "Network error submitting form." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupBusy(true);
    setLookupErr("");
    try {
      const q = new URLSearchParams({
        mode: "lookup",
        email: lookupEmail,
        mobile: lookupMobile,
      });
      const res = await fetch(`/api/affiliates?${q.toString()}`, { cache: "no-store" });
      const json = (await res.json()) as LookupResult & { error?: string };
      if (!res.ok) {
        setLookupData(null);
        setLookupErr(json.error || "No partner found.");
        return;
      }
      setLookupData(json);
    } catch {
      setLookupErr("Network error loading dashboard.");
    } finally {
      setLookupBusy(false);
    }
  };

  const copyStr = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedMsg(`${label} copied!`);
    setTimeout(() => setCopiedMsg(""), 3000);
  };

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader />

      {/* Institutional FinTech Light Hero Section */}
      <section className="border-b border-[#E2ECEF] bg-white py-14 text-[#0F172A]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-1 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
              <Award className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Your Company Affiliate Partner Program
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
              Partner with <span className="text-[#0B5D6B]">Your Company</span> &amp; Earn{" "}
              <span className="text-[#0B5D6B]">Recurring Demo Commissions</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
              Apply in seconds, receive your unique tracking code upon Admin approval, share
              high-converting links &amp; banners, and track real-time clicks, leads, and paid
              conversions transparently.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setMode("join")}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
                  mode === "join"
                    ? "bg-[#0B5D6B] text-white shadow-xs"
                    : "border border-[#E2ECEF] bg-white text-[#475569] hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Join Affiliate Program
              </button>
              <button
                type="button"
                onClick={() => setMode("dashboard")}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
                  mode === "dashboard"
                    ? "bg-[#0B5D6B] text-white shadow-xs"
                    : "border border-[#E2ECEF] bg-white text-[#475569] hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                Partner Status &amp; Reports
              </button>
              <Link
                href="/client"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-white px-5 py-2.5 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                <Sparkles className="h-4 w-4" />
                Already a Client? 1-Click Join in Portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {copiedMsg && (
          <div className="mb-4 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-4 py-2.5 text-xs font-bold text-[#084853]">
            {copiedMsg}
          </div>
        )}

        {mode === "join" ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <form
              onSubmit={(e) => void handleJoin(e)}
              className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm lg:col-span-2"
            >
              <h2 className="text-xl font-black text-[#0F172A]">Affiliate Partner Application</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Your referral link stays strictly inactive until verified &amp; approved by Admin.
              </p>

              {submitRes && (
                <div
                  className={`mt-4 rounded-xl border p-4 text-xs ${
                    submitRes.type === "ok"
                      ? "border-[#059669]/30 bg-[#ECFDF5] text-[#059669]"
                      : "border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                  }`}
                >
                  <p className="font-bold">{submitRes.text}</p>
                  {submitRes.code && (
                    <p className="mt-1 font-mono">
                      Assigned Code: <strong>{submitRes.code}</strong> · Status:{" "}
                      <strong>{submitRes.status}</strong>
                    </p>
                  )}
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    10-Digit Mobile *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.mobile}
                    onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Website / YouTube / Social Channel
                  </label>
                  <input
                    type="text"
                    placeholder="https://youtube.com/@yourchannel"
                    value={form.websiteOrSocial}
                    onChange={(e) => setForm((f) => ({ ...f, websiteOrSocial: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Payout Preference
                  </label>
                  <select
                    value={form.payoutMethod}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payoutMethod: e.target.value as "UPI" | "BANK_TRANSFER",
                      }))
                    }
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  >
                    <option value="UPI">UPI ID</option>
                    <option value="BANK_TRANSFER">Bank NEFT / IMPS</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    UPI ID or Account Reference
                  </label>
                  <input
                    type="text"
                    placeholder="name@upi"
                    value={form.payoutDetails}
                    onChange={(e) => setForm((f) => ({ ...f, payoutDetails: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Optional S2S Postback Pixel URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://tracker.example.com/postback?event={event}&amount={amount}&code={code}"
                    value={form.pixelUrl}
                    onChange={(e) => setForm((f) => ({ ...f, pixelUrl: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    How will you promote Your Company?
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe your trading community, finance blog, or outreach workflow..."
                    value={form.promotionPlan}
                    onChange={(e) => setForm((f) => ({ ...f, promotionPlan: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Affiliate Application
              </button>
            </form>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                  <ShieldCheck className="h-5 w-5" />
                  How It Works
                </h3>
                <ol className="mt-4 space-y-3 text-xs text-[#475569]">
                  <li>
                    <strong>1. Apply &amp; Admin Review:</strong> Every affiliate partner is reviewed
                    for compliance. Links do NOT activate until Admin clicks Approve.
                  </li>
                  <li>
                    <strong>2. Share Links &amp; Banners:</strong> Access ready-made tracking links
                    and HTML/image banners with impression pixels.
                  </li>
                  <li>
                    <strong>3. Track Incomplete &amp; Complete Signups:</strong> Monitor clicks, IPs,
                    trial leads (incomplete), and full KYC plan signups (complete).
                  </li>
                  <li>
                    <strong>4. Earn on Verified Sales:</strong> Automatic commission credit on every
                    paid advisory plan subscription.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={(e) => void handleLookup(e)}
              className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-black text-[#0F172A]">Partner Dashboard Login</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Enter the email and 10-digit mobile number used in your affiliate application.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <input
                  type="email"
                  required
                  placeholder="Registered Email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  className="flex-1 min-w-[200px] rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-Digit Mobile"
                  value={lookupMobile}
                  onChange={(e) => setLookupMobile(e.target.value)}
                  className="flex-1 min-w-[180px] rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={lookupBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#084853]"
                >
                  {lookupBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  View My Affiliate Report
                </button>
              </div>
              {lookupErr && <p className="mt-3 text-xs font-semibold text-[#E11D48]">{lookupErr}</p>}
            </form>

            {lookupData && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black text-[#0F172A]">
                          {lookupData.partner.fullName} ({lookupData.partner.affiliateCode})
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-bold ${
                            lookupData.partner.status === "APPROVED"
                              ? "border-[#059669]/30 bg-[#ECFDF5] text-[#059669]"
                              : lookupData.partner.status === "REJECTED"
                                ? "border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                                : "border-[#45C4D6]/40 bg-[#E6F7FA] text-[#084853]"
                          }`}
                        >
                          {lookupData.partner.status === "APPROVED" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {lookupData.partner.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Commission: {lookupData.partner.commissionRate}
                        {lookupData.partner.commissionType === "PERCENTAGE" ? "%" : " INR Flat"}
                      </p>
                    </div>
                  </div>

                  {lookupData.partner.status !== "APPROVED" ? (
                    <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-4 text-xs text-[#E11D48]">
                      Your affiliate account is currently <strong>{lookupData.partner.status}</strong>.
                      Your referral URLs will automatically unlock as soon as Admin approves your
                      account.
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4">
                      <div>
                        <p className="text-xs font-bold text-[#084853]">Your Active Referral Link</p>
                        <p className="font-mono text-xs text-[#084853]">
                          {origin}/r/{lookupData.partner.affiliateCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyStr(`${origin}/r/${lookupData.partner.affiliateCode}`, "Referral URL")
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </button>
                    </div>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-6">
                    <div className="rounded-xl bg-[#F4FAFB] p-3 text-xs">
                      <span className="text-[#64748B]">Clicks</span>
                      <p className="mt-1 text-lg font-black">{lookupData.stats.clicks}</p>
                    </div>
                    <div className="rounded-xl bg-[#F4FAFB] p-3 text-xs">
                      <span className="text-[#64748B]">Impressions</span>
                      <p className="mt-1 text-lg font-black">{lookupData.stats.impressions}</p>
                    </div>
                    <div className="rounded-xl bg-[#F4FAFB] p-3 text-xs">
                      <span className="text-[#64748B]">Incomplete Leads</span>
                      <p className="mt-1 text-lg font-black text-[#E11D48]">
                        {lookupData.stats.incompleteRegistrations}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F4FAFB] p-3 text-xs">
                      <span className="text-[#64748B]">Complete Signups</span>
                      <p className="mt-1 text-lg font-black text-[#0B5D6B]">
                        {lookupData.stats.completeRegistrations}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F4FAFB] p-3 text-xs">
                      <span className="text-[#64748B]">Paid Sales</span>
                      <p className="mt-1 text-lg font-black text-[#0F172A]">
                        {lookupData.stats.paidConversions}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F4FAFB] p-3 text-xs">
                      <span className="text-[#64748B]">Total Commission</span>
                      <p className="mt-1 text-lg font-black text-[#0B5D6B]">
                        {formatInr(lookupData.stats.totalCommission)}
                      </p>
                    </div>
                  </div>
                </div>

                {lookupData.partner.status === "APPROVED" && lookupData.assets.length > 0 && (
                  <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                    <h4 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                      <Link2 className="h-4 w-4 text-[#0B5D6B]" />
                      Ready Promotional Banners &amp; Campaign Links
                    </h4>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {lookupData.assets.map((asset) => {
                        const { trackLink: url, embedHtml: embed } = buildAffiliateEmbedHtml({
                          origin: origin || "https://yourcompany.com",
                          affiliateCode: lookupData.partner.affiliateCode,
                          assetId: asset.id,
                          title: asset.title,
                          assetType: asset.assetType,
                          imageUrl: asset.imageUrl || null,
                          bannerWidth: asset.bannerWidth,
                          bannerHeight: asset.bannerHeight,
                          bannerText: asset.bannerText,
                          bannerCtaText: asset.bannerCtaText,
                        });
                        return (
                          <div
                            key={asset.id}
                            className="flex flex-col justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5 text-xs"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1.5">
                                <p className="font-bold text-[#0F172A] line-clamp-1">
                                  {asset.title}
                                </p>
                                {asset.dimensions && (
                                  <span className="shrink-0 rounded border border-[#E2ECEF] bg-white px-2 py-0.5 text-[10px] font-semibold">
                                    {asset.dimensions}
                                  </span>
                                )}
                              </div>
                              {asset.imageUrl && (
                                <div className="mt-2.5 flex h-36 items-center justify-center overflow-hidden rounded-lg border border-[#E2ECEF] bg-white p-2 text-center">
                                  <Image
                                    src={asset.imageUrl}
                                    alt={asset.title}
                                    width={asset.bannerWidth || 300}
                                    height={asset.bannerHeight || 250}
                                    unoptimized
                                    className="max-h-32 w-auto rounded object-contain"
                                  />
                                </div>
                              )}
                              {asset.bannerText && (
                                <p className="mt-2 rounded-lg bg-[#0B5D6B] p-2.5 font-bold text-white line-clamp-2">
                                  {asset.bannerText}
                                </p>
                              )}
                              <p className="mt-2 truncate text-[11px] text-[#64748B]">
                                Destination: <strong>{asset.targetUrl}</strong>
                              </p>
                              <div className="mt-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                                  Website HTML + Pixel Code
                                </p>
                                <textarea
                                  readOnly
                                  rows={3}
                                  value={embed}
                                  onFocus={(e) => e.currentTarget.select()}
                                  className="mt-1 w-full resize-none rounded-lg border border-[#E2ECEF] bg-white p-1.5 font-mono text-[10px] leading-snug text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
                                />
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-[#E2ECEF]/70">
                              <button
                                type="button"
                                onClick={() => copyStr(url, asset.title)}
                                className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                              >
                                Copy Link
                              </button>
                              <button
                                type="button"
                                onClick={() => copyStr(embed, "HTML Banner + Pixel")}
                                className="rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#084853]"
                              >
                                Copy HTML + Pixel
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
