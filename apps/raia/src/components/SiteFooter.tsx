"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { getPackageSlug, type SerializedPackageView } from "@/lib/package-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import { PoweredBySapCod } from "@/components/PoweredBySapCod";
import {
  ArrowRight,
  ArrowUp,
  ExternalLink,
  Mail,
  MessageCircle,
  PhoneCall,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";

function formatWhatsappHref(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text || "Hello Your Company team!")}`;
}

export function SiteFooter({
  packages: initialPackages,
  config: initialConfig,
}: {
  packages?: SerializedPackageView[];
  config?: WebsiteConfig;
}) {
  const [waOpen, setWaOpen] = useState(false);
  const [fetchedData, setFetchedData] = useState<{
    packages: SerializedPackageView[];
    config: WebsiteConfig;
  } | null>(null);

  useEffect(() => {
    if (initialPackages && initialConfig) return;
    let active = true;
    fetch("/api/website", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setFetchedData({
          packages: Array.isArray(json.packages) ? json.packages : [],
          config: json.config || DEFAULT_WEBSITE_CONFIG,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialPackages, initialConfig]);

  const packages = useMemo(
    () =>
      initialPackages && initialPackages.length > 0
        ? initialPackages
        : fetchedData?.packages || [],
    [initialPackages, fetchedData]
  );
  const config = initialConfig || fetchedData?.config || DEFAULT_WEBSITE_CONFIG;

  const { derivativePkgs, specializedPkgs } = useMemo(() => {
    const deriv: SerializedPackageView[] = [];
    const spec: SerializedPackageView[] = [];
    for (const p of packages) {
      const hay = `${p.name} ${p.segment}`.toLowerCase();
      if ((hay.includes("option") || hay.includes("future") || hay.includes("nifty")) && !hay.includes("hni")) {
        deriv.push(p);
      } else {
        spec.push(p);
      }
    }
    return { derivativePkgs: deriv, specializedPkgs: spec };
  }, [packages]);

  const activeWaAgents = useMemo(
    () => (config.whatsappAgents || []).filter((a) => a.isActive && a.phone),
    [config.whatsappAgents]
  );

  return (
    <footer className="relative border-t border-[#E2ECEF] bg-[#FFFFFF] text-[#475569]">
      {/* Architectural Top Bar */}
      <div className="h-1.5 w-full bg-[#0B5D6B]" aria-hidden="true" />

      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        {/* Executive Pre-Footer Action Band */}
        <div className="mb-10 flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#E2ECEF] bg-[#F4FAFB] p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3 py-1 text-[10.5px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" /> Full Sandbox Advisory Platform
            </span>
            <h2 className="mt-2.5 text-xl font-black tracking-tight text-[#0F172A] sm:text-2xl">
              Experience Disciplined Research, Automated KYC &amp; Real-Time Trade Journals
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-sm">
              Start an interactive demo trial, inspect historical INR profit/loss calls, or explore
              all three live portals seamlessly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/free-trial"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#084853]"
            >
              7-Day Free Trial
              <ArrowRight className="h-3.5 w-3.5 text-[#45C4D6]" />
            </Link>
            <Link
              href="/performance"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#FFFFFF] px-4 py-2.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#45C4D6] hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
            >
              Live P&amp;L Ledger
            </Link>
            <Link
              href="/client/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#059669]/25 bg-[#ECFDF5] px-4 py-2.5 text-xs font-extrabold text-[#059669] transition hover:bg-[#059669] hover:text-white"
            >
              Client Terminal
            </Link>
          </div>
        </div>

        {/* 12-Column Directory Grid */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
          {/* Col 1-4: Brand & Summary */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-block">
              <BrandLogo tone="light" size="lg" subtitle="yourcompany.com" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#475569]">
              {config.footerSummary}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/25 bg-[#ECFDF5] px-3 py-1 text-[11px] font-bold text-[#059669]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                99.9% Signal Dispatch Uptime
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#0B5D6B]">
                Light &amp; Dark Theme Ready
              </span>
            </div>
          </div>

          {/* Col 5-7: Advisory Plans */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#0F172A] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#0B5D6B]" /> Advisory Tiers
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              {derivativePkgs.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/plans/${getPackageSlug(p)}`}
                    className="flex items-center gap-2 font-medium text-[#475569] transition hover:text-[#0B5D6B]"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#45C4D6]" />
                    <span className="truncate">{p.name}</span>
                  </Link>
                </li>
              ))}
              {specializedPkgs.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/plans/${getPackageSlug(p)}`}
                    className="flex items-center gap-2 font-medium text-[#475569] transition hover:text-[#059669]"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]" />
                    <span className="truncate">{p.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 8-9: Portals & Disclosures */}
          <div className="lg:col-span-2">
            <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#0F172A] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#45C4D6]" /> Platform &amp; Docs
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs font-medium">
              <li>
                <Link href="/register" className="text-[#475569] transition hover:text-[#0B5D6B]">
                  Plan Registration
                </Link>
              </li>
              <li>
                <Link href="/affiliate" className="text-[#475569] transition hover:text-[#0B5D6B]">
                  Affiliate Partners
                </Link>
              </li>
              <li>
                <Link href="/login" className="font-bold text-[#0B5D6B] transition hover:text-[#084853]">
                  Unified Login &amp; Register
                </Link>
              </li>
              <li>
                <Link href="/client/login" className="text-[#475569] transition hover:text-[#0B5D6B]">
                  Client Portal Login
                </Link>
              </li>
              <li>
                <Link href="/staff/login" className="text-[#475569] transition hover:text-[#0B5D6B]">
                  Staff CRM Login
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="text-[#475569] transition hover:text-[#0B5D6B]">
                  Admin Console
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/terms-and-conditions"
                  className="text-[#475569] transition hover:text-[#0B5D6B]"
                >
                  Terms &amp; Disclosures
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/complaint-board"
                  className="text-[#475569] transition hover:text-[#0B5D6B]"
                >
                  Complaint Board
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 10-12: Direct Desk & Offices */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#0F172A] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#059669]" /> Contact &amp; Desk Hub
            </h3>
            <div className="mt-3.5 space-y-2.5 text-xs text-[#475569]">
              <a
                href={`tel:${config.expertPhone}`}
                className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 font-bold text-[#0F172A] transition hover:border-[#45C4D6] hover:bg-[#E6F7FA]"
              >
                <PhoneCall className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                <span className="font-mono">{config.expertPhone}</span>
              </a>
              <p className="flex items-center gap-2 px-1">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                <a href={`mailto:${config.supportEmail}`} className="truncate hover:text-[#0B5D6B]">
                  {config.supportEmail}
                </a>
              </p>
              <p className="flex items-center gap-2 px-1">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                <a href={`mailto:${config.complianceEmail}`} className="truncate hover:text-[#0B5D6B]">
                  {config.complianceEmail}
                </a>
              </p>
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <p className="text-[11px] font-bold text-[#0F172A]">Registered &amp; Advisory Hub</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                  {config.workingOffice}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Institutional Risk Notice Strip */}
        <div className="mt-10 rounded-2xl border border-[#E2ECEF] border-l-4 border-l-[#E11D48] bg-[#F4FAFB] p-4 text-[11.5px] leading-relaxed text-[#475569]">
          <span className="font-extrabold tracking-wide text-[#E11D48]">RISK DISCLOSURE: </span>
          {config.mandatoryRiskWarning}
        </div>

        {/* Copyright Row */}
        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-[#E2ECEF] pt-5 text-xs text-[#64748B] sm:flex-row">
          <p>{config.copyrightText}</p>
          <div className="flex items-center gap-4">
            <PoweredBySapCod />
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] transition hover:bg-[#0B5D6B] hover:text-white"
              aria-label="Scroll to top"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Floating Multi-Agent WhatsApp Chat Launcher (#25D366 CTA + Coastal Teal Drawer) */}
      {config.whatsappWidgetEnabled && activeWaAgents.length > 0 && (
        <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end sm:right-6 sm:bottom-6">
          {waOpen && (
            <div className="mb-3 w-[320px] overflow-hidden rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] text-[#0F172A] shadow-2xl sm:w-[350px]">
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#25D366] bg-[#0B5D6B] px-4 py-3.5 text-white">
                <div className="flex items-center gap-2.5">
                  {config.whatsappHeaderAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={config.whatsappHeaderAvatarUrl}
                      alt={config.whatsappWidgetTitle}
                      className="h-10 w-10 rounded-full border border-white/30 bg-white object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2ECEF] bg-white font-black">
                      <span className="text-[#0F172A]">Y</span>
                      <span className="text-[#0B5D6B]">C</span>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-extrabold tracking-tight text-white">
                      {config.whatsappWidgetTitle}
                    </p>
                    <p className="flex items-center gap-1 text-[10px] font-medium text-[#E6F7FA]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#25D366]" />
                      {config.whatsappWidgetSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWaOpen(false)}
                  aria-label="Close chat menu"
                  className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto bg-[#F4FAFB] p-3">
                {activeWaAgents.map((agent, idx) => (
                  <a
                    key={agent.id}
                    href={formatWhatsappHref(agent.phone, agent.greetingMessage)}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#E2ECEF] bg-[#FFFFFF] p-3 transition hover:border-[#25D366] hover:shadow-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {agent.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={agent.avatarUrl}
                          alt={agent.name}
                          className="h-9 w-9 shrink-0 rounded-full border border-[#E2ECEF] object-cover"
                        />
                      ) : (
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                            idx % 2 === 0
                              ? "bg-[#0B5D6B] text-white"
                              : "bg-[#25D366] text-[#071015]"
                          }`}
                        >
                          {agent.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#0F172A] group-hover:text-[#0B5D6B]">
                          {agent.name}
                        </p>
                        <p className="truncate text-[11px] text-[#64748B]">{agent.role}</p>
                      </div>
                    </div>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669] transition group-hover:bg-[#25D366] group-hover:text-[#071015]">
                      <Send className="h-3.5 w-3.5" />
                    </span>
                  </a>
                ))}
              </div>

              <div className="border-t border-[#E2ECEF] bg-[#FFFFFF] px-4 py-2 text-center text-[10px] font-semibold text-[#64748B]">
                Powered by <span className="font-bold text-[#0F172A]">Your Company</span>{" "}
                <ExternalLink className="inline h-2.5 w-2.5" />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setWaOpen(!waOpen)}
            aria-label="Open WhatsApp Desk"
            className="flex items-center gap-2 rounded-full border border-[#1EBE5D] bg-[#25D366] px-4 py-3 text-xs font-black text-[#071015] shadow-xl transition hover:bg-[#1EBE5D]"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="hidden sm:inline">WhatsApp Demo Desk</span>
          </button>
        </div>
      )}
    </footer>
  );
}
