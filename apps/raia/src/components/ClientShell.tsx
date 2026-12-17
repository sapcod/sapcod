"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { PoweredBySapCod } from "@/components/PoweredBySapCod";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { ClientProfile, PortalSection } from "@/types/client-portal";
import {
  Award,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

interface SubNavItem {
  section: Exclude<PortalSection, "notifications">;
  label: string;
}

interface MainNavGroup {
  key: string;
  label: string;
  icon: LucideIcon;
  section?: PortalSection;
  href?: string;
  children?: SubNavItem[];
}

const CLIENT_SECTION_TITLES: Record<PortalSection, string> = {
  overview: "Client Command Dashboard",
  tips: "Live Market Tips Desk",
  journal: "Personal Trade Journal",
  plans: "Active Plans & Pause Control",
  billing: "Payments & GST Invoices",
  profile: "Personal & Advisory Profile",
  kyc: "SEBI KYC & Signed Agreement",
  affiliate: "Affiliate Partner Program",
  support: "Client Support Desk",
  notifications: "Real-Time Push Notifications",
};

const CLIENT_NAV_GROUPS: MainNavGroup[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    section: "overview",
  },
  {
    key: "tips",
    label: "Live Tips Feed",
    icon: Zap,
    section: "tips",
  },
  {
    key: "journal",
    label: "Trade Journal",
    icon: BookOpen,
    section: "journal",
  },
  {
    key: "support",
    label: "Support Desk",
    icon: LifeBuoy,
    section: "support",
  },
  {
    key: "affiliate",
    label: "Affiliate Program",
    icon: Award,
    section: "affiliate",
  },
  {
    key: "billing_group",
    label: "Plans & Billing",
    icon: Wallet,
    children: [
      { section: "plans", label: "Active Plans & Pause" },
      { section: "billing", label: "Payments & GST Invoices" },
    ],
  },
  {
    key: "account_group",
    label: "Profile & SEBI Vault",
    icon: ShieldCheck,
    children: [
      { section: "profile", label: "Profile & Photo" },
      { section: "kyc", label: "KYC & Agreement" },
    ],
  },
  {
    key: "notifications",
    label: "Push Notifications",
    icon: Bell,
    section: "notifications",
    href: "/client/notifications",
  },
];

export interface ClientShellBadges {
  openTipsCount?: number;
  openSupportCount?: number;
  unreadNotifications?: number;
}

export function ClientShell({
  client,
  activeSection,
  onSelectSection,
  badges,
  onLogout,
  children,
}: {
  client: ClientProfile;
  activeSection: PortalSection;
  onSelectSection?: (section: Exclude<PortalSection, "notifications">) => void;
  badges?: ClientShellBadges;
  onLogout: () => Promise<void> | void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [openGroupKey, setOpenGroupKey] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("yc_client_sidebar_collapsed");
      if (saved === "1") {
        setTimeout(() => setCollapsed(true), 0);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("yc_client_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeParentGroupKey =
    CLIENT_NAV_GROUPS.find((g) =>
      (g.children || []).some((sub) => sub.section === activeSection)
    )?.key || null;

  const effectiveOpenGroup =
    openGroupKey !== undefined ? openGroupKey : activeParentGroupKey;

  const navigateSection = (section: PortalSection, explicitHref?: string) => {
    setMobileOpen(false);
    setOpenGroupKey(undefined);
    if (explicitHref) {
      router.push(explicitHref);
      return;
    }
    if (section === "notifications") {
      router.push("/client/notifications");
      return;
    }
    if (onSelectSection) {
      onSelectSection(section);
      return;
    }
    router.push(section === "overview" ? "/client" : `/client?tab=${section}`);
  };

  const initials = client.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const kycVerified = client.kycCompleted && client.agreementSigned;

  const renderBadge = (key: string, active: boolean) => {
    let count = 0;
    let tone = "bg-[#E6F7FA] text-[#0B5D6B]";
    if (key === "tips" && (badges?.openTipsCount || 0) > 0) {
      count = badges?.openTipsCount || 0;
      tone = active ? "bg-white/20 text-white" : "bg-[#ECFDF5] text-[#059669]";
    } else if (key === "support" && (badges?.openSupportCount || 0) > 0) {
      count = badges?.openSupportCount || 0;
      tone = active ? "bg-white/20 text-white" : "bg-[#FFF1F2] text-[#E11D48]";
    } else if (key === "notifications" && (badges?.unreadNotifications || 0) > 0) {
      count = badges?.unreadNotifications || 0;
      tone = "bg-[#E11D48] text-white";
    }
    if (!count) return null;
    return (
      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${tone}`}>
        {count}
      </span>
    );
  };

  const sectionTitle = CLIENT_SECTION_TITLES[activeSection] || "Your Company Client Portal";

  return (
    <div className="yc-canvas flex min-h-screen bg-[var(--canvas-primary)] text-[var(--text-main)]">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/25 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Fixed Coastal Teal Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh shrink-0 flex-col border-r border-[#E2ECEF] bg-[#FFFFFF] text-[#0F172A] shadow-sm transition-all duration-200 lg:translate-x-0 ${
          collapsed ? "w-60 lg:w-[68px]" : "w-60"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="h-1 w-full shrink-0 bg-[#0B5D6B]" />
        {/* Brand Identity & Collapse Control */}
        <div
          className={`flex shrink-0 items-center border-b border-[#E2ECEF] py-3 ${
            collapsed ? "justify-between px-3 lg:justify-center lg:px-2" : "justify-between px-3.5"
          }`}
        >
          <Link
            href="/"
            title="Your Company"
            className={`flex items-center overflow-hidden ${collapsed ? "lg:hidden" : ""}`}
          >
            <BrandLogo tone="light" size="sm" subtitle="Client Portal" showDemoBadge={false} />
          </Link>
          <div className="flex items-center gap-1">
            {!collapsed && <ThemeToggle compact className="hidden lg:inline-flex" />}
            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? "Expand menu" : "Collapse menu"}
              aria-label={collapsed ? "Expand sidebar menu" : "Collapse sidebar menu"}
              className="hidden rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F4FAFB] hover:text-[#0B5D6B] lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB] lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Structured Main Menu + Click-Only Sub-Menus */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-2.5 py-3">
          {CLIENT_NAV_GROUPS.map((group) => {
            const Icon = group.icon;

            if (group.section) {
              const targetSection = group.section;
              const active = activeSection === targetSection;
              return (
                <button
                  key={group.key}
                  type="button"
                  title={group.label}
                  onClick={() => navigateSection(targetSection, group.href)}
                  className={`group flex w-full items-center rounded-xl text-left text-[13px] font-bold transition-all ${
                    collapsed
                      ? "justify-between px-3 py-2 lg:justify-center lg:px-0"
                      : "justify-between px-3 py-2"
                  } ${
                    active
                      ? "bg-[#0B5D6B] text-white shadow-xs"
                      : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                  }`}
                >
                  <span
                    className={`flex items-center ${
                      collapsed ? "gap-2.5 lg:justify-center lg:gap-0" : "gap-2.5"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-white" : "text-[#64748B] group-hover:text-[#0B5D6B]"
                      }`}
                    />
                    <span className={collapsed ? "lg:hidden" : "truncate"}>{group.label}</span>
                  </span>
                  {!collapsed && (
                    <span className="flex items-center gap-1.5">
                      {renderBadge(group.key, active)}
                      {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#45C4D6]" />}
                    </span>
                  )}
                </button>
              );
            }

            const children = group.children || [];
            const hasActiveChild = children.some((c) => c.section === activeSection);
            const expanded = effectiveOpenGroup === group.key;

            return (
              <div key={group.key} className="space-y-0.5">
                <button
                  type="button"
                  title={group.label}
                  onClick={() => {
                    if (collapsed && children[0]) {
                      navigateSection(children[0].section);
                      return;
                    }
                    setOpenGroupKey(expanded ? null : group.key);
                  }}
                  className={`group flex w-full items-center rounded-xl text-left text-[13px] font-bold transition-all ${
                    collapsed
                      ? "justify-between px-3 py-2 lg:justify-center lg:px-0"
                      : "justify-between px-3 py-2"
                  } ${
                    hasActiveChild
                      ? "border border-[#45C4D6]/40 bg-[#E6F7FA] text-[#0B5D6B]"
                      : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                  }`}
                >
                  <span
                    className={`flex items-center ${
                      collapsed ? "gap-2.5 lg:justify-center lg:gap-0" : "gap-2.5"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        hasActiveChild ? "text-[#0B5D6B]" : "text-[#64748B] group-hover:text-[#0B5D6B]"
                      }`}
                    />
                    <span className={collapsed ? "lg:hidden" : "truncate"}>{group.label}</span>
                  </span>
                  {!collapsed && (
                    <span className="flex items-center gap-1.5">
                      {group.key === "account_group" && !kycVerified && (
                        <span className="rounded-full bg-[#FFF1F2] px-1.5 py-0.5 text-[9px] font-extrabold text-[#E11D48]">
                          KYC
                        </span>
                      )}
                      {expanded ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                      )}
                    </span>
                  )}
                </button>

                {expanded && !collapsed && (
                  <div className="ml-4 space-y-0.5 border-l-2 border-[#E2ECEF] pl-2.5">
                    {children.map((sub) => {
                      const subActive = activeSection === sub.section;
                      return (
                        <button
                          key={sub.section}
                          type="button"
                          onClick={() => navigateSection(sub.section)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-semibold transition ${
                            subActive
                              ? "bg-[#0B5D6B] text-white shadow-xs"
                              : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          <span className="flex items-center gap-1.5">
                            {sub.section === "kyc" && !kycVerified && (
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                                  subActive
                                    ? "bg-white/25 text-white"
                                    : "bg-[#FFF1F2] text-[#E11D48]"
                                }`}
                              >
                                KYC
                              </span>
                            )}
                            {subActive && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#45C4D6]" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Pinned Compact Client Profile + Compliance Pill + Quick Links */}
        <div
          className={`shrink-0 border-t border-[#E2ECEF] bg-[#F4FAFB] text-xs ${
            collapsed ? "p-2.5 lg:px-2 lg:py-2.5" : "px-3 py-2.5"
          }`}
        >
          <button
            type="button"
            onClick={() => navigateSection("profile")}
            title={`${client.fullName} (${client.registrationId})`}
            className={`flex w-full items-center text-left transition hover:opacity-90 ${
              collapsed ? "gap-2 lg:justify-center lg:gap-0" : "gap-2"
            }`}
          >
            <div className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0B5D6B] text-[10px] font-bold text-white">
              {client.profileImageUrl ? (
                <Image
                  src={client.profileImageUrl}
                  alt={client.fullName}
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                initials || "YC"
              )}
            </div>
            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="truncate text-[11.5px] font-bold text-[#0F172A]">{client.fullName}</p>
              <p className="truncate font-mono text-[10px] font-bold text-[#0B5D6B]">
                {client.registrationId}
              </p>
            </div>
          </button>

          <div
            className={`mt-1.5 flex items-center justify-between gap-1 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${
                kycVerified
                  ? "border-[#059669]/25 bg-[#ECFDF5] text-[#059669]"
                  : "border-[#E11D48]/25 bg-[#FFF1F2] text-[#E11D48]"
              }`}
            >
              <ShieldCheck className="h-2.5 w-2.5" />
              {kycVerified ? "KYC VERIFIED" : "KYC PENDING"}
            </span>
            <span className="rounded-full border border-[#E2ECEF] bg-[#FFFFFF] px-2 py-0.5 text-[9.5px] font-bold text-[#475569]">
              {client.status}
            </span>
          </div>

          <div
            className={`mt-2 flex items-center border-t border-[#E2ECEF] pt-2 ${
              collapsed
                ? "justify-between gap-1.5 lg:flex-col lg:gap-1.5"
                : "justify-between gap-1.5"
            }`}
          >
            <Link
              href="/client/notifications"
              title="Open Push Notifications"
              className={`relative inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-[#475569] transition hover:bg-[#FFFFFF] hover:text-[#0B5D6B] ${
                collapsed ? "lg:justify-center lg:p-1.5" : ""
              }`}
            >
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>Alerts</span>
              {(badges?.unreadNotifications || 0) > 0 && (
                <span className="rounded-full bg-[#E11D48] px-1 text-[9px] font-black text-white">
                  {badges?.unreadNotifications}
                </span>
              )}
            </Link>
            <Link
              href="/"
              target="_blank"
              title="Open Public Website"
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-[#475569] transition hover:bg-[#FFFFFF] hover:text-[#0B5D6B] ${
                collapsed ? "lg:justify-center lg:p-1.5" : ""
              }`}
            >
              <span className={collapsed ? "lg:hidden" : ""}>Site</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={() => void onLogout()}
              title="Sign Out"
              className={`inline-flex items-center gap-1 rounded-lg border border-[#E11D48]/25 bg-[#FFF1F2] px-2 py-1 text-[11px] font-semibold text-[#E11D48] transition hover:bg-[#E11D48] hover:text-white ${
                collapsed ? "lg:justify-center lg:p-1.5" : ""
              }`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex min-w-0 flex-1 flex-col overflow-x-clip transition-[padding] duration-200 ${
          collapsed ? "lg:pl-[68px]" : "lg:pl-60"
        }`}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E2ECEF] bg-[#FFFFFF]/95 px-3.5 py-2.5 backdrop-blur-md lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2 text-[#475569]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="truncate text-sm font-bold text-[#0F172A]">{sectionTitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => navigateSection("tips")}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0B5D6B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#084853]"
            >
              <Zap className="h-3.5 w-3.5" /> Live Tips
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 p-4 sm:p-6 lg:px-7 lg:py-6">
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] px-4 py-3 text-xs text-[#64748B] sm:px-6 lg:px-7">
          <span>Your Company · Client Advisory Demo (yourcompany.com)</span>
          <div className="flex items-center gap-3">
            <ThemeToggle className="hidden lg:inline-flex" />
            <PoweredBySapCod />
          </div>
        </footer>
      </div>
    </div>
  );
}
