"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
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
  CrmBulkImportModal,
  LeavesChuttiPanel,
  ManualPaidConversionModal,
  StaffAlertsBanner,
  TrialActivationModal,
  UtmValuesBadges,
  type CrmTabCounts,
  type CrmTrialView,
  type StaffAlertItem,
  type StaffLeaveRow,
} from "@/components/CrmWorkflowModals";
import {
  UserPlus,
  Users,
  PhoneCall,
  CalendarClock,
  CalendarOff,
  CreditCard,
  ArrowUpRight,
  Plus,
  Play,
  ShieldCheck,
  Search,
  Layers,
  X,
  Flame,
  TrendingUp,
  Clock,
  BarChart3,
  MessageCircle,
  Zap,
  FilterX,
  FileSpreadsheet,
  Download,
  History,
  Upload,
} from "lucide-react";

interface StaffMember {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: string;
  staffLevel: number;
  hierarchyRole?: string | null;
  teamLeaderId?: string | null;
  onLeaveToday?: boolean;
  department: string;
  nismCertNumber?: string | null;
  nismValidTill?: string;
  nismStatus: string;
  profileImageUrl?: string | null;
  isActive: boolean;
  totalAssigned?: number;
  openLeads?: number;
  converted?: number;
}

interface LeadActivity {
  id: string;
  activityType: string;
  summary: string;
  details?: string | null;
  createdAt: string;
  actorAdmin?: { fullName: string; staffLevel: number } | null;
}

interface CrmLeadItem {
  id: string;
  leadCode: string;
  fullName: string;
  mobile: string;
  email: string;
  source: string;
  status: string;
  callStatus?: string;
  capitalAmount?: string | null;
  priority: string;
  leadTemperature: string;
  leadScore: number;
  segmentInterest?: string | null;
  value1?: string | null;
  value2?: string | null;
  value3?: string | null;
  value4?: string | null;
  value5?: string | null;
  sourcePage?: string | null;
  trials?: CrmTrialView[];
  interestedPackageName?: string | null;
  preferredDuration?: string | null;
  expectedValue: number;
  expectedCloseDate?: string | null;
  lostReason?: string | null;
  assignedLevel: number;
  assignedToAdminId?: string | null;
  nextFollowUpAt?: string | null;
  clientId?: string | null;
  client?: {
    id: string;
    registrationId: string;
    status: string;
    panVerified: boolean;
    kycCompleted: boolean;
    agreementSigned: boolean;
  } | null;
  notes?: string | null;
  createdAt: string;
  assignedToAdmin?: {
    id: string;
    fullName: string;
    email: string;
    staffLevel: number;
    department: string;
  } | null;
  activities: LeadActivity[];
  _count?: { activities: number };
  adPlatform?: string | null;
  utmCampaign?: string | null;
  affiliateCode?: string | null;
  adCampaign?: { id: string; campaignCode: string; name: string; platform: string } | null;
  affiliatePartner?: { id: string; affiliateCode: string; fullName: string; status: string } | null;
}

interface CrmAnalytics {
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
  segmentBreakdown: Array<{
    segment: string;
    count: number;
    hotCount: number;
    convertedCount: number;
    expectedValue: number;
    sharePct: number;
    winRatePct: number;
  }>;
  sourceBreakdown: Array<{
    source: string;
    count: number;
    convertedCount: number;
    conversionRatePct: number;
    expectedValue: number;
  }>;
  funnelStages: Array<{ stage: string; count: number }>;
  inflowTrend?: Array<{ date: string; label: string; count: number; value: number }>;
  staffLeaderboard: Array<{
    id: string;
    fullName: string;
    staffLevel: number;
    department: string;
    openCount: number;
    hotCount: number;
    convertedCount: number;
    openValue: number;
    wonValue?: number;
  }>;
}

const LEVEL_LABELS: Record<number, string> = {
  1: "L1 · Telecaller / Exec",
  2: "L2 · Senior Advisor",
  3: "L3 · Team Lead / Mgr",
  4: "L4 · Principal / Admin",
};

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

const SEGMENTS = [
  "Bank Nifty Options",
  "Nifty Options",
  "Equity Cash",
  "Stock Options",
  "Futures & F&O",
  "MCX Commodity",
  "Multi-Segment / HNI",
  "General Inquiry",
];

function formatCloseCountdown(iso?: string | null, status?: string): {
  label: string;
  tone: string;
} {
  if (status === "CONVERTED") return { label: "Closed Won", tone: "text-[#0B5D6B] bg-[#E6F7FA]" };
  if (status === "LOST") return { label: "Closed Lost", tone: "text-[#64748B] bg-[#F4FAFB]" };
  if (!iso) return { label: "Close date unset", tone: "text-[#64748B] bg-[#F4FAFB]" };
  const target = new Date(iso);
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 3600 * 24));
  if (diffDays < 0) {
    return {
      label: `Overdue ${Math.abs(diffDays)}d`,
      tone: "text-[#E11D48] bg-[#FFF1F2] ring-1 ring-[#E11D48]/30",
    };
  }
  if (diffDays === 0) {
    return { label: "Closes Today", tone: "text-[#0B5D6B] bg-[#E6F7FA] ring-1 ring-[#E2ECEF]" };
  }
  if (diffDays <= 3) {
    return { label: `In ${diffDays}d`, tone: "text-[#084853] bg-[#E6F7FA] ring-1 ring-[#E2ECEF]" };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays}d`, tone: "text-[#0B5D6B] bg-[#E6F7FA]" };
  }
  return { label: target.toLocaleDateString("en-IN"), tone: "text-[#475569] bg-[#F4FAFB]" };
}

function CrmQueryAssignedToSync({ onAssigned }: { onAssigned: (staffId: string) => void }) {
  const sp = useSearchParams();
  const assignedTo = sp.get("assignedTo");
  useEffect(() => {
    if (assignedTo) {
      onAssigned(assignedTo);
    }
  }, [assignedTo, onAssigned]);
  return null;
}

export default function AdminCrmPage() {
  const [tab, setTab] = useState<
    "pipeline" | "team" | "logs" | "leaves" | "invoices"
  >("pipeline");
  const [tabFilter, setTabFilter] = useState("ALL");
  const [tabCounts, setTabCounts] = useState<CrmTabCounts | null>(null);
  const [paymentSourceOptions, setPaymentSourceOptions] = useState<{
    company: string[];
    others: string[];
  }>({
    company: ["Axis", "ICICI", "Cashfree", "PineLabs"],
    others: ["Kisan", "Pinki", "Asif", "Sharwan", "Vijay"],
  });
  const [unreadAlerts, setUnreadAlerts] = useState<StaffAlertItem[]>([]);
  const [canMarkPaid, setCanMarkPaid] = useState(true);
  const [leaves, setLeaves] = useState<StaffLeaveRow[]>([]);
  const [invoices, setInvoices] = useState<
    Array<{
      id: string;
      invoiceNumber: string;
      paymentDate: string;
      baseAmount: number;
      gstAmount: number;
      totalAmount: number;
      status: string;
      downloadUrl: string | null;
      client: { id: string; registrationId: string; fullName: string; mobile: string };
      payment?: {
        paymentSourceCategory?: string | null;
        paymentSourceName?: string | null;
      } | null;
    }>
  >([]);
  const [modalLead, setModalLead] = useState<CrmLeadItem | null>(null);
  const [modalMode, setModalMode] = useState<"call" | "trial" | "paid" | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [dupWarningConfirm, setDupWarningConfirm] = useState<{
    warningMessage: string;
    existingLeads: Array<{
      leadCode: string;
      fullName: string;
      status: string;
      ownerName: string;
    }>;
  } | null>(null);
  const [leads, setLeads] = useState<CrmLeadItem[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [teamMembers, setTeamMembers] = useState<StaffMember[]>([]);
  const [recentActivities, setRecentActivities] = useState<
    Array<
      LeadActivity & {
        lead?: {
          id: string;
          leadCode: string;
          fullName: string;
          mobile: string;
          status: string;
          leadTemperature: string;
          assignedLevel: number;
        } | null;
      }
    >
  >([]);
  const [followUpQueue, setFollowUpQueue] = useState<
    Array<{
      id: string;
      leadCode: string;
      fullName: string;
      mobile: string;
      status: string;
      leadTemperature: string;
      segmentInterest: string | null;
      nextFollowUpAt: string;
      assignedLevel: number;
      assignedToAdmin?: { fullName: string; staffLevel: number } | null;
    }>
  >([]);
  const [isManager, setIsManager] = useState(true);
  const [analytics, setAnalytics] = useState<CrmAnalytics | null>(null);
  const [summary, setSummary] = useState({
    total: 0,
    newOrOpen: 0,
    converted: 0,
    winRatePct: 0,
    unassignedCount: 0,
    dueFollowUps: 0,
    pipelineValue: 0,
    weightedExpectedRevenue: 0,
    avgDaysToClose: 0,
    byLevel: [] as Array<{ level: number; count: number }>,
  });

  // Interactive Filters (connected to analytics charts!)
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [staffFilter, setStaffFilter] = useState("ALL");
  const [tempFilter, setTempFilter] = useState("ALL");
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [closeWindowFilter, setCloseWindowFilter] = useState("ALL");
  const [adPlatformFilter, setAdPlatformFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [showCharts, setShowCharts] = useState(true);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Selected lead drawer
  const [selectedLead, setSelectedLead] = useState<CrmLeadItem | null>(null);
  const [historyLead, setHistoryLead] = useState<CrmLeadItem | null>(null);
  const [actType, setActType] = useState<"CALL" | "WHATSAPP" | "NOTE" | "FOLLOW_UP">("CALL");
  const [actOutcome, setActOutcome] = useState("CONNECTED");
  const [actSummary, setActSummary] = useState("");
  const [actDetails, setActDetails] = useState("");
  const [actFollowUp, setActFollowUp] = useState("");
  const [assignmentRule, setAssignmentRule] = useState<
    "ADMIN_QUOTA_RULE" | "ROUND_ROBIN" | "HOT_TO_SENIOR" | "SEGMENT_SPECIALIST" | "UNASSIGNED_TO_L1"
  >("ADMIN_QUOTA_RULE");

  // Holiday badge status for quick Auto-Assign toolbar
  const [holidayStatus, setHolidayStatus] = useState<{
    isHoliday: boolean;
    reason: string | null;
  } | null>(null);

  // Modals
  const [showAddLead, setShowAddLead] = useState(false);
  const [newLead, setNewLead] = useState({
    fullName: "",
    mobile: "",
    email: "",
    source: "MANUAL",
    priority: "HIGH",
    leadTemperature: "HOT",
    segmentInterest: "Nifty Options",
    interestedPackageName: "",
    expectedValue: "",
    expectedCloseDate: "",
    assignedLevel: "1",
    notes: "",
  });

  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    role: "STAFF",
    staffLevel: "1",
    department: "SALES",
    nismCertNumber: "",
    nismValidTill: "",
  });

  const loadCrm = useCallback(async () => {
    const params = new URLSearchParams();
    if (tabFilter !== "ALL") params.set("tab", tabFilter);
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (levelFilter !== "ALL") params.set("level", levelFilter);
    if (staffFilter !== "ALL") params.set("assignedTo", staffFilter);
    if (tempFilter !== "ALL") params.set("temp", tempFilter);
    if (segmentFilter !== "ALL") params.set("segment", segmentFilter);
    if (closeWindowFilter !== "ALL") params.set("closeWindow", closeWindowFilter);
    if (adPlatformFilter !== "ALL") params.set("adPlatform", adPlatformFilter);
    if (search.trim()) params.set("search", search.trim());
    params.set("page", String(page));
    params.set("pageSize", "20");

    const [crmRes, leavesRes] = await Promise.all([
      fetch(`/api/admin/crm?${params.toString()}`, { cache: "no-store" }),
      fetch("/api/admin/leaves", { cache: "no-store" }),
    ]);
    let managerAccess = false;
    if (crmRes.ok) {
      const j = await crmRes.json();
      setLeads(j.leads || []);
      if (j.pagination) setPagination(j.pagination);
      if (j.tabCounts) setTabCounts(j.tabCounts);
      if (j.paymentSourceOptions) setPaymentSourceOptions(j.paymentSourceOptions);
      setUnreadAlerts(j.unreadAlerts || []);
      setCanMarkPaid(j.canMarkPaid !== false);
      if (j.holidayStatus) {
        setHolidayStatus(j.holidayStatus);
      }
      setStaffList(j.staffList || []);
      setRecentActivities(j.recentActivities || []);
      setFollowUpQueue(j.followUpQueue || []);
      if (j.summary) setSummary(j.summary);
      if (j.analytics) setAnalytics(j.analytics);
      managerAccess = Boolean(j.isManager);
      setIsManager(managerAccess);
      setSelectedLead((prev) => {
        if (!prev) return null;
        return (j.leads || []).find((x: CrmLeadItem) => x.id === prev.id) || prev;
      });
    }
    if (leavesRes.ok) {
      const l = await leavesRes.json();
      setLeaves(l.leaves || []);
    }
    if (managerAccess) {
      const [teamRes, invoicesRes] = await Promise.all([
        fetch("/api/admin/team", { cache: "no-store" }),
        fetch("/api/admin/invoices", { cache: "no-store" }),
      ]);
      if (teamRes.ok) {
        const t = await teamRes.json();
        setTeamMembers(t.members || []);
      }
      if (invoicesRes.ok) {
        const inv = await invoicesRes.json();
        setInvoices(inv.invoices || []);
      }
    }
  }, [
    tabFilter,
    statusFilter,
    levelFilter,
    staffFilter,
    tempFilter,
    segmentFilter,
    closeWindowFilter,
    adPlatformFilter,
    page,
    search,
  ]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadCrm();
    }, 0);
    return () => clearTimeout(id);
  }, [loadCrm]);

  const patchLead = async (payload: Record<string, unknown>, successMsg: string) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "CRM update failed.");
      else {
        setMsg(successMsg);
        await loadCrm();
      }
    } finally {
      setBusy(false);
    }
  };

  const resetFilters = () => {
    setTabFilter("ALL");
    setStatusFilter("ALL");
    setLevelFilter("ALL");
    setStaffFilter("ALL");
    setTempFilter("ALL");
    setSegmentFilter("ALL");
    setCloseWindowFilter("ALL");
    setAdPlatformFilter("ALL");
    setPage(1);
    setSearch("");
  };

  const hasActiveFilter =
    tabFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    levelFilter !== "ALL" ||
    staffFilter !== "ALL" ||
    tempFilter !== "ALL" ||
    segmentFilter !== "ALL" ||
    closeWindowFilter !== "ALL" ||
    adPlatformFilter !== "ALL" ||
    Boolean(search.trim());

  const createLeadWithConfirm = async (confirmDuplicate: boolean) => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newLead,
          expectedValue: Number(newLead.expectedValue) || 0,
          assignedLevel: Number(newLead.assignedLevel) || 1,
          confirmDuplicate,
        }),
      });
      const json = await res.json();
      if (res.status === 409 && json.requiresDuplicateConfirm) {
        setDupWarningConfirm(json.duplicateInfo);
      } else if (!res.ok) {
        setErr(json.error || "Unable to create lead.");
      } else {
        setMsg(
          confirmDuplicate
            ? "Lead added with duplicate alert sent to previous owner."
            : "Lead added, scored, and assigned cleanly."
        );
        setDupWarningConfirm(null);
        setShowAddLead(false);
        setNewLead({
          fullName: "",
          mobile: "",
          email: "",
          source: "MANUAL",
          priority: "HIGH",
          leadTemperature: "HOT",
          segmentInterest: "Nifty Options",
          interestedPackageName: "",
          expectedValue: "",
          expectedCloseDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 10),
          assignedLevel: "1",
          notes: "",
        });
        await loadCrm();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    await createLeadWithConfirm(false);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newStaff,
          staffLevel: Number(newStaff.staffLevel) || 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Failed to add staff user.");
      else {
        setMsg("Staff member created & assigned to CRM level.");
        setShowAddStaff(false);
        setNewStaff({
          fullName: "",
          email: "",
          phone: "",
          password: "",
          role: "STAFF",
          staffLevel: "1",
          department: "SALES",
          nismCertNumber: "",
          nismValidTill: "",
        });
        await loadCrm();
      }
    } finally {
      setBusy(false);
    }
  };

  const SEGMENT_PALETTE = [
    "#0B5D6B",
    "#0B5D6B",
    "#E11D48",
    "#084853",
    "#059669",
    "#45C4D6",
    "#475569",
  ];

  return (
    <AdminShell>
      <Suspense fallback={null}>
        <CrmQueryAssignedToSync onAssigned={setStaffFilter} />
      </Suspense>
      {/* Header Bar */}
      <AdminPageHeader
        title="Advanced Lead CRM &amp; Intelligence Dashboard"
        badge={`${summary.total} Total Leads`}
        badgePulse
        description="Hot/Warm/Cold pipeline analytics, Close Timeline forecast, Quota Rules (% & No.), Date-wise Tracker & Level 1–4 Staff Routing."
      />
      <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("pipeline")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${tab === "pipeline"
              ? "bg-[#0B5D6B] text-white shadow-sm"
              : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
          >
            Lead Analytics &amp; Pipeline ({summary.total})
          </button>
          <button
            type="button"
            onClick={() => setTab("team")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${tab === "team"
              ? "bg-[#0B5D6B] text-white shadow-sm"
              : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
          >
            Staff Levels &amp; NISM ({teamMembers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("logs")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${tab === "logs"
              ? "bg-[#0B5D6B] text-white shadow-sm"
              : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
          >
            Follow-ups &amp; Live Logs ({followUpQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("leaves")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${tab === "leaves"
              ? "bg-[#0B5D6B] text-white shadow-sm"
              : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
          >
            <CalendarOff className="h-3.5 w-3.5" /> Staff Leaves ({leaves.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("invoices")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${tab === "invoices"
              ? "bg-[#0B5D6B] text-white shadow-sm"
              : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
              }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> GST Invoices ({invoices.length})
          </button>
          {tab === "pipeline" ? (
            <>
              <a
                href="/api/admin/crm/export?format=xlsx"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Analytics Excel
              </a>
              <a
                href="/api/admin/crm/export?format=pdf"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <Download className="h-3.5 w-3.5" /> Analytics PDF
              </a>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#084853] hover:bg-[#E6F7FA]"
              >
                <Upload className="h-3.5 w-3.5" /> Import Old Leads
              </button>
              <button
                type="button"
                onClick={() => setShowCharts((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <BarChart3 className="h-3.5 w-3.5 text-[#0B5D6B]" />
                {showCharts ? "Hide Charts" : "Show Analytics"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDupWarningConfirm(null);
                  setShowAddLead(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Lead
              </button>
            </>
          ) : (
            isManager && (
              <button
                type="button"
                onClick={() => setShowAddStaff(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853]"
              >
                <UserPlus className="h-3.5 w-3.5" /> Add Staff Level User
              </button>
            )
          )}
      </div>

      {msg && (
        <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-medium text-[#084853]">
          {msg}
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-medium text-[#E11D48]">
          {err}
        </div>
      )}

      {/* TOP KPI INTELLIGENCE STRIP */}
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
            {analytics?.temperature.HOT.count ?? 0}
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
            {analytics?.closingForecast.thisWeek.count ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#0B5D6B]">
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
          <p className="mt-0.5 text-[11px] text-[#64748B]">{summary.newOrOpen} open leads</p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">Avg Close Velocity</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0B5D6B]">
            {summary.avgDaysToClose > 0 ? `${summary.avgDaysToClose}d` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Avg days to convert</p>
        </div>

        <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
          <p className="text-[11px] font-semibold text-[#64748B] uppercase">SLA &amp; Queue</p>
          <p className="mt-1 text-2xl font-extrabold text-[#E11D48]">{summary.dueFollowUps}</p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Follow-ups due · {summary.unassignedCount} unassigned
          </p>
        </div>
      </div>

      <StaffAlertsBanner
        alerts={unreadAlerts}
        onMarkRead={(alertId) =>
          void patchLead(
            { action: "mark_alert_read", alertId },
            "Notification cleared."
          )
        }
      />

      {tab === "pipeline" && (
        <ClientListingTabsBar
          activeTab={tabFilter}
          counts={tabCounts}
          onSelect={(nextKey) => {
            setTabFilter(nextKey);
            setPage(1);
          }}
        />
      )}

      {/* VISUAL ANALYTICS DASHBOARD PANEL (PIE CHARTS, COLUMN GRAPHS & TREND CURVE) */}
      {tab === "pipeline" && showCharts && analytics && (
        <div className="mt-5 space-y-5">
          {/* Row 1: Two Interactive Donut Pie Charts + Closing Timeline Column Graph */}
          <div className="grid gap-5 lg:grid-cols-3">
            <InteractiveDonutChart
              title="Lead Temperature Pie (Hot / Warm / Cold)"
              subtitle="Click any slice to filter open leads by conversion readiness."
              centerValue={
                analytics.temperature.HOT.count +
                analytics.temperature.WARM.count +
                analytics.temperature.COLD.count
              }
              centerLabel="Open Leads"
              activeKey={tempFilter}
              onSelect={(k) => setTempFilter(tempFilter === k ? "ALL" : k)}
              slices={[
                {
                  key: "HOT",
                  label: "HOT Leads",
                  value: analytics.temperature.HOT.count,
                  sublabel: `₹${(analytics.temperature.HOT.value / 1000).toFixed(0)}k`,
                  color: "#E11D48",
                },
                {
                  key: "WARM",
                  label: "WARM Leads",
                  value: analytics.temperature.WARM.count,
                  sublabel: `₹${(analytics.temperature.WARM.value / 1000).toFixed(0)}k`,
                  color: "#E11D48",
                },
                {
                  key: "COLD",
                  label: "COLD Leads",
                  value: analytics.temperature.COLD.count,
                  sublabel: `₹${(analytics.temperature.COLD.value / 1000).toFixed(0)}k`,
                  color: "#0B5D6B",
                },
              ]}
            />

            <InteractiveDonutChart
              title="Segment Demand Pie (Kis Segment me Zyada)"
              subtitle="Click a market segment to filter leads in that segment."
              centerValue={summary.total}
              centerLabel="All Leads"
              activeKey={segmentFilter}
              onSelect={(k) => setSegmentFilter(segmentFilter === k ? "ALL" : k)}
              slices={analytics.segmentBreakdown.slice(0, 6).map((seg, idx) => ({
                key: seg.segment,
                label: seg.segment,
                value: seg.count,
                sublabel: `₹${(seg.expectedValue / 1000).toFixed(0)}k`,
                color: SEGMENT_PALETTE[idx % SEGMENT_PALETTE.length],
              }))}
            />

            <ClosingColumnGraph
              title="Closing Horizon Forecast"
              subtitle="Click any timeline column to inspect deals closing in that window."
              activeFilter={closeWindowFilter}
              onSelect={(fk) =>
                setCloseWindowFilter(closeWindowFilter === fk ? "ALL" : fk)
              }
              bars={[
                {
                  key: "today",
                  label: "Today / Overdue",
                  count: analytics.closingForecast.todayOrOverdue.count,
                  amount: analytics.closingForecast.todayOrOverdue.value,
                  color: "#E11D48",
                  filterKey: "TODAY",
                },
                {
                  key: "next3",
                  label: "Next 3 Days",
                  count: analytics.closingForecast.next3Days.count,
                  amount: analytics.closingForecast.next3Days.value,
                  color: "#E11D48",
                },
                {
                  key: "week",
                  label: "This Week",
                  count: analytics.closingForecast.thisWeek.count,
                  amount: analytics.closingForecast.thisWeek.value,
                  color: "#0B5D6B",
                  filterKey: "THIS_WEEK",
                },
                {
                  key: "month",
                  label: "This Month",
                  count: analytics.closingForecast.thisMonth.count,
                  amount: analytics.closingForecast.thisMonth.value,
                  color: "#0B5D6B",
                  filterKey: "THIS_MONTH",
                },
                {
                  key: "later",
                  label: "Later",
                  count: analytics.closingForecast.laterOrUnset.count,
                  amount: analytics.closingForecast.laterOrUnset.value,
                  color: "#64748b",
                },
              ]}
            />
          </div>

          {/* Row 2: 7-Day Inflow Trend + Funnel Progression + Source & Staff Output */}
          <div className="grid gap-5 lg:grid-cols-3">
            <LeadTrendAreaGraph
              title="7-Day Lead Inflow Trend Graph"
              subtitle="Daily lead inflow momentum across all channels."
              points={analytics.inflowTrend || []}
            />

            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Pipeline Funnel &amp; Source ROI
              </h3>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Stage-by-stage conversion &amp; best performing lead sources.
              </p>
              <div className="mt-3 space-y-2 text-xs">
                {analytics.funnelStages.map((f) => {
                  const pct =
                    summary.total > 0 ? Math.round((f.count / summary.total) * 100) : 0;
                  return (
                    <div key={f.stage}>
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-[#475569]">{f.stage}</span>
                        <span className="font-bold text-[#0F172A]">
                          {f.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                        <div
                          className="h-full rounded-full bg-[#0B5D6B]"
                          style={{ width: `${f.count > 0 ? Math.max(6, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {analytics.sourceBreakdown.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[#E2ECEF] pt-2.5 text-[11px]">
                  {analytics.sourceBreakdown.slice(0, 4).map((src) => (
                    <div
                      key={src.source}
                      className="rounded-lg bg-[#F4FAFB] px-2 py-1"
                    >
                      <span className="block truncate font-bold text-[#0F172A]">{src.source}</span>
                      <span className="text-[#475569]">
                        {src.count} · {src.conversionRatePct}% won
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Staff Level Workload &amp; Closures (L1–L4)
              </h3>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                Active leads, Hot deals &amp; closed revenue per staff member.
              </p>
              <div className="mt-3 space-y-2.5 text-xs">
                {analytics.staffLeaderboard.length === 0 ? (
                  <p className="py-6 text-center text-[#64748B]">No active staff yet.</p>
                ) : (
                  analytics.staffLeaderboard.slice(0, 5).map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2"
                    >
                      <div>
                        <p className="font-bold text-[#0F172A]">
                          L{st.staffLevel} · {st.fullName}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {st.openCount} open (🔥 {st.hotCount} hot) · {st.convertedCount} won
                        </p>
                      </div>
                      <span className="font-extrabold text-[#0B5D6B]">
                        ₹{(st.openValue + (st.wonValue || 0)).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "pipeline" ? (
        <>
          {/* Filter + Manager Quick Automation Bar */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#E2ECEF] bg-white p-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, mobile, lead code, segment..."
                className="w-full rounded-xl border border-[#E2ECEF] py-2 pr-3 pl-9 text-xs text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
              />
            </div>

            <select
              value={tempFilter}
              onChange={(e) => setTempFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Temps</option>
              <option value="HOT">🔥 HOT Only</option>
              <option value="WARM">☀️ WARM Only</option>
              <option value="COLD">❄️ COLD Only</option>
            </select>

            <select
              value={segmentFilter}
              onChange={(e) => {
                setSegmentFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Segments</option>
              {SEGMENTS.map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>

            <select
              value={adPlatformFilter}
              onChange={(e) => {
                setAdPlatformFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Origins (Ads + Affiliate + Organic)</option>
              <option value="AFFILIATE">Affiliate Referral Only</option>
              <option value="GOOGLE_ADS">Google Ads Only</option>
              <option value="META_ADS">Meta Ads (FB/IG)</option>
              <option value="ORGANIC_DIRECT">Organic / Direct (No Ad)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Statuses</option>
              {LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Levels</option>
              <option value="1">Level 1</option>
              <option value="2">Level 2</option>
              <option value="3">Level 3</option>
              <option value="4">Level 4</option>
            </select>

            {isManager && (
              <>
                <select
                  value={staffFilter}
                  onChange={(e) => setStaffFilter(e.target.value)}
                  className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569]"
                >
                  <option value="ALL">All Assignees</option>
                  <option value="UNASSIGNED">Unassigned Only</option>
                  {staffList.map((st) => (
                    <option key={st.id} value={st.id}>
                      L{st.staffLevel} · {st.fullName}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-2 py-1">
                  <select
                    value={assignmentRule}
                    onChange={(e) =>
                      setAssignmentRule(
                        e.target.value as
                        | "ADMIN_QUOTA_RULE"
                        | "ROUND_ROBIN"
                        | "HOT_TO_SENIOR"
                        | "SEGMENT_SPECIALIST"
                        | "UNASSIGNED_TO_L1"
                      )
                    }
                    className="bg-transparent text-[11px] font-bold text-[#0B5D6B] focus:outline-none"
                  >
                    <option value="ADMIN_QUOTA_RULE">Rule: Admin Staff Quotas (Leave/Holiday Aware)</option>
                    <option value="ROUND_ROBIN">Rule: Balanced Round-Robin</option>
                    <option value="HOT_TO_SENIOR">Rule: Hot / High Value → L2 Senior</option>
                    <option value="SEGMENT_SPECIALIST">Rule: F&amp;O / MCX → Advisory Specialist</option>
                    <option value="UNASSIGNED_TO_L1">Rule: New Queue → L1 Callers</option>
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (assignmentRule === "ADMIN_QUOTA_RULE") {
                        setBusy(true);
                        setErr(null);
                        setMsg(null);
                        try {
                          const res = await fetch("/api/admin/crm", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "assign_by_admin_quota_rule" }),
                          });
                          const j = await res.json();
                          if (!res.ok) {
                            setErr(j.error || "Quota distribution paused or failed.");
                          } else {
                            const br = Array.isArray(j.breakdown)
                              ? j.breakdown
                                  .map((b: { fullName: string; count: number }) => `${b.fullName} (${b.count})`)
                                  .join(", ")
                              : "";
                            const sk =
                              Array.isArray(j.skippedOnLeave) && j.skippedOnLeave.length > 0
                                ? ` · Skipped (Leave): ${j.skippedOnLeave.join(", ")}`
                                : "";
                            setMsg(
                              `Auto-assigned ${j.routed ?? 0} fresh lead(s)${br ? `: ${br}` : ""}${sk}`
                            );
                            await loadCrm();
                          }
                        } finally {
                          setBusy(false);
                        }
                      } else {
                        await patchLead(
                          { action: "assign_by_rule", assignmentRule },
                          `Applied ${assignmentRule.replace(/_/g, " ")} rule to unassigned leads!`,
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                  >
                    <Zap className="h-3 w-3" /> Auto-Assign
                  </button>
                  <Link
                    href="/admin/lead-distribution"
                    className="rounded-lg border border-[#45C4D6] bg-white px-2 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                  >
                    Distribution Rules →
                  </Link>
                </div>
                {holidayStatus?.isHoliday && (
                  <span className="rounded-lg bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-extrabold text-[#084853]">
                    {holidayStatus.reason}
                  </span>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    patchLead(
                      { action: "escalate_hot_to_l2" },
                      "Hot Level-1 leads escalated to Level-2 Senior Advisors!",
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3 py-2 text-xs font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
                >
                  <Flame className="h-3.5 w-3.5" /> Escalate Hot L1→L2
                </button>
              </>
            )}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <FilterX className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>

          {/* Leads Table (Desktop) + Mobile Responsive Cards */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="divide-y divide-[#E2ECEF] md:hidden">
              {leads.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-[#64748B]">
                  No CRM leads match the current filters.
                </p>
              ) : (
                leads.map((lead) => (
                  <div key={`m-${lead.id}`} className="space-y-2.5 p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                          {lead.leadCode} · Score {lead.leadScore}
                        </p>
                        <p className="text-sm font-extrabold text-[#0F172A]">{lead.fullName}</p>
                        <p className="text-[#475569]">
                          {lead.mobile} · {lead.segmentInterest || "General"}
                        </p>
                      </div>
                      <CallStatusPill status={lead.callStatus} />
                    </div>
                    <UtmValuesBadges lead={lead} />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <a
                        href={`tel:+91${lead.mobile}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1.5 font-bold text-[#475569]"
                      >
                        <PhoneCall className="h-3 w-3" /> Call
                      </a>
                      <a
                        href={`https://wa.me/91${lead.mobile}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#0B5D6B]"
                      >
                        <MessageCircle className="h-3 w-3" /> WA
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setModalLead(lead);
                          setModalMode("call");
                        }}
                        className="rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                      >
                        Call Outcome
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setModalLead(lead);
                          setModalMode("trial");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                      >
                        <Play className="h-3 w-3" /> 5D Trial
                      </button>
                      {canMarkPaid && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalLead(lead);
                            setModalMode("paid");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                        >
                          <CreditCard className="h-3 w-3" /> Paid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setHistoryLead(lead)}
                        className="rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#084853]"
                      >
                        History ({lead._count?.activities ?? lead.activities.length})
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
                    <th className="min-w-[270px] px-4 py-3">Lead &amp; Source</th>
                    <th className="min-w-[165px] px-4 py-3">Segment &amp; Plan</th>
                    <th className="w-[120px] px-3 py-3">Timeline</th>
                    <th className="w-[140px] px-3 py-3">Stage &amp; Heat</th>
                    <th className="w-[170px] px-3 py-3">Advisor</th>
                    <th className="w-[290px] px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                        No CRM leads match the current filters.
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => {
                      const closeBadge = formatCloseCountdown(lead.expectedCloseDate, lead.status);
                      const clientStageLabel = lead.client
                        ? lead.client.status === "ACTIVE"
                          ? "Active · Verified"
                          : lead.client.status
                              .toLowerCase()
                              .replace(/_/g, " ")
                              .replace(/\b\w/g, (c) => c.toUpperCase())
                        : null;
                      const formattedSource =
                        lead.source === "WEBSITE_REGISTRATION"
                          ? "Web Reg"
                          : lead.source.replace(/_/g, " ");
                      return (
                        <tr key={lead.id} className="align-top transition hover:bg-[#F4FAFB]">
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] font-extrabold text-[#0F172A]">
                                {lead.fullName}
                              </span>
                              <span className="rounded-md bg-[#F4FAFB] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#475569]">
                                Score {lead.leadScore}
                              </span>
                              {clientStageLabel && (
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                    lead.client?.status === "ACTIVE" &&
                                    lead.client.panVerified &&
                                    lead.client.kycCompleted
                                      ? "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#E2ECEF]"
                                      : "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-[#E2ECEF]/70"
                                  }`}
                                >
                                  {clientStageLabel}
                                </span>
                              )}
                            </div>

                            <p className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#64748B]">
                              <span className="font-semibold text-[#0B5D6B]">{lead.leadCode}</span>
                              <span className="text-[#E2ECEF]">·</span>
                              <span>{lead.mobile}</span>
                              <span className="text-[#E2ECEF]">·</span>
                              <span>{lead.client?.registrationId || formattedSource}</span>
                            </p>

                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <CallStatusPill status={lead.callStatus} />
                              {lead.adPlatform === "GOOGLE_ADS" && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-[#E2ECEF]/70 bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                                  <ServiceLogo service="google_ads" size={11} />
                                  {lead.adCampaign?.name || lead.utmCampaign || "Google Ads"}
                                </span>
                              )}
                              {lead.adPlatform === "META_ADS" && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-[#E2ECEF]/70 bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B]">
                                  <ServiceLogo service="meta_ads" size={11} />
                                  {lead.adCampaign?.name || lead.utmCampaign || "Meta Ads"}
                                </span>
                              )}
                              {(lead.adPlatform === "AFFILIATE" || lead.affiliateCode) && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-[#E2ECEF] bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#084853]">
                                  Affiliate: {lead.affiliatePartner?.affiliateCode || lead.affiliateCode}
                                  {lead.affiliatePartner?.fullName
                                    ? ` (${lead.affiliatePartner.fullName})`
                                    : ""}
                                </span>
                              )}
                              {(!lead.adPlatform || lead.adPlatform === "ORGANIC_DIRECT") &&
                                !lead.affiliateCode && (
                                  <span className="rounded-md border border-[#E2ECEF] bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
                                    Organic
                                  </span>
                                )}
                              {lead.capitalAmount && (
                                <span className="rounded-md border border-[#E2ECEF] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                                  Cap: {lead.capitalAmount}
                                </span>
                              )}
                              {lead.trials?.[0] && (
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                    lead.trials[0].status === "RUNNING"
                                      ? "bg-[#E6F7FA] text-[#084853]"
                                      : "bg-[#FFF1F2] text-[#E11D48]"
                                  }`}
                                >
                                  Trial {lead.trials[0].status.toLowerCase()} (
                                  {lead.trials[0].workingDaysSent}/5d)
                                </span>
                              )}
                            </div>
                            <UtmValuesBadges lead={lead} />
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-block rounded-md bg-[#E6F7FA] px-2 py-0.5 text-[10.5px] font-bold text-[#0B5D6B]">
                              {lead.segmentInterest || "General Inquiry"}
                            </span>
                            <p
                              className={`mt-1.5 text-xs ${
                                lead.interestedPackageName
                                  ? "font-semibold text-[#0F172A]"
                                  : "text-[#64748B]"
                              }`}
                            >
                              {lead.interestedPackageName || "Plan pending"}
                            </p>
                            <p className="mt-0.5 font-mono text-[12.5px] font-extrabold tabular-nums text-[#0F172A]">
                              ₹{lead.expectedValue.toLocaleString("en-IN")}
                            </p>
                          </td>

                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${closeBadge.tone}`}
                            >
                              {closeBadge.label}
                            </span>
                            {lead.nextFollowUpAt && (
                              <p className="mt-1.5 flex items-center gap-1 text-[10.5px] font-medium text-[#0B5D6B]">
                                <CalendarClock className="h-3 w-3 shrink-0" />
                                {new Date(lead.nextFollowUpAt).toLocaleDateString("en-IN")}
                              </p>
                            )}
                          </td>

                          <td className="px-3 py-3.5">
                            <div className="flex flex-col gap-1.5">
                              <select
                                disabled={busy}
                                value={lead.status}
                                onChange={(e) =>
                                  patchLead(
                                    { id: lead.id, action: "update", status: e.target.value },
                                    `Status updated to ${e.target.value}`,
                                  )
                                }
                                className="h-7 w-[124px] rounded-lg border border-[#E2ECEF] bg-white px-2 text-[11px] font-bold text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
                              >
                                {LEAD_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <select
                                disabled={busy}
                                value={lead.leadTemperature}
                                onChange={(e) =>
                                  patchLead(
                                    {
                                      id: lead.id,
                                      action: "update",
                                      leadTemperature: e.target.value,
                                    },
                                    `Lead marked ${e.target.value}`,
                                  )
                                }
                                className={`h-7 w-[124px] rounded-lg border px-2 text-[10.5px] font-bold focus:outline-none ${
                                  lead.leadTemperature === "HOT"
                                    ? "border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                                    : lead.leadTemperature === "WARM"
                                      ? "border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                                      : "border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]"
                                }`}
                              >
                                <option value="HOT">🔥 HOT</option>
                                <option value="WARM">☀️ WARM</option>
                                <option value="COLD">❄️ COLD</option>
                              </select>
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                              <Layers className="h-3 w-3" /> Level {lead.assignedLevel}
                            </span>
                            {isManager ? (
                              <div className="mt-1.5">
                                <select
                                  disabled={busy}
                                  value={lead.assignedToAdminId || ""}
                                  onChange={(e) =>
                                    patchLead(
                                      {
                                        id: lead.id,
                                        action: "assign_staff",
                                        assignedToAdminId: e.target.value || null,
                                      },
                                      "Staff assignment updated.",
                                    )
                                  }
                                  className="h-7 w-[156px] rounded-lg border border-[#E2ECEF] bg-white px-2 text-[11px] font-medium text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
                                >
                                  <option value="">Unassigned</option>
                                  {staffList.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      L{s.staffLevel} · {s.fullName}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <p className="mt-1.5 text-xs font-medium text-[#475569]">
                                {lead.assignedToAdmin?.fullName || "Unassigned"}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-right">
                            <div className="flex flex-col items-end gap-1.5">
                              {/* Row 1: Quick Contact, Profile, History & Manage */}
                              <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                                <a
                                  href={`tel:+91${lead.mobile}`}
                                  title="Call Client"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2ECEF] bg-white text-[#475569] transition hover:border-[#E2ECEF] hover:bg-[#F4FAFB]"
                                >
                                  <PhoneCall className="h-3.5 w-3.5" />
                                </a>
                                <a
                                  href={`https://wa.me/91${lead.mobile}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="WhatsApp Client"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B] transition hover:bg-[#E6F7FA]"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                                {lead.clientId &&
                                  (lead.status === "QUALIFIED" ||
                                    lead.status === "CONVERTED" ||
                                    (lead.client && lead.client.status !== "NEW_REGISTRATION")) && (
                                    <Link
                                      href={`/admin/clients/${lead.clientId}`}
                                      className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2 text-[11px] font-bold text-[#0B5D6B] transition hover:bg-[#E6F7FA]"
                                    >
                                      Client <ArrowUpRight className="h-3 w-3" />
                                    </Link>
                                  )}
                                <button
                                  type="button"
                                  onClick={() => setHistoryLead(lead)}
                                  title="View full follow-up timeline & details"
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2 text-[11px] font-bold text-[#084853] transition hover:bg-[#E6F7FA]"
                                >
                                  <History className="h-3 w-3" />
                                  {lead._count?.activities ?? lead.activities.length} Log
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedLead(lead)}
                                  className="inline-flex h-7 items-center rounded-lg border border-[#E2ECEF] bg-white px-2.5 text-[11px] font-bold text-[#475569] transition hover:bg-[#F4FAFB]"
                                >
                                  Manage
                                </button>
                              </div>

                              {/* Row 2: Pipeline Conversion CTAs */}
                              <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalLead(lead);
                                    setModalMode("call");
                                  }}
                                  className="inline-flex h-7 items-center rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#084853]"
                                >
                                  Call Outcome
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalLead(lead);
                                    setModalMode("trial");
                                  }}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#084853]"
                                >
                                  <Play className="h-3 w-3" /> 5D Trial
                                </button>
                                {canMarkPaid && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModalLead(lead);
                                      setModalMode("paid");
                                    }}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 text-[11px] font-bold text-white transition hover:opacity-95"
                                  >
                                    <CreditCard className="h-3 w-3" /> Paid
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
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
        </>
      ) : tab === "team" ? (
        /* Staff Levels & NISM XV Table + Leaderboard */
        <div className="mt-5 space-y-5">
          {analytics && analytics.staffLeaderboard.length > 0 && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {analytics.staffLeaderboard.map((st) => (
                <div
                  key={st.id}
                  className="rounded-2xl border border-[#E2ECEF] bg-white p-4 shadow-xs"
                >
                  <p className="text-[11px] font-bold text-[#0B5D6B] uppercase">
                    Level {st.staffLevel} · {st.department}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#0F172A]">{st.fullName}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#475569]">
                    <span>Open: {st.openCount} (🔥 {st.hotCount})</span>
                    <span className="font-bold text-[#0B5D6B]">{st.convertedCount} Won</span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#0F172A]">
                    Active Value: ₹{st.openValue.toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#475569] uppercase">
                  <tr>
                    <th className="px-4 py-3">Staff Member</th>
                    <th className="px-4 py-3">CRM Level</th>
                    <th className="px-4 py-3">Role &amp; Dept</th>
                    <th className="px-4 py-3">NISM Series-XV Certificate</th>
                    <th className="px-4 py-3">Lead Workload</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {teamMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6F7FA] text-[10px] font-extrabold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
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
                          </div>
                          <div>
                            <p className="font-bold text-[#0F172A]">{m.fullName}</p>
                            <p className="text-[#64748B]">
                              {m.email} {m.phone ? `· ${m.phone}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isManager ? (
                          <select
                            disabled={busy}
                            value={m.staffLevel}
                            onChange={async (e) => {
                              await fetch("/api/admin/team", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: m.id,
                                  staffLevel: Number(e.target.value),
                                }),
                              });
                              await loadCrm();
                            }}
                            className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A]"
                          >
                            {[1, 2, 3, 4].map((lvl) => (
                              <option key={lvl} value={lvl}>
                                {LEVEL_LABELS[lvl]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-semibold">{LEVEL_LABELS[m.staffLevel]}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-[#0F172A]">{m.role}</span>
                        <p className="text-[#64748B]">{m.department}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />
                          <span className="font-mono font-bold text-[#0F172A]">
                            {m.nismCertNumber || "Not Entered"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          Valid till: {m.nismValidTill || "—"} ·{" "}
                          <strong
                            className={
                              m.nismStatus === "VALID"
                                ? "text-[#0B5D6B]"
                                : m.nismStatus === "EXPIRING_SOON"
                                  ? "text-[#E11D48]"
                                  : "text-[#E11D48]"
                            }
                          >
                            {m.nismStatus}
                          </strong>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0F172A]">
                          {m.openLeads ?? 0} open / {m.totalAssigned ?? 0} total
                        </p>
                        <p className="text-[11px] text-[#0B5D6B]">
                          {m.converted ?? 0} converted
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={m.isActive ? "ACTIVE" : "SUSPENDED"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 3: Follow-ups Queue & Global Live Activity Feed */}
      {tab === "logs" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Scheduled &amp; Overdue Follow-ups ({followUpQueue.length})
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Chronological follow-up commitments across all L1–L4 staff.
                </p>
              </div>
            </div>
            <div className="mt-3 max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
              {followUpQueue.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  No open follow-ups scheduled right now.
                </p>
              ) : (
                followUpQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                          {item.leadCode}
                        </span>
                        <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#084853]">
                          {new Date(item.nextFollowUpAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-[#0F172A]">{item.fullName}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {item.mobile} · {item.segmentInterest || "General"} ·{" "}
                        {item.assignedToAdmin
                          ? `L${item.assignedToAdmin.staffLevel} ${item.assignedToAdmin.fullName}`
                          : "Unassigned"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const full = leads.find((l) => l.id === item.id);
                          setHistoryLead(
                            full || ({
                              id: item.id,
                              leadCode: item.leadCode,
                              fullName: item.fullName,
                              mobile: item.mobile,
                              segmentInterest: item.segmentInterest,
                              leadTemperature: item.leadTemperature,
                              nextFollowUpAt: item.nextFollowUpAt,
                            } as CrmLeadItem)
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] font-bold text-[#084853] hover:bg-[#E6F7FA]"
                      >
                        <History className="h-3 w-3" /> History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const full = leads.find((l) => l.id === item.id);
                          if (full) setSelectedLead(full);
                        }}
                        className="rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Global Lead Activity &amp; Audit Feed (All Staff)
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Real-time log of calls, WhatsApp, rule assignments &amp; status updates across team.
                </p>
              </div>
            </div>
            <div className="mt-3 max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
              {recentActivities.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#64748B]">
                  No CRM activities logged yet.
                </p>
              ) : (
                recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl border border-[#E2ECEF]/80 bg-white p-3.5 text-xs shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#0B5D6B] px-2 py-0.5 text-[10px] font-bold text-white">
                          {act.activityType}
                        </span>
                        {act.lead && (
                          <button
                            type="button"
                            onClick={() => {
                              const full = leads.find((l) => l.id === act.lead!.id);
                              setHistoryLead(
                                full || ({
                                  id: act.lead!.id,
                                  leadCode: act.lead!.leadCode,
                                  fullName: act.lead!.fullName,
                                  mobile: act.lead!.mobile,
                                  status: act.lead!.status,
                                  leadTemperature: act.lead!.leadTemperature,
                                } as CrmLeadItem)
                              );
                            }}
                            className="inline-flex items-center gap-1 font-bold text-[#0B5D6B] hover:underline"
                          >
                            {act.lead.leadCode} · {act.lead.fullName}
                            <History className="h-3 w-3 text-[#0B5D6B]" />
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(act.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[#0F172A]">{act.summary}</p>
                    {act.details && !act.details.trim().startsWith("{") && (
                      <p className="mt-1 rounded-lg bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] text-[#475569]">
                        {act.details}
                      </p>
                    )}
                    {act.actorAdmin && (
                      <p className="mt-1.5 text-[10px] font-bold text-[#64748B]">
                        Logged by: {act.actorAdmin.fullName} (Level {act.actorAdmin.staffLevel})
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Staff Leaves & Leave-Aware Override */}
      {tab === "leaves" && (
        <LeavesChuttiPanel
          leaves={leaves}
          canApprove={isManager}
          staffOptions={teamMembers.map((m) => ({
            id: m.id,
            fullName: m.fullName,
            hierarchyRole: m.hierarchyRole,
          }))}
          onRefresh={() => void loadCrm()}
        />
      )}

      {/* TAB 5: Payment-Date Ordered Serial GST Invoices */}
      {tab === "invoices" && (
        <div className="mt-5 rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Delayed Serial GST Invoices (Payment-Date Chronological)
              </h2>
              <p className="text-xs text-[#64748B]">
                Invoices auto-generate 2–3 days after payment date in strict payment-date serial order.
              </p>
            </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/invoices"
                  className="rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                >
                  Open Full Invoice &amp; Template Desk →
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                setBusy(true);
                try {
                  const res = await fetch("/api/admin/invoices", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ forceAll: true }),
                  });
                  const j = await res.json();
                  if (res.ok) {
                    setMsg(`Generated ${j.generatedCount ?? 0} pending GST invoices cleanly.`);
                    await loadCrm();
                  } else {
                    setErr(j.error || "Could not run invoice sweep.");
                  }
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              Generate Pending Invoices Now
            </button>
              </div>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                <tr>
                  <th className="px-3 py-2.5">Invoice No.</th>
                  <th className="px-3 py-2.5">Client</th>
                  <th className="px-3 py-2.5">Payment Date</th>
                  <th className="px-3 py-2.5">Source</th>
                  <th className="px-3 py-2.5">Amount (Incl. GST)</th>
                  <th className="px-3 py-2.5 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-[#64748B]">
                      No serial GST invoices generated or scheduled yet.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#F4FAFB]">
                      <td className="px-3 py-2.5 font-mono font-bold text-[#0B5D6B]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          href={`/admin/clients/${inv.client.id}`}
                          className="font-bold text-[#0F172A] hover:underline"
                        >
                          {inv.client.fullName}
                        </Link>
                        <p className="text-[11px] text-[#64748B]">{inv.client.mobile}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        {new Date(inv.paymentDate).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-3 py-2.5 text-[#475569]">
                        {inv.payment?.paymentSourceName || inv.payment?.paymentSourceCategory || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#0F172A]">
                        ₹{Number(inv.totalAmount).toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {inv.downloadUrl ? (
                          <a
                            href={inv.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#E6F7FA] px-2.5 py-1 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                          >
                            <Download className="h-3 w-3" /> PDF
                          </a>
                        ) : (
                          <span className="text-[11px] text-[#0B5D6B]">{inv.status}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lead Intelligence & Timeline Drawer Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#0B5D6B]">
                  {selectedLead.leadCode} · Level {selectedLead.assignedLevel} ·{" "}
                  {selectedLead.leadTemperature} (Score {selectedLead.leadScore})
                </p>
                <h2 className="text-lg font-bold text-[#0F172A]">{selectedLead.fullName}</h2>
                <p className="text-xs text-[#64748B]">
                  {selectedLead.mobile} · {selectedLead.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Editable Forecast Fields */}
            <div className="mt-4 grid gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs sm:grid-cols-3">
              <div>
                <label className="font-semibold text-[#475569]">Segment Interest</label>
                <select
                  value={selectedLead.segmentInterest || "General Inquiry"}
                  onChange={(e) =>
                    patchLead(
                      { id: selectedLead.id, action: "update", segmentInterest: e.target.value },
                      "Segment updated.",
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-2 py-1.5"
                >
                  {SEGMENTS.map((seg) => (
                    <option key={seg} value={seg}>
                      {seg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#475569]">Expected Close Date</label>
                <input
                  type="date"
                  value={
                    selectedLead.expectedCloseDate
                      ? selectedLead.expectedCloseDate.slice(0, 10)
                      : ""
                  }
                  onChange={(e) =>
                    patchLead(
                      { id: selectedLead.id, action: "update", expectedCloseDate: e.target.value },
                      "Expected closing date updated.",
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-2 py-1.5"
                />
              </div>
              <div>
                <label className="font-semibold text-[#475569]">Lead Score (1-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={selectedLead.leadScore}
                  onChange={(e) =>
                    patchLead(
                      {
                        id: selectedLead.id,
                        action: "update",
                        leadScore: Number(e.target.value) || 50,
                      },
                      "Lead score updated.",
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-2 py-1.5"
                />
              </div>
            </div>

            {isManager && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <span className="font-semibold text-[#475569]">Auto-Route to Level:</span>
                {[1, 2, 3, 4].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchLead(
                        { id: selectedLead.id, action: "auto_assign_level", assignedLevel: lvl },
                        `Auto-assigned to Level ${lvl} staff.`,
                      )
                    }
                    className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 font-bold text-[#0F172A] hover:bg-[#084853] hover:text-white"
                  >
                    Assign L{lvl}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 rounded-xl border border-[#E2ECEF] p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <PhoneCall className="h-3.5 w-3.5 text-[#0B5D6B]" /> Log Professional Call / Follow-up
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value as typeof actType)}
                  className="rounded-lg border border-[#E2ECEF] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="CALL">Call Logged</option>
                  <option value="WHATSAPP">WhatsApp Follow-up</option>
                  <option value="FOLLOW_UP">Scheduled Follow-up</option>
                  <option value="NOTE">Internal Note</option>
                </select>
                <select
                  value={actOutcome}
                  onChange={(e) => setActOutcome(e.target.value)}
                  className="rounded-lg border border-[#E2ECEF] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="CONNECTED">Outcome: Connected</option>
                  <option value="CALL_BACK">Outcome: Call Back</option>
                  <option value="DEMO_SCHEDULED">Outcome: Google Meet Demo</option>
                  <option value="PROPOSAL_SHARED">Outcome: Proposal Sent</option>
                  <option value="PAYMENT_LINK_SENT">Outcome: Cashfree Link Sent</option>
                  <option value="NO_ANSWER">Outcome: No Answer / Busy</option>
                  <option value="NOT_INTERESTED">Outcome: Not Interested</option>
                </select>
                <input
                  type="datetime-local"
                  value={actFollowUp}
                  onChange={(e) => setActFollowUp(e.target.value)}
                  className="rounded-lg border border-[#E2ECEF] px-2.5 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={actSummary}
                onChange={(e) => setActSummary(e.target.value)}
                placeholder="Headline summary (e.g. Client interested in Nifty Options 3M plan)..."
                className="mt-2 w-full rounded-lg border border-[#E2ECEF] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={actDetails}
                onChange={(e) => setActDetails(e.target.value)}
                placeholder="Detailed call notes, objections, budget, or agreed next step..."
                className="mt-2 w-full rounded-lg border border-[#E2ECEF] px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy || !actSummary.trim()}
                onClick={async () => {
                  await patchLead(
                    {
                      id: selectedLead.id,
                      action: "log_activity",
                      activityType: actType,
                      callOutcome: actOutcome,
                      activitySummary: actSummary.trim(),
                      activityDetails: actDetails.trim() || undefined,
                      nextFollowUpAt: actFollowUp || undefined,
                    },
                    "Follow-up & call log recorded.",
                  );
                  setActSummary("");
                  setActDetails("");
                }}
                className="mt-2.5 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                Save Follow-up Log
              </button>
            </div>

            {/* Quick Branded Service Links */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2ECEF] pt-3">
              <a
                href={`https://wa.me/91${selectedLead.mobile}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="whatsapp" size={15} /> WhatsApp
              </a>
              <a
                href="https://web.telegram.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="telegram" size={15} /> Telegram
              </a>
              {selectedLead.email && (
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                    selectedLead.email
                  )}&su=${encodeURIComponent(`Your Company — ${selectedLead.fullName}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
                >
                  <ServiceLogo service="google_gmail" size={15} /> Gmail
                </a>
              )}
              <a
                href="https://meet.google.com/new"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_meet" size={15} /> Google Meet
              </a>
              <a
                href="https://keep.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_notes" size={15} /> Google Notes
              </a>
              <a
                href="https://drive.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#E6F7FA]"
              >
                <ServiceLogo service="google_drive" size={15} /> Google Drive
              </a>
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold text-[#475569] uppercase">Activity Timeline</p>
              {selectedLead.activities.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F172A]">{a.activityType}</span>
                    <span className="text-[11px] text-[#64748B]">
                      {new Date(a.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#475569]">{a.summary}</p>
                  {a.actorAdmin && (
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      By {a.actorAdmin.fullName} (L{a.actorAdmin.staffLevel})
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h2 className="text-base font-bold text-[#0F172A]">Add New CRM Lead</h2>
              <button type="button" onClick={() => setShowAddLead(false)}>
                <X className="h-5 w-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="mt-4 space-y-3 text-xs">
              <input
                required
                placeholder="Full Name *"
                value={newLead.fullName}
                onChange={(e) => setNewLead({ ...newLead, fullName: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Mobile Number *"
                  value={newLead.mobile}
                  onChange={(e) => {
                    setDupWarningConfirm(null);
                    setNewLead({ ...newLead, mobile: e.target.value });
                  }}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={newLead.email}
                  onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newLead.segmentInterest}
                  onChange={(e) => setNewLead({ ...newLead, segmentInterest: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  {SEGMENTS.map((seg) => (
                    <option key={seg} value={seg}>
                      {seg}
                    </option>
                  ))}
                </select>
                <select
                  value={newLead.leadTemperature}
                  onChange={(e) => setNewLead({ ...newLead, leadTemperature: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="HOT">🔥 HOT Lead</option>
                  <option value="WARM">☀️ WARM Lead</option>
                  <option value="COLD">❄️ COLD Lead</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newLead.assignedLevel}
                  onChange={(e) => setNewLead({ ...newLead, assignedLevel: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="1">Route L1</option>
                  <option value="2">Route L2</option>
                  <option value="3">Route L3</option>
                  <option value="4">Route L4</option>
                </select>
                <input
                  type="number"
                  placeholder="Est Fee ₹"
                  value={newLead.expectedValue}
                  onChange={(e) => setNewLead({ ...newLead, expectedValue: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
                <input
                  type="date"
                  title="Expected Close Date"
                  value={newLead.expectedCloseDate}
                  onChange={(e) => setNewLead({ ...newLead, expectedCloseDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Notes..."
                value={newLead.notes}
                onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              {dupWarningConfirm && (
                <div className="space-y-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-[#E11D48]">
                  <p className="font-extrabold">{dupWarningConfirm.warningMessage}</p>
                  {dupWarningConfirm.existingLeads.map((ex, idx) => (
                    <p key={`${ex.leadCode}-${idx}`} className="text-[11px]">
                      • {ex.leadCode} — {ex.fullName} ({ex.status}) · Owner: {ex.ownerName}
                    </p>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void createLeadWithConfirm(true)}
                      className="flex-1 rounded-lg bg-[#E11D48] px-3 py-1.5 font-bold text-white"
                    >
                      Yes, Add &amp; Alert Owner
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDupWarningConfirm(null);
                        setShowAddLead(false);
                      }}
                      className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 font-semibold text-[#475569]"
                    >
                      Leave it
                    </button>
                  </div>
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                {busy ? "Saving..." : "Create & Assign Lead"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <Users className="h-4 w-4 text-[#0B5D6B]" /> Add Staff Member (Level &amp; NISM)
              </h2>
              <button type="button" onClick={() => setShowAddStaff(false)}>
                <X className="h-5 w-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleCreateStaff} className="mt-4 space-y-3 text-xs">
              <input
                required
                placeholder="Staff Full Name *"
                value={newStaff.fullName}
                onChange={(e) => setNewStaff({ ...newStaff, fullName: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="email"
                  placeholder="Email *"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  placeholder="Mobile"
                  value={newStaff.phone}
                  onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <input
                required
                type="password"
                placeholder="Login Password (min 6 chars) *"
                value={newStaff.password}
                onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newStaff.staffLevel}
                  onChange={(e) => setNewStaff({ ...newStaff, staffLevel: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="1">Level 1 (Exec)</option>
                  <option value="2">Level 2 (Advisor)</option>
                  <option value="3">Level 3 (Manager)</option>
                  <option value="4">Level 4 (Admin)</option>
                </select>
                <select
                  value={newStaff.role}
                  onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="STAFF">STAFF</option>
                  <option value="COMPLIANCE_OFFICER">COMPLIANCE</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
                <select
                  value={newStaff.department}
                  onChange={(e) => setNewStaff({ ...newStaff, department: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="SALES">SALES</option>
                  <option value="ADVISORY">ADVISORY</option>
                  <option value="COMPLIANCE">COMPLIANCE</option>
                  <option value="MANAGEMENT">MANAGEMENT</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="NISM Series-XV Cert No."
                  value={newStaff.nismCertNumber}
                  onChange={(e) => setNewStaff({ ...newStaff, nismCertNumber: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  type="date"
                  title="NISM Valid Till"
                  value={newStaff.nismValidTill}
                  onChange={(e) => setNewStaff({ ...newStaff, nismValidTill: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95"
              >
                {busy ? "Creating..." : "Create Staff User"}
              </button>
            </form>
          </div>
        </div>
      )}

      <LeadFollowUpHistoryDrawer
        leadId={historyLead?.id || null}
        initialLead={historyLead}
        viewerRole="admin"
        onClose={() => setHistoryLead(null)}
        onActivityLogged={loadCrm}
      />

      {modalLead && modalMode === "call" && (
        <CallStatusModal
          lead={modalLead}
          endpoint="/api/admin/crm"
          onClose={() => {
            setModalLead(null);
            setModalMode(null);
          }}
          onSaved={(message) => {
            setMsg(message);
            setModalLead(null);
            setModalMode(null);
            void loadCrm();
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
            void loadCrm();
          }}
        />
      )}

      {modalLead && modalMode === "paid" && (
        <ManualPaidConversionModal
          lead={modalLead}
          paymentSourceOptions={paymentSourceOptions}
          onClose={() => {
            setModalLead(null);
            setModalMode(null);
          }}
          onConverted={(message) => {
            setMsg(message);
            setModalLead(null);
            setModalMode(null);
            void loadCrm();
          }}
        />
      )}

      {showImportModal && (
        <CrmBulkImportModal
          onClose={() => setShowImportModal(false)}
          onImported={(message) => {
            setMsg(message);
            setShowImportModal(false);
            void loadCrm();
          }}
        />
      )}
    </AdminShell>
  );
}
