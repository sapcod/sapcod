"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Loader2,
  Megaphone,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";

interface ClientOption {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  status: string;
}

interface PackageOption {
  id: string;
  name: string;
  segment: string;
}

interface StaffOption {
  id: string;
  fullName: string;
  email: string;
  role: string;
  staffLevel: number;
}

interface BroadcastRow {
  id: string;
  title: string;
  message: string;
  audienceType: string;
  category: string;
  priority: string;
  totalSent: number;
  readCount: number;
  createdAt: string;
  package: { id: string; name: string } | null;
}

export default function AdminNotificationsPage() {
  const [broadcasts, setBroadcasts] = useState<BroadcastRow[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [audienceType, setAudienceType] = useState<
    "ALL_CLIENTS" | "SPECIFIC_CLIENTS" | "PLAN_SUBSCRIBERS" | "ALL_STAFF" | "SPECIFIC_STAFF"
  >("ALL_CLIENTS");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("ANNOUNCEMENT");
  const [priority, setPriority] = useState<"NORMAL" | "HIGH" | "URGENT">("NORMAL");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [packageId, setPackageId] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadConsole = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications/push", { cache: "no-store" });
      const json = (await res.json()) as {
        broadcasts: BroadcastRow[];
        clients: ClientOption[];
        packages: PackageOption[];
        staff: StaffOption[];
        error?: string;
      };
      if (!res.ok) {
        showToast("err", json.error || "Failed to load notifications console.");
        return;
      }
      setBroadcasts(json.broadcasts || []);
      setClients(json.clients || []);
      setPackages(json.packages || []);
      setStaff(json.staff || []);
      if (json.packages?.length) {
        const firstPkg = json.packages[0].id;
        setPackageId((prev) => prev || firstPkg);
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadConsole();
    }, 0);
    return () => clearTimeout(id);
  }, [loadConsole]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/notifications/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          message,
          audienceType,
          category,
          priority,
          ctaLabel,
          ctaUrl,
          packageId: audienceType === "PLAN_SUBSCRIBERS" ? packageId : null,
          clientIds: audienceType === "SPECIFIC_CLIENTS" ? selectedClientIds : [],
          staffIds: audienceType === "SPECIFIC_STAFF" ? selectedStaffIds : [],
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        showToast("err", json.error || "Dispatch failed.");
        return;
      }
      showToast("ok", json.message || "Push notification sent in real time!");
      setTitle("");
      setMessage("");
      setCtaLabel("");
      setCtaUrl("");
      setSelectedClientIds([]);
      setSelectedStaffIds([]);
      await loadConsole();
    } finally {
      setSending(false);
    }
  };

  const toggleId = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <AdminPageHeader
          badge="Real-Time Alerts & Broadcasts"
          title="Push Notification Center"
          description="Send instant real-time notifications to individual customers, specific advisory plan subscribers, all clients, or internal staff members."
          actions={
            <button
              type="button"
              onClick={() => void loadConsole()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB] hover:text-[#084853]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Refresh
            </button>
          }
        />

        <AdminTelemetryStrip
          tiles={[
            {
              label: "Broadcasts Sent",
              value: broadcasts.length,
              sub: "Instant portal delivery",
              accent: "emerald",
            },
            {
              label: "Total Deliveries",
              value: broadcasts.reduce((acc, b) => acc + (b.totalSent || 0), 0),
              sub: "Client + Staff inbox drops",
              accent: "sky",
            },
            {
              label: "Confirmed Reads",
              value: broadcasts.reduce((acc, b) => acc + (b.readCount || 0), 0),
              sub: "Real-time read receipts",
              accent: "amber",
            },
            {
              label: "Available Segments",
              value: packages.length,
              sub: `${clients.length} clients · ${staff.length} staff`,
              accent: "cyan",
            },
          ]}
        />

        {toast && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-bold ${
              toast.type === "ok"
                ? "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
                : "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Composer */}
          <form
            onSubmit={(e) => void handleDispatch(e)}
            className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm lg:col-span-2"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
              <Megaphone className="h-4 w-4 text-[#0B5D6B]" />
              Compose Real-Time Push Notification
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#475569]">Target Audience</label>
                <select
                  value={audienceType}
                  onChange={(e) =>
                    setAudienceType(
                      e.target.value as
                        | "ALL_CLIENTS"
                        | "SPECIFIC_CLIENTS"
                        | "PLAN_SUBSCRIBERS"
                        | "ALL_STAFF"
                        | "SPECIFIC_STAFF"
                    )
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 font-semibold"
                >
                  <option value="ALL_CLIENTS">All Clients</option>
                  <option value="SPECIFIC_CLIENTS">Specific Client(s)</option>
                  <option value="PLAN_SUBSCRIBERS">Specific Advisory Plan Subscribers</option>
                  <option value="ALL_STAFF">All Company Staff</option>
                  <option value="SPECIFIC_STAFF">Specific Staff Member(s)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#475569]">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5"
                >
                  <option value="ANNOUNCEMENT">Announcement</option>
                  <option value="PLAN_ALERT">Plan &amp; Renewal Alert</option>
                  <option value="MARKET_UPDATE">Market Desk Update</option>
                  <option value="HR_NOTICE">Staff HR Notice</option>
                  <option value="PROMO">Special Offer / Promo</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#475569]">Priority</label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "NORMAL" | "HIGH" | "URGENT")
                  }
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High Priority</option>
                  <option value="URGENT">Urgent Alert</option>
                </select>
              </div>
            </div>

            {audienceType === "PLAN_SUBSCRIBERS" && (
              <div className="mt-4 text-xs">
                <label className="mb-1 block font-semibold text-[#475569]">
                  Select Subscription Plan
                </label>
                <select
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.segment})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {audienceType === "SPECIFIC_CLIENTS" && (
              <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <p className="font-bold text-[#475569] mb-2">
                  Pick Client Recipients ({selectedClientIds.length} selected)
                </p>
                <div className="max-h-40 space-y-1 overflow-y-auto">
                  {clients.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 py-0.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedClientIds.includes(c.id)}
                        onChange={() => toggleId(c.id, setSelectedClientIds)}
                      />
                      <span>
                        <strong>{c.fullName}</strong> ({c.registrationId}) — {c.email}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {audienceType === "SPECIFIC_STAFF" && (
              <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <p className="font-bold text-[#475569] mb-2">
                  Pick Staff Recipients ({selectedStaffIds.length} selected)
                </p>
                <div className="max-h-40 space-y-1 overflow-y-auto">
                  {staff.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 py-0.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedStaffIds.includes(s.id)}
                        onChange={() => toggleId(s.id, setSelectedStaffIds)}
                      />
                      <span>
                        <strong>{s.fullName}</strong> ({s.role} · L{s.staffLevel}) — {s.email}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#475569]">
                  Notification Headline *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RBI Policy Day Market Timing Update"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#475569]">
                  Notification Message *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Write your clear announcement or alert..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Optional Button Label (e.g. View Live Tips)"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Optional Link URL (e.g. /client)"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send Real-Time Notification Now
            </button>
          </form>

          {/* Delivery Summary */}
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
              <Users className="h-4 w-4 text-[#0B5D6B]" />
              Audience Reach Overview
            </h2>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between rounded-xl bg-[#F4FAFB] p-3">
                <span className="text-[#475569]">Registered Clients</span>
                <strong>{clients.length}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F4FAFB] p-3">
                <span className="text-[#475569]">Active Subscription Plans</span>
                <strong>{packages.length}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F4FAFB] p-3">
                <span className="text-[#475569]">Active Staff &amp; Admins</span>
                <strong>{staff.length}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[#E6F7FA] p-3 text-[#084853]">
                <span>Total Broadcasts Sent</span>
                <strong>{broadcasts.length}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <Bell className="h-4 w-4 text-[#0B5D6B]" />
            Delivered Broadcast Log ({broadcasts.length})
          </h2>
          {loading ? (
            <div className="py-10 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0B5D6B]" />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                  <tr>
                    <th className="py-2 pr-3">Sent At</th>
                    <th className="py-2 pr-3">Headline &amp; Message</th>
                    <th className="py-2 pr-3">Audience</th>
                    <th className="py-2 pr-3">Priority / Category</th>
                    <th className="py-2">Delivered / Read</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {broadcasts.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-3 text-[#475569]">
                        {new Date(b.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 pr-3 max-w-md">
                        <p className="font-bold text-[#0F172A]">{b.title}</p>
                        <p className="text-[11px] text-[#64748B] line-clamp-2">{b.message}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="rounded bg-[#F4FAFB] px-2 py-0.5 font-bold">
                          {b.audienceType}
                        </span>
                        {b.package && (
                          <span className="block text-[10px] text-[#64748B] mt-0.5">
                            Plan: {b.package.name}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="font-semibold">{b.priority}</span> · {b.category}
                      </td>
                      <td className="py-3 font-bold text-[#0B5D6B]">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {b.totalSent} sent / {b.readCount} read
                        </span>
                      </td>
                    </tr>
                  ))}
                  {broadcasts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#64748B]">
                        No push broadcasts dispatched yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
