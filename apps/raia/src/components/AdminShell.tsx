"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { PoweredBySapCod } from "@/components/PoweredBySapCod";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Award,
  Bot,
  Camera,
  LayoutDashboard,
  LifeBuoy,
  Users,
  Settings,
  Loader2,
  LogOut,
  ExternalLink,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Plus,
  Search,
  Zap,
  Globe,
  Briefcase,
  IndianRupee,
  Building2,
  Mail,
  Sparkles,
  ChevronDown,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";

interface AdminInfo {
  adminId: string;
  email: string;
  fullName: string;
  role: string;
  staffLevel?: number;
  profileImageUrl?: string | null;
}

type RoleAccessScope = "ALL" | "COMPLIANCE" | "MANAGER";

interface SubMenuItem {
  href: string;
  label: string;
  access: RoleAccessScope;
}

interface MainMenuGroup {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  access?: RoleAccessScope;
  children?: SubMenuItem[];
}

function canAccessScope(role: string | undefined, scope: RoleAccessScope = "ALL"): boolean {
  if (scope === "ALL") return true;
  if (!role) return false;
  if (role === "SUPER_ADMIN" || role === "ADMIN") return true;
  if (scope === "COMPLIANCE") return role === "COMPLIANCE_OFFICER";
  return false;
}

const SECTION_LABELS: Record<string, string> = {
  "/admin": "Executive Command Center",
  "/admin/analyst": "AI Data Analyst (Read-Only)",
  "/admin/crm": "Lead CRM & Staff Assignment",
  "/admin/lead-distribution": "Lead Distribution & Assignment History",
  "/admin/ads": "Google & Meta Ads Command Center",
  "/admin/affiliates": "Affiliate Program, Banners & Reports",
  "/admin/scraper": "Google & LinkedIn Data Scraper",
  "/admin/voice-agent": "AI Voice Telecaller & Reminders",
  "/admin/clients": "Client Operations & KYC",
  "/admin/support": "Client Support Desk",
  "/admin/pause-rules": "Client Pause Rules & Controls",
  "/admin/trade-journals": "Client Trade Journals",
  "/admin/client-portal": "Client Portal Operations",
  "/admin/agreements": "Agreement Lifecycle",
  "/admin/tips": "Real-Time Market Tips Desk",
  "/admin/tips/performance": "Tips Profit & Loss Ledger",
  "/admin/plans": "Research Advisory Plans",
  "/admin/finance": "Revenue, Transactions & P&L",
  "/admin/invoices": "Tax Invoices & 3 Logo Templates",
  "/admin/compliance": "SEBI RA Reg 25(3) Audit Center",
  "/admin/staff": "Staff & Level Access Control",
  "/admin/hr": "Company HR, Salary & Commission",
  "/admin/chat": "Internal Staff Chat & Groups",
  "/admin/email-studio": "Custom HTML & Text Email Studio",
  "/admin/notifications": "Real-Time Push Notification Center",
  "/admin/website": "Website & WhatsApp Control",
  "/admin/integrations": "Integrations & Compliance Logs",
};

const MENU_GROUPS: MainMenuGroup[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/admin",
    access: "COMPLIANCE",
  },
  {
    key: "analyst",
    label: "AI Data Analyst",
    icon: Sparkles,
    href: "/admin/analyst",
    access: "MANAGER",
  },
  {
    key: "support",
    label: "Support Desk",
    icon: LifeBuoy,
    href: "/admin/support",
    access: "MANAGER",
  },
  {
    key: "affiliates",
    label: "Affiliate Program",
    icon: Award,
    href: "/admin/affiliates",
    access: "MANAGER",
  },
  {
    key: "scraper",
    label: "Data Scraper",
    icon: Search,
    href: "/admin/scraper",
    access: "MANAGER",
  },
  {
    key: "voice_agent",
    label: "AI Voice Telecaller",
    icon: Bot,
    href: "/admin/voice-agent",
    access: "MANAGER",
  },
  {
    key: "growth",
    label: "Leads & Growth",
    icon: Briefcase,
    children: [
      { href: "/admin/crm", label: "Lead CRM", access: "ALL" },
      { href: "/admin/lead-distribution", label: "Lead Distribution", access: "MANAGER" },
      { href: "/admin/ads", label: "Ads & Attribution", access: "ALL" },
    ],
  },
  {
    key: "clients",
    label: "Clients & Portal",
    icon: Users,
    children: [
      { href: "/admin/clients", label: "Clients & KYC", access: "COMPLIANCE" },
      { href: "/admin/pause-rules", label: "Client Pause Rules", access: "MANAGER" },
      { href: "/admin/trade-journals", label: "Client Trade Journals", access: "MANAGER" },
      { href: "/admin/agreements", label: "Agreements", access: "COMPLIANCE" },
    ],
  },
  {
    key: "advisory",
    label: "Advisory & Plans",
    icon: Zap,
    children: [
      { href: "/admin/tips", label: "Market Tips", access: "ALL" },
      { href: "/admin/tips/performance", label: "Tips P&L", access: "ALL" },
      { href: "/admin/plans", label: "Advisory Plans", access: "MANAGER" },
    ],
  },
  {
    key: "finance",
    label: "Finance & SEBI",
    icon: IndianRupee,
    children: [
      { href: "/admin/finance", label: "Revenue & P&L", access: "MANAGER" },
      { href: "/admin/invoices", label: "GST Invoices", access: "MANAGER" },
      { href: "/admin/compliance", label: "SEBI Audit", access: "MANAGER" },
    ],
  },
  {
    key: "team",
    label: "Team & HR",
    icon: Building2,
    children: [
      { href: "/admin/staff", label: "Staff & Levels", access: "MANAGER" },
      { href: "/admin/hr", label: "HR & Payroll", access: "COMPLIANCE" },
      { href: "/admin/chat", label: "Staff Chat", access: "ALL" },
    ],
  },
  {
    key: "messaging",
    label: "Communication",
    icon: Mail,
    children: [
      { href: "/admin/email-studio", label: "Custom Email Studio", access: "MANAGER" },
      { href: "/admin/notifications", label: "Push Notifications", access: "MANAGER" },
    ],
  },
  {
    key: "platform",
    label: "Platform Settings",
    icon: Settings,
    children: [
      { href: "/admin/website", label: "Website Control", access: "MANAGER" },
      { href: "/admin/integrations", label: "Integrations & Logs", access: "MANAGER" },
    ],
  },
];

function isRouteActive(
  pathname: string | null,
  href: string,
  currentTab?: string | null
): boolean {
  if (!pathname) return false;
  const [basePath, queryStr] = href.split("?");
  if (pathname.startsWith("/admin/client-portal")) {
    const activeTab = currentTab || "support";
    if (href === "/admin/support" && activeTab === "support") return true;
    if (href === "/admin/pause-rules" && activeTab === "pause") return true;
    if (href === "/admin/trade-journals" && activeTab === "journal") return true;
    if (queryStr && basePath === "/admin/client-portal") {
      return new URLSearchParams(queryStr).get("tab") === activeTab;
    }
    return false;
  }
  if (basePath === "/admin" || basePath === "/admin/tips") {
    return pathname === basePath;
  }
  return pathname.startsWith(basePath);
}

function QueryTabSync({ onTab }: { onTab: (tab: string | null) => void }) {
  const sp = useSearchParams();
  const tab = sp.get("tab");
  useEffect(() => {
    onTab(tab);
  }, [tab, onTab]);
  return null;
}

function resolveSectionLabel(pathname: string | null): string {
  if (!pathname) return "Your Company Admin";
  if (pathname === "/admin") return SECTION_LABELS["/admin"];
  if (pathname.startsWith("/admin/clients/")) return "Client Compliance Dossier";
  for (const [prefix, label] of Object.entries(SECTION_LABELS)) {
    if (prefix !== "/admin" && pathname.startsWith(prefix)) {
      return label;
    }
  }
  return "Your Company Admin";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [currentTab, setCurrentTab] = useState<string | null>(null);
  const [openGroupKey, setOpenGroupKey] = useState<string | null | undefined>(undefined);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/staff/profile-image", {
        method: "POST",
        body: fd,
      });
      const j = (await res.json()) as { profileImageUrl?: string };
      if (res.ok && j.profileImageUrl) {
        setAdmin((prev) => (prev ? { ...prev, profileImageUrl: j.profileImageUrl } : prev));
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("yc_admin_sidebar_collapsed");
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
        window.localStorage.setItem("yc_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    fetch("/api/admin/auth/me", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          router.replace("/admin/login");
          return;
        }
        const j = await r.json();
        setAdmin(j.admin);
      })
      .catch(() => router.replace("/admin/login"))
      .finally(() => setChecking(false));
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/me", { method: "POST" });
    router.replace("/admin/login");
  };

  const visibleGroups = useMemo(() => {
    const role = admin?.role;
    return MENU_GROUPS.map((g) => {
      if (g.href) {
        return canAccessScope(role, g.access ?? "ALL") ? g : null;
      }
      const children = (g.children || []).filter((c) => canAccessScope(role, c.access));
      if (children.length === 0) return null;
      return { ...g, children };
    }).filter((g): g is MainMenuGroup => Boolean(g));
  }, [admin?.role]);

  const routeActiveGroupKey = useMemo(() => {
    const matched = visibleGroups.find((g) =>
      (g.children || []).some((c) => isRouteActive(pathname, c.href, currentTab))
    );
    return matched?.key || null;
  }, [visibleGroups, pathname, currentTab]);

  const effectiveOpenGroup = openGroupKey !== undefined ? openGroupKey : routeActiveGroupKey;

  const isGroupExpanded = (group: MainMenuGroup): boolean => {
    return effectiveOpenGroup === group.key;
  };

  const toggleGroup = (key: string, current: boolean) => {
    setOpenGroupKey(current ? null : key);
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)]">
        <div className="flex items-center gap-3 rounded-3xl border border-[#E2ECEF] bg-white px-6 py-4 shadow-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0B5D6B]" />
          <span className="text-sm font-medium text-[#475569]">
            Authenticating Principal Officer session...
          </span>
        </div>
      </div>
    );
  }

  if (!admin) return null;

  const sectionTitle = resolveSectionLabel(pathname);
  const initials = admin.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="yc-canvas flex min-h-screen bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <Suspense fallback={null}>
        <QueryTabSync onTab={setCurrentTab} />
      </Suspense>
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/25 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Fixed Coastal Teal Collapsible Sidebar (Click-Only Sub-Menus, Zero Gradients) */}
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
            <BrandLogo tone="light" size="sm" subtitle="Admin Desk" showDemoBadge={false} />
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

        {/* Structured Main Menu (Click-Only Sub-Menus) */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-2.5 py-3">
          {visibleGroups.map((group) => {
            const Icon = group.icon;

            if (group.href) {
              const active = isRouteActive(pathname, group.href, currentTab);
              return (
                <Link
                  key={group.key}
                  href={group.href}
                  title={group.label}
                  onClick={() => {
                    setMobileOpen(false);
                    setOpenGroupKey(null);
                  }}
                  className={`group flex items-center rounded-xl text-[13px] font-bold transition-all ${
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
                  {active && !collapsed && (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#45C4D6]" />
                  )}
                </Link>
              );
            }

            const children = group.children || [];
            const hasActiveChild = children.some((c) => isRouteActive(pathname, c.href, currentTab));
            const expanded = isGroupExpanded(group);

            return (
              <div
                key={group.key}
                className="space-y-0.5"
              >
                <button
                  type="button"
                  title={group.label}
                  onClick={() => {
                    if (collapsed && children[0]) {
                      router.push(children[0].href);
                      setMobileOpen(false);
                      return;
                    }
                    toggleGroup(group.key, expanded);
                  }}
                  className={`group flex w-full items-center rounded-xl text-[13px] font-bold transition-all ${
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
                  {!collapsed &&
                    (expanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                    ))}
                </button>

                {expanded && !collapsed && (
                  <div className="ml-4 space-y-0.5 border-l-2 border-[#E2ECEF] pl-2.5">
                    {children.map((sub) => {
                      const subActive = isRouteActive(pathname, sub.href, currentTab);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => {
                            setMobileOpen(false);
                            setOpenGroupKey(undefined);
                          }}
                          className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold transition ${
                            subActive
                              ? "bg-[#0B5D6B] text-white shadow-xs"
                              : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                          {subActive && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#45C4D6]" />}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Pinned Compact Operator Profile + Quick Links */}
        <div
          className={`shrink-0 border-t border-[#E2ECEF] bg-[#F4FAFB] text-xs ${
            collapsed ? "p-2.5 lg:px-2 lg:py-2.5" : "px-3 py-2.5"
          }`}
        >
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleAvatarUpload(e)}
            className="hidden"
          />
          <div
            className={`flex items-center ${
              collapsed ? "gap-2 lg:justify-center lg:gap-0" : "gap-2"
            }`}
          >
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              title="Click to update profile photo"
              className="group relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0B5D6B] text-[10px] font-bold text-white ring-1 ring-[#E2ECEF] hover:ring-[#45C4D6]"
            >
              {admin.profileImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={admin.profileImageUrl}
                  alt={admin.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials || "YC"
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 opacity-0 transition group-hover:opacity-100">
                {uploadingAvatar ? (
                  <Loader2 className="h-3 w-3 animate-spin text-white" />
                ) : (
                  <Camera className="h-3 w-3 text-white" />
                )}
              </span>
            </button>
            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="truncate text-[11.5px] font-bold text-[#0F172A]">{admin.fullName}</p>
              <p className="truncate text-[10px] text-[#64748B]">{admin.email}</p>
            </div>
          </div>

          <div
            className={`mt-1.5 flex items-center justify-between gap-1 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/25 bg-[#ECFDF5] px-2 py-0.5 text-[9.5px] font-bold text-[#059669]">
              <ShieldCheck className="h-2.5 w-2.5" />
              {admin.role}
            </span>
            {admin.staffLevel ? (
              <Link
                href="/staff"
                className="rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-2 py-0.5 text-[9.5px] font-bold text-[#0B5D6B] hover:bg-[#0B5D6B] hover:text-white"
                title="Open Assigned Staff Level Desk"
              >
                L{admin.staffLevel} Desk
              </Link>
            ) : null}
          </div>

          <div
            className={`mt-2 flex items-center border-t border-[#E2ECEF] pt-2 ${
              collapsed
                ? "justify-between gap-1.5 lg:flex-col lg:gap-1.5"
                : "justify-between gap-1.5"
            }`}
          >
            <Link
              href="/client"
              target="_blank"
              title="Open Client Portal"
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-[#475569] transition hover:bg-[#FFFFFF] hover:text-[#0B5D6B] ${
                collapsed ? "lg:justify-center lg:p-1.5" : ""
              }`}
            >
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>Portal</span>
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
              onClick={handleLogout}
              title="Logout"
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

      {/* Main Content Area — Full Theme Canvas */}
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
            <Link
              href="/admin/clients?new=1"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0B5D6B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#084853]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Client
            </Link>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 p-4 sm:p-6 lg:px-7 lg:py-6">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] px-4 py-3 text-xs text-[#64748B] sm:px-6 lg:px-7">
          <span>Your Company · Advisory Demo Admin (yourcompany.com)</span>
          <div className="flex items-center gap-3">
            <ThemeToggle className="hidden lg:inline-flex" />
            <PoweredBySapCod />
          </div>
        </footer>
      </div>
    </div>
  );
}
