"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { PoweredBySapCod } from "@/components/PoweredBySapCod";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Bell,
  Briefcase,
  CalendarOff,
  Camera,
  CheckCheck,
  ExternalLink,
  GitFork,
  IndianRupee,
  Layers,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

export interface StaffNavTab {
  key: string;
  label: string;
  badge?: number;
}

interface StaffProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
  staffLevel: number;
  department: string;
  nismStatus: string;
  profileImageUrl?: string | null;
}

interface LevelMeta {
  code: string;
  title: string;
  shortTitle: string;
}

export function StaffShell({
  activeTab,
  onSelectTab,
  tabs,
  onProfileImageUpdated,
  children,
}: {
  activeTab: string;
  onSelectTab: (key: string) => void;
  tabs: StaffNavTab[];
  onProfileImageUpdated?: () => void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [levelMeta, setLevelMeta] = useState<LevelMeta | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [staffNotifications, setStaffNotifications] = useState<
    Array<{
      recipientId: string;
      id: string;
      title: string;
      message: string;
      priority: string;
      isRead: boolean;
      deliveredAt: string;
    }>
  >([]);

  const loadStaffNotifications = async () => {
    try {
      const r = await fetch("/api/notifications/push?scope=staff", { cache: "no-store" });
      if (!r.ok) return;
      const j = (await r.json()) as {
        unreadCount?: number;
        notifications?: Array<{
          recipientId: string;
          id: string;
          title: string;
          message: string;
          priority: string;
          isRead: boolean;
          deliveredAt: string;
        }>;
      };
      setUnreadCount(j.unreadCount || 0);
      setStaffNotifications(j.notifications || []);
    } catch {
      // ignore poll glitch
    }
  };

  useEffect(() => {
    fetch("/api/staff/auth/me", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          router.replace("/staff/login");
          return;
        }
        const j = await r.json();
        setStaff(j.staff);
        setLevelMeta(j.levelMeta);
        void loadStaffNotifications();
      })
      .catch(() => router.replace("/staff/login"))
      .finally(() => setChecking(false));

    const interval = setInterval(() => {
      void loadStaffNotifications();
    }, 15000);
    return () => clearInterval(interval);
  }, [router]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingAvatar(true);
    setAvatarMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/staff/profile-image", {
        method: "POST",
        body: fd,
      });
      const j = (await res.json()) as { error?: string; profileImageUrl?: string };
      if (!res.ok || !j.profileImageUrl) {
        setAvatarMsg(j.error || "Upload failed");
        return;
      }
      setStaff((prev) => (prev ? { ...prev, profileImageUrl: j.profileImageUrl } : prev));
      setAvatarMsg("Photo synced!");
      setTimeout(() => setAvatarMsg(null), 3000);
      onProfileImageUpdated?.();
    } catch {
      setAvatarMsg("Network error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/staff/auth/me", { method: "POST" });
    router.replace("/staff/login");
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)]">
        <div className="flex items-center gap-3 rounded-3xl border border-[#E2ECEF] bg-white px-6 py-4 shadow-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0B5D6B]" />
          <span className="text-sm font-medium text-[#475569]">
            Verifying assigned staff level session...
          </span>
        </div>
      </div>
    );
  }

  if (!staff) return null;

  const isAdmin = staff.role === "ADMIN" || staff.role === "SUPER_ADMIN";
  const initials = staff.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="yc-canvas flex min-h-screen bg-[var(--canvas-primary)] text-[var(--text-main)]">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/25 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 shrink-0 flex-col border-r border-[#E2ECEF] bg-[#FFFFFF] text-[#0F172A] shadow-sm transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-1 w-full shrink-0 bg-[#0B5D6B]" />
        <div className="flex shrink-0 items-center justify-between border-b border-[#E2ECEF] px-4 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo tone="light" size="sm" subtitle="Staff Desk" showDemoBadge={false} />
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle compact className="hidden lg:inline-flex" />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB] lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="border-b border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-extrabold text-white uppercase">
            <Layers className="h-3 w-3 text-[#45C4D6]" />
            {levelMeta?.code || `L${staff.staffLevel}`} · {levelMeta?.shortTitle || "Staff"}
          </span>
          <p className="mt-1 text-[11px] font-medium text-[#64748B]">
            Access strictly managed by Admin
          </p>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4">
          {tabs.map((t) => {
            const active = activeTab === t.key && !pathname?.startsWith("/staff/chat");
            const Icon =
              t.key === "clients"
                ? Users
                : t.key === "leaves"
                  ? CalendarOff
                  : t.key === "hr"
                    ? IndianRupee
                    : t.key === "team"
                      ? GitFork
                      : t.key === "pool"
                        ? Layers
                        : t.key === "chat"
                          ? MessageSquare
                          : Briefcase;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  onSelectTab(t.key);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13px] font-bold transition ${
                  active
                    ? "bg-[#0B5D6B] text-white shadow-xs"
                    : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0B5D6B]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? "text-[#45C4D6]" : "text-[#64748B]"}`} />
                  {t.label}
                </span>
                {typeof t.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : "bg-[#E6F7FA] text-[#0B5D6B]"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
          <Link
            href="/staff/chat"
            onClick={() => setMobileOpen(false)}
            className={`mt-2 flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-bold transition ${
              pathname?.startsWith("/staff/chat")
                ? "bg-[#059669] text-white shadow-xs"
                : "border border-[#059669]/25 bg-[#ECFDF5] text-[#059669]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <MessageSquare className="h-4 w-4" /> Team Chat &amp; Groups
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="mt-1.5 flex w-full items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5 text-left text-[13px] font-bold text-[#0F172A] transition hover:bg-[#E6F7FA]"
          >
            <span className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-[#0B5D6B]" /> Notifications
            </span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#E11D48] px-2 py-0.5 text-[10px] font-black text-white">
                {unreadCount}
              </span>
            )}
          </button>
        </nav>

        <div className="shrink-0 border-t border-[#E2ECEF] bg-[#F4FAFB] p-3.5 text-xs">
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleAvatarUpload(e)}
            className="hidden"
          />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              title="Change my profile photo (auto-syncs to Admin & Staff panels)"
              className="group relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0B5D6B] text-[11px] font-bold text-white ring-1 ring-[#E2ECEF] hover:ring-[#45C4D6]"
            >
              {staff.profileImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={staff.profileImageUrl}
                  alt={staff.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials || "ST"
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 opacity-0 transition group-hover:opacity-100">
                {uploadingAvatar ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                ) : (
                  <Camera className="h-3.5 w-3.5 text-white" />
                )}
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-[#0F172A]">{staff.fullName}</p>
              <p className="truncate text-[11px] text-[#64748B]">{staff.email}</p>
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#0B5D6B] hover:underline"
              >
                <Camera className="h-2.5 w-2.5" />
                {uploadingAvatar ? "Uploading..." : avatarMsg || "Change Profile Photo"}
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/25 bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#059669]">
              <ShieldCheck className="h-3 w-3" /> Level {staff.staffLevel} · {staff.department}
            </span>
          </div>

          {isAdmin && (
            <Link
              href="/admin/staff"
              className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg bg-[#0B5D6B] py-1.5 text-[11px] font-bold text-white hover:bg-[#084853]"
            >
              Admin Staff Control <ExternalLink className="h-3 w-3" />
            </Link>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E2ECEF] pt-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] hover:text-[#0B5D6B]"
            >
              Website <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E11D48]/25 bg-[#FFF1F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#E11D48] hover:bg-[#E11D48] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip lg:pl-64">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E2ECEF] bg-[#FFFFFF]/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2 text-[#475569]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-xs font-extrabold text-[#0B5D6B] uppercase">
              {levelMeta?.title || `Level ${staff.staffLevel} Desk`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <span className="rounded-full border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
              L{staff.staffLevel}
            </span>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 p-4 sm:p-6 lg:px-7 lg:py-6">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF] px-4 py-3 text-xs text-[#64748B] sm:px-6 lg:px-7">
          <span>Your Company · Staff Portal (yourcompany.com)</span>
          <div className="flex items-center gap-3">
            <ThemeToggle className="hidden lg:inline-flex" />
            <PoweredBySapCod />
          </div>
        </footer>
      </div>

      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/25">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] px-5 py-4">
              <div>
                <h3 className="text-sm font-black text-[#0F172A]">Staff Alerts &amp; Notices</h3>
                <p className="text-[11px] text-[#64748B]">{unreadCount} unread broadcast(s)</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/notifications/push", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "mark_all_read" }),
                      });
                      void loadStaffNotifications();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Read All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs">
              {staffNotifications.map((n) => (
                <div
                  key={n.recipientId}
                  onClick={async () => {
                    if (!n.isRead) {
                      await fetch("/api/notifications/push", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "mark_read", recipientId: n.recipientId }),
                      });
                      void loadStaffNotifications();
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    n.isRead
                      ? "border-[#E2ECEF] bg-white"
                      : "border-[#45C4D6] bg-[#E6F7FA]/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A]">{n.title}</span>
                    <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-bold">
                      {n.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-[#475569] leading-relaxed">{n.message}</p>
                  <p className="mt-1 text-[10px] text-[#64748B]">
                    {new Date(n.deliveredAt).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
              {staffNotifications.length === 0 && (
                <p className="py-12 text-center text-[#64748B]">
                  No staff notifications received yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
