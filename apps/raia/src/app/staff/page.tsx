"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { StaffNavTab, StaffShell } from "@/components/StaffShell";
import {
  ClosingColumnGraph,
  InteractiveDonutChart,
  LeadTrendAreaGraph,
} from "@/components/CrmCharts";
import { ServiceLogo } from "@/components/ServiceLogos";
import { LeadFollowUpHistoryDrawer } from "@/components/LeadFollowUpHistoryDrawer";
import {
  CallStatusModal,
  CallStatusPill,
  ClientListingTabsBar,
  LeavesChuttiPanel,
  StaffAlertsBanner,
  TrialActivationModal,
  UtmValuesBadges,
  type CrmTabCounts,
  type CrmTrialView,
  type StaffAlertItem,
  type StaffLeaveRow,
} from "@/components/CrmWorkflowModals";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  BellRing,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Flame,
  History,
  IndianRupee,
  Link2,
  Megaphone,
  MessageSquare,
  PhoneCall,
  Play,
  RefreshCw,
  Search,
  Shield,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

interface LevelPermissions {
  loginEnabled: boolean;
  canViewUnassignedPool: boolean;
  canViewLowerLevelLeads: boolean;
  canReassignLeads: boolean;
  canViewAssignedClients: boolean;
  canManageRenewals: boolean;
  canExportOwnLeads: boolean;
  canEscalateLevel: boolean;
  canAccessGoogleDrive?: boolean;
  canUseGmail?: boolean;
  canScheduleGoogleMeet?: boolean;
  canUseGoogleNotes?: boolean;
}

interface GoogleWorkspaceLinks {
  driveUrl: string | null;
  gmailAddress: string | null;
  meetUrl: string | null;
  meetBookingUrl: string | null;
  notesUrl: string | null;
}

interface StaffProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
  staffLevel: number;
  department: string;
  hierarchyRole?: string;
  employeeCode?: string | null;
  designation?: string | null;
  joiningDate?: string | null;
  monthlySalary?: number;
  commissionPercent?: number;
  commissionTarget?: number;
  commissionConditions?: string | null;
  employmentType?: string | null;
  bankAccountDetails?: string | null;
  profileImageUrl?: string | null;
  canActivateTrial?: boolean;
  canApproveLeave?: boolean;
  canMarkPaid?: boolean;
  levelMeta: {
    code: string;
    title: string;
    shortTitle: string;
    description: string;
  };
}

interface LeadActivity {
  id: string;
  activityType: string;
  summary: string;
  details?: string | null;
  createdAt: string;
  actorAdmin?: { fullName: string; staffLevel: number } | null;
}

interface StaffLead {
  id: string;
  leadCode: string;
  fullName: string;
  mobile: string;
  email: string | null;
  source: string;
  status: string;
  callStatus?: string;
  capitalAmount?: string | null;
  priority: string;
  leadTemperature: string;
  leadScore: number;
  segmentInterest: string | null;
  interestedPackageName: string | null;
  value1?: string | null;
  value2?: string | null;
  value3?: string | null;
  value4?: string | null;
  value5?: string | null;
  sourcePage?: string | null;
  trials?: CrmTrialView[];
  expectedValue: number;
  expectedCloseDate: string | null;
  nextFollowUpAt: string | null;
  assignedLevel: number;
  assignedToAdminId: string | null;
  notes: string | null;
  assignedToAdmin?: { id: string; fullName: string; staffLevel: number; department: string } | null;
  activities?: LeadActivity[];
  _count?: { activities: number };
  adPlatform?: string | null;
  utmCampaign?: string | null;
  adCampaign?: { id: string; campaignCode: string; name: string; platform: string } | null;
  clientProfileImageUrl?: string | null;
}

interface AssignedClientRow {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email?: string;
  address?: string | null;
  clientCategory?: string;
  profileImageUrl?: string | null;
  status: string;
  panMasked: string | null;
  kycCompleted: boolean;
  agreementSigned: boolean;
  activeOnboardingLink?: {
    path: string;
    url: string;
    expiresAt: string;
  } | null;
  latestPayment?: {
    id: string;
    paymentStatus: string;
    remainingAmount: number;
    gatewayProvider: string | null;
    paymentLinkUrl: string | null;
    paymentLinkStatus: string | null;
    postSuccessFailed: boolean;
    failureReason: string | null;
  } | null;
  assignedToName: string;
  isMine: boolean;
  subscription: {
    id: string;
    packageName: string;
    segment: string;
    totalPayable: number;
    endDate: string | null;
    daysRemaining: number | null;
    expiryReminderCount: number;
    expiryReminderSentAt: string | null;
  } | null;
}

interface StaffAnalytics {
  temperature: {
    HOT: { count: number; value: number };
    WARM: { count: number; value: number };
    COLD: { count: number; value: number };
  };
  closingForecast: {
    todayOrOverdue: { count: number; value: number };
    next3Days: { count: number; value: number };
    thisWeek: { count: number; value: number };
    thisMonth: { count: number; value: number };
    laterOrUnset: { count: number; value: number };
  };
  segmentBreakdown: Array<{ segment: string; count: number; value: number; sharePct: number }>;
  funnelStages: Array<{ stage: string; count: number }>;
  inflowTrend: Array<{ date: string; label: string; count: number; value: number }>;
}

const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "TRIAL_ACTIVE",
  "FOLLOW_UP",
  "QUALIFIED",
  "PAYMENT_PENDING",
  "CONVERTED",
  "LOST",
];

const SEGMENT_COLORS = ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B", "#64748b"];

function csvCell(v: unknown) {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

const VALID_STAFF_TABS = new Set(["my", "pool", "team", "clients", "leaves", "hr"]);

function StaffQueryTabSync({ onTab }: { onTab: (tab: string) => void }) {
  const sp = useSearchParams();
  const rawTab = sp.get("tab");
  useEffect(() => {
    const next = rawTab && VALID_STAFF_TABS.has(rawTab) ? rawTab : "my";
    onTab(next);
  }, [rawTab, onTab]);
  return null;
}

export default function StaffWorkspacePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("my");
  const [tabFilter, setTabFilter] = useState<string>("ALL");
  const [tabCounts, setTabCounts] = useState<CrmTabCounts | null>(null);
  const [unreadAlerts, setUnreadAlerts] = useState<StaffAlertItem[]>([]);
  const [adminPushList, setAdminPushList] = useState<
    Array<{
      recipientId: string;
      id: string;
      title: string;
      message: string;
      priority: string;
      category: string;
      isRead: boolean;
      deliveredAt: string;
    }>
  >([]);
  const [payrollEntries, setPayrollEntries] = useState<
    Array<{
      id: string;
      monthKey: string;
      baseSalary: number;
      commissionRate: number;
      salesAchieved: number;
      commissionAmount: number;
      bonusAmount: number;
      deductions: number;
      netPayable: number;
      approvedLeaves: number;
      status: string;
      paidAt: string | null;
      paymentMode: string | null;
    }>
  >([]);
  const [leaves, setLeaves] = useState<StaffLeaveRow[]>([]);
  const [modalLead, setModalLead] = useState<StaffLead | null>(null);
  const [modalMode, setModalMode] = useState<"call" | "trial" | null>(null);
  const [showCharts, setShowCharts] = useState(true);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [permissions, setPermissions] = useState<LevelPermissions | null>(null);
  const [googleWorkspace, setGoogleWorkspace] = useState<GoogleWorkspaceLinks | null>(null);
  const [kpis, setKpis] = useState({
    myTotal: 0,
    myOpen: 0,
    myHot: 0,
    myConverted: 0,
    dueToday: 0,
    poolCount: 0,
    scopedTotal: 0,
    assignedClientsCount: 0,
    expiringClientsCount: 0,
  });
  const [summary, setSummary] = useState({
    weightedExpectedRevenue: 0,
    pipelineValue: 0,
    winRatePct: 0,
    converted: 0,
    newOrOpen: 0,
    avgDaysToClose: 0,
    total: 0,
  });
  const [analytics, setAnalytics] = useState<StaffAnalytics | null>(null);
  const [leads, setLeads] = useState<StaffLead[]>([]);
  const [assignedClients, setAssignedClients] = useState<AssignedClientRow[]>([]);
  const [peers, setPeers] = useState<Array<{ id: string; fullName: string; staffLevel: number }>>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tempFilter, setTempFilter] = useState("ALL");
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [closeWindowFilter, setCloseWindowFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingClientId, setUploadingClientId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [selectedLead, setSelectedLead] = useState<StaffLead | null>(null);
  const [historyLead, setHistoryLead] = useState<StaffLead | null>(null);
  const [leadForm, setLeadForm] = useState({
    status: "CONTACTED",
    leadTemperature: "WARM",
    nextFollowUpAt: "",
    notes: "",
  });
  const [activityType, setActivityType] = useState<"CALL" | "WHATSAPP" | "NOTE" | "FOLLOW_UP">("CALL");
  const [activityOutcome, setActivityOutcome] = useState("CONNECTED");
  const [activitySummary, setActivitySummary] = useState("");
  const [activityDetails, setActivityDetails] = useState("");
  const [reassignId, setReassignId] = useState("");

  const loadWorkspace = useCallback(async () => {
    const viewParam =
      activeTab === "pool" ? "POOL" : activeTab === "team" ? "TEAM" : "MY";
    const qs = new URLSearchParams({
      view: viewParam,
      page: String(page),
      pageSize: "20",
      ...(tabFilter !== "ALL" ? { tab: tabFilter } : {}),
      ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      ...(tempFilter !== "ALL" ? { temp: tempFilter } : {}),
      ...(segmentFilter !== "ALL" ? { segment: segmentFilter } : {}),
      ...(closeWindowFilter !== "ALL" ? { closeWindow: closeWindowFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    });
    try {
      const [res, leavesRes] = await Promise.all([
        fetch(`/api/staff/workspace?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/leaves", { cache: "no-store" }),
      ]);
      const j = await res.json();
      if (res.ok) {
        setProfile(j.staffProfile);
        setPermissions(j.permissions);
        setGoogleWorkspace(j.googleWorkspace || null);
        setKpis(j.kpis);
        if (j.summary) setSummary(j.summary);
        if (j.analytics) setAnalytics(j.analytics);
        if (j.pagination) setPagination(j.pagination);
        if (j.tabCounts) setTabCounts(j.tabCounts);
        setUnreadAlerts(j.unreadAlerts || []);
        setAdminPushList(j.adminPushNotifications || []);
        setPayrollEntries(j.payrollEntries || []);
        setLeads(j.leads || []);
        setAssignedClients(j.assignedClients || []);
        setPeers(j.reassignablePeers || []);
      } else {
        setErr(j.error || "Could not load your staff workspace.");
      }
      if (leavesRes.ok) {
        const l = await leavesRes.json();
        setLeaves(l.leaves || []);
      }
    } catch {
      setErr("Network error loading staff workspace.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, tabFilter, page, statusFilter, tempFilter, segmentFilter, closeWindowFilter, search]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadWorkspace();
    }, 0);
    return () => clearTimeout(id);
  }, [loadWorkspace]);

  const openLeadDrawer = (lead: StaffLead) => {
    setSelectedLead(lead);
    setLeadForm({
      status: lead.status,
      leadTemperature: lead.leadTemperature,
      nextFollowUpAt: lead.nextFollowUpAt ? lead.nextFollowUpAt.slice(0, 10) : "",
      notes: lead.notes || "",
    });
    setActivitySummary("");
    setReassignId(lead.assignedToAdminId || "");
  };

  const runStaffAction = async (payload: Record<string, unknown>, okMessage: string) => {
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/staff/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Action blocked.");
      } else {
        setMsg(okMessage);
        setSelectedLead(null);
        await loadWorkspace();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStaffClientPhotoUpload = async (clientId: string, fullName: string, file?: File | null) => {
    if (!file) return;
    setUploadingClientId(clientId);
    setErr(null);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/staff/clients/${clientId}/profile-image`, {
        method: "POST",
        body: fd,
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Failed to upload client profile photo.");
      } else {
        setMsg(`Updated profile photo for ${fullName} (synced with Client & Admin panels).`);
        await loadWorkspace();
      }
    } catch {
      setErr("Network error uploading client profile photo.");
    } finally {
      setUploadingClientId(null);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "Lead Code",
      "Full Name",
      "Mobile",
      "Segment",
      "Package",
      "Status",
      "Temperature",
      "Score",
      "Expected INR",
      "Level",
    ].join(",");
    const rows = leads.map((l) =>
      [
        csvCell(l.leadCode),
        csvCell(l.fullName),
        csvCell(l.mobile),
        csvCell(l.segmentInterest || ""),
        csvCell(l.interestedPackageName || ""),
        csvCell(l.status),
        csvCell(l.leadTemperature),
        csvCell(l.leadScore),
        csvCell(l.expectedValue),
        csvCell(`L${l.assignedLevel}`),
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `staff-L${profile?.staffLevel || 1}-leads.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navTabs: StaffNavTab[] = [
    { key: "my", label: "My Assigned Leads", badge: kpis.myTotal },
    ...(permissions?.canViewUnassignedPool
      ? [{ key: "pool", label: `Level ${profile?.staffLevel || ""} Pool`, badge: kpis.poolCount }]
      : []),
    ...(permissions?.canViewLowerLevelLeads
      ? [{ key: "team", label: "Level Hierarchy Queue", badge: kpis.scopedTotal }]
      : []),
    ...(permissions?.canViewAssignedClients
      ? [{ key: "clients", label: "Assigned Clients", badge: kpis.assignedClientsCount }]
      : []),
    { key: "leaves", label: "Staff Leaves", badge: leaves.length },
    { key: "hr", label: "My HR & Commission", badge: payrollEntries.length },
  ];

  const hasChartFilters =
    statusFilter !== "ALL" ||
    tempFilter !== "ALL" ||
    segmentFilter !== "ALL" ||
    closeWindowFilter !== "ALL";

  const expiryHealth = {
    expired: assignedClients.filter(
      (c) => c.subscription?.daysRemaining !== null && (c.subscription?.daysRemaining ?? 99) < 0
    ).length,
    due5d: assignedClients.filter((c) => {
      const d = c.subscription?.daysRemaining;
      return d !== null && d !== undefined && d >= 0 && d <= 5;
    }).length,
    next30d: assignedClients.filter((c) => {
      const d = c.subscription?.daysRemaining;
      return d !== null && d !== undefined && d > 5 && d <= 30;
    }).length,
    safe: assignedClients.filter((c) => (c.subscription?.daysRemaining ?? 0) > 30).length,
  };

  const handleSelectTab = useCallback(
    (next: string) => {
      const normalized = VALID_STAFF_TABS.has(next) ? next : "my";
      setActiveTab(normalized);
      router.replace(normalized === "my" ? "/staff" : `/staff?tab=${normalized}`, {
        scroll: false,
      });
    },
    [router]
  );

  return (
    <StaffShell
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      tabs={navTabs}
      onProfileImageUpdated={() => void loadWorkspace()}
    >
      <Suspense fallback={null}>
        <StaffQueryTabSync onTab={setActiveTab} />
      </Suspense>
      {/* Clean Executive Heading Row — CRM Style */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {profile && (
            <label
              title="Click to update your staff profile picture (auto-syncs everywhere)"
              className="group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] text-sm font-black text-[#0B5D6B] shadow-2xs hover:ring-2 hover:ring-[#0B5D6B]/30"
            >
              {profile.profileImageUrl ? (
                <Image
                  src={profile.profileImageUrl}
                  alt={profile.fullName}
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                profile.fullName.slice(0, 2).toUpperCase()
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/25 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-4 w-4 text-white" />
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const fd = new FormData();
                  fd.append("file", file);
                  const res = await fetch("/api/staff/profile-image", {
                    method: "POST",
                    body: fd,
                  });
                  const j = (await res.json()) as { error?: string };
                  if (res.ok) {
                    setMsg("Profile picture updated & auto-synced across Staff & Admin panels.");
                    await loadWorkspace();
                  } else {
                    setErr(j.error || "Failed to update profile picture.");
                  }
                }}
              />
            </label>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
                {profile?.levelMeta.title || "Assigned Staff Intelligence Desk"}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                <Shield className="h-3 w-3" /> Managed by Admin
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[#64748B]">
              {profile?.levelMeta.description ||
                "Live Hot/Warm/Cold intelligence, closing forecast, segment demand & assigned client renewals."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCharts((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" />
            {showCharts ? "Hide Charts" : "Show Charts"}
          </button>
          {permissions?.canExportOwnLeads && activeTab !== "clients" && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync Queue
          </button>
        </div>
      </div>

      {/* Authorized Services & Google Workspace Quick Launcher Bar */}
      {googleWorkspace && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2ECEF] bg-white px-4 py-3 shadow-xs">
          <span className="text-[11px] font-extrabold tracking-wider text-[#64748B] uppercase">
            Level {profile?.staffLevel} Authorized Tools
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {googleWorkspace.meetUrl && (
              <a
                href={googleWorkspace.meetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_meet" size={16} /> Google Meet
              </a>
            )}
            {googleWorkspace.gmailAddress && (
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_gmail" size={16} /> Gmail
              </a>
            )}
            {googleWorkspace.driveUrl && (
              <a
                href={googleWorkspace.driveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_drive" size={16} /> Google Drive
              </a>
            )}
            {googleWorkspace.notesUrl && (
              <a
                href={googleWorkspace.notesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_notes" size={16} /> Google Notes
              </a>
            )}
            <a
              href="https://web.whatsapp.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:bg-[#E6F7FA]"
            >
              <ServiceLogo service="whatsapp" size={16} /> WhatsApp
            </a>
            <a
              href="https://web.telegram.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:bg-[#E6F7FA]"
            >
              <ServiceLogo service="telegram" size={16} /> Telegram
            </a>
          </div>
        </div>
      )}

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-semibold text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#E11D48]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      <StaffAlertsBanner
        alerts={unreadAlerts}
        onMarkRead={(alertId) =>
          void runStaffAction({ action: "mark_alert_read", alertId }, "Alert cleared.")
        }
      />

      {/* ADMIN PUSH BROADCASTS SYNCED FROM /admin/notifications */}
      {adminPushList.some((p) => !p.isRead) && (
        <div className="mt-4 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B5D6B]">
              <Megaphone className="h-4 w-4" /> Admin Announcements &amp; Push Notifications
            </p>
            <button
              type="button"
              onClick={() =>
                void runStaffAction({ action: "mark_push_read" }, "All push notifications marked read.")
              }
              className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA]"
            >
              Mark All Read
            </button>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {adminPushList
              .filter((p) => !p.isRead)
              .slice(0, 4)
              .map((p) => (
                <div
                  key={p.recipientId}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#E2ECEF]/80 bg-white p-3 text-xs"
                >
                  <div>
                    <p className="font-extrabold text-[#0F172A]">{p.title}</p>
                    <p className="mt-0.5 text-[#475569]">{p.message}</p>
                    <p className="mt-1 text-[10px] text-[#64748B]">
                      {p.priority} · {new Date(p.deliveredAt).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void runStaffAction(
                        { action: "mark_push_read", recipientId: p.recipientId },
                        "Notification marked read."
                      )
                    }
                    className="shrink-0 rounded-lg border border-[#E2ECEF] px-2 py-1 text-[10px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                  >
                    Acknowledge
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TOP 6-CARD INTELLIGENCE KPI STRIP (Matches Admin CRM) */}
      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => setTempFilter(tempFilter === "HOT" ? "ALL" : "HOT")}
          className={`rounded-2xl border p-4 text-left transition ${tempFilter === "HOT"
            ? "border-[#E11D48] bg-[#FFF1F2] ring-2 ring-[#E11D48]/30"
            : "border-[#E11D48]/30 bg-[#E6F7FA] hover:border-[#E11D48]/30"
            }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#E11D48] uppercase">
            <Flame className="h-3.5 w-3.5" /> Hot Leads
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#E11D48]">
            {analytics?.temperature.HOT.count ?? kpis.myHot}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
            Est. ₹{(analytics?.temperature.HOT.value ?? 0).toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setCloseWindowFilter(closeWindowFilter === "THIS_WEEK" ? "ALL" : "THIS_WEEK")
          }
          className={`rounded-2xl border p-4 text-left transition ${closeWindowFilter === "THIS_WEEK"
            ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
            : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
            }`}
        >
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <Clock className="h-3.5 w-3.5" /> Closing 7 Days
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
            {analytics?.closingForecast.thisWeek.count ?? kpis.dueToday}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#E11D48]">
            ₹{(analytics?.closingForecast.thisWeek.value ?? 0).toLocaleString("en-IN")} expected
          </p>
        </button>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
            <TrendingUp className="h-3.5 w-3.5" /> Weighted Forecast
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            ₹{summary.weightedExpectedRevenue.toLocaleString("en-IN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Raw Pipe: ₹{summary.pipelineValue.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Win Rate &amp; Won</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
            {summary.winRatePct}%{" "}
            <span className="text-sm font-bold text-[#0B5D6B]">({summary.converted} won)</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">{kpis.myOpen} my open leads</p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Avg Close Velocity</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {summary.avgDaysToClose > 0 ? `${summary.avgDaysToClose}d` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Follow-ups due: {kpis.dueToday}
          </p>
        </div>

        <button
          type="button"
          onClick={() => permissions?.canViewAssignedClients && setActiveTab("clients")}
          className="rounded-2xl border border-[#E2ECEF] bg-white p-4 text-left transition hover:border-[#E2ECEF]"
        >
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] uppercase">
            <Users className="h-3.5 w-3.5" /> Assigned Clients
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
            {permissions?.canViewAssignedClients ? kpis.assignedClientsCount : "Locked"}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#E11D48]">
            {permissions?.canViewAssignedClients
              ? `${kpis.expiringClientsCount} expiring in 5d`
              : "Admin restricted"}
          </p>
        </button>
      </div>

      {/* VISUAL ANALYTICS DASHBOARD (Matches Admin CRM Screenshot) */}
      {showCharts && analytics && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <InteractiveDonutChart
              title="Lead Temperature Pie (Hot / Warm / Cold)"
              subtitle="Click any slice to filter your assigned queue."
              centerValue={summary.newOrOpen}
              centerLabel="OPEN"
              activeKey={tempFilter === "ALL" ? undefined : tempFilter}
              onSelect={(k) => setTempFilter(tempFilter === k ? "ALL" : k)}
              slices={[
                {
                  key: "HOT",
                  label: "HOT Leads",
                  value: analytics.temperature.HOT.count,
                  color: "#E11D48",
                  sublabel: `₹${Math.round(analytics.temperature.HOT.value / 1000)}k`,
                },
                {
                  key: "WARM",
                  label: "WARM Leads",
                  value: analytics.temperature.WARM.count,
                  color: "#E11D48",
                  sublabel: `₹${Math.round(analytics.temperature.WARM.value / 1000)}k`,
                },
                {
                  key: "COLD",
                  label: "COLD Leads",
                  value: analytics.temperature.COLD.count,
                  color: "#0B5D6B",
                  sublabel: `₹${Math.round(analytics.temperature.COLD.value / 1000)}k`,
                },
              ]}
            />

            <InteractiveDonutChart
              title="Segment Demand Pie (My Queue)"
              subtitle="Click a segment to inspect matching prospects."
              centerValue={summary.total}
              centerLabel="SCOPED"
              activeKey={segmentFilter === "ALL" ? undefined : segmentFilter}
              onSelect={(k) => setSegmentFilter(segmentFilter === k ? "ALL" : k)}
              slices={analytics.segmentBreakdown.slice(0, 6).map((seg, i) => ({
                key: seg.segment,
                label: seg.segment,
                value: seg.count,
                color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                sublabel: `₹${Math.round(seg.value / 1000)}k`,
              }))}
            />

            <ClosingColumnGraph
              title="Closing Horizon Graph"
              subtitle="Expected deal closure timeline across your scoped leads."
              activeFilter={closeWindowFilter === "ALL" ? undefined : closeWindowFilter}
              onSelect={(k) => setCloseWindowFilter(closeWindowFilter === k ? "ALL" : k)}
              bars={[
                {
                  key: "TODAY",
                  label: "Today / Overdue",
                  count: analytics.closingForecast.todayOrOverdue.count,
                  amount: analytics.closingForecast.todayOrOverdue.value,
                  color: "#E11D48",
                  filterKey: "TODAY",
                },
                {
                  key: "NEXT_3D",
                  label: "Next 3 Days",
                  count: analytics.closingForecast.next3Days.count,
                  amount: analytics.closingForecast.next3Days.value,
                  color: "#E11D48",
                  filterKey: "NEXT_3D",
                },
                {
                  key: "THIS_WEEK",
                  label: "This Week",
                  count: analytics.closingForecast.thisWeek.count,
                  amount: analytics.closingForecast.thisWeek.value,
                  color: "#0B5D6B",
                  filterKey: "THIS_WEEK",
                },
                {
                  key: "THIS_MONTH",
                  label: "This Month",
                  count: analytics.closingForecast.thisMonth.count,
                  amount: analytics.closingForecast.thisMonth.value,
                  color: "#0B5D6B",
                  filterKey: "THIS_MONTH",
                },
                {
                  key: "LATER",
                  label: "Later",
                  count: analytics.closingForecast.laterOrUnset.count,
                  amount: analytics.closingForecast.laterOrUnset.value,
                  color: "#64748b",
                },
              ]}
            />
          </div>

          {/* Row 2: 7-Day Inflow + Funnel Progression + Assigned Client Expiry Bars */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <LeadTrendAreaGraph
              title="7-Day Lead Inflow Trend"
              subtitle="Daily inflow velocity in your assigned scope"
              points={analytics.inflowTrend}
            />

            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F172A]">Pipeline Stage Funnel</h3>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Conversion progress across your assigned prospects
              </p>
              <div className="mt-4 space-y-2.5">
                {analytics.funnelStages.map((f) => {
                  const pct =
                    summary.total > 0 ? Math.round((f.count / summary.total) * 100) : 0;
                  return (
                    <div key={f.stage}>
                      <div className="flex justify-between text-xs font-semibold text-[#475569]">
                        <span>{f.stage}</span>
                        <span>
                          {f.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                        <div
                          className="h-full rounded-full bg-[#0B5D6B]"
                          style={{ width: `${Math.max(pct, f.count > 0 ? 6 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Client Plan Expiry &amp; Level Access
                </h3>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Admin-controlled permissions for Level {profile?.staffLevel || 1}
                </p>

                {permissions?.canViewAssignedClients ? (
                  <div className="mt-4 space-y-2.5">
                    {[
                      { label: "Expired Plans", count: expiryHealth.expired, color: "bg-[#E11D48]" },
                      { label: "Expiring 0–5 Days", count: expiryHealth.due5d, color: "bg-[#E11D48]" },
                      { label: "Expiring 6–30 Days", count: expiryHealth.next30d, color: "bg-[#0B5D6B]" },
                      { label: "Healthy 30+ Days", count: expiryHealth.safe, color: "bg-[#0B5D6B]" },
                    ].map((row) => {
                      const totalC = Math.max(1, kpis.assignedClientsCount);
                      const pct = Math.round((row.count / totalC) * 100);
                      return (
                        <div key={row.label}>
                          <div className="flex justify-between text-xs font-semibold text-[#475569]">
                            <span>{row.label}</span>
                            <span>{row.count} clients</span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                            <div
                              className={`h-full rounded-full ${row.color}`}
                              style={{ width: `${Math.max(pct, row.count > 0 ? 8 : 0)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-6 rounded-xl bg-[#F4FAFB] p-4 text-xs text-[#64748B]">
                    Assigned client viewing is locked for Level {profile?.staffLevel}.
                  </p>
                )}
              </div>

              {permissions && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#E2ECEF] pt-3 text-[10px] font-bold">
                  <span className="rounded bg-[#F4FAFB] px-2 py-0.5 text-[#475569]">
                    Pool: {permissions.canViewUnassignedPool ? "Open" : "Off"}
                  </span>
                  <span className="rounded bg-[#F4FAFB] px-2 py-0.5 text-[#475569]">
                    Escalate: {permissions.canEscalateLevel ? "On" : "Off"}
                  </span>
                  <span className="rounded bg-[#F4FAFB] px-2 py-0.5 text-[#475569]">
                    Renewals: {permissions.canManageRenewals ? "On" : "Off"}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LEADS VIEWS */}
      {activeTab !== "clients" && activeTab !== "leaves" && (
        <div className="mt-5">
          <ClientListingTabsBar
            activeTab={tabFilter}
            counts={tabCounts}
            onSelect={(nextKey) => {
              setTabFilter(nextKey);
              setPage(1);
            }}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#E2ECEF] bg-white p-3.5 shadow-xs">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, mobile, lead code, segment..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <select
              value={tempFilter}
              onChange={(e) => setTempFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Temp</option>
              <option value="HOT">HOT</option>
              <option value="WARM">WARM</option>
              <option value="COLD">COLD</option>
            </select>
            {hasChartFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("ALL");
                  setTempFilter("ALL");
                  setSegmentFilter("ALL");
                  setCloseWindowFilter("ALL");
                }}
                className="rounded-xl bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="mt-3 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="divide-y divide-[#E2ECEF] md:hidden">
              {loading ? (
                <p className="px-4 py-10 text-center text-xs text-[#64748B]">
                  Loading your Level {profile?.staffLevel} queue...
                </p>
              ) : leads.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-[#64748B]">
                  No leads in this view matching current filters.
                </p>
              ) : (
                leads.map((l) => (
                  <div key={`sm-${l.id}`} className="space-y-2 p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#0F172A]">{l.fullName}</p>
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {l.leadCode} · {l.mobile} · {l.segmentInterest || "General"}
                        </p>
                      </div>
                      <CallStatusPill status={l.callStatus} />
                    </div>
                    <UtmValuesBadges lead={l} />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <a
                        href={`tel:+91${l.mobile}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1.5 font-bold text-[#475569]"
                      >
                        <PhoneCall className="h-3 w-3" /> Call
                      </a>
                      <a
                        href={`https://wa.me/91${l.mobile}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#0B5D6B]"
                      >
                        WA
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setModalLead(l);
                          setModalMode("call");
                        }}
                        className="rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                      >
                        Call Outcome
                      </button>
                      {profile?.canActivateTrial !== false && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalLead(l);
                            setModalMode("trial");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                        >
                          <Play className="h-3 w-3" /> 5D Trial
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openLeadDrawer(l)}
                        className="rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                      >
                        Work Lead
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[10.5px] font-bold tracking-wider text-[#64748B] uppercase">
                  <tr>
                    <th className="min-w-[260px] px-4 py-3">Lead &amp; Source</th>
                    <th className="min-w-[160px] px-4 py-3">Segment &amp; Plan</th>
                    <th className="w-[130px] px-3 py-3">Status &amp; Temp</th>
                    <th className="w-[140px] px-3 py-3">Assigned To</th>
                    <th className="w-[120px] px-3 py-3">Next Follow-up</th>
                    <th className="w-[270px] px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                        Loading your Level {profile?.staffLevel} queue...
                      </td>
                    </tr>
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                        No leads in this view matching current filters.
                      </td>
                    </tr>
                  ) : (
                    leads.map((l) => (
                      <tr key={l.id} className="align-top transition hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {l.clientProfileImageUrl && (
                              <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-[#E2ECEF]">
                                <Image
                                  src={l.clientProfileImageUrl}
                                  alt={l.fullName}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              </div>
                            )}
                            <span className="text-[13px] font-extrabold text-[#0F172A]">
                              {l.fullName}
                            </span>
                            <span className="rounded-md bg-[#F4FAFB] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#475569]">
                              Score {l.leadScore}
                            </span>
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#64748B]">
                            <span className="font-semibold text-[#0B5D6B]">{l.leadCode}</span>
                            <span className="text-[#E2ECEF]">·</span>
                            <span>{l.mobile}</span>
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <CallStatusPill status={l.callStatus} />
                            {l.adPlatform === "GOOGLE_ADS" && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#E2ECEF]/70 bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                                <ServiceLogo service="google_ads" size={10} /> Google Ads
                              </span>
                            )}
                            {l.adPlatform === "META_ADS" && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#E2ECEF]/70 bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                                <ServiceLogo service="meta_ads" size={10} /> Meta Ads
                              </span>
                            )}
                            {l.capitalAmount && (
                              <span className="rounded-md border border-[#E2ECEF] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                                Cap: {l.capitalAmount}
                              </span>
                            )}
                            {l.trials?.[0] && (
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                  l.trials[0].status === "RUNNING"
                                    ? "bg-[#E6F7FA] text-[#084853]"
                                    : "bg-[#FFF1F2] text-[#E11D48]"
                                }`}
                              >
                                Trial {l.trials[0].status.toLowerCase()} (
                                {l.trials[0].workingDaysSent}/5d)
                              </span>
                            )}
                          </div>
                          <UtmValuesBadges lead={l} />
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-block rounded-md bg-[#E6F7FA] px-2 py-0.5 text-[10.5px] font-bold text-[#0B5D6B]">
                            {l.segmentInterest || "General"}
                          </span>
                          <p
                            className={`mt-1.5 text-xs ${
                              l.interestedPackageName
                                ? "font-semibold text-[#0F172A]"
                                : "text-[#64748B]"
                            }`}
                          >
                            {l.interestedPackageName || "Plan pending"}
                          </p>
                          <p className="mt-0.5 font-mono text-[12.5px] font-extrabold tabular-nums text-[#0F172A]">
                            ₹{Number(l.expectedValue || 0).toLocaleString("en-IN")}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-col items-start gap-1.5">
                            <span className="rounded-md bg-[#F4FAFB] px-2 py-0.5 text-[10.5px] font-bold text-[#0F172A]">
                              {l.status.replace(/_/g, " ")}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                l.leadTemperature === "HOT"
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : l.leadTemperature === "WARM"
                                    ? "bg-[#FFF1F2] text-[#E11D48]"
                                    : "bg-[#E6F7FA] text-[#084853]"
                              }`}
                            >
                              {l.leadTemperature}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-semibold text-[#475569]">
                            {l.assignedToAdmin?.fullName || "Unassigned Pool"}
                          </p>
                          <span className="mt-1 inline-block rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                            Level {l.assignedLevel}
                          </span>
                          {permissions?.canReassignLeads && peers.length > 0 && (
                            <select
                              disabled={saving}
                              value={l.assignedToAdminId || ""}
                              onChange={(e) => {
                                const nextId = e.target.value;
                                if (!nextId) return;
                                void runStaffAction(
                                  {
                                    action: "reassign_lead",
                                    leadId: l.id,
                                    assignedToAdminId: nextId,
                                  },
                                  `Assigned ${l.fullName} to telecaller.`
                                );
                              }}
                              title="Dedicated Coordinator: Assign to Telecaller"
                              className="mt-1.5 h-7 w-[140px] rounded-lg border border-[#E2ECEF] bg-white px-2 text-[11px] font-semibold text-[#475569]"
                            >
                              <option value="">Assign Telecaller…</option>
                              {peers.map((p) => (
                                <option key={p.id} value={p.id}>
                                  L{p.staffLevel} · {p.fullName}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-[11px] font-medium whitespace-nowrap text-[#475569]">
                          {l.nextFollowUpAt
                            ? new Date(l.nextFollowUpAt).toLocaleDateString("en-IN")
                            : "Not scheduled"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            {/* Row 1: Quick Reach & Follow-up Log */}
                            <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                              <a
                                href={`tel:+91${l.mobile}`}
                                title="Call Client"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2ECEF] bg-white text-[#475569] transition hover:bg-[#F4FAFB]"
                              >
                                <PhoneCall className="h-3.5 w-3.5" />
                              </a>
                              <a
                                href={`https://wa.me/91${l.mobile}`}
                                target="_blank"
                                rel="noreferrer"
                                title="WhatsApp Client"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B] transition hover:bg-[#E6F7FA]"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => setHistoryLead(l)}
                                title="Single click to view full follow-up timeline & details"
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2 text-[11px] font-bold text-[#084853] transition hover:bg-[#E6F7FA]"
                              >
                                <History className="h-3 w-3" />
                                {l._count?.activities ?? l.activities?.length ?? 0} Log
                              </button>
                            </div>

                            {/* Row 2: Pipeline Actions */}
                            <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setModalLead(l);
                                  setModalMode("call");
                                }}
                                className="inline-flex h-7 items-center rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#084853]"
                              >
                                Call Outcome
                              </button>
                              {profile?.canActivateTrial !== false && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalLead(l);
                                    setModalMode("trial");
                                  }}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#084853]"
                                >
                                  <Play className="h-3 w-3" /> 5D Trial
                                </button>
                              )}
                              {!l.assignedToAdminId && permissions?.canViewUnassignedPool ? (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() =>
                                    void runStaffAction(
                                      { action: "claim_unassigned", leadId: l.id },
                                      `Claimed ${l.fullName} into your queue.`
                                    )
                                  }
                                  className="inline-flex h-7 items-center rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#084853]"
                                >
                                  Claim Lead
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openLeadDrawer(l)}
                                  className="inline-flex h-7 items-center rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:opacity-95"
                                >
                                  Work Lead
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Max 20 Rows Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs">
              <span className="font-medium text-[#475569]">
                Showing{" "}
                <strong className="text-[#0F172A]">
                  {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1}–
                  {Math.min(pagination.page * pagination.pageSize, pagination.total)}
                </strong>{" "}
                of <strong className="text-[#0F172A]">{pagination.total}</strong> leads (max 20/page)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB] disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="font-mono text-xs font-bold text-[#475569]">
                  Page {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNED CLIENTS & EXPIRY FOLLOW-UPS */}
      {activeTab === "clients" && permissions?.canViewAssignedClients && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                <tr>
                  <th className="px-4 py-3">Client &amp; Reg ID</th>
                  <th className="px-4 py-3">Masked PAN &amp; KYC</th>
                  <th className="px-4 py-3">Plan &amp; Expiry</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3 text-right">Renewal Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {assignedClients.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#64748B]">
                      No clients are linked to leads in your level assignment.
                    </td>
                  </tr>
                ) : (
                  assignedClients.map((c) => {
                    const days = c.subscription?.daysRemaining ?? null;
                    return (
                      <tr key={c.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] text-xs font-extrabold text-[#0B5D6B]">
                              {c.profileImageUrl ? (
                                <Image
                                  src={c.profileImageUrl}
                                  alt={c.fullName}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                />
                              ) : (
                                c.fullName.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-bold text-[#0F172A]">{c.fullName}</p>
                                {c.clientCategory && (
                                  <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                                    {c.clientCategory}
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-[11px] text-[#64748B]">
                                {c.registrationId} · {c.mobile}
                              </p>
                              {c.email && (
                                <p className="truncate text-[10px] text-[#64748B]">{c.email}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded bg-[#F4FAFB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569]">
                            {c.panMasked || "PENDING"}
                          </span>
                          <p className="mt-1 text-[10px] font-semibold text-[#0B5D6B]">
                            {c.kycCompleted ? "KYC Verified" : "KYC Pending"} ·{" "}
                            {c.agreementSigned ? "Signed" : "Unsigned"}
                          </p>
                          {c.activeOnboardingLink?.url && (
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard.writeText(c.activeOnboardingLink!.url);
                                setMsg(`Copied active KYC / Onboarding link for ${c.fullName}.`);
                              }}
                              className="mt-1 inline-flex items-center gap-1 rounded bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA]"
                            >
                              <Link2 className="h-2.5 w-2.5" />
                              Copy KYC Link
                              <Copy className="h-2.5 w-2.5" />
                            </button>
                          )}
                          {c.latestPayment && (
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  c.latestPayment.postSuccessFailed ||
                                  c.latestPayment.paymentStatus === "FAILED"
                                    ? "bg-[#FFF1F2] text-[#E11D48]"
                                    : c.latestPayment.paymentStatus === "PAID"
                                      ? "bg-[#E6F7FA] text-[#084853]"
                                      : "bg-[#E6F7FA] text-[#084853]"
                                }`}
                              >
                                {c.latestPayment.postSuccessFailed
                                  ? "POST-SUCCESS FAIL"
                                  : `PAY: ${c.latestPayment.paymentStatus}`}
                              </span>
                              {c.latestPayment.paymentLinkUrl &&
                                c.latestPayment.paymentStatus !== "PAID" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void navigator.clipboard.writeText(
                                        c.latestPayment!.paymentLinkUrl!
                                      );
                                      setMsg(
                                        `Copied active ${c.latestPayment!.gatewayProvider || "Payment"} link for ${c.fullName}.`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 rounded bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA]"
                                  >
                                    Copy Pay Link
                                  </button>
                                )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0F172A]">
                            {c.subscription?.packageName || "—"}
                          </p>
                          {days !== null && (
                            <span
                              className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold ${days < 0
                                ? "bg-[#E6F7FA] text-[#084853]"
                                : days <= 5
                                  ? "bg-[#E6F7FA] text-[#084853]"
                                  : "bg-[#E6F7FA] text-[#0B5D6B]"
                                }`}
                            >
                              {days < 0
                                ? `Expired ${Math.abs(days)}d ago`
                                : days === 0
                                  ? "Expires Today"
                                  : `Expires in ${days}d`}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-[#475569]">{c.assignedToName}</td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <label
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB] ${
                                uploadingClientId === c.id ? "pointer-events-none opacity-50" : ""
                              }`}
                            >
                              <Camera className="h-3 w-3 text-[#0B5D6B]" />
                              {uploadingClientId === c.id ? "Uploading..." : "Photo"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = "";
                                  void handleStaffClientPhotoUpload(c.id, c.fullName, f);
                                }}
                              />
                            </label>
                            {permissions.canManageRenewals && c.subscription ? (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  void runStaffAction(
                                    {
                                      action: "send_renewal_reminder",
                                      subscriptionId: c.subscription!.id,
                                    },
                                    `Sent expiry reminder to ${c.fullName}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                              >
                                <BellRing className="h-3 w-3" /> Send Reminder
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#64748B]">View Only</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "leaves" && (
        <LeavesChuttiPanel
          leaves={leaves}
          canApprove={Boolean(profile?.canApproveLeave)}
          staffOptions={[
            {
              id: profile?.id || "",
              fullName: profile?.fullName || "Me",
              hierarchyRole: profile?.hierarchyRole,
            },
            ...peers,
          ].filter((s) => Boolean(s.id))}
          onRefresh={() => void loadWorkspace()}
        />
      )}

      {activeTab === "hr" && profile && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-xs">
              <p className="flex items-center gap-1 text-[11px] font-bold uppercase text-[#64748B]">
                <IndianRupee className="h-3.5 w-3.5 text-[#0B5D6B]" /> Base Monthly Salary
              </p>
              <p className="mt-1 text-2xl font-black text-[#0F172A]">
                ₹{Number(profile.monthlySalary || 0).toLocaleString("en-IN")}
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                {profile.employmentType || "FULL_TIME"} · {profile.designation || "Executive"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-xs">
              <p className="flex items-center gap-1 text-[11px] font-bold uppercase text-[#64748B]">
                <Award className="h-3.5 w-3.5 text-[#0B5D6B]" /> Commission Rate
              </p>
              <p className="mt-1 text-2xl font-black text-[#0B5D6B]">
                {profile.commissionPercent || 0}%
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Monthly Target: ₹{Number(profile.commissionTarget || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase text-[#64748B]">
                Joining Date &amp; Emp Code
              </p>
              <p className="mt-1 text-lg font-black text-[#0F172A]">
                {profile.joiningDate ? String(profile.joiningDate).slice(0, 10) : "—"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                ID: {profile.employeeCode || "Admin Managed"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase text-[#64748B]">
                Commission Qualification Rule
              </p>
              <p className="mt-1 text-xs font-semibold text-[#475569] leading-relaxed">
                {profile.commissionConditions || "Set cleanly in Company HR by Admin."}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="border-b border-[#E2ECEF] px-5 py-3.5">
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Monthly Payroll &amp; Commission Slips (Synced with Admin HR)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Base Salary</th>
                    <th className="px-4 py-3">Sales / Target</th>
                    <th className="px-4 py-3">Commission &amp; Bonus</th>
                    <th className="px-4 py-3">Deductions</th>
                    <th className="px-4 py-3">Net Payable</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {payrollEntries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                        No monthly payroll slips generated by Admin HR yet.
                      </td>
                    </tr>
                  ) : (
                    payrollEntries.map((pay) => (
                      <tr key={pay.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3 font-mono font-bold text-[#0F172A]">
                          {pay.monthKey}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          ₹{pay.baseSalary.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          ₹{pay.salesAchieved.toLocaleString("en-IN")} ({pay.commissionRate}%)
                        </td>
                        <td className="px-4 py-3 font-bold text-[#0B5D6B] tabular-nums">
                          ₹{(pay.commissionAmount + pay.bonusAmount).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-[#0B5D6B] tabular-nums">
                          -₹{pay.deductions.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 font-black text-[#0F172A] tabular-nums">
                          ₹{pay.netPayable.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              pay.status === "PAID"
                                ? "bg-[#E6F7FA] text-[#0B5D6B]"
                                : pay.status === "APPROVED"
                                  ? "bg-[#E6F7FA] text-[#0B5D6B]"
                                  : "bg-[#E6F7FA] text-[#084853]"
                            }`}
                          >
                            {pay.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* LEAD WORK MODAL */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  {selectedLead.fullName} · {selectedLead.leadCode}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {selectedLead.mobile} · {selectedLead.segmentInterest || "General"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 1-Click Branded Communication & Google Tools */}
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`https://wa.me/91${selectedLead.mobile}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="whatsapp" size={15} /> WhatsApp
              </a>
              {googleWorkspace?.gmailAddress && selectedLead.email && (
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                    selectedLead.email
                  )}&su=${encodeURIComponent(`Your Company Advisory — ${selectedLead.fullName}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
                >
                  <ServiceLogo service="google_gmail" size={15} /> Gmail
                </a>
              )}
              {googleWorkspace?.meetUrl && (
                <a
                  href={googleWorkspace.meetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
                >
                  <ServiceLogo service="google_meet" size={15} /> Start Meet
                </a>
              )}
              {googleWorkspace?.notesUrl && (
                <a
                  href={googleWorkspace.notesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
                >
                  <ServiceLogo service="google_notes" size={15} /> Keep Note
                </a>
              )}
              {googleWorkspace?.driveUrl && (
                <a
                  href={googleWorkspace.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
                >
                  <ServiceLogo service="google_drive" size={15} /> Drive Dossier
                </a>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] font-bold text-[#475569] uppercase">Status</label>
                <select
                  value={leadForm.status}
                  onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
                >
                  {LEAD_STATUSES.filter(
                    (s) => !(profile?.staffLevel === 1 && s === "CONVERTED")
                  ).map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#475569] uppercase">
                  Temperature
                </label>
                <select
                  value={leadForm.leadTemperature}
                  onChange={(e) => setLeadForm({ ...leadForm, leadTemperature: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-semibold"
                >
                  <option value="HOT">HOT</option>
                  <option value="WARM">WARM</option>
                  <option value="COLD">COLD</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#475569] uppercase">
                  Next Follow-up
                </label>
                <input
                  type="date"
                  value={leadForm.nextFollowUpAt}
                  onChange={(e) => setLeadForm({ ...leadForm, nextFollowUpAt: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="text-[11px] font-bold text-[#475569] uppercase">Notes</label>
              <textarea
                rows={2}
                value={leadForm.notes}
                onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
              />
            </div>

            <div className="mt-3 flex flex-wrap justify-between gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void runStaffAction(
                    {
                      action: "update_lead",
                      leadId: selectedLead.id,
                      ...leadForm,
                      nextFollowUpAt: leadForm.nextFollowUpAt || null,
                    },
                    `Updated ${selectedLead.fullName}.`
                  )
                }
                className="rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
              >
                Save Lead Update
              </button>

              {permissions?.canEscalateLevel && (profile?.staffLevel || 1) < 4 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void runStaffAction(
                      { action: "escalate_level", leadId: selectedLead.id },
                      `Escalated ${selectedLead.fullName} to Level ${(profile?.staffLevel || 1) + 1}.`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#084853] hover:bg-[#E6F7FA]"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" /> Escalate to Level{" "}
                  {(profile?.staffLevel || 1) + 1}
                </button>
              )}
            </div>

            {permissions?.canReassignLeads && peers.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                <select
                  value={reassignId}
                  onChange={(e) => setReassignId(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Select staff peer (≤ L{profile?.staffLevel})</option>
                  {peers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} (L{p.staffLevel})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={saving || !reassignId}
                  onClick={() =>
                    void runStaffAction(
                      {
                        action: "reassign_lead",
                        leadId: selectedLead.id,
                        reassignToAdminId: reassignId,
                      },
                      `Reassigned ${selectedLead.fullName}.`
                    )
                  }
                  className="rounded-lg bg-[#0B5D6B] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                >
                  Reassign
                </button>
              </div>
            )}

            <div className="mt-4 border-t border-[#E2ECEF] pt-4">
              <p className="text-xs font-extrabold text-[#0F172A]">
                Log Professional Call / Follow-up
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <select
                  value={activityType}
                  onChange={(e) =>
                    setActivityType(e.target.value as "CALL" | "WHATSAPP" | "NOTE" | "FOLLOW_UP")
                  }
                  className="rounded-xl border border-[#E2ECEF] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="CALL">Call</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="FOLLOW_UP">Follow-up</option>
                  <option value="NOTE">Note</option>
                </select>
                <select
                  value={activityOutcome}
                  onChange={(e) => setActivityOutcome(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="CONNECTED">Outcome: Connected</option>
                  <option value="CALL_BACK">Outcome: Call Back</option>
                  <option value="DEMO_SCHEDULED">Outcome: Google Meet Demo</option>
                  <option value="PROPOSAL_SHARED">Outcome: Proposal Sent</option>
                  <option value="PAYMENT_LINK_SENT">Outcome: Payment Link Sent</option>
                  <option value="NO_ANSWER">Outcome: No Answer</option>
                  <option value="NOT_INTERESTED">Outcome: Not Interested</option>
                </select>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  value={activitySummary}
                  onChange={(e) => setActivitySummary(e.target.value)}
                  placeholder="Headline summary (e.g. Client asked for 7-day Nifty Options alerts)"
                  className="min-w-[200px] flex-1 rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={saving || activitySummary.trim().length < 2}
                  onClick={async () => {
                    await runStaffAction(
                      {
                        action: "log_activity",
                        leadId: selectedLead.id,
                        activityType,
                        callOutcome: activityOutcome,
                        activitySummary,
                        activityDetails: activityDetails.trim() || undefined,
                        nextFollowUpAt: leadForm.nextFollowUpAt || undefined,
                      },
                      "Follow-up log recorded."
                    );
                    setActivityDetails("");
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {activityType === "CALL" ? (
                    <PhoneCall className="h-3.5 w-3.5" />
                  ) : (
                    <MessageSquare className="h-3.5 w-3.5" />
                  )}{" "}
                  Log
                </button>
              </div>
              <textarea
                rows={2}
                value={activityDetails}
                onChange={(e) => setActivityDetails(e.target.value)}
                placeholder="Detailed notes, client objection, or promised callback time..."
                className="mt-2 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs"
              />

              {selectedLead.activities && selectedLead.activities.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {selectedLead.activities.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-lg bg-[#F4FAFB] px-3 py-2 text-[11px] text-[#475569]"
                    >
                      <span className="font-bold text-[#0F172A]">{a.activityType}:</span>{" "}
                      {a.summary}
                      <span className="ml-2 text-[10px] text-[#64748B]">
                        {new Date(a.createdAt).toLocaleString("en-IN")}
                      </span>
                      {a.details && (
                        <p className="mt-0.5 text-[10px] text-[#64748B]">{a.details}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <LeadFollowUpHistoryDrawer
        leadId={historyLead?.id || null}
        initialLead={historyLead}
        viewerRole="staff"
        onClose={() => setHistoryLead(null)}
        onActivityLogged={loadWorkspace}
      />

      {modalLead && modalMode === "call" && (
        <CallStatusModal
          lead={modalLead}
          endpoint="/api/staff/workspace"
          onClose={() => {
            setModalLead(null);
            setModalMode(null);
          }}
          onSaved={(message) => {
            setMsg(message);
            setModalLead(null);
            setModalMode(null);
            void loadWorkspace();
          }}
        />
      )}

      {modalLead && modalMode === "trial" && (
        <TrialActivationModal
          lead={modalLead}
          onClose={() => {
            setModalLead(null);
            setModalMode(null);
          }}
          onDone={(message) => {
            setMsg(message);
            setModalLead(null);
            setModalMode(null);
            void loadWorkspace();
          }}
        />
      )}
    </StaffShell>
  );
}
