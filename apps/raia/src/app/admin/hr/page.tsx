"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Briefcase,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  IndianRupee,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface HrStaffItem {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  staffLevel: number;
  hierarchyRole: string;
  department: string;
  teamLeaderName: string | null;
  employeeCode: string | null;
  designation: string | null;
  joiningDate: string;
  monthlySalary: number;
  commissionPercent: number;
  commissionTarget: number;
  commissionConditions: string;
  employmentType: string;
  bankAccountDetails: string;
  emergencyContact: string;
  hrNotes: string;
  profileImageUrl?: string | null;
  isActive: boolean;
  onLeaveToday: boolean;
  totalLeads: number;
  convertedLeads: number;
  salesThisMonth: number;
  estimatedCommission: number;
}

interface HrPayrollRow {
  id: string;
  staffId: string;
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
  paymentRef: string | null;
  remarks: string | null;
  staff: {
    id: string;
    fullName: string;
    email: string;
    employeeCode: string | null;
    designation: string | null;
    department: string;
    commissionConditions: string | null;
    commissionTarget: number;
    bankAccountDetails: string | null;
  };
}

interface HrLeaveRow {
  id: string;
  fromDate: string;
  toDate: string;
  reason: string | null;
  status: string;
  reviewNotes: string | null;
  staff: {
    id: string;
    fullName: string;
    department: string;
    designation: string | null;
  };
  approvedBy?: { id: string; fullName: string } | null;
}

interface HrSummary {
  activeStaffCount: number;
  totalStaffCount: number;
  totalBasePayroll: number;
  commissionEnabledCount: number;
  avgCommissionPct: number;
  onLeaveTodayCount: number;
  pendingLeaveRequests: number;
  monthNetPayable: number;
  monthPaidCount: number;
}

const COMMISSION_PRESETS = [
  "Flat % on all paid client conversions after full KYC completion.",
  "Commission applies once monthly target revenue is achieved; settled next payroll cycle.",
  "5% up to target; eligible only on verified non-refunded advisory fees after 15 days.",
];

export default function AdminHrPage() {
  const [monthKey, setMonthKey] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7)
  );
  const [tab, setTab] = useState<"directory" | "payroll" | "leaves">("directory");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [summary, setSummary] = useState<HrSummary | null>(null);
  const [staff, setStaff] = useState<HrStaffItem[]>([]);
  const [payrollEntries, setPayrollEntries] = useState<HrPayrollRow[]>([]);
  const [leaves, setLeaves] = useState<HrLeaveRow[]>([]);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");

  // Edit HR Profile Modal
  const [editingStaff, setEditingStaff] = useState<HrStaffItem | null>(null);
  const [hrForm, setHrForm] = useState({
    employeeCode: "",
    designation: "",
    department: "SALES",
    employmentType: "FULL_TIME",
    joiningDate: "",
    monthlySalary: "0",
    commissionPercent: "0",
    commissionTarget: "0",
    commissionConditions: "",
    bankAccountDetails: "",
    emergencyContact: "",
    hrNotes: "",
    isActive: true,
  });

  // Add New Staff Modal
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    role: "STAFF",
    staffLevel: "1",
    hierarchyRole: "TEAM_MEMBER",
    department: "SALES",
    employeeCode: "",
    designation: "",
    employmentType: "FULL_TIME",
    joiningDate: new Date().toISOString().slice(0, 10),
    monthlySalary: "15000",
    commissionPercent: "5",
    commissionTarget: "50000",
    commissionConditions: COMMISSION_PRESETS[0],
    bankAccountDetails: "",
    emergencyContact: "",
  });

  // Edit Payroll Payout Modal
  const [editingPayroll, setEditingPayroll] = useState<HrPayrollRow | null>(null);
  const [payrollForm, setPayrollForm] = useState({
    baseSalary: "0",
    salesAchieved: "0",
    commissionRate: "0",
    commissionAmount: "0",
    bonusAmount: "0",
    deductions: "0",
    status: "PENDING",
    paymentMode: "Bank Transfer",
    paymentRef: "",
    remarks: "",
    logToCompanyExpenses: true,
  });

  const loadHr = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/hr?month=${encodeURIComponent(monthKey)}`, {
        cache: "no-store",
      });
      const j = await res.json();
      if (res.ok) {
        setSummary(j.summary || null);
        setStaff(j.staff || []);
        setPayrollEntries(j.payrollEntries || []);
        setLeaves(j.leaves || []);
      } else {
        setErr(j.error || "Failed to load HR data.");
      }
    } catch {
      setErr("Network error loading HR records.");
    } finally {
      setLoading(false);
    }
  }, [monthKey]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadHr();
    }, 0);
    return () => clearTimeout(id);
  }, [loadHr]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((s) => {
      if (deptFilter !== "ALL" && s.department !== deptFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.employeeCode || "").toLowerCase().includes(q) ||
        (s.designation || "").toLowerCase().includes(q)
      );
    });
  }, [staff, deptFilter, search]);

  const openEditHrModal = (s: HrStaffItem) => {
    setEditingStaff(s);
    setHrForm({
      employeeCode: s.employeeCode || "",
      designation: s.designation || s.hierarchyRole.replace(/_/g, " "),
      department: s.department || "SALES",
      employmentType: s.employmentType || "FULL_TIME",
      joiningDate: s.joiningDate || "",
      monthlySalary: String(s.monthlySalary || 0),
      commissionPercent: String(s.commissionPercent || 0),
      commissionTarget: String(s.commissionTarget || 0),
      commissionConditions: s.commissionConditions || "",
      bankAccountDetails: s.bankAccountDetails || "",
      emergencyContact: s.emergencyContact || "",
      hrNotes: s.hrNotes || "",
      isActive: s.isActive,
    });
  };

  const saveHrProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/hr", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_hr_profile",
          staffId: editingStaff.id,
          ...hrForm,
          monthlySalary: Number(hrForm.monthlySalary || 0),
          commissionPercent: Number(hrForm.commissionPercent || 0),
          commissionTarget: Number(hrForm.commissionTarget || 0),
        }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Could not update HR profile.");
      else {
        setMsg(`Saved HR profile, salary & commission rules for ${editingStaff.fullName}.`);
        setEditingStaff(null);
        await loadHr();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/hr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_hr_staff",
          ...newStaff,
          staffLevel: Number(newStaff.staffLevel),
          monthlySalary: Number(newStaff.monthlySalary || 0),
          commissionPercent: Number(newStaff.commissionPercent || 0),
          commissionTarget: Number(newStaff.commissionTarget || 0),
        }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Failed to add staff member.");
      else {
        setMsg(`Created staff account and HR profile for ${newStaff.fullName}.`);
        setShowAddStaff(false);
        await loadHr();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGeneratePayroll = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/hr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate_payroll", monthKey }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Payroll generation failed.");
      else {
        setMsg(
          `Calculated ${j.createdOrUpdated ?? 0} payroll entries for ${monthKey} (${j.skippedPaid ?? 0} already paid kept intact).`
        );
        setTab("payroll");
        await loadHr();
      }
    } finally {
      setBusy(false);
    }
  };

  const openPayrollModal = (row: HrPayrollRow) => {
    setEditingPayroll(row);
    setPayrollForm({
      baseSalary: String(row.baseSalary),
      salesAchieved: String(row.salesAchieved),
      commissionRate: String(row.commissionRate),
      commissionAmount: String(row.commissionAmount),
      bonusAmount: String(row.bonusAmount),
      deductions: String(row.deductions),
      status: row.status,
      paymentMode: row.paymentMode || "Bank Transfer",
      paymentRef: row.paymentRef || "",
      remarks: row.remarks || "",
      logToCompanyExpenses: row.status !== "PAID",
    });
  };

  const savePayrollRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayroll) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/hr", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_payroll",
          staffId: editingPayroll.staffId,
          monthKey: editingPayroll.monthKey,
          baseSalary: Number(payrollForm.baseSalary || 0),
          salesAchieved: Number(payrollForm.salesAchieved || 0),
          commissionRate: Number(payrollForm.commissionRate || 0),
          commissionAmount: Number(payrollForm.commissionAmount || 0),
          bonusAmount: Number(payrollForm.bonusAmount || 0),
          deductions: Number(payrollForm.deductions || 0),
          status: payrollForm.status,
          paymentMode: payrollForm.paymentMode,
          paymentRef: payrollForm.paymentRef,
          remarks: payrollForm.remarks,
          logToCompanyExpenses: payrollForm.logToCompanyExpenses,
        }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Could not save payroll update.");
      else {
        setMsg(`Updated ${editingPayroll.monthKey} payroll for ${editingPayroll.staff.fullName}.`);
        setEditingPayroll(null);
        await loadHr();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveDecision = async (leaveId: string, decision: "APPROVED" | "REJECTED") => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/leaves", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leaveId, status: decision }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Could not update leave request.");
      else {
        setMsg(`Leave request marked ${decision}.`);
        await loadHr();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <AdminPageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-[#0B5D6B]" /> Company HR, Salary &amp; Commission System
          </span>
        }
        badge={`${summary?.activeStaffCount ?? 0} Active Staff`}
        badgePulse
        description="Simple all-in-one HR management: joining dates, monthly salary, commission %, commission conditions & targets, monthly payouts, and team leave records."
        actions={
          <>
            <input
              type="month"
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
            />
            <a
              href={`/api/admin/hr?month=${encodeURIComponent(monthKey)}&format=xlsx`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export HR &amp; Payroll (.xlsx)
            </a>
            <button
              type="button"
              disabled={busy}
              onClick={handleGeneratePayroll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
            >
              <Calculator className="h-4 w-4 text-[#0B5D6B]" /> Calculate {monthKey} Payroll
            </button>
            <button
              type="button"
              onClick={() => setShowAddStaff(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <UserPlus className="h-4 w-4" /> Add Staff Member
            </button>
          </>
        }
      />

      {/* Light Executive HR Telemetry Strip */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-sm sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          {[
            {
              label: "Active Team Size",
              val: `${summary?.activeStaffCount ?? 0} / ${summary?.totalStaffCount ?? 0}`,
              sub: `${summary?.onLeaveTodayCount ?? 0} on leave today`,
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/60",
            },
            {
              label: "Monthly Fixed Salary",
              val: `₹${Math.round(summary?.totalBasePayroll ?? 0).toLocaleString("en-IN")}`,
              sub: "Total base payroll/mo",
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/70",
            },
            {
              label: "Commission Policies",
              val: `${summary?.commissionEnabledCount ?? 0} Staff`,
              sub: `Avg rate: ${summary?.avgCommissionPct ?? 0}%`,
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/60",
            },
            {
              label: `${monthKey} Net Payable`,
              val: `₹${Math.round(summary?.monthNetPayable ?? 0).toLocaleString("en-IN")}`,
              sub: `${summary?.monthPaidCount ?? 0} payouts settled`,
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/60",
            },
            {
              label: "Leave Requests",
              val: summary?.pendingLeaveRequests ?? 0,
              sub: "Pending Admin review",
              tone: "text-[#E11D48]",
              card: "border-[#E11D48]/30 bg-[#FFF1F2]/70",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className={`rounded-xl border p-3 ${tile.card}`}
            >
              <p className={`text-[10px] font-bold tracking-wider uppercase sm:text-[11px] ${tile.tone}`}>
                {tile.label}
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-2xl">
                {tile.val}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">{tile.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-bold text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-bold text-[#E11D48]">
          {err}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { k: "directory", label: `Staff HR Directory (${staff.length})`, icon: Users },
            {
              k: "payroll",
              label: `Monthly Salary & Commission (${payrollEntries.length})`,
              icon: IndianRupee,
            },
            {
              k: "leaves",
              label: `Leave & Attendance (${leaves.length})`,
              icon: CalendarDays,
            },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.k}
                type="button"
                onClick={() => setTab(t.k as "directory" | "payroll" | "leaves")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === t.k
                    ? "bg-[#0B5D6B] text-white shadow-sm"
                    : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === "directory" && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569]"
            >
              <option value="ALL">All Departments</option>
              <option value="SALES">Sales</option>
              <option value="ADVISORY">Advisory</option>
              <option value="COMPLIANCE">Compliance</option>
              <option value="MANAGEMENT">Management</option>
            </select>
            <div className="relative min-w-[220px]">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, designation..."
                className="w-full rounded-xl border border-[#E2ECEF] bg-white py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: Staff Directory & HR Profile Details */}
      {tab === "directory" && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#475569] uppercase">
                <tr>
                  <th className="px-4 py-3">Staff &amp; Employee Code</th>
                  <th className="px-4 py-3">Designation &amp; Joining Date</th>
                  <th className="px-4 py-3">Monthly Salary</th>
                  <th className="px-4 py-3">Commission % &amp; Target</th>
                  <th className="px-4 py-3">Commission Conditions</th>
                  <th className="px-4 py-3">{monthKey} Sales</th>
                  <th className="px-4 py-3 text-right">Manage HR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                      Loading staff HR directory...
                    </td>
                  </tr>
                ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                      No staff match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E6F7FA] text-[10px] font-extrabold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                            {s.profileImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={s.profileImageUrl}
                                alt={s.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              s.fullName.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0F172A]">{s.fullName}</span>
                              {!s.isActive && <StatusBadge status="INACTIVE" />}
                              {s.onLeaveToday && (
                                <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                                  On Leave
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#64748B]">
                              {s.employeeCode ? (
                                <span className="font-mono font-bold text-[#0B5D6B]">
                                  {s.employeeCode} ·{" "}
                                </span>
                              ) : null}
                              {s.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0F172A]">
                          {s.designation || s.hierarchyRole.replace(/_/g, " ")}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {s.department} · {s.employmentType.replace(/_/g, " ")}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                          Joined: {s.joiningDate || "Not Set"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-extrabold text-[#0F172A] tabular-nums">
                        ₹{Number(s.monthlySalary || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-[#E6F7FA] px-2.5 py-0.5 font-extrabold text-[#0B5D6B]">
                          {s.commissionPercent}%
                        </span>
                        <p className="mt-0.5 text-[10px] text-[#64748B]">
                          Target:{" "}
                          {s.commissionTarget > 0
                            ? `₹${s.commissionTarget.toLocaleString("en-IN")}`
                            : "No minimum"}
                        </p>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-[11px] text-[#475569]">
                        <p className="line-clamp-2" title={s.commissionConditions || "Not set"}>
                          {s.commissionConditions || "No special conditions set"}
                        </p>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <p className="font-bold text-[#0F172A]">
                          ₹{s.salesThisMonth.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[10px] font-semibold text-[#0B5D6B]">
                          Est. Comm: ₹{s.estimatedCommission.toLocaleString("en-IN")}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditHrModal(s)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                        >
                          <Edit3 className="h-3 w-3" /> Edit HR &amp; Commission
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Monthly Salary & Commission Calculation Ledger */}
      {tab === "payroll" && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-4 py-3 text-xs">
            <p className="font-semibold text-[#084853]">
              Showing payroll ledger for <strong>{monthKey}</strong>. Click{" "}
              <strong>Calculate {monthKey} Payroll</strong> above anytime to sync latest Sales
              conversions, Approved Leaves, Salary, and Commission rules.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleGeneratePayroll}
              className="rounded-lg bg-[#0B5D6B] px-3 py-1.5 font-bold text-white hover:opacity-95"
            >
              Recalculate {monthKey}
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
                  <tr>
                    <th className="px-4 py-3">Staff Member</th>
                    <th className="px-4 py-3">Base Salary</th>
                    <th className="px-4 py-3">Sales &amp; Comm Rate</th>
                    <th className="px-4 py-3">Commission Earned</th>
                    <th className="px-4 py-3">Bonus / Deductions</th>
                    <th className="px-4 py-3">Net Payable</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {payrollEntries.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                        No payroll calculated for {monthKey} yet. Click &ldquo;Calculate {monthKey} Payroll&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    payrollEntries.map((row) => (
                      <tr key={row.id} className="hover:bg-[#F4FAFB]">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0F172A]">{row.staff.fullName}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {row.staff.designation || row.staff.department} · Leaves:{" "}
                            {row.approvedLeaves}d
                          </p>
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          ₹{row.baseSalary.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <p className="font-semibold">
                            ₹{row.salesAchieved.toLocaleString("en-IN")}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            @ {row.commissionRate}% (Target: ₹
                            {row.staff.commissionTarget.toLocaleString("en-IN")})
                          </p>
                        </td>
                        <td className="px-4 py-3 font-bold text-[#0B5D6B] tabular-nums">
                          ₹{row.commissionAmount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-[11px] tabular-nums">
                          <span className="text-[#0B5D6B]">+₹{row.bonusAmount.toLocaleString("en-IN")}</span>
                          {" / "}
                          <span className="text-[#0B5D6B]">-₹{row.deductions.toLocaleString("en-IN")}</span>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-[#0F172A] tabular-nums">
                          ₹{row.netPayable.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.status} />
                          {row.paymentRef && (
                            <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                              {row.paymentRef}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openPayrollModal(row)}
                            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
                          >
                            Edit / Pay
                          </button>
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

      {/* TAB 3: Leave & Attendance Review */}
      {tab === "leaves" && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold text-[#475569] uppercase">
                <tr>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">From — To</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Admin Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {leaves.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#64748B]">
                      No pending or current-month leave records.
                    </td>
                  </tr>
                ) : (
                  leaves.map((lv) => (
                    <tr key={lv.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0F172A]">{lv.staff.fullName}</p>
                        <p className="text-[11px] text-[#64748B]">{lv.staff.department}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#475569]">
                        {lv.fromDate.slice(0, 10)} → {lv.toDate.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{lv.reason || "—"}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={lv.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {lv.status === "PENDING" ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleLeaveDecision(lv.id, "APPROVED")}
                              className="rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleLeaveDecision(lv.id, "REJECTED")}
                              className="rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] px-2.5 py-1 text-[11px] font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#64748B]">
                            {lv.approvedBy ? `By ${lv.approvedBy.fullName}` : "Reviewed"}
                          </span>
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

      {/* Modal 1: Edit Staff HR, Joining Date, Salary & Commission Conditions */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <form
            onSubmit={saveHrProfile}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  HR Profile &amp; Commission — {editingStaff.fullName}
                </h2>
                <p className="text-xs text-[#64748B]">{editingStaff.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#475569]">Employee Code</label>
                <input
                  value={hrForm.employeeCode}
                  onChange={(e) => setHrForm({ ...hrForm, employeeCode: e.target.value })}
                  placeholder="EMP-001"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Joining Date</label>
                <input
                  type="date"
                  value={hrForm.joiningDate}
                  onChange={(e) => setHrForm({ ...hrForm, joiningDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Designation</label>
                <input
                  value={hrForm.designation}
                  onChange={(e) => setHrForm({ ...hrForm, designation: e.target.value })}
                  placeholder="e.g. Senior Relationship Manager"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Department &amp; Type</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <select
                    value={hrForm.department}
                    onChange={(e) => setHrForm({ ...hrForm, department: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2"
                  >
                    <option value="SALES">Sales</option>
                    <option value="ADVISORY">Advisory</option>
                    <option value="COMPLIANCE">Compliance</option>
                    <option value="MANAGEMENT">Management</option>
                  </select>
                  <select
                    value={hrForm.employmentType}
                    onChange={(e) => setHrForm({ ...hrForm, employmentType: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2"
                  >
                    <option value="FULL_TIME">Full Time</option>
                    <option value="PROBATION">Probation</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="PART_TIME">Part Time</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-[#475569]">Monthly Salary (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={hrForm.monthlySalary}
                  onChange={(e) => setHrForm({ ...hrForm, monthlySalary: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Commission (%) &amp; Target (₹)</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={hrForm.commissionPercent}
                    onChange={(e) => setHrForm({ ...hrForm, commissionPercent: e.target.value })}
                    placeholder="%"
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-bold text-[#0B5D6B]"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={hrForm.commissionTarget}
                    onChange={(e) => setHrForm({ ...hrForm, commissionTarget: e.target.value })}
                    placeholder="Target ₹ (0=None)"
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-[#475569]">Commission Conditions &amp; Rules</label>
                  <div className="flex flex-wrap gap-1">
                    {COMMISSION_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHrForm({ ...hrForm, commissionConditions: preset })}
                        className="rounded-md border border-[#E2ECEF] bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-semibold text-[#475569] hover:bg-[#E6F7FA]"
                      >
                        Preset {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={hrForm.commissionConditions}
                  onChange={(e) =>
                    setHrForm({ ...hrForm, commissionConditions: e.target.value })
                  }
                  placeholder="Specify clear rules: e.g., 5% on paid renewals & conversions above ₹50,000 target; void on refunds."
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>

              <div>
                <label className="font-bold text-[#475569]">Bank Account / IFSC / UPI</label>
                <input
                  value={hrForm.bankAccountDetails}
                  onChange={(e) =>
                    setHrForm({ ...hrForm, bankAccountDetails: e.target.value })
                  }
                  placeholder="Account No · IFSC · UPI ID"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Emergency Contact</label>
                <input
                  value={hrForm.emergencyContact}
                  onChange={(e) =>
                    setHrForm({ ...hrForm, emergencyContact: e.target.value })
                  }
                  placeholder="Name & mobile number"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#475569]">Internal HR Notes</label>
                <input
                  value={hrForm.hrNotes}
                  onChange={(e) => setHrForm({ ...hrForm, hrNotes: e.target.value })}
                  placeholder="Appraisal notes, probation review dates, etc."
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#E2ECEF] pt-3 text-xs">
              <label className="flex items-center gap-2 font-semibold text-[#475569]">
                <input
                  type="checkbox"
                  checked={hrForm.isActive}
                  onChange={(e) => setHrForm({ ...hrForm, isActive: e.target.checked })}
                  className="h-4 w-4 accent-[#0B5D6B]"
                />
                Active Employee (Included in monthly payroll)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 font-bold text-white hover:opacity-95"
                >
                  {busy ? "Saving..." : "Save HR Profile"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Edit / Mark Paid Payroll Entry */}
      {editingPayroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <form
            onSubmit={savePayrollRow}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Update Payroll ({editingPayroll.monthKey}) — {editingPayroll.staff.fullName}
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {editingPayroll.staff.commissionConditions || "Standard salary + commission"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPayroll(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#475569]">Base Salary (₹)</label>
                <input
                  type="number"
                  step="any"
                  value={payrollForm.baseSalary}
                  onChange={(e) => setPayrollForm({ ...payrollForm, baseSalary: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Commission Amount (₹)</label>
                <input
                  type="number"
                  step="any"
                  value={payrollForm.commissionAmount}
                  onChange={(e) =>
                    setPayrollForm({ ...payrollForm, commissionAmount: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold text-[#0B5D6B]"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Bonus (₹)</label>
                <input
                  type="number"
                  step="any"
                  value={payrollForm.bonusAmount}
                  onChange={(e) => setPayrollForm({ ...payrollForm, bonusAmount: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Deductions (₹)</label>
                <input
                  type="number"
                  step="any"
                  value={payrollForm.deductions}
                  onChange={(e) => setPayrollForm({ ...payrollForm, deductions: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Payout Status</label>
                <select
                  value={payrollForm.status}
                  onChange={(e) => setPayrollForm({ ...payrollForm, status: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-bold"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="PAID">PAID</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[#475569]">Payment Mode</label>
                <input
                  value={payrollForm.paymentMode}
                  onChange={(e) => setPayrollForm({ ...payrollForm, paymentMode: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#475569]">Bank / UTR Reference No.</label>
                <input
                  value={payrollForm.paymentRef}
                  onChange={(e) => setPayrollForm({ ...payrollForm, paymentRef: e.target.value })}
                  placeholder="NEFT / IMPS / UPI Reference"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#475569]">Remarks</label>
                <input
                  value={payrollForm.remarks}
                  onChange={(e) => setPayrollForm({ ...payrollForm, remarks: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              {payrollForm.status === "PAID" && editingPayroll.status !== "PAID" && (
                <label className="flex items-center gap-2 font-semibold text-[#475569] sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={payrollForm.logToCompanyExpenses}
                    onChange={(e) =>
                      setPayrollForm({ ...payrollForm, logToCompanyExpenses: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#0B5D6B]"
                  />
                  Automatically log salary payout in Revenue &amp; P&amp;L (Company Expenses)
                </label>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-[#E2ECEF] pt-3 text-xs">
              <button
                type="button"
                onClick={() => setEditingPayroll(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0B5D6B] px-5 py-2 font-bold text-white hover:opacity-95"
              >
                {busy ? "Saving..." : "Save Payout Entry"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Quick Add Staff with HR & Commission Details */}
      {showAddStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <form
            onSubmit={handleCreateStaff}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  Add New Staff Member &amp; HR Record
                </h2>
                <p className="text-xs text-[#64748B]">
                  Creates staff portal login along with joining date, salary &amp; commission policy.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStaff(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#475569]">Full Name *</label>
                <input
                  required
                  value={newStaff.fullName}
                  onChange={(e) => setNewStaff({ ...newStaff, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Work Email *</label>
                <input
                  type="email"
                  required
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Mobile Number</label>
                <input
                  value={newStaff.phone}
                  onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Employee Code &amp; Joining Date</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    value={newStaff.employeeCode}
                    onChange={(e) => setNewStaff({ ...newStaff, employeeCode: e.target.value })}
                    placeholder="EMP-010"
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-mono"
                  />
                  <input
                    type="date"
                    value={newStaff.joiningDate}
                    onChange={(e) => setNewStaff({ ...newStaff, joiningDate: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-[#475569]">Designation &amp; Department</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    value={newStaff.designation}
                    onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })}
                    placeholder="Sales Executive"
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2"
                  />
                  <select
                    value={newStaff.department}
                    onChange={(e) => setNewStaff({ ...newStaff, department: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2"
                  >
                    <option value="SALES">Sales</option>
                    <option value="ADVISORY">Advisory</option>
                    <option value="COMPLIANCE">Compliance</option>
                    <option value="MANAGEMENT">Management</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-bold text-[#475569]">Role &amp; Access Level</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <select
                    value={newStaff.hierarchyRole}
                    onChange={(e) => setNewStaff({ ...newStaff, hierarchyRole: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2"
                  >
                    <option value="TEAM_MEMBER">Team Member</option>
                    <option value="TEAM_LEADER">Team Leader</option>
                    <option value="MANAGER">Manager</option>
                    <option value="RESEARCH_ANALYST">Research Analyst</option>
                  </select>
                  <select
                    value={newStaff.staffLevel}
                    onChange={(e) => setNewStaff({ ...newStaff, staffLevel: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2"
                  >
                    <option value="1">Level 1</option>
                    <option value="2">Level 2</option>
                    <option value="3">Level 3</option>
                    <option value="4">Level 4</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-bold text-[#475569]">Monthly Salary (₹) &amp; Comm (%)</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={newStaff.monthlySalary}
                    onChange={(e) => setNewStaff({ ...newStaff, monthlySalary: e.target.value })}
                    placeholder="Salary ₹"
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-bold"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={newStaff.commissionPercent}
                    onChange={(e) =>
                      setNewStaff({ ...newStaff, commissionPercent: e.target.value })
                    }
                    placeholder="Comm %"
                    className="rounded-xl border border-[#E2ECEF] px-2.5 py-2 font-bold text-[#0B5D6B]"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[#475569]">Commission Conditions</label>
                <textarea
                  rows={2}
                  value={newStaff.commissionConditions}
                  onChange={(e) =>
                    setNewStaff({ ...newStaff, commissionConditions: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-[#E2ECEF] pt-3 text-xs">
              <button
                type="button"
                onClick={() => setShowAddStaff(false)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 font-bold text-white hover:opacity-95"
              >
                <Plus className="h-3.5 w-3.5" /> Create Staff &amp; HR Record
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
