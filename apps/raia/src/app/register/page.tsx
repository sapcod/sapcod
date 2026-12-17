"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { SerializedPackageView } from "@/lib/package-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ClientRegistrationSection } from "@/components/ClientRegistrationSection";
import { CheckCircle2, ChevronRight, ShieldCheck, Sparkles } from "lucide-react";

function RegisterPageInner() {
  const searchParams = useSearchParams();
  const initialPkgId = searchParams.get("packageId") || "";
  const initialDuration = searchParams.get("duration") || "";

  const [packages, setPackages] = useState<SerializedPackageView[]>([]);
  const [config, setConfig] = useState<WebsiteConfig>(DEFAULT_WEBSITE_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/website", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.packages)) setPackages(data.packages);
        if (data.config) setConfig(data.config);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader packages={packages} config={config} />

      {/* Crisp Institutional FinTech Light Hero Banner (Zero Gradients) */}
      <section className="border-b border-[#E2ECEF] bg-white py-10 text-[#0F172A] sm:py-14">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#64748B]">
            <Link href="/" className="transition hover:text-[#084853]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#64748B]" />
            <span className="font-bold text-[#0F172A]">Client Registration</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3.5 py-1.5 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" />
                {config.heroBadge}
              </span>
              <h1 className="mt-4 text-3xl leading-[1.08] font-black tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
                Client{" "}
                <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-4 underline-offset-4">
                  Registration
                </span>{" "}
                &amp; Plan Activation
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#475569]">
                Subscribe to one or bundle multiple Your Company advisory plans with transparent 1, 3, 6, or 12-month tenures and automated 18% GST billing.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-bold">
                <Link
                  href="/free-trial"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-4 py-2.5 text-[#0F172A] transition hover:border-[#0B5D6B]/40 hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                >
                  Explore Free Trial First
                </Link>
                <Link
                  href="/performance"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-4 py-2.5 text-[#475569] transition hover:border-[#0B5D6B]/40 hover:text-[#0B5D6B]"
                >
                  Inspect Verified P&amp;L
                </Link>
              </div>
            </div>

            <div className="flex justify-start lg:col-span-5 lg:justify-end">
              <div className="w-full max-w-md rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-6 shadow-xs">
                <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                    <span className="font-mono text-xs font-extrabold text-[#0F172A]">
                      ONBOARDING READINESS
                    </span>
                  </div>
                  <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
                    {packages.length} Plans Live
                  </span>
                </div>
                <ol className="mt-4 space-y-3 text-xs">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                    <div>
                      <p className="font-extrabold text-[#0F172A]">01 · Zero Public PAN / Aadhaar Exposure</p>
                      <p className="text-[11px] text-[#475569]">Private expiring onboarding links sent post confirmation.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                    <div>
                      <p className="font-extrabold text-[#0F172A]">02 · Instant KYC &amp; 12-Page MITC eSign</p>
                      <p className="text-[11px] text-[#475569]">Integrated CVL KRA verification with stamped PDF records.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                    <div>
                      <p className="font-extrabold text-[#0F172A]">03 · Multi-Channel Research Dispatch</p>
                      <p className="text-[11px] text-[#475569]">Client Portal, WhatsApp, Telegram &amp; Email Rationale synced.</p>
                    </div>
                  </li>
                </ol>
                <p className="mt-4 flex items-center justify-between border-t border-[#E2ECEF] pt-3 text-xs font-bold text-[#0B5D6B]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" /> Your Company Demo
                  </span>
                  <span>yourcompany.com</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        {!loaded ? (
          <div className="flex min-h-[40vh] items-center justify-center p-10 text-sm font-medium text-[#64748B]">
            Loading Your Company Advisory Plans...
          </div>
        ) : (
          <ClientRegistrationSection
            packages={packages}
            initialPackageId={initialPkgId}
            initialDuration={initialDuration}
          />
        )}
      </main>
      <SiteFooter packages={packages} config={config} />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] p-8 text-sm font-medium text-[var(--text-muted)]">
          Loading Your Company Registration...
        </div>
      }
    >
      <RegisterPageInner />
    </Suspense>
  );
}
