"use client";

import React, { useCallback, useEffect, useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import {
  ClosingColumnGraph,
  ColumnBarItem,
  InteractiveDonutChart,
} from "@/components/CrmCharts";
import { ServiceLogo } from "@/components/ServiceLogos";
import {
  computeEndDateFromDuration,
  computeGstAndTotal,
  DEFAULT_DELIVERY_CHANNEL,
  DELIVERY_CHANNEL_OPTIONS,
  getTodayIsoDate,
  PAYMENT_MODE_OPTIONS,
  withCustomOption,
} from "@/lib/subscription-utils";
import {
  Search,
  Plus,
  X,
  AlertCircle,
  Download,
  RotateCcw,
  ArrowRight,
  Users,
  BellRing,
  CheckCircle2,
  Clock,
  BarChart3,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";

interface PackageItem {
  id: string;
  name: string;
  segment: string;
  durationLabel: string;
  durationDays: number;
  baseFee: number;
  gstRate: number;
}

interface ClientRow {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  profileImageUrl?: string | null;
  panMasked: string | null;
  status: string;
  isDraft: boolean;
  registrationSource: string;
  createdAt: string;
  subscriptions: Array<{
    packageName: string;
    segment: string;
    totalPayable: number;
    endDate: string | null;
    expiryReminderSentAt: string | null;
    expiryReminderCount: number;
    isPaused?: boolean;
    pausedRemainingDays?: number | null;
  }>;
  payments: Array<{ paymentStatus: string; amountPaid: number }>;
  kycRecords: Array<{ kraStatus: string | null; newKycStatus: string }>;
  agreements: Array<{ agreementCode: string; status: string }>;
}

interface ExpiryAnalytics {
  totalWithPlans: number;
  totalRenewalValue: number;
  remindersSentTotal: number;
  remindersSentDueWindow: number;
  remindersPendingDueWindow: number;
  buckets: ColumnBarItem[];
}

interface SummaryAnalytics {
  totalClients: number;
  activeCount: number;
  pendingPaymentCount: number;
  onboardingKycCount: number;
  signedCount: number;
  rejectedCount: number;
  totalPaidRevenue: number;
  bySegment: Array<{ segment: string; count: number; revenue: number }>;
}

function getExpiryDaysFromServer(endDateIso: string | null | undefined, serverUtcMs: number): number | null {
  if (!endDateIso || !serverUtcMs) return null;
  const parsed = new Date(endDateIso);
  if (Number.isNaN(parsed.getTime())) return null;
  const endUtc = Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
  return Math.ceil((endUtc - serverUtcMs) / (24 * 60 * 60 * 1000));
}

const QUICK_TABS = [
  { id: "ALL", label: "All Clients", status: "", payment: "", kyc: "" },
  { id: "REVIEW", label: "New / Review", status: "NEW_REGISTRATION", payment: "", kyc: "" },
  { id: "PAY_PENDING", label: "Payment Pending", status: "", payment: "PENDING", kyc: "" },
  { id: "PAN_PENDING", label: "PAN Pending", status: "PAN_PENDING", payment: "", kyc: "" },
  {
    id: "ESIGN_SENT",
    label: "Agreement Sent",
    status: "AGREEMENT_SENT_FOR_SIGNING",
    payment: "",
    kyc: "",
  },
  { id: "SIGNED", label: "Signed", status: "AGREEMENT_SIGNED", payment: "", kyc: "" },
  { id: "ACTIVE", label: "Active", status: "ACTIVE", payment: "", kyc: "" },
  { id: "REJECTED", label: "Rejected", status: "REJECTED", payment: "", kyc: "" },
] as const;

function csvCell(value: unknown): string {
  const s = String(value ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

function AdminClientsContent() {
  const searchParams = useSearchParams();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters hydrated from query parameters
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get("status") || "");
  const [packageFilter, setPackageFilter] = useState(() => searchParams.get("package") || "");
  const [paymentFilter, setPaymentFilter] = useState(
    () => searchParams.get("paymentStatus") || ""
  );
  const [kycFilter, setKycFilter] = useState(() => searchParams.get("kycStatus") || "");
  const [agreementFilter, setAgreementFilter] = useState(
    () => searchParams.get("agreementStatus") || ""
  );
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("");
  const [expiryAnalytics, setExpiryAnalytics] = useState<ExpiryAnalytics | null>(null);
  const [summaryAnalytics, setSummaryAnalytics] = useState<SummaryAnalytics | null>(null);
  const [showCharts, setShowCharts] = useState(true);
  const [serverUtcMs, setServerUtcMs] = useState(0);
  const [sendingReminders, setSendingReminders] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  // Excel / Google Sheet Import Modal
  const [showImport, setShowImport] = useState(false);
  const [importMode, setImportMode] = useState<"excel" | "google_sheet">("excel");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [sheetUrl, setSheetUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
    totalRows: number;
    errors: Array<{ rowNumber: number; reason: string }>;
  } | null>(null);

  // Add New Client Modal
  const [showAdd, setShowAdd] = useState(() => searchParams.get("new") === "1");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [clientCategory, setClientCategory] = useState("Individual");
  const [pkgId, setPkgId] = useState("");
  const [packageName, setPackageName] = useState("Nifty Options Research");
  const [segment, setSegment] = useState("Nifty Options");
  const [durationLabel, setDurationLabel] = useState("2 Months");
  const [commencementDate, setCommencementDate] = useState(() => getTodayIsoDate());
  const [endDate, setEndDate] = useState(() =>
    computeEndDateFromDuration(getTodayIsoDate(), "2 Months")
  );
  const [agreedFee, setAgreedFee] = useState("10000");
  const [gstAmount, setGstAmount] = useState("1800");
  const [totalPayable, setTotalPayable] = useState("11800");
  const [deliveryChannel, setDeliveryChannel] = useState<string>(DEFAULT_DELIVERY_CHANNEL);
  const [deliveryContact] = useState("");
  const [amountPaid, setAmountPaid] = useState("11800");
  const [paymentStatus, setPaymentStatus] = useState("PAID");
  const [paymentDate, setPaymentDate] = useState(() => getTodayIsoDate());
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [transactionReference, setTransactionReference] = useState("");
  const [sendPayLinkOnCreate, setSendPayLinkOnCreate] = useState(true);
  const [createPayGateway, setCreatePayGateway] = useState<"CASHFREE" | "PINELABS" | "BANK_WIRE">(
    "CASHFREE"
  );
  const [includeKycOnCreate, setIncludeKycOnCreate] = useState(true);

  const fetchClients = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      pageSize: "15",
      ...(search ? { search } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(packageFilter ? { package: packageFilter } : {}),
      ...(paymentFilter ? { paymentStatus: paymentFilter } : {}),
      ...(kycFilter ? { kycStatus: kycFilter } : {}),
      ...(agreementFilter ? { agreementStatus: agreementFilter } : {}),
      ...(expiryFilter ? { expiryWindow: expiryFilter } : {}),
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
    });
    try {
      const res = await fetch(`/api/admin/clients?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      setClients(json.clients || []);
      setExpiryAnalytics(json.expiryAnalytics || null);
      setSummaryAnalytics(json.summaryAnalytics || null);
      if (json.serverUtcMs) setServerUtcMs(Number(json.serverUtcMs));
      setTotalPages(json.pagination?.totalPages || 1);
      setTotal(json.pagination?.total || 0);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    statusFilter,
    packageFilter,
    paymentFilter,
    kycFilter,
    agreementFilter,
    expiryFilter,
    dateFrom,
    dateTo,
  ]);

  useEffect(() => {
    void fetchClients();
  }, [fetchClients]);

  useEffect(() => {
    fetch("/api/packages")
      .then((r) => r.json())
      .then((d) => {
        const list: PackageItem[] = d.packages || [];
        setPackages(list);
        if (list.length > 0 && !pkgId) {
          const p = list[0];
          setPkgId(p.id);
          setPackageName(p.name);
          setSegment(p.segment);
          setDurationLabel(p.durationLabel);
          const defaultStart = getTodayIsoDate();
          const computedEnd = computeEndDateFromDuration(defaultStart, p.durationLabel);
          if (computedEnd) setEndDate(computedEnd);
          const { gstAmount: gst, totalPayable: totalCalc } = computeGstAndTotal(
            p.baseFee,
            p.gstRate || 18
          );
          setAgreedFee(String(p.baseFee));
          setGstAmount(String(gst));
          setTotalPayable(String(totalCalc));
          setAmountPaid(String(totalCalc));
        }
      })
      .catch(() => {});
  }, [pkgId]);

  const handleSelectPackage = (id: string) => {
    setPkgId(id);
    const p = packages.find((item) => item.id === id);
    if (p) {
      setPackageName(p.name);
      setSegment(p.segment);
      setDurationLabel(p.durationLabel);
      const start = commencementDate || getTodayIsoDate();
      if (!commencementDate) setCommencementDate(start);
      const computedEnd = computeEndDateFromDuration(start, p.durationLabel);
      if (computedEnd) setEndDate(computedEnd);
      const { gstAmount: gst, totalPayable: totalCalc } = computeGstAndTotal(
        p.baseFee,
        p.gstRate || 18
      );
      setAgreedFee(String(p.baseFee));
      setGstAmount(String(gst));
      setTotalPayable(String(totalCalc));
      setAmountPaid(String(totalCalc));
    }
  };

  const submitNewClient = async (isDraft: boolean) => {
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobile,
          email,
          address,
          clientCategory,
          registrationSource: "ADMIN_PANEL",
          isDraft,
          packageId: pkgId || null,
          packageName,
          segment,
          durationLabel,
          commencementDate: commencementDate || null,
          endDate: endDate || null,
          agreedFee: Number(agreedFee),
          gstAmount: Number(gstAmount),
          totalPayable: Number(totalPayable),
          deliveryChannel,
          deliveryContact: deliveryContact || null,
          amountPaid: Number(amountPaid),
          paymentStatus,
          paymentDate: paymentDate || null,
          paymentMode,
          transactionReference,
          sendPaymentLink: paymentStatus !== "PAID" ? sendPayLinkOnCreate : false,
          paymentGateway: createPayGateway,
          includeKycLink: includeKycOnCreate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Failed to save client.");
      } else {
        setShowAdd(false);
        setFullName("");
        setMobile("");
        setEmail("");
        setDeliveryChannel(DEFAULT_DELIVERY_CHANNEL);
        setTransactionReference("");
        await fetchClients();
      }
    } catch {
      setFormError("Network error while creating client.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Registration ID",
      "Full Name",
      "Mobile",
      "Email",
      "Masked PAN",
      "Source",
      "Package",
      "Total Payable (INR)",
      "Amount Paid (INR)",
      "Payment Status",
      "Agreement Status",
      "Workflow Status",
      "Created At",
    ];
    const rows = clients.map((c) => [
      c.registrationId,
      c.fullName,
      c.mobile,
      c.email,
      c.panMasked || "",
      c.registrationSource,
      c.subscriptions[0]?.packageName || "",
      c.subscriptions[0]?.totalPayable ?? 0,
      c.payments[0]?.amountPaid ?? 0,
      c.payments[0]?.paymentStatus || "PENDING",
      c.agreements[0]?.status || "PENDING",
      c.status,
      new Date(c.createdAt).toLocaleDateString("en-IN"),
    ]);
    const csv = [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join(
      "\n"
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yourcompany-clients-${getTodayIsoDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setPackageFilter("");
    setPaymentFilter("");
    setKycFilter("");
    setAgreementFilter("");
    setExpiryFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasFilters = Boolean(
    search ||
      statusFilter ||
      packageFilter ||
      paymentFilter ||
      kycFilter ||
      agreementFilter ||
      expiryFilter ||
      dateFrom ||
      dateTo
  );

  const toggleExpiryFilter = (key: string) => {
    setExpiryFilter((prev) => (prev === key ? "" : key));
    setPage(1);
  };

  const handleSendBatchReminders = async () => {
    setSendingReminders(true);
    setReminderNotice(null);
    try {
      const res = await fetch("/api/admin/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) {
        setReminderNotice(json.error || "Failed to dispatch reminders.");
      } else {
        const sent = json.batch?.sent ?? 0;
        const skipped = json.batch?.skipped ?? 0;
        setReminderNotice(
          `Reminders dispatched: ${sent} sent (${skipped} already notified today).`
        );
        await fetchClients();
      }
    } catch {
      setReminderNotice("Network error while dispatching renewal reminders.");
    } finally {
      setSendingReminders(false);
    }
  };

  const remainingComputed = Math.max(0, Number(totalPayable || 0) - Number(amountPaid || 0));

  return (
    <AdminShell>
      {/* Header */}
      <AdminPageHeader
        title="Client Operations Hub"
        badge={`${total} Records`}
        badgePulse
        description="Filter by compliance stage, verify fee settlement, or manage individual onboarding dossiers. PAN remains masked in list views."
        actions={
          <>
            <button
              type="button"
              disabled={clients.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-xs transition hover:bg-[#F4FAFB] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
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
                setImportError(null);
                setImportResult(null);
                setShowImport(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-3.5 py-2 text-xs font-bold text-[#0B5D6B] shadow-xs transition hover:bg-[#D2F0F6]"
            >
              <ServiceLogo service="google_sheets" size={15} />
              <ServiceLogo service="excel" size={15} />
              <span>Import Sheet / Excel</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5" /> Add New Client
            </button>
          </>
        }
      />

      {/* TOP 6-CARD KPI INTELLIGENCE STRIP */}
      {(() => {
        const sa = summaryAnalytics || {
          totalClients: total,
          activeCount: clients.filter((c) => c.status === "ACTIVE").length,
          pendingPaymentCount: clients.filter((c) => c.payments[0]?.paymentStatus === "PENDING").length,
          onboardingKycCount: clients.filter(
            (c) => !["ACTIVE", "AGREEMENT_SIGNED", "REJECTED"].includes(c.status)
          ).length,
          signedCount: clients.filter((c) => c.status === "AGREEMENT_SIGNED").length,
          rejectedCount: clients.filter((c) => c.status === "REJECTED").length,
          totalPaidRevenue: clients.reduce(
            (acc, c) =>
              acc + (c.payments[0]?.paymentStatus === "PAID" ? Number(c.payments[0]?.amountPaid || 0) : 0),
            0
          ),
          bySegment: [],
        };
        const due5Count = expiryAnalytics?.buckets.find((b) => b.key === "DUE_5D")?.count || 0;
        const expiredCount = expiryAnalytics?.buckets.find((b) => b.key === "EXPIRED")?.count || 0;
        const dueOrExpired = due5Count + expiredCount;
        const totalPlans = Math.max(1, expiryAnalytics?.totalWithPlans || sa.totalClients || 1);
        const activePct = Math.round((sa.activeCount / Math.max(1, sa.totalClients)) * 100);
        const sentPct =
          due5Count > 0
            ? Math.round(((expiryAnalytics?.remindersSentDueWindow || 0) / due5Count) * 100)
            : 0;
        const pendingPct =
          due5Count > 0
            ? Math.round(((expiryAnalytics?.remindersPendingDueWindow || 0) / due5Count) * 100)
            : 0;
        const expiredPct = Math.round((expiredCount / totalPlans) * 100);
        const SEG_COLORS = ["#0B5D6B", "#45C4D6", "#059669", "#084853", "#64748B", "#64748b"];

        return (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-6">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter(statusFilter === "ACTIVE" ? "" : "ACTIVE");
                  setPage(1);
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  statusFilter === "ACTIVE"
                    ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
                    : "border-[#E2ECEF] bg-[#E6F7FA] hover:border-[#45C4D6]"
                }`}
              >
                <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5" /> Active Verified
                </p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
                  {sa.activeCount}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                  {activePct}% of {sa.totalClients} total
                </p>
              </button>

              <button
                type="button"
                onClick={() => toggleExpiryFilter("DUE_5D")}
                className={`rounded-2xl border p-4 text-left transition ${
                  expiryFilter === "DUE_5D"
                    ? "border-[#E11D48] bg-[#FFF1F2] ring-2 ring-[#E11D48]/30"
                    : "border-[#E2ECEF] bg-white hover:border-[#E11D48]/30"
                }`}
              >
                <p className="flex items-center gap-1 text-[11px] font-bold text-[#E11D48] uppercase">
                  <Clock className="h-3.5 w-3.5" /> Expiry Alert
                </p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
                  {dueOrExpired}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#E11D48]">
                  {due5Count} in 0-5d · {expiredCount} expired
                </p>
              </button>

              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold text-[#0B5D6B] uppercase">
                  <TrendingUp className="h-3.5 w-3.5" /> Plan Value
                </p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
                  ₹{(expiryAnalytics?.totalRenewalValue ?? 0).toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  {expiryAnalytics?.totalWithPlans ?? 0} subscribed plans
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-4">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Settled Fee</p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0F172A]">
                  ₹{sa.totalPaidRevenue.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Verified GST-inclusive fee
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPaymentFilter(paymentFilter === "PENDING" ? "" : "PENDING");
                  setPage(1);
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  paymentFilter === "PENDING"
                    ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
                    : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
                }`}
              >
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">Payment Due</p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B5D6B]">
                  {sa.pendingPaymentCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  {sa.onboardingKycCount} in KYC queue
                </p>
              </button>

              <button
                type="button"
                onClick={() => toggleExpiryFilter("REMINDER_SENT")}
                className={`rounded-2xl border p-4 text-left transition ${
                  expiryFilter === "REMINDER_SENT"
                    ? "border-[#45C4D6] bg-[#E6F7FA] ring-2 ring-[#45C4D6]"
                    : "border-[#E2ECEF] bg-white hover:border-[#45C4D6]"
                }`}
              >
                <p className="text-[11px] font-semibold text-[#64748B] uppercase">
                  Reminders Sent
                </p>
                <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#E11D48]">
                  {expiryAnalytics?.remindersSentTotal ?? 0}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  {expiryAnalytics?.remindersPendingDueWindow ?? 0} due in 0-5d
                </p>
              </button>
            </div>

            {/* 3-COLUMN VISUAL INTELLIGENCE ANALYTICS ROW */}
            {showCharts && expiryAnalytics && (
              <div className="mt-5 space-y-4">
                <div className="grid gap-5 lg:grid-cols-3">
                  <InteractiveDonutChart
                    title="Client Lifecycle Status Pie"
                    subtitle="Click any slice to filter clients by KYC & verification state."
                    centerValue={sa.totalClients}
                    centerLabel="Total Clients"
                    activeKey={statusFilter}
                    onSelect={(k) => {
                      setStatusFilter(statusFilter === k ? "" : k);
                      setPage(1);
                    }}
                    slices={[
                      {
                        key: "ACTIVE",
                        label: "Active Verified",
                        value: sa.activeCount,
                        sublabel: "Live advisory",
                        color: "#059669",
                      },
                      {
                        key: "AGREEMENT_SIGNED",
                        label: "Agreement Signed",
                        value: sa.signedCount,
                        sublabel: "Ready to activate",
                        color: "#0B5D6B",
                      },
                      {
                        key: "PAN_PENDING",
                        label: "KYC / Onboarding",
                        value: sa.onboardingKycCount,
                        sublabel: "Pending docs",
                        color: "#E11D48",
                      },
                      {
                        key: "REJECTED",
                        label: "Rejected / Halted",
                        value: sa.rejectedCount,
                        sublabel: "Compliance hold",
                        color: "#E11D48",
                      },
                    ]}
                  />

                  <InteractiveDonutChart
                    title="Advisory Segment Distribution"
                    subtitle="Click a market segment slice to filter subscribed clients."
                    centerValue={expiryAnalytics.totalWithPlans}
                    centerLabel="Subscriptions"
                    activeKey={packageFilter}
                    onSelect={(k) => {
                      setPackageFilter(packageFilter === k ? "" : k);
                      setPage(1);
                    }}
                    slices={sa.bySegment.map((seg, idx) => ({
                      key: seg.segment,
                      label: seg.segment,
                      value: seg.count,
                      sublabel: `₹${(seg.revenue / 1000).toFixed(0)}k`,
                      color: SEG_COLORS[idx % SEG_COLORS.length],
                    }))}
                  />

                  <ClosingColumnGraph
                    title="Plan Expiry & Renewal Pipeline"
                    subtitle="Clients & ₹ subscription value across expiry buckets (click to filter)."
                    bars={expiryAnalytics.buckets.map((b) => ({
                      ...b,
                      filterKey: b.key,
                    }))}
                    activeFilter={expiryFilter}
                    onSelect={toggleExpiryFilter}
                  />
                </div>

                {/* Compact Expiry Reminder & Renewal Monitor Bar */}
                <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        5-Day Auto Renewal Reminder &amp; Follow-up Monitor
                      </h3>
                      <p className="text-[11px] text-[#64748B]">
                        Click any progress pill to filter due or expired clients in the table below.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {reminderNotice ? (
                        <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-semibold text-[#0B5D6B]">
                          {reminderNotice}
                        </span>
                      ) : expiryFilter ? (
                        <span className="rounded-full bg-[#F4FAFB] px-3 py-1 text-[11px] font-semibold text-[#475569]">
                          Filter: {expiryFilter.replace(/_/g, " ")}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        disabled={sendingReminders}
                        onClick={handleSendBatchReminders}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#084853] disabled:opacity-60"
                      >
                        <BellRing className="h-3.5 w-3.5" />
                        {sendingReminders ? "Sending..." : "Send 5-Day Expiry Reminders"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-3.5 grid gap-3 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => toggleExpiryFilter("REMINDER_DUE")}
                      className={`rounded-xl border p-3 text-left transition ${
                        expiryFilter === "REMINDER_DUE"
                          ? "border-[#E11D48] bg-[#FFF1F2] ring-1 ring-[#E11D48]"
                          : "border-[#E2ECEF] bg-[#F4FAFB] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="flex items-center gap-1.5 text-[#0F172A]">
                          <Clock className="h-3.5 w-3.5 text-[#E11D48]" />
                          0–5d Reminder Pending
                        </span>
                        <span className="tabular-nums text-[#E11D48]">
                          {expiryAnalytics.remindersPendingDueWindow} / {due5Count} due
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E2ECEF]/70">
                        <div
                          className="h-full rounded-full bg-[#45C4D6] transition-all duration-300"
                          style={{
                            width: `${Math.max(
                              pendingPct,
                              expiryAnalytics.remindersPendingDueWindow > 0 ? 10 : 0
                            )}%`,
                          }}
                        />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpiryFilter("REMINDER_SENT")}
                      className={`rounded-xl border p-3 text-left transition ${
                        expiryFilter === "REMINDER_SENT"
                          ? "border-[#45C4D6] bg-[#E6F7FA] ring-1 ring-[#0B5D6B]"
                          : "border-[#E2ECEF] bg-[#F4FAFB] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="flex items-center gap-1.5 text-[#0F172A]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0B5D6B]" />
                          Reminders Dispatched
                        </span>
                        <span className="tabular-nums text-[#0B5D6B]">
                          {expiryAnalytics.remindersSentDueWindow} in 0–5d ·{" "}
                          {expiryAnalytics.remindersSentTotal} total
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E2ECEF]/70">
                        <div
                          className="h-full rounded-full bg-[#0B5D6B] transition-all duration-300"
                          style={{
                            width: `${Math.max(
                              sentPct,
                              expiryAnalytics.remindersSentDueWindow > 0 ? 10 : 0
                            )}%`,
                          }}
                        />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpiryFilter("EXPIRED")}
                      className={`rounded-xl border p-3 text-left transition ${
                        expiryFilter === "EXPIRED"
                          ? "border-[#E11D48] bg-[#FFF1F2] ring-1 ring-[#E11D48]"
                          : "border-[#E2ECEF] bg-[#F4FAFB] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="flex items-center gap-1.5 text-[#0F172A]">
                          <AlertCircle className="h-3.5 w-3.5 text-[#E11D48]" />
                          Expired Follow-ups
                        </span>
                        <span className="tabular-nums text-[#E11D48]">
                          {expiredCount} clients ({expiredPct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E2ECEF]/70">
                        <div
                          className="h-full rounded-full bg-[#E11D48] transition-all duration-300"
                          style={{ width: `${Math.max(expiredPct, expiredCount > 0 ? 10 : 0)}%` }}
                        />
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Quick Workflow Stage Pills (Horizontal Scroll on Mobile) */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
        {QUICK_TABS.map((tab) => {
          const isActive =
            statusFilter === tab.status &&
            paymentFilter === tab.payment &&
            kycFilter === tab.kyc &&
            expiryFilter !== "PAUSED";
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.status);
                setPaymentFilter(tab.payment);
                setKycFilter(tab.kyc);
                if (expiryFilter === "PAUSED") setExpiryFilter("");
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                isActive
                  ? "bg-[#0B5D6B] text-white shadow-xs"
                  : "border border-[#E2ECEF] bg-white text-[#475569] hover:border-[#E2ECEF] hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => toggleExpiryFilter("PAUSED")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
            expiryFilter === "PAUSED"
              ? "bg-[#E11D48] text-white shadow-xs"
              : "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48] hover:bg-[#FFF1F2]"
          }`}
        >
          Paused Plans
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E6F7FA] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20 hover:bg-[#E6F7FA]"
          >
            <RotateCcw className="h-3 w-3" /> Clear All
          </button>
        )}
      </div>

      {/* Search & Multi-Attribute Filters */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:gap-3 sm:p-4 lg:grid-cols-4">
        <div className="relative col-span-2">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Name, Mobile, Email or Registration ID..."
            className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2 pr-3 pl-9 text-sm transition focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={packageFilter}
          onChange={(e) => {
            setPackageFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-sm text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
        >
          <option value="">All Packages</option>
          {packages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => {
            setPaymentFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-sm text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
        >
          <option value="">All Payment Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="PARTIAL">PARTIAL</option>
          <option value="PAID">PAID</option>
          <option value="FAILED">FAILED</option>
        </select>

        <select
          value={kycFilter}
          onChange={(e) => {
            setKycFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-sm text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
        >
          <option value="">All KYC Statuses</option>
          <option value="COMPLETED">KYC COMPLETED</option>
          <option value="PENDING">KYC PENDING</option>
          <option value="IN_PROGRESS">NEW KYC IN PROGRESS</option>
          <option value="PENDING_MANUAL_VERIFICATION">MANUAL VERIFICATION</option>
        </select>

        <select
          value={agreementFilter}
          onChange={(e) => {
            setAgreementFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-sm text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
        >
          <option value="">All Agreement Statuses</option>
          <option value="GENERATED">GENERATED</option>
          <option value="SENT_FOR_SIGNING">SENT FOR SIGNING</option>
          <option value="SIGNED">SIGNED</option>
          <option value="FAILED">FAILED</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-sm text-[#475569]"
          title="Registration Date From"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E2ECEF] px-3 py-2 text-sm text-[#475569]"
          title="Registration Date To"
        />
      </div>

      {/* Data View: Mobile Cards + Desktop Table */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        {/* Mobile Client Cards */}
        <div className="divide-y divide-[#E2ECEF] md:hidden">
          {loading ? (
            <p className="px-4 py-10 text-center text-xs text-[#64748B]">
              Loading client dossiers...
            </p>
          ) : clients.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Users className="mx-auto h-7 w-7 text-[#E2ECEF]" />
              <p className="mt-2 text-sm font-semibold text-[#475569]">
                No matching client records found
              </p>
            </div>
          ) : (
            clients.map((c) => {
              const totalFee = Number(c.subscriptions[0]?.totalPayable || 0);
              const paidFee = Number(c.payments[0]?.amountPaid || 0);
              const pct =
                totalFee > 0 ? Math.min(100, Math.round((paidFee / totalFee) * 100)) : 0;
              return (
                <div key={c.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0B5D6B] text-[11px] font-bold text-[#E6F7FA]">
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
                          <p className="truncate text-sm font-bold text-[#0F172A]">{c.fullName}</p>
                          {c.isDraft && (
                            <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#084853]">
                              DRAFT
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                          {c.registrationId} · {c.mobile}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-[#F4FAFB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569]">
                      {c.panMasked || "NO PAN"}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-[#475569]">
                      {c.subscriptions[0]?.packageName || "No package"}
                    </span>
                    <span className="tabular-nums shrink-0 font-semibold text-[#0F172A]">
                      ₹{paidFee.toLocaleString("en-IN")} / ₹{totalFee.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F4FAFB]">
                    <div
                      className="h-full rounded-full bg-[#0B5D6B]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={c.status} />
                    {c.subscriptions[0]?.isPaused && (
                      <span className="rounded-md bg-[#FFF1F2] px-2 py-0.5 text-[10px] font-extrabold text-[#E11D48] ring-1 ring-[#E11D48]/30">
                        PLAN PAUSED ({c.subscriptions[0]?.pausedRemainingDays ?? 0}d saved)
                      </span>
                    )}
                    <StatusBadge status={c.payments[0]?.paymentStatus || "PENDING"} />
                    <StatusBadge status={c.agreements[0]?.status || "PENDING"} />
                  </div>

                  <Link
                    href={`/admin/clients/${c.id}`}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2 text-xs font-semibold text-white"
                  >
                    Manage Client <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
              <tr>
                <th className="px-4 py-3.5">Client & Reg ID</th>
                <th className="px-4 py-3.5">Masked PAN</th>
                <th className="px-4 py-3.5">Subscription & Collection</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Agreement</th>
                <th className="px-4 py-3.5">Workflow Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                    Loading client dossiers...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <Users className="mx-auto h-8 w-8 text-[#E2ECEF]" />
                    <p className="mt-2 text-sm font-semibold text-[#475569]">
                      No matching client records found
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Try clearing active filters or register a new advisory client.
                    </p>
                  </td>
                </tr>
              ) : (
                clients.map((c) => {
                  const totalFee = Number(c.subscriptions[0]?.totalPayable || 0);
                  const paidFee = Number(c.payments[0]?.amountPaid || 0);
                  const pct =
                    totalFee > 0 ? Math.min(100, Math.round((paidFee / totalFee) * 100)) : 0;
                  const initials = c.fullName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase() || "")
                    .join("");

                  return (
                    <tr key={c.id} className="transition hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0B5D6B] text-[11px] font-bold text-[#E6F7FA]">
                            {c.profileImageUrl ? (
                              <Image
                                src={c.profileImageUrl}
                                alt={c.fullName}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              initials || "CL"
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                href={`/admin/clients/${c.id}`}
                                className="font-semibold text-[#0F172A] hover:underline"
                              >
                                {c.fullName}
                              </Link>
                              {c.isDraft && (
                                <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#084853]">
                                  DRAFT
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              <span className="font-mono font-semibold text-[#475569]">
                                {c.registrationId}
                              </span>{" "}
                              · {c.mobile} · {c.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md bg-[#F4FAFB] px-2 py-1 font-mono text-[11px] font-semibold text-[#475569]">
                          {c.panMasked || "PENDING"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0F172A]">
                          {c.subscriptions[0]?.packageName || "—"}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#F4FAFB]">
                            <div
                              className="h-full rounded-full bg-[#0B5D6B]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-[11px] text-[#64748B]">
                            ₹{paidFee.toLocaleString("en-IN")} / ₹
                            {totalFee.toLocaleString("en-IN")}
                          </span>
                        </div>
                        {(() => {
                          const sub = c.subscriptions[0];
                          if (sub?.isPaused) {
                            return (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                <span className="inline-flex rounded-md bg-[#FFF1F2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#E11D48] ring-1 ring-[#E11D48]/30">
                                  PAUSED · {sub.pausedRemainingDays ?? 0}d left saved
                                </span>
                              </div>
                            );
                          }
                          const days = getExpiryDaysFromServer(sub?.endDate, serverUtcMs);
                          if (days === null) return null;
                          const badgeTone =
                            days < 0
                              ? "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]"
                              : days <= 5
                              ? "bg-[#E6F7FA] text-[#084853] ring-[#E2ECEF]"
                              : days <= 15
                              ? "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]"
                              : "bg-[#E6F7FA] text-[#0B5D6B] ring-[#E2ECEF]";
                          const label =
                            days < 0
                              ? `Expired ${Math.abs(days)}d ago`
                              : days === 0
                              ? "Expires today"
                              : `Expires in ${days}d`;
                          return (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                              <span
                                className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${badgeTone}`}
                              >
                                {label}
                              </span>
                              {(sub?.expiryReminderCount || 0) > 0 && (
                                <span className="inline-flex rounded-md bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                                  Reminded ×{sub.expiryReminderCount}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={c.payments[0]?.paymentStatus || "PENDING"} />
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={c.agreements[0]?.status || "PENDING"} />
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={c.status} />
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/admin/clients/${c.id}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#F4FAFB] px-3 py-1.5 font-semibold text-[#0B5D6B] transition hover:bg-[#084853] hover:text-white"
                        >
                          Manage <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#E2ECEF] bg-[#F4FAFB] px-4 py-3 text-xs text-[#475569]">
          <span className="tabular-nums font-medium">
            Page {page} of {totalPages} · {total} total records
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1 font-medium transition hover:bg-[#F4FAFB] disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1 font-medium transition hover:bg-[#F4FAFB] disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add New Client Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-[#E2ECEF]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2ECEF] bg-[#0B5D6B] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">Add New Client (Admin Onboarding)</h2>
                <p className="text-xs text-[#E2ECEF]">
                  Auto-computes End Date & 18% GST schedule immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1 text-[#E2ECEF] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              {formError && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-sm text-[#E11D48]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-6 text-sm">
                {/* Client Info */}
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-4">
                  <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
                    Client Identity
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      placeholder="Full Legal Name *"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                    />
                    <input
                      placeholder="10-Digit Mobile *"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                    />
                    <input
                      placeholder="Email Address *"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                    />
                    <select
                      value={clientCategory}
                      onChange={(e) => setClientCategory(e.target.value)}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                    >
                      <option value="Individual">Individual</option>
                      <option value="HUF">HUF</option>
                      <option value="Non-individual">Non-individual</option>
                      <option value="Accredited Investor">Accredited Investor</option>
                      <option value="Institutional">Institutional</option>
                      <option value="QIB">QIB</option>
                    </select>
                    <input
                      placeholder="Address (optional)"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 sm:col-span-2"
                    />
                  </div>
                </div>

                {/* Package Info */}
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-4">
                  <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
                    Package & Subscription Schedule
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <select
                      value={pkgId}
                      onChange={(e) => handleSelectPackage(e.target.value)}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 sm:col-span-2"
                    >
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.segment})
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Duration (e.g. 2 Months)"
                      value={durationLabel}
                      onChange={(e) => {
                        const nextDuration = e.target.value;
                        setDurationLabel(nextDuration);
                        const computedEnd = computeEndDateFromDuration(
                          commencementDate,
                          nextDuration
                        );
                        if (computedEnd) setEndDate(computedEnd);
                      }}
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                    />
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        Commencement Date
                      </label>
                      <input
                        type="date"
                        value={commencementDate}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          setCommencementDate(nextStart);
                          const computedEnd = computeEndDateFromDuration(
                            nextStart,
                            durationLabel
                          );
                          if (computedEnd) setEndDate(computedEnd);
                        }}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        Subscription End Date
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        Delivery Channel
                      </label>
                      <select
                        value={deliveryChannel}
                        onChange={(e) => setDeliveryChannel(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      >
                        {withCustomOption(DELIVERY_CHANNEL_OPTIONS, deliveryChannel).map(
                          (option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">Agreed Fee (₹)</label>
                      <input
                        type="number"
                        value={agreedFee}
                        onChange={(e) => {
                          const nextFee = e.target.value;
                          setAgreedFee(nextFee);
                          const { gstAmount: calcGst, totalPayable: calcTotal } =
                            computeGstAndTotal(nextFee);
                          setGstAmount(String(calcGst));
                          setTotalPayable(String(calcTotal));
                        }}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        GST / Statutory (₹) — 18% Auto
                      </label>
                      <input
                        type="number"
                        value={gstAmount}
                        onChange={(e) => {
                          setGstAmount(e.target.value);
                          const f = Number(agreedFee || 0);
                          const g = Number(e.target.value || 0);
                          setTotalPayable(String(Math.round((f + g) * 100) / 100));
                        }}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        Total Payable (₹)
                      </label>
                      <input
                        type="number"
                        value={totalPayable}
                        onChange={(e) => setTotalPayable(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 font-bold text-[#0F172A]"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Info */}
                <div className="rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] p-4">
                  <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
                    Payment Settlement
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">Amount Paid (₹)</label>
                      <input
                        type="number"
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">Payment Status</label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PARTIAL">PARTIAL</option>
                        <option value="PAID">PAID</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">Payment Date</label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">Payment Mode</label>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      >
                        {withCustomOption(PAYMENT_MODE_OPTIONS, paymentMode).map((mode) => (
                          <option key={mode} value={mode}>
                            {mode}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        Transaction Reference
                      </label>
                      <input
                        placeholder="TXN123456"
                        value={transactionReference}
                        onChange={(e) => setTransactionReference(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#64748B]">
                        Remaining Balance
                      </label>
                      <input
                        disabled
                        value={`₹${remainingComputed.toLocaleString("en-IN")}`}
                        className="tabular-nums mt-1 w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 font-semibold text-[#475569]"
                      />
                    </div>
                  </div>
                  {paymentStatus !== "PAID" && remainingComputed > 0 && (
                    <div className="mt-3 grid gap-3 border-t border-[#E2ECEF]/80 pt-3 text-xs sm:grid-cols-3">
                      <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#475569]">
                        <input
                          type="checkbox"
                          checked={sendPayLinkOnCreate}
                          onChange={(e) => setSendPayLinkOnCreate(e.target.checked)}
                          className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B]"
                        />
                        Auto-send Payment Link
                      </label>
                      <select
                        value={createPayGateway}
                        onChange={(e) =>
                          setCreatePayGateway(
                            e.target.value as "CASHFREE" | "PINELABS" | "BANK_WIRE"
                          )
                        }
                        className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-semibold"
                      >
                        <option value="CASHFREE">Cashfree Link</option>
                        <option value="PINELABS">PineLabs Link</option>
                        <option value="BANK_WIRE">Company Bank Wire</option>
                      </select>
                      <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#475569]">
                        <input
                          type="checkbox"
                          checked={includeKycOnCreate}
                          onChange={(e) => setIncludeKycOnCreate(e.target.checked)}
                          className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B]"
                        />
                        Send with KYC Link
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#E2ECEF] pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitNewClient(true)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitNewClient(false)}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Save & Approve Client"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import Clients via Excel or Google Sheet Modal */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
              <div className="flex items-center gap-2">
                <ServiceLogo service={importMode === "google_sheet" ? "google_sheets" : "excel"} size={22} />
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Import Clients from Excel / Google Sheet
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setImportMode("excel");
                  setImportError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                  importMode === "excel"
                    ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                    : "border-[#E2ECEF] text-[#475569] hover:bg-[#F4FAFB]"
                }`}
              >
                <ServiceLogo service="excel" size={18} /> Excel / CSV Upload
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMode("google_sheet");
                  setImportError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                  importMode === "google_sheet"
                    ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                    : "border-[#E2ECEF] text-[#475569] hover:bg-[#F4FAFB]"
                }`}
              >
                <ServiceLogo service="google_sheets" size={18} /> Google Sheet URL
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setImporting(true);
                setImportError(null);
                setImportResult(null);
                try {
                  let res: Response;
                  if (importMode === "excel") {
                    if (!importFile) {
                      setImportError("Please select an .xlsx, .xls, or .csv file.");
                      setImporting(false);
                      return;
                    }
                    const fd = new FormData();
                    fd.append("file", importFile);
                    res = await fetch("/api/admin/clients/import", { method: "POST", body: fd });
                  } else {
                    res = await fetch("/api/admin/clients/import", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ mode: "google_sheet", sheetUrl }),
                    });
                  }
                  const j = await res.json();
                  if (!res.ok) {
                    setImportError(j.error || "Import failed.");
                  } else {
                    setImportResult(j);
                    await fetchClients();
                  }
                } catch {
                  setImportError("Network error during client import.");
                } finally {
                  setImporting(false);
                }
              }}
              className="mt-4 space-y-4"
            >
              {importMode === "excel" ? (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#475569]">
                      Select Excel (.xlsx / .xls) or CSV File
                    </label>
                    <a
                      href="/api/admin/clients/import?template=1"
                      download="yourcompany-clients-import-template.xlsx"
                      className="text-[11px] font-bold text-[#0B5D6B] hover:underline"
                    >
                      Download Sample .xlsx Template
                    </a>
                  </div>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] p-2.5 text-xs"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-[#475569]">
                    Google Sheet Link (Anyone with link can view)
                  </label>
                  <input
                    type="url"
                    required
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs focus:border-[#0B5D6B] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Columns: Full Name, Mobile, Email, PAN, DOB, Address, Package Name, Segment, Total Payable, Amount Paid, Payment Status.
                  </p>
                </div>
              )}

              {importError && (
                <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-medium text-[#E11D48]">
                  {importError}
                </div>
              )}

              {importResult && (
                <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3.5 text-xs text-[#084853]">
                  <p className="font-extrabold">
                    Imported {importResult.imported} clients ({importResult.skipped} skipped,{" "}
                    {importResult.totalRows} total rows).
                  </p>
                  {importResult.errors.length > 0 && (
                    <ul className="mt-2 max-h-24 space-y-1 overflow-y-auto text-[11px] text-[#475569]">
                      {importResult.errors.map((er, i) => (
                        <li key={i}>
                          Row {er.rowNumber}: {er.reason}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-[#E2ECEF] pt-3">
                <button
                  type="button"
                  onClick={() => setShowImport(false)}
                  className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {importing ? "Importing..." : "Run Client Import"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminClientsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#64748B]">Loading...</div>}>
      <AdminClientsPageRouter />
    </Suspense>
  );
}

function AdminClientsPageRouter() {
  const sp = useSearchParams();
  return <AdminClientsContent key={sp.toString()} />;
}
