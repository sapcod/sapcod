"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ClientRegistrationSection } from "@/components/ClientRegistrationSection";
import { ServiceLogo } from "@/components/ServiceLogos";
import type { SerializedPackageView } from "@/lib/package-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

function FreeTrialLandingContent() {
  const [packages, setPackages] = useState<SerializedPackageView[]>([]);
  const [config, setConfig] = useState<WebsiteConfig>(DEFAULT_WEBSITE_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/website", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.packages)) {
          setPackages(json.packages);
        }
        if (json.config) setConfig(json.config);
      })
      .catch(() => {
        setPackages([]);
      })
      .finally(() => setLoaded(true));
  }, []);

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader packages={packages} config={config} />

      {/* Institutional FinTech Light Hero Banner (Zero Gradients) */}
      <section className="border-b border-[#E2ECEF] bg-white py-10 text-[#0F172A] sm:py-14">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3.5 py-1.5 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" />
            <span>Demo Sandbox Access • Interactive Advisory Trial</span>
          </div>

          <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <h1 className="text-3xl leading-[1.08] font-black tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
                Start Your{" "}
                <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-4 underline-offset-4">
                  Company Demo
                </span>{" "}
                Advisory Plan
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#475569]">
                Select from live Equity, Options, Futures, or Commodity plans below, preview automated GST invoicing, and inspect digital KYC, MITC agreements, and signal dispatch sync.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3.5 text-xs font-bold">
                <a
                  href="#full-register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-3 text-xs font-black text-white shadow-sm transition hover:bg-[#084853]"
                >
                  Select Plan &amp; Register <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/performance"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 font-bold text-[#0F172A] transition hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                >
                  <TrendingUp className="h-4 w-4 text-[#0B5D6B]" /> Inspect P&amp;L Track Record
                </Link>
                <span className="inline-flex items-center gap-1.5 text-[#059669]">
                  <ShieldCheck className="h-4 w-4" /> Full Sandbox Workflow
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
                <p className="text-[11px] font-black tracking-wider text-[#0B5D6B] uppercase">
                  Instant Trial Onboarding &amp; Channels
                </p>
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-extrabold text-[#059669]">
                  3-Step Activation
                </span>
              </div>
              <ol className="mt-4 space-y-2.5 text-xs">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0B5D6B] font-mono text-[10px] font-black text-white">
                    01
                  </span>
                  <span className="font-semibold text-[#0F172A]">Choose Market Segment &amp; Tenure</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#E6F7FA] font-mono text-[10px] font-black text-[#0B5D6B] ring-1 ring-[#45C4D6]/40">
                    02
                  </span>
                  <span className="font-semibold text-[#0F172A]">Generate Instant Portal Credentials</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#ECFDF5] font-mono text-[10px] font-black text-[#059669] ring-1 ring-[#059669]/30">
                    03
                  </span>
                  <span className="font-semibold text-[#0F172A]">Test Live Signal Stream &amp; eKYC Link</span>
                </li>
              </ol>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E2ECEF] pt-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
                  <ServiceLogo service="whatsapp" size={20} /> WhatsApp
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
                  <ServiceLogo service="telegram" size={20} /> Telegram
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
                  <ServiceLogo service="google_gmail" size={20} /> Gmail
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
                  <ServiceLogo service="google_meet" size={20} /> Meet
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
                  <ServiceLogo service="cashfree" size={20} /> Cashfree
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div id="full-register">
        {loaded && <ClientRegistrationSection packages={packages} />}
      </div>

      <SiteFooter packages={packages} config={config} />
    </div>
  );
}

export default function FreeTrialPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-sm font-semibold text-[var(--text-muted)]">
          Loading Advisory Registration Page...
        </div>
      }
    >
      <FreeTrialLandingContent />
    </Suspense>
  );
}
