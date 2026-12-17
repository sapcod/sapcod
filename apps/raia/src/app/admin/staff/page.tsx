"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import { ServiceLogo } from "@/components/ServiceLogos";
import { LeavesChuttiPanel, type StaffLeaveRow } from "@/components/CrmWorkflowModals";
import {
  CalendarOff,
  Camera,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sliders,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";

interface TeamMember {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  staffLevel: number;
  hierarchyRole?: string;
  teamLeaderId?: string | null;
  teamLeaderName?: string | null;
  onLeaveToday?: boolean;
  department: string;
  nismCertNumber: string | null;
  nismValidTill: string;
  nismStatus: string;
  profileImageUrl?: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  totalAssigned: number;
  openLeads: number;
  converted: number;
  assignedClients: number;
}

interface LevelMeta {
  level: 1 | 2 | 3 | 4;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  badgeClass: string;
}

interface LevelPermSet {
  loginEnabled: boolean;
  canViewUnassignedPool: boolean;
  canViewLowerLevelLeads: boolean;
  canReassignLeads: boolean;
  canViewAssignedClients: boolean;
  canManageRenewals: boolean;
  canExportOwnLeads: boolean;
  canEscalateLevel: boolean;
  canAccessGoogleDrive: boolean;
  canUseGmail: boolean;
  canScheduleGoogleMeet: boolean;
  canUseGoogleNotes: boolean;
}

interface AuditItem {
  id: string;
  actorEmail: string | null;
  action: string;
  ipAddress: string | null;
  detailsJson: string | null;
  createdAt: string;
}

const PERMISSION_LABELS: Array<{
  key: keyof LevelPermSet;
  label: string;
  hint: string;
  logo?: string;
}> = [
  { key: "loginEnabled", label: "Allow Level Login", hint: "Master login switch for /staff/login" },
  {
    key: "canViewUnassignedPool",
    label: "Claim Unassigned Pool",
    hint: "View & claim unassigned leads of this level",
  },
  {
    key: "canViewLowerLevelLeads",
    label: "View Lower-Level Leads",
    hint: "Supervise leads assigned below this level",
  },
  {
    key: "canReassignLeads",
    label: "Reassign Leads",
    hint: "Transfer leads to staff at same or lower level",
  },
  {
    key: "canViewAssignedClients",
    label: "View Assigned Clients",
    hint: "See KYC, masked PAN & plan details for assigned clients",
  },
  {
    key: "canManageRenewals",
    label: "Send Renewal Alerts",
    hint: "Dispatch 5-day expiry reminders for assigned clients",
  },
  {
    key: "canExportOwnLeads",
    label: "Export Scoped CSV",
    hint: "Download CSV of leads inside their permitted queue",
  },
  {
    key: "canEscalateLevel",
    label: "Escalate to Next Level",
    hint: "Push qualified leads to L+1 senior queue",
  },
  {
    key: "canAccessGoogleDrive",
    label: "Google Drive Vault Access",
    hint: "Open client KYC / SEBI archive folder in Google Drive",
    logo: "google_drive",
  },
  {
    key: "canUseGmail",
    label: "Google Gmail Client Compose",
    hint: "Send direct advisory emails to leads/clients via Gmail",
    logo: "google_gmail",
  },
  {
    key: "canScheduleGoogleMeet",
    label: "Google Meet Consultation Link",
    hint: "Launch & share instant Google Meet calls with leads/clients",
    logo: "google_meet",
  },
  {
    key: "canUseGoogleNotes",
    label: "Google Notes / Keep Board",
    hint: "Save & view shared follow-up notes in Google Keep",
    logo: "google_notes",
  },
];

export default function AdminStaffManagementPage() {
  const [tab, setTab] = useState<"staff" | "permissions" | "audit" | "leaves">("staff");
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [leaves, setLeaves] = useState<StaffLeaveRow[]>([]);
  const [levelMeta, setLevelMeta] = useState<Record<string, LevelMeta>>({});
  const [permissions, setPermissions] = useState<Record<string, LevelPermSet> | null>(null);
  const [staffCounts, setStaffCounts] = useState<
    Array<{ staffLevel: number; isActive: boolean; _count: { id: number } }>
  >([]);
  const [leadCounts, setLeadCounts] = useState<Array<{ assignedLevel: number; _count: { id: number } }>>([]);
  const [recentLogins, setRecentLogins] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [levelFilter, setLevelFilter] = useState<string>("ALL");

  // Create staff modal
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    staffLevel: "1",
    role: "STAFF",
    hierarchyRole: "TEAM_MEMBER",
    teamLeaderId: "",
    department: "SALES",
    nismCertNumber: "",
    nismValidTill: "",
  });

  // Reset Password / Edit modal
  const [resetTarget, setResetTarget] = useState<TeamMember | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [editTarget, setEditTarget] = useState<TeamMember | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    staffLevel: "1",
    role: "STAFF",
    hierarchyRole: "TEAM_MEMBER",
    teamLeaderId: "",
    department: "SALES",
    nismCertNumber: "",
    nismValidTill: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [teamRes, levelsRes, leavesRes] = await Promise.all([
        fetch("/api/admin/team", { cache: "no-store" }),
        fetch("/api/admin/staff-levels", { cache: "no-store" }),
        fetch("/api/admin/leaves", { cache: "no-store" }),
      ]);
      if (levelsRes.status === 403 || teamRes.status === 403) {
        setAccessDenied(true);
        return;
      }
      if (teamRes.ok) {
        const tj = await teamRes.json();
        setMembers(tj.members || []);
      }
      if (levelsRes.ok) {
        const lj = await levelsRes.json();
        setLevelMeta(lj.levelMeta || {});
        setPermissions(lj.permissions || null);
        setStaffCounts(lj.staffCounts || []);
        setLeadCounts(lj.leadCounts || []);
        setRecentLogins(lj.recentLogins || []);
      }
      if (leavesRes.ok) {
        const lv = await leavesRes.json();
        setLeaves(lv.leaves || []);
      }
    } catch {
      setErr("Failed to load staff management controls.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStaffPhotoUpload = async (staffId: string, fullName: string, file: File) => {
    setUploadingPhotoId(staffId);
    setMsg(null);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("staffId", staffId);
      fd.append("file", file);
      const res = await fetch("/api/admin/team/profile-image", {
        method: "POST",
        body: fd,
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(j.error || "Failed to update staff profile photo.");
        return;
      }
      setMsg(`Updated profile photo for ${fullName} (synced across Admin & Staff panels).`);
      await loadData();
    } catch {
      setErr("Network error uploading staff photo.");
    } finally {
      setUploadingPhotoId(null);
    }
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newUser,
          staffLevel: Number(newUser.staffLevel),
          teamLeaderId: newUser.teamLeaderId || null,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Could not create staff user.");
      } else {
        setMsg(`Created staff login for ${newUser.email} (${newUser.hierarchyRole}).`);
        setShowCreate(false);
        setNewUser({
          fullName: "",
          email: "",
          phone: "",
          password: "",
          staffLevel: "1",
          role: "STAFF",
          hierarchyRole: "TEAM_MEMBER",
          teamLeaderId: "",
          department: "SALES",
          nismCertNumber: "",
          nismValidTill: "",
        });
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePatchStaff = async (payload: Record<string, unknown>, successText: string) => {
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Update failed.");
      } else {
        setMsg(successText);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStaff = async (member: TeamMember) => {
    if (
      !window.confirm(
        `Remove ${member.fullName} (${member.email})? Their assigned leads will move to the unassigned pool.`
      )
    ) {
      return;
    }
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/team?id=${encodeURIComponent(member.id)}`, {
        method: "DELETE",
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Failed to remove staff account.");
      } else {
        setMsg(`Removed ${member.fullName} and revoked staff access.`);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = (levelKey: string, permKey: keyof LevelPermSet) => {
    if (!permissions) return;
    setPermissions({
      ...permissions,
      [levelKey]: {
        ...permissions[levelKey],
        [permKey]: !permissions[levelKey][permKey],
      },
    });
  };

  const handleSavePermissions = async () => {
    if (!permissions) return;
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/staff-levels", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions }),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Could not save permissions.");
      } else {
        setPermissions(j.permissions);
        setMsg("Saved Admin Level Permissions matrix. Active staff sessions enforce these rules immediately.");
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  if (accessDenied) {
    return (
      <AdminShell>
        <div className="mx-auto max-w-xl rounded-3xl border border-[#E2ECEF] bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#0B5D6B]" />
          <h1 className="mt-3 text-xl font-extrabold text-[#0F172A]">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Staff accounts, level assignments, and permissions are strictly controlled by Admin only.
          </p>
          <Link
            href="/staff"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white"
          >
            Go to Your Staff Level Workspace <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </AdminShell>
    );
  }

  const visibleMembers = members.filter(
    (m) => levelFilter === "ALL" || String(m.staffLevel) === levelFilter
  );

  return (
    <AdminShell>
      <AdminPageHeader
        title="Staff &amp; Level Access Control"
        badge="Admin Only"
        description="Create staff logins, assign Level 1–4 access, configure permissions, suspend accounts, and audit staff activity."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
          >
            <Plus className="h-4 w-4 text-[#E6F7FA]" /> Create Staff Account
          </button>
        }
      />

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-semibold text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#E11D48]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Level Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((lvl) => {
          const meta = levelMeta[String(lvl)];
          const perm = permissions?.[String(lvl)];
          const activeStaff = staffCounts
            .filter((s) => s.staffLevel === lvl && s.isActive)
            .reduce((a, b) => a + b._count.id, 0);
          const suspendedStaff = staffCounts
            .filter((s) => s.staffLevel === lvl && !s.isActive)
            .reduce((a, b) => a + b._count.id, 0);
          const leadsInLvl =
            leadCounts.find((l) => l.assignedLevel === lvl)?._count.id || 0;
          const isSelected = levelFilter === String(lvl);

          return (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(isSelected ? "ALL" : String(lvl))}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? "border-[#0B5D6B] bg-[#E6F7FA]/50 ring-2 ring-[#0B5D6B]/20"
                  : "border-[#E2ECEF] bg-white hover:border-[#E2ECEF]"
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ring-1 ${
                    meta?.badgeClass || "bg-[#F4FAFB] text-[#475569]"
                  }`}
                >
                  Level {lvl} · {meta?.shortTitle || ""}
                </span>
                {perm && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      perm.loginEnabled
                        ? "bg-[#E6F7FA] text-[#084853]"
                        : "bg-[#E6F7FA] text-[#0B5D6B]"
                    }`}
                  >
                    {perm.loginEnabled ? (
                      <>
                        <Unlock className="h-2.5 w-2.5" /> Open
                      </>
                    ) : (
                      <>
                        <Lock className="h-2.5 w-2.5" /> Locked
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <p className="text-2xl font-extrabold text-[#0F172A]">
                  {activeStaff}{" "}
                  <span className="text-xs font-semibold text-[#64748B]">active staff</span>
                </p>
                <span className="text-xs font-bold text-[#475569]">{leadsInLvl} leads</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] text-[#64748B]">
                {meta?.description}
                {suspendedStaff > 0 ? ` · ${suspendedStaff} suspended` : ""}
              </p>
            </button>
          );
        })}
      </div>

      {/* Visual Staff & Level Analytics Row */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <InteractiveDonutChart
          title="Staff Distribution by Level"
          subtitle="Click any level slice to filter the staff roster below."
          centerValue={members.length}
          centerLabel="STAFF"
          activeKey={levelFilter === "ALL" ? undefined : levelFilter}
          onSelect={(k) => setLevelFilter(levelFilter === k ? "ALL" : k)}
          slices={[1, 2, 3, 4].map((lvl, idx) => ({
            key: String(lvl),
            label: `Level ${lvl}`,
            value: members.filter((m) => m.staffLevel === lvl).length,
            color: ["#475569", "#45C4D6", "#0B5D6B", "#0B5D6B"][idx],
          }))}
        />

        <InteractiveDonutChart
          title="NISM Series-XV Compliance"
          subtitle="Research & client-facing certification readiness."
          centerValue={members.filter((m) => m.nismStatus === "VALID").length}
          centerLabel="VALID"
          slices={[
            {
              key: "VALID",
              label: "Valid Cert",
              value: members.filter((m) => m.nismStatus === "VALID").length,
              color: "#059669",
            },
            {
              key: "EXPIRING_SOON",
              label: "Expiring Soon",
              value: members.filter((m) => m.nismStatus === "EXPIRING_SOON").length,
              color: "#E11D48",
            },
            {
              key: "NOT_SET",
              label: "Not Set / Expired",
              value: members.filter((m) => !["VALID", "EXPIRING_SOON"].includes(m.nismStatus)).length,
              color: "#E11D48",
            },
          ]}
        />

        <ClosingColumnGraph
          title="Assigned Lead Load Across Levels"
          subtitle="Leads routed to each staff tier (L1–L4) & conversions."
          activeFilter={levelFilter === "ALL" ? undefined : levelFilter}
          onSelect={(k) => setLevelFilter(levelFilter === k ? "ALL" : k)}
          bars={[
            ...[1, 2, 3, 4].map((lvl, idx) => {
              const lvlMembers = members.filter((m) => m.staffLevel === lvl);
              const assigned = leadCounts.find((l) => l.assignedLevel === lvl)?._count.id || 0;
              const converted = lvlMembers.reduce((s, m) => s + m.converted, 0);
              return {
                key: `L${lvl}`,
                label: `Level ${lvl}`,
                count: assigned,
                amount: converted * 1000,
                color: ["#475569", "#45C4D6", "#0B5D6B", "#0B5D6B"][idx],
                filterKey: String(lvl),
              };
            }),
            {
              key: "CLIENTS",
              label: "Linked Clients",
              count: members.reduce((s, m) => s + m.assignedClients, 0),
              amount: members.reduce((s, m) => s + m.openLeads, 0) * 1000,
              color: "#059669",
            },
          ]}
        />
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("staff")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "staff"
                ? "bg-[#0B5D6B] text-white shadow-xs"
                : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Staff Accounts ({visibleMembers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("permissions")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "permissions"
                ? "bg-[#0B5D6B] text-white shadow-xs"
                : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
            }`}
          >
            <Sliders className="h-3.5 w-3.5" /> Level Permissions Matrix
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "audit"
                ? "bg-[#0B5D6B] text-white shadow-xs"
                : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
            }`}
          >
            <Shield className="h-3.5 w-3.5" /> Login &amp; Access Audit ({recentLogins.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("leaves")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "leaves"
                ? "bg-[#0B5D6B] text-white shadow-xs"
                : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
            }`}
          >
            <CalendarOff className="h-3.5 w-3.5" /> Staff Leaves ({leaves.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* TAB 1: Staff Accounts */}
      {tab === "staff" && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                <tr>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Assigned Level</th>
                  <th className="px-4 py-3">Role &amp; Dept</th>
                  <th className="px-4 py-3">Assigned Leads &amp; Clients</th>
                  <th className="px-4 py-3">NISM XV</th>
                  <th className="px-4 py-3">Login Access</th>
                  <th className="px-4 py-3 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                      Loading staff directory...
                    </td>
                  </tr>
                ) : visibleMembers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                      No staff members match the selected level filter.
                    </td>
                  </tr>
                ) : (
                  visibleMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <label
                            title={`Upload profile photo for ${m.fullName}`}
                            className="group relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-[#E6F7FA] text-[11px] font-extrabold text-[#0B5D6B] ring-1 ring-[#E2ECEF] hover:ring-[#0B5D6B]"
                          >
                            {m.profileImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={m.profileImageUrl}
                                alt={m.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              m.fullName.slice(0, 2).toUpperCase()
                            )}
                            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/25 opacity-0 transition group-hover:opacity-100">
                              {uploadingPhotoId === m.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                              ) : (
                                <Camera className="h-3.5 w-3.5 text-white" />
                              )}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={uploadingPhotoId === m.id}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = "";
                                if (f) void handleStaffPhotoUpload(m.id, m.fullName, f);
                              }}
                              className="hidden"
                            />
                          </label>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-bold text-[#0F172A]">{m.fullName}</p>
                              {m.onLeaveToday && (
                                <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-extrabold text-[#084853]">
                                  ON LEAVE
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#64748B]">
                              {m.email}
                              {m.phone ? ` · ${m.phone}` : ""}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#64748B]">
                              {m.hierarchyRole || "TEAM_MEMBER"}
                              {m.teamLeaderName ? ` · TL: ${m.teamLeaderName}` : ""} · Last login:{" "}
                              {m.lastLoginAt
                                ? new Date(m.lastLoginAt).toLocaleString("en-IN")
                                : "Never signed in"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Change level for ${m.fullName}`}
                          value={String(m.staffLevel)}
                          disabled={saving}
                          onChange={(e) =>
                            void handlePatchStaff(
                              { id: m.id, staffLevel: Number(e.target.value) },
                              `Updated ${m.fullName} to Level ${e.target.value}.`
                            )
                          }
                          className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
                        >
                          <option value="1">Level 1 · Lead Caller</option>
                          <option value="2">Level 2 · Senior Exec</option>
                          <option value="3">Level 3 · Team Manager</option>
                          <option value="4">Level 4 · Principal</option>
                        </select>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                          {m.role} · {(m.hierarchyRole || "TEAM_MEMBER").replace(/_/g, " ")}
                        </span>
                        <p className="mt-1 text-[11px] font-medium text-[#64748B]">
                          {m.department}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <Link
                          href={`/admin/crm?assignedTo=${m.id}`}
                          className="font-bold text-[#0B5D6B] hover:underline"
                        >
                          {m.openLeads} open / {m.totalAssigned} leads
                        </Link>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {m.assignedClients} assigned clients · {m.converted} won
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            m.nismStatus === "VALID"
                              ? "bg-[#E6F7FA] text-[#0B5D6B]"
                              : m.nismStatus === "EXPIRING_SOON"
                              ? "bg-[#FFF1F2] text-[#E11D48]"
                              : "bg-[#F4FAFB] text-[#475569]"
                          }`}
                        >
                          {m.nismStatus}
                        </span>
                        {m.nismCertNumber && (
                          <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                            {m.nismCertNumber}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            void handlePatchStaff(
                              { id: m.id, isActive: !m.isActive },
                              `${m.fullName} login ${!m.isActive ? "activated" : "suspended"}.`
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 transition ${
                            m.isActive
                              ? "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF] hover:bg-[#E6F7FA]"
                              : "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF] hover:bg-[#E6F7FA]"
                          }`}
                        >
                          {m.isActive ? (
                            <>
                              <UserCheck className="h-3 w-3" /> Active
                            </>
                          ) : (
                            <>
                              <UserX className="h-3 w-3" /> Suspended
                            </>
                          )}
                        </button>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(m);
                              setNewPassword("");
                            }}
                            title="Reset Staff Password"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                          >
                            <KeyRound className="h-3 w-3" /> Password
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditTarget(m);
                              setEditForm({
                                fullName: m.fullName,
                                phone: m.phone || "",
                                staffLevel: String(m.staffLevel),
                                role: m.role,
                                hierarchyRole: m.hierarchyRole || "TEAM_MEMBER",
                                teamLeaderId: m.teamLeaderId || "",
                                department: m.department,
                                nismCertNumber: m.nismCertNumber || "",
                                nismValidTill: m.nismValidTill || "",
                              });
                            }}
                            className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={m.role === "SUPER_ADMIN" || saving}
                            onClick={() => void handleDeleteStaff(m)}
                            title={
                              m.role === "SUPER_ADMIN"
                                ? "Super Admin cannot be removed here"
                                : "Remove staff user"
                            }
                            className="rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] p-1.5 text-[#E11D48] hover:bg-[#FFF1F2] disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Level Permissions Matrix */}
      {tab === "permissions" && permissions && (
        <div className="mt-4 rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Level-Wise Access Control (Managed by Admin Only)
              </h2>
              <p className="text-xs text-[#64748B]">
                Toggle what each Staff Level can view or perform inside the dedicated Staff Portal (`/staff`).
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSavePermissions()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Save Level Permissions
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2ECEF] text-[11px] font-bold text-[#64748B] uppercase">
                  <th className="py-3 pr-4">Capability / Access Rule</th>
                  {[1, 2, 3, 4].map((lvl) => (
                    <th key={lvl} className="px-4 py-3 text-center">
                      Level {lvl} ({levelMeta[String(lvl)]?.code || `L${lvl}`})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {PERMISSION_LABELS.map((perm) => (
                  <tr key={perm.key} className="hover:bg-[#F4FAFB]">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        {perm.logo && <ServiceLogo service={perm.logo} size={20} />}
                        <div>
                          <p className="font-bold text-[#0F172A]">{perm.label}</p>
                          <p className="text-[11px] text-[#64748B]">{perm.hint}</p>
                        </div>
                      </div>
                    </td>
                    {[1, 2, 3, 4].map((lvl) => {
                      const val = Boolean(permissions[String(lvl)]?.[perm.key]);
                      return (
                        <td key={lvl} className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => togglePermission(String(lvl), perm.key)}
                            className={`inline-flex min-w-[68px] items-center justify-center rounded-full px-3 py-1 text-[11px] font-bold transition ${
                              val
                                ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#45C4D6]"
                                : "bg-[#F4FAFB] text-[#64748B] ring-1 ring-[#E2ECEF]"
                            }`}
                          >
                            {val ? "Allowed" : "Blocked"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Login & Access Audit */}
      {tab === "audit" && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#64748B] uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Staff Email</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {recentLogins.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#64748B]">
                      No recent staff login or permission change events recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentLogins.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3 text-[#475569]">
                        {new Date(log.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0F172A]">
                        {log.actorEmail || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            log.action.includes("FAILED") ||
                            log.action.includes("BLOCKED") ||
                            log.action.includes("MISMATCH")
                              ? "bg-[#FFF1F2] text-[#E11D48]"
                              : "bg-[#E6F7FA] text-[#0B5D6B]"
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#64748B]">
                        {log.ipAddress || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#64748B]">
                        {log.detailsJson || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Staff Leaves */}
      {tab === "leaves" && (
        <LeavesChuttiPanel
          leaves={leaves}
          canApprove
          staffOptions={members.map((m) => ({
            id: m.id,
            fullName: m.fullName,
            hierarchyRole: m.hierarchyRole,
          }))}
          onRefresh={() => void loadData()}
        />
      )}

      {/* Create Staff Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Create Assigned Staff Account (Admin Only)
              </h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateStaff} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Full Name *</label>
                <input
                  required
                  value={newUser.fullName}
                  onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Login Email *</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="staff@yourcompany.com"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Assigned Level *</label>
                <select
                  value={newUser.staffLevel}
                  onChange={(e) => {
                    const lvl = e.target.value;
                    const defaultRole = lvl === "4" ? "SUPER_ADMIN" : lvl === "3" ? "ADMIN" : "STAFF";
                    setNewUser({ ...newUser, staffLevel: lvl, role: defaultRole });
                  }}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
                >
                  <option value="1">Level 1 · Lead Caller</option>
                  <option value="2">Level 2 · Senior Executive</option>
                  <option value="3">Level 3 · Team Manager</option>
                  <option value="4">Level 4 · Principal Desk</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Department *</label>
                <select
                  value={newUser.department}
                  onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                >
                  <option value="SALES">SALES</option>
                  <option value="ADVISORY">ADVISORY</option>
                  <option value="COMPLIANCE">COMPLIANCE</option>
                  <option value="MANAGEMENT">MANAGEMENT</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Phone</label>
                <input
                  value={newUser.phone}
                  onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">System Role</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                >
                  <option value="STAFF">STAFF (Staff Desk Only)</option>
                  <option value="VIEWER">VIEWER (Read Only)</option>
                  <option value="COMPLIANCE_OFFICER">COMPLIANCE_OFFICER</option>
                  <option value="ADMIN">ADMIN (Manager)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">CRM Hierarchy Role</label>
                <select
                  value={newUser.hierarchyRole}
                  onChange={(e) => setNewUser({ ...newUser, hierarchyRole: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
                >
                  <option value="RESEARCH_ANALYST">Research Analyst (RA / Full)</option>
                  <option value="MANAGER">Manager (Leads, Leave, Paid)</option>
                  <option value="TEAM_LEADER">Team Leader (Owns Team)</option>
                  <option value="TEAM_MEMBER">Team Member (Caller / Exec)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Report To Team Leader</label>
                <select
                  value={newUser.teamLeaderId}
                  onChange={(e) => setNewUser({ ...newUser, teamLeaderId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                >
                  <option value="">None (Direct / Top Level)</option>
                  {members
                    .filter((m) => m.hierarchyRole === "TEAM_LEADER" || m.staffLevel >= 3)
                    .map((tl) => (
                      <option key={tl.id} value={tl.id}>
                        {tl.fullName} ({tl.hierarchyRole || `L${tl.staffLevel}`})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">NISM Cert No.</label>
                <input
                  value={newUser.nismCertNumber}
                  onChange={(e) => setNewUser({ ...newUser, nismCertNumber: e.target.value })}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">NISM Valid Till</label>
                <input
                  type="date"
                  value={newUser.nismValidTill}
                  onChange={(e) => setNewUser({ ...newUser, nismValidTill: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Staff Login"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-extrabold text-[#0F172A]">
              Reset Password · {resetTarget.fullName}
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              {resetTarget.email} (Level {resetTarget.staffLevel})
            </p>
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min 6 chars)"
              className="mt-4 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || newPassword.length < 6}
                onClick={async () => {
                  const t = resetTarget;
                  setResetTarget(null);
                  await handlePatchStaff(
                    { id: t.id, newPassword },
                    `Password reset successfully for ${t.fullName}.`
                  );
                }}
                className="rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Save New Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Details Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-extrabold text-[#0F172A]">
              Edit Staff Profile · {editTarget.email}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-[#475569]">Full Name</label>
                <input
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#475569]">Level</label>
                  <select
                    value={editForm.staffLevel}
                    onChange={(e) => setEditForm({ ...editForm, staffLevel: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  >
                    <option value="1">Level 1</option>
                    <option value="2">Level 2</option>
                    <option value="3">Level 3</option>
                    <option value="4">Level 4</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#475569]">Department</label>
                  <select
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  >
                    <option value="SALES">SALES</option>
                    <option value="ADVISORY">ADVISORY</option>
                    <option value="COMPLIANCE">COMPLIANCE</option>
                    <option value="MANAGEMENT">MANAGEMENT</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#475569]">CRM Hierarchy Role</label>
                  <select
                    value={editForm.hierarchyRole}
                    onChange={(e) => setEditForm({ ...editForm, hierarchyRole: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  >
                    <option value="RESEARCH_ANALYST">Research Analyst</option>
                    <option value="MANAGER">Manager</option>
                    <option value="TEAM_LEADER">Team Leader</option>
                    <option value="TEAM_MEMBER">Team Member</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#475569]">Assign Team Leader</label>
                  <select
                    value={editForm.teamLeaderId}
                    onChange={(e) => setEditForm({ ...editForm, teamLeaderId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  >
                    <option value="">None (Direct)</option>
                    {members
                      .filter(
                        (m) =>
                          m.id !== editTarget?.id &&
                          (m.hierarchyRole === "TEAM_LEADER" || m.staffLevel >= 3)
                      )
                      .map((tl) => (
                        <option key={tl.id} value={tl.id}>
                          {tl.fullName}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#475569]">NISM Cert No.</label>
                  <input
                    value={editForm.nismCertNumber}
                    onChange={(e) => setEditForm({ ...editForm, nismCertNumber: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#475569]">NISM Valid Till</label>
                  <input
                    type="date"
                    value={editForm.nismValidTill}
                    onChange={(e) => setEditForm({ ...editForm, nismValidTill: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  const target = editTarget;
                  setEditTarget(null);
                  await handlePatchStaff(
                    {
                      id: target.id,
                      fullName: editForm.fullName,
                      phone: editForm.phone || null,
                      staffLevel: Number(editForm.staffLevel),
                      role: editForm.role,
                      hierarchyRole: editForm.hierarchyRole,
                      teamLeaderId: editForm.teamLeaderId || null,
                      department: editForm.department,
                      nismCertNumber: editForm.nismCertNumber || null,
                      nismValidTill: editForm.nismValidTill || null,
                    },
                    `Updated profile for ${editForm.fullName}.`
                  );
                }}
                className="rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
