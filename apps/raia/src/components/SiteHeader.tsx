"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getPackageSlug, type SerializedPackageView } from "@/lib/package-utils";
import { DEFAULT_WEBSITE_CONFIG, type WebsiteConfig } from "@/lib/website-config";
import {
  ChevronDown,
  PhoneCall,
  Menu,
  X,
  TrendingUp,
  ShieldCheck,
  FileText,
  Sparkles,
  BarChart3,
  ArrowUpRight,
} from "lucide-react";

const POLICY_COLUMNS = [
  {
    title: "Investor Redressal",
    items: [
      { label: "Complaint Board", href: "/policies/complaint-board" },
      { label: "Redressal of Grievance", href: "/policies/redressal-of-grievance" },
      { label: "Investor Charter", href: "/policies/investor-charter" },
      { label: "Escalation Matrix", href: "/policies/escalation-matrix" },
      { label: "Regulatory Office Details", href: "/policies/sebi-office-details" },
    ],
  },
  {
    title: "Legal Terms",
    items: [
      { label: "Terms and Conditions", href: "/policies/terms-and-conditions" },
      { label: "Privacy Policy", href: "/policies/privacy-policy" },
      { label: "Refund Policy", href: "/policies/refund-policy" },
      { label: "Disclaimer", href: "/policies/disclaimer" },
      { label: "Legal Disclaimer", href: "/policies/legal-disclaimer" },
      { label: "Standard Disclosures", href: "/policies/standard-disclosures" },
    ],
  },
  {
    title: "Audits & Conduct",
    items: [
      { label: "Code of Conduct", href: "/policies/code-of-conduct" },
      { label: "Audit Report 25-26", href: "/policies/ar2526" },
      { label: "Audit Report 24-25", href: "/policies/ar2425" },
      { label: "Live Performance & P&L", href: "/performance" },
    ],
  },
];

function isDerivativePackage(pkg: SerializedPackageView): boolean {
  const hay = `${pkg.name} ${pkg.segment}`.toLowerCase();
  return (
    hay.includes("option") ||
    hay.includes("future") ||
    hay.includes("f&o") ||
    hay.includes("nifty") ||
    hay.includes("derivative")
  );
}

export function SiteHeader({
  packages: initialPackages,
  config: initialConfig,
}: {
  packages?: SerializedPackageView[];
  config?: WebsiteConfig;
}) {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<"packages" | "policies" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [fetchedData, setFetchedData] = useState<{
    packages: SerializedPackageView[];
    config: WebsiteConfig;
  } | null>(null);
  const headerRef = useRef<HTMLElement>(null);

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onOutsideClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onOutsideClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onOutsideClick);
    };
  }, []);

  const packages = useMemo(
    () =>
      initialPackages && initialPackages.length > 0
        ? initialPackages
        : fetchedData?.packages || [],
    [initialPackages, fetchedData]
  );
  const config = initialConfig || fetchedData?.config || DEFAULT_WEBSITE_CONFIG;

  const { derivativePackages, specializedPackages } = useMemo(() => {
    const deriv: SerializedPackageView[] = [];
    const spec: SerializedPackageView[] = [];
    for (const p of packages) {
      if (isDerivativePackage(p) && !p.name.toLowerCase().includes("hni")) {
        deriv.push(p);
      } else {
        spec.push(p);
      }
    }
    return { derivativePackages: deriv, specializedPackages: spec };
  }, [packages]);

  const telHref = `tel:${config.expertPhone.replace(/[^+\d]/g, "") || "+919000000000"}`;

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-bold transition ${
      active
        ? "bg-[#E6F7FA] text-[#0B5D6B]"
        : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
    }`;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-[#E2ECEF] bg-[#FFFFFF]/95 shadow-2xs backdrop-blur-md"
    >
      {/* Executive Utility & Sandbox Portal Ribbon */}
      <div className="border-b border-[#E2ECEF] bg-[#F4FAFB] px-4 py-1.5 text-[11px] text-[#475569]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:px-2 lg:px-4">
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#059669]" />
            <span className="font-extrabold tracking-wide text-[#0F172A]">
              YOUR COMPANY RESEARCH DESK
            </span>
            <span className="hidden text-[#E2ECEF] md:inline">|</span>
            <span className="hidden text-[#64748B] md:inline">
              SEBI Advisory, KYC &amp; Signal Terminal at{" "}
              <strong className="text-[#0B5D6B]">yourcompany.com</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
            <a
              href={telHref}
              className="hidden items-center gap-1 text-[#475569] transition hover:text-[#0B5D6B] sm:inline-flex"
            >
              <PhoneCall className="h-3 w-3 text-[#059669]" />
              {config.expertPhone}
            </a>
            <span className="hidden text-[#E2ECEF] sm:inline">|</span>
            <div className="flex items-center gap-2.5">
              <span className="hidden text-[10px] font-bold tracking-wider text-[#64748B] uppercase sm:inline">
                Sandbox:
              </span>
              <Link href="/login" className="font-extrabold text-[#0B5D6B] transition hover:text-[#084853]">
                All-in-One ↗
              </Link>
              <Link href="/client/login" className="text-[#0B5D6B] transition hover:text-[#084853]">
                Client ↗
              </Link>
              <Link href="/staff/login" className="text-[#475569] transition hover:text-[#0B5D6B]">
                Staff ↗
              </Link>
              <Link href="/admin/login" className="text-[#059669] transition hover:text-[#0B5D6B]">
                Admin ↗
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center">
          <BrandLogo tone="light" size="md" subtitle="yourcompany.com" />
        </Link>

        {/* Desktop Centered Navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          <Link href="/" className={navLinkClass(pathname === "/")}>
            Home
          </Link>

          {/* Plans Mega Menu (Click Toggle) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "packages" ? null : "packages")}
              aria-expanded={openMenu === "packages"}
              className={navLinkClass(
                openMenu === "packages" || (pathname?.startsWith("/plans") ?? false)
              )}
            >
              Advisory Plans
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openMenu === "packages" ? "rotate-180 text-[#0B5D6B]" : "text-[#64748B]"
                }`}
              />
            </button>

            {openMenu === "packages" && (
              <div className="absolute top-full left-0 z-50 mt-2.5 w-[680px] overflow-hidden rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] shadow-xl">
                <div className="h-1 w-full bg-[#0B5D6B]" />
                <div className="grid grid-cols-2 gap-6 p-5">
                  <div>
                    <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                      <TrendingUp className="h-3.5 w-3.5 text-[#45C4D6]" /> Index &amp; Stock F&amp;O
                    </p>
                    <ul className="mt-2.5 max-h-72 space-y-1 overflow-y-auto pr-1">
                      {derivativePackages.map((pkg) => (
                        <li key={pkg.id}>
                          <Link
                            href={`/plans/${getPackageSlug(pkg)}`}
                            onClick={() => setOpenMenu(null)}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#475569] transition hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                          >
                            <span className="truncate">{pkg.name}</span>
                            {pkg.badgeText && (
                              <span className="shrink-0 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#45C4D6]/40">
                                {pkg.badgeText}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#059669] uppercase">
                      <Sparkles className="h-3.5 w-3.5 text-[#059669]" /> Equity Cash, MCX &amp; Bespoke
                    </p>
                    <ul className="mt-2.5 max-h-56 space-y-1 overflow-y-auto pr-1">
                      {specializedPackages.map((pkg) => (
                        <li key={pkg.id}>
                          <Link
                            href={`/plans/${getPackageSlug(pkg)}`}
                            onClick={() => setOpenMenu(null)}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#475569] transition hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                          >
                            <div className="min-w-0">
                              <p className="truncate">{pkg.name}</p>
                              <p className="truncate text-[10.5px] font-normal text-[#64748B]">
                                {pkg.segment}
                              </p>
                            </div>
                            {pkg.badgeText && (
                              <span className="shrink-0 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#059669] ring-1 ring-[#059669]/25">
                                {pkg.badgeText}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5">
                      <div>
                        <p className="text-[11px] font-extrabold text-[#0F172A]">
                          {packages.length} Advisory Plans Live
                        </p>
                        <p className="text-[10px] text-[#64748B]">1M · 3M · 6M · 12M tenures</p>
                      </div>
                      <Link
                        href="/#services"
                        onClick={() => setOpenMenu(null)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#084853]"
                      >
                        Compare <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {config.showPerformanceNav && (
            <Link href="/performance" className={navLinkClass(pathname === "/performance")}>
              <BarChart3 className="h-3.5 w-3.5 text-[#059669]" />
              Performance
            </Link>
          )}

          <Link href="/affiliate" className={navLinkClass(pathname === "/affiliate")}>
            Affiliate
          </Link>

          {/* Disclosures Mega Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "policies" ? null : "policies")}
              aria-expanded={openMenu === "policies"}
              className={navLinkClass(
                openMenu === "policies" || (pathname?.startsWith("/policies") ?? false)
              )}
            >
              Disclosures
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openMenu === "policies" ? "rotate-180 text-[#0B5D6B]" : "text-[#64748B]"
                }`}
              />
            </button>

            {openMenu === "policies" && (
              <div className="absolute top-full right-0 z-50 mt-2.5 w-[640px] overflow-hidden rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] shadow-xl">
                <div className="h-1 w-full bg-[#45C4D6]" />
                <div className="grid grid-cols-3 gap-5 p-5">
                  {POLICY_COLUMNS.map((col, idx) => (
                    <div key={col.title}>
                      <p
                        className={`flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase ${
                          idx % 2 === 0 ? "text-[#0B5D6B]" : "text-[#0F172A]"
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[#45C4D6]" />
                        {col.title}
                      </p>
                      <ul className="mt-2.5 space-y-1">
                        {col.items.map((item) => (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => setOpenMenu(null)}
                              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                            >
                              <FileText className="h-3 w-3 shrink-0 text-[#64748B]" />
                              <span>{item.label}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link href="/contact" className={navLinkClass(pathname === "/contact")}>
            Contact
          </Link>
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2">
          <ThemeToggle compact className="xl:hidden" />
          <ThemeToggle className="hidden xl:inline-flex" />

          <Link
            href="/client/login"
            className="hidden rounded-xl border border-[#E2ECEF] bg-[#FFFFFF] px-3.5 py-2 text-[12.5px] font-bold text-[#0F172A] shadow-2xs transition hover:border-[#45C4D6] hover:bg-[#E6F7FA] hover:text-[#0B5D6B] sm:inline-flex"
          >
            Client Login
          </Link>
          <Link
            href="/free-trial"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-[12.5px] font-extrabold text-white shadow-xs transition hover:bg-[#084853] sm:px-4"
          >
            {config.headerCtaText === "Client Registration" ? "Free Trial" : config.headerCtaText}
            <ArrowUpRight className="h-3.5 w-3.5 text-[#45C4D6]" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="inline-flex rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2 text-[#475569] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2ECEF] bg-[#FFFFFF] px-4 py-4 lg:hidden">
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F4FAFB] px-3 py-2 font-bold text-[#0F172A]"
              >
                Home
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#E6F7FA] px-3 py-2 font-bold text-[#0B5D6B]"
              >
                Demo Registration
              </Link>
              <Link
                href="/free-trial"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#ECFDF5] px-3 py-2 font-bold text-[#059669]"
              >
                Free Demo Trial
              </Link>
              <Link
                href="/performance"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F4FAFB] px-3 py-2 font-bold text-[#0F172A]"
              >
                Performance &amp; P&amp;L
              </Link>
              <Link
                href="/affiliate"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#E6F7FA] px-3 py-2 font-bold text-[#0B5D6B]"
              >
                Affiliate Program
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#F4FAFB] px-3 py-2 font-bold text-[#0F172A]"
              >
                Contact Us
              </Link>
              <Link
                href="/client/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#0B5D6B] px-3 py-2 font-bold text-white"
              >
                Client Portal
              </Link>
              <Link
                href="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 font-bold text-[#0F172A]"
              >
                Admin / Staff
              </Link>
            </div>

            {packages.length > 0 && (
              <div className="border-t border-[#E2ECEF] pt-3">
                <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  All Advisory Packages
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                  {packages.map((p) => (
                    <Link
                      key={p.id}
                      href={`/plans/${getPackageSlug(p)}`}
                      onClick={() => setMobileOpen(false)}
                      className="truncate rounded-lg px-2 py-1.5 font-medium text-[#475569] hover:bg-[#E6F7FA] hover:text-[#0B5D6B]"
                    >
                      {p.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <a
              href={telHref}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2.5 text-xs font-bold text-[#0F172A]"
            >
              <PhoneCall className="h-4 w-4 text-[#059669]" />
              Call Desk ({config.expertPhone})
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
