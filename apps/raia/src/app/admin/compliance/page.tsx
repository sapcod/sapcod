"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import type { SebiRaComplianceProfile } from "@/lib/crm-and-compliance";
import {
  ShieldCheck,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  CheckCircle2,
  Plus,
} from "lucide-react";

interface ComplianceSnapshot {
  generatedAt: string;
  readinessScore: number;
  activeClientCount: number;
  depositSlab: { slabLabel: string; requiredAmount: number };
  profile: SebiRaComplianceProfile;
  checklist: Array<{ pillar: string; status: string; detail: string }>;
  staffNism: Array<{
    id: string;
    fullName: string;
    role: string;
    staffLevel: number;
    department: string;
    nismCertNumber: string;
    nismValidTill: string;
    nismStatus: string;
  }>;
  clientAuditRows: Array<{
    clientId: string;
    registrationId: string;
    fullName: string;
    category: string;
    panMasked: string;
    panVerified: boolean;
    kraStatus: string;
    kycCompleted: boolean;
    agreementCode: string;
    agreementSigned: boolean;
    mitcConsentedAt: string;
    firstPaidAt: string;
    annualBaseFeePaid: number;
    capLimit: number;
    capCompliant: boolean;
    complianceVerdict: string;
  }>;
  researchRecords: Array<{
    id: string;
    reportCode: string;
    symbol: string;
    segment: string;
    action: string;
    title: string;
    rationaleSummary: string;
    signedByAnalyst: string;
    recommendationDate: string;
    retentionUntil: string;
    disclosuresAdded: boolean;
    channelArchiveRef?: string | null;
  }>;
  publishedReportCodes?: string[];
  personalTrades: Array<{
    id: string;
    traderName: string;
    relation: string;
    symbol: string;
    exchange: string;
    action: string;
    quantity: number;
    tradeValue: number;
    tradeDate: string;
    restrictionCheckStatus: string;
    matchedTipCode?: string | null;
  }>;
  complaints: Array<{
    id: string;
    complaintMonth: string;
    source: string;
    complainantName: string;
    receivedDate: string;
    subject: string;
    status: string;
  }>;
  monthlyComplaints: Array<{
    month: string;
    pendingStart: number;
    received: number;
    resolved: number;
    pendingEnd: number;
  }>;
  ads: Array<{
    id: string;
    title: string;
    platform: string;
    publishedDate: string;
    raasbApprovalRef?: string | null;
    approvalStatus: string;
    standardDisclaimerOk: boolean;
    noGuaranteedReturnOk: boolean;
    aiToolsDisclosed: boolean;
  }>;
  filings: Array<{
    id: string;
    filingType: string;
    periodLabel: string;
    dueDate: string;
    filedDate?: string | null;
    auditorName?: string | null;
    auditorQualification?: string | null;
    auditorMembershipNo?: string | null;
    status: string;
    publishedOnWebsite: boolean;
    sharedWithClients: boolean;
  }>;
}

type TabKey = "overview" | "clients" | "research" | "trades" | "complaints_ads" | "filings";

export default function AdminCompliancePage() {
  const [snap, setSnap] = useState<ComplianceSnapshot | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");
  const [exportYear, setExportYear] = useState(String(new Date().getFullYear()));
  const [exportHalf, setExportHalf] = useState("ALL");
  const [profileForm, setProfileForm] = useState<SebiRaComplianceProfile | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Forms
  const [rrForm, setRrForm] = useState({
    symbol: "",
    segment: "INDEX_FO",
    actionSide: "BUY",
    title: "",
    rationaleSummary: "",
    signedByAnalyst: "Your Company Desk",
    recommendationDate: new Date().toISOString().slice(0, 10),
    disclosuresAdded: true,
    publishToWebsite: true,
    channelArchiveRef: "",
  });

  const [ptForm, setPtForm] = useState({
    traderName: "Your Company Desk",
    relation: "SELF",
    panMasked: "",
    symbol: "",
    exchange: "NSE",
    tradeAction: "BUY",
    quantity: "",
    tradeValue: "",
    tradeDate: new Date().toISOString().slice(0, 10),
    approvalReference: "",
  });

  const [compForm, setCompForm] = useState({
    source: "DIRECT",
    complainantName: "",
    contactRef: "",
    receivedDate: new Date().toISOString().slice(0, 10),
    subject: "",
  });

  const [adForm, setAdForm] = useState({
    title: "",
    platform: "YOUTUBE",
    publishedDate: new Date().toISOString().slice(0, 10),
    raasbApprovalRef: "",
    approvalStatus: "APPROVED",
    standardDisclaimerOk: true,
    noGuaranteedReturnOk: true,
    aiToolsDisclosed: false,
    assetUrlOrRef: "",
  });

  const [filingForm, setFilingForm] = useState({
    filingType: "ANNUAL_AUDIT_REG_25_3",
    periodLabel: "FY 2025-26",
    dueDate: "2026-09-30",
    filedDate: "",
    auditorName: "",
    auditorQualification: "CA",
    auditorMembershipNo: "",
    status: "PENDING",
    publishedOnWebsite: false,
    sharedWithClients: false,
    acknowledgementRef: "",
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/compliance", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as ComplianceSnapshot;
      setSnap(data);
      setProfileForm(data.profile);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const submitCompliance = async (payload: Record<string, unknown>, okLabel: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Failed to save compliance entry.");
      else {
        setMsg(okLabel);
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <AdminPageHeader
        title="SEBI RA Compliance Center"
        badge="Reg 25(3) Audit"
        badgePulse
        description="Manage Registration, NISM XV, RAASB Deposit, Client MITC/Fee Cap, 5-Year Research Reports, 30-Day Trade Conflicts & Audit Downloads."
        actions={
          <>
            <a
              href="/api/admin/compliance/export?format=xlsx&section=all"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <FileSpreadsheet className="h-4 w-4" /> Download Complete Audit Excel (.xlsx)
            </a>
            <a
              href="/api/admin/compliance/export?format=pdf&section=all"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
            >
              <Download className="h-4 w-4" /> Download Complete Audit PDF
            </a>
          </>
        }
      />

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

      {/* Readiness Banner — Dashboard Deep Forest Emerald */}
      {snap && (
        <div className="mt-5 grid gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-white p-5 text-[#0F172A] shadow-sm lg:col-span-4">
            <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase">
              <ShieldCheck className="h-4 w-4" /> Audit Readiness Score
            </p>
            <p className="tabular-nums mt-2 text-4xl font-extrabold text-[#0F172A]">
              {snap.readinessScore}%
            </p>
            <p className="mt-1 text-xs text-[#475569]">
              Active Clients: <strong className="text-[#0F172A]">{snap.activeClientCount}</strong> · Deposit Slab:{" "}
              <strong className="text-[#0B5D6B]">{snap.depositSlab.slabLabel}</strong> (Min ₹
              {snap.depositSlab.requiredAmount.toLocaleString("en-IN")})
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:col-span-8">
            {snap.checklist.map((item) => (
              <div
                key={item.pillar}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-white p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0F172A]">{item.pillar}</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">{item.detail}</p>
                </div>
                {item.status === "COMPLIANT" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual SEBI Reg 25(3) Analytics Row */}
      {snap && (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <InteractiveDonutChart
            title="SEBI Pillar Compliance Ratio"
            subtitle="Audit readiness across mandatory Reg 25(3) checkpoints."
            centerValue={`${snap.readinessScore}%`}
            centerLabel="READY"
            slices={[
              {
                key: "COMPLIANT",
                label: "Compliant Pillars",
                value: snap.checklist.filter((i) => i.status === "COMPLIANT").length,
                color: "#059669",
              },
              {
                key: "ACTION",
                label: "Action Required",
                value: snap.checklist.filter((i) => i.status !== "COMPLIANT").length,
                color: "#E11D48",
              },
            ]}
          />

          <InteractiveDonutChart
            title="Client Onboarding & ₹1.51L Cap Audit"
            subtitle="KRA KYC + MITC + Fee Cap verification across fee-paying clients."
            centerValue={snap.clientAuditRows.length}
            centerLabel="CLIENTS"
            slices={[
              {
                key: "PASS",
                label: "Audit Compliant",
                value: snap.clientAuditRows.filter((r) => r.complianceVerdict === "COMPLIANT").length,
                color: "#059669",
              },
              {
                key: "PENDING",
                label: "Pending Checks",
                value: snap.clientAuditRows.filter((r) => r.complianceVerdict !== "COMPLIANT").length,
                color: "#E11D48",
              },
            ]}
          />

          <ClosingColumnGraph
            title="5-Year SEBI Records & Registers"
            subtitle="Retrievable archive records ready for RAASB / Auditor export."
            bars={[
              {
                key: "CLIENTS",
                label: "Client KYC",
                count: snap.clientAuditRows.length,
                amount: snap.depositSlab.requiredAmount,
                color: "#0B5D6B",
              },
              {
                key: "REPORTS",
                label: "Research Rpts",
                count: snap.researchRecords.length,
                amount: snap.researchRecords.length * 1000,
                color: "#0B5D6B",
              },
              {
                key: "TRADES",
                label: "30d Trade Logs",
                count: snap.personalTrades.length,
                amount: snap.personalTrades.length * 1000,
                color: "#45C4D6",
              },
              {
                key: "NISM",
                label: "Staff NISM",
                count: snap.staffNism.length,
                amount:
                  snap.staffNism.filter((s) => s.nismStatus === "VALID").length * 1000,
                color: "#059669",
              },
              {
                key: "COMPLAINTS",
                label: "Complaints",
                count: snap.complaints.length,
                amount: snap.monthlyComplaints.length * 1000,
                color: "#E11D48",
              },
            ]}
          />
        </div>
      )}

      {/* Sub Tabs */}
      <div className="mt-6 rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              8-Folder SEBI Audit &amp; Year-End Excel Export Vault
            </h2>
            <p className="text-[11px] text-[#64748B]">
              One-click Excel (.xlsx) registers for KYC, Signed Agreements, Delayed GST Invoices, Rationale PDFs, Client Register &amp; Half-Yearly Report.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={exportYear}
              onChange={(e) => setExportYear(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#0F172A]"
            >
              <option value="">All Years</option>
              {[2024, 2025, 2026, 2027].map((yr) => (
                <option key={yr} value={String(yr)}>
                  Year {yr}
                </option>
              ))}
            </select>
            <select
              value={exportHalf}
              onChange={(e) => setExportHalf(e.target.value)}
              className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 font-bold text-[#0F172A]"
            >
              <option value="ALL">Full Year</option>
              <option value="H1">H1 (Jan – Jun)</option>
              <option value="H2">H2 (Jul – Dec)</option>
              <option value="FY_H1">FY H1 (Apr – Sep)</option>
              <option value="FY_H2">FY H2 (Oct – Mar)</option>
            </select>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { sec: "kyc_folder", label: "1. KYC Folder" },
            { sec: "agreement_folder", label: "2. Agreement Folder" },
            { sec: "invoice_folder", label: "3. Invoice Folder" },
            { sec: "rationale_folder", label: "4. All Rationale Folder" },
            { sec: "clients_year", label: "5. Client Whole Data (Year)" },
            { sec: "client_register", label: "6. Register of Client" },
            { sec: "trades_year", label: "7. All Trades Given (Year)" },
            { sec: "half_yearly", label: "8. Half Yearly Report" },
          ].map((item) => (
            <a
              key={item.sec}
              href={`/api/admin/compliance/export?format=xlsx&section=${item.sec}&year=${encodeURIComponent(
                exportYear
              )}&half=${encodeURIComponent(exportHalf)}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-3 py-2.5 text-xs font-bold text-[#0B5D6B] transition hover:bg-[#D2F0F6]"
            >
              <span className="truncate">{item.label}</span>
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
            </a>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E2ECEF] pb-3">
        {[
          ["overview", "1. RA Profile, Deposit & NISM"],
          ["clients", "2. Client KYC, MITC & ₹1.51L Cap"],
          ["research", "3. Research Reports (5-Yr Archive)"],
          ["trades", "4. Personal Trades (30-Day Check)"],
          ["complaints_ads", "5. Complaints & Ads / AI Disclosure"],
          ["filings", "6. Periodic Filings & Annual Audit"],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as TabKey)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === k
                ? "bg-[#0B5D6B] text-white"
                : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: RA Profile, Deposit & NISM */}
      {tab === "overview" && profileForm && snap && (
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
            <h2 className="text-base font-bold text-[#0F172A]">
              SEBI Registration, RAASB Enlistment &amp; Lien-Marked Deposit
            </h2>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="font-semibold text-[#475569]">SEBI RA Reg No.</label>
                <input
                  value={profileForm.raRegistrationNo}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, raRegistrationNo: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#475569]">RAASB (BSE) Enlistment No.</label>
                <input
                  value={profileForm.raasbEnlistmentNo}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, raasbEnlistmentNo: e.target.value })
                  }
                  placeholder="e.g. BSE/RA/..."
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#475569]">5-Yr Continuation Fee Date</label>
                <input
                  type="date"
                  value={profileForm.continuationFeePaidDate}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, continuationFeePaidDate: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#475569]">Continuation Receipt Ref</label>
                <input
                  value={profileForm.continuationFeeReceiptRef}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, continuationFeeReceiptRef: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#475569]">Lien-Marked Deposit Bank</label>
                <input
                  value={profileForm.depositBankName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, depositBankName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#475569]">
                  Deposit Amount (₹) — Req Min ₹
                  {snap.depositSlab.requiredAmount.toLocaleString("en-IN")}
                </label>
                <input
                  type="number"
                  value={profileForm.depositAmount}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, depositAmount: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <label className="flex items-center gap-2 font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={profileForm.depositLienMarked}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, depositLienMarked: e.target.checked })
                  }
                />
                FD Lien Marked in favour of RAASB (BSE)
              </label>
              <label className="flex items-center gap-2 font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={profileForm.distributionSegregationConfirmed}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      distributionSegregationConfirmed: e.target.checked,
                    })
                  }
                />
                Research vs Distribution Client-Level Segregation Maintained
              </label>
              <label className="flex items-center gap-2 font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={profileForm.aiToolsUsedInResearch}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, aiToolsUsedInResearch: e.target.checked })
                  }
                />
                AI Tools Used in Research (Auto-publishes SEBI AI Disclosure in T&amp;C)
              </label>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                submitCompliance(
                  { action: "save_profile", profile: profileForm },
                  "SEBI RA Profile & Compliance Disclosures updated.",
                )
              }
              className="mt-4 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
            >
              Save SEBI RA Profile
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
            <h2 className="text-base font-bold text-[#0F172A]">
              Staff NISM Series-XV Certification Register
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Update individual staff NISM XV certificate numbers &amp; validity under CRM → Staff
              Levels tab.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] text-[11px] text-[#64748B] uppercase">
                  <tr>
                    <th className="py-2">Staff</th>
                    <th className="py-2">Level / Dept</th>
                    <th className="py-2">NISM XV No.</th>
                    <th className="py-2">Expiry &amp; Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {snap.staffNism.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 font-bold text-[#0F172A]">{s.fullName}</td>
                      <td className="py-2">
                        L{s.staffLevel} · {s.department}
                      </td>
                      <td className="py-2 font-mono">{s.nismCertNumber}</td>
                      <td className="py-2">
                        {s.nismValidTill} · <StatusBadge status={s.nismStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Client KYC, MITC & Fee Cap */}
      {tab === "clients" && snap && (
        <div className="mt-5 rounded-2xl border border-[#E2ECEF] bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              Client Onboarding, KRA KYC, MITC Consent &amp; ₹1,51,000 Annual Fee Cap Audit
            </h2>
            <a
              href="/api/admin/compliance/export?format=xlsx&section=clients"
              className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 text-xs font-bold text-[#0B5D6B]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Download Client Audit Excel
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] text-[#475569] uppercase">
                <tr>
                  <th className="px-3 py-2">Client &amp; Category</th>
                  <th className="px-3 py-2">PAN / KRA Status</th>
                  <th className="px-3 py-2">MITC &amp; Agreement</th>
                  <th className="px-3 py-2">Annual Fee vs ₹1.51L Cap</th>
                  <th className="px-3 py-2">Audit Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEF]">
                {snap.clientAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-[#64748B]">
                      No clients onboarded yet.
                    </td>
                  </tr>
                ) : (
                  snap.clientAuditRows.map((c) => (
                    <tr key={c.clientId}>
                      <td className="px-3 py-2.5">
                        <p className="font-bold text-[#0F172A]">
                          {c.fullName} ({c.registrationId})
                        </p>
                        <p className="text-[#64748B]">
                          {c.category} · First Paid: {c.firstPaidAt}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-mono">{c.panMasked}</p>
                        <p className="text-[#64748B]">
                          PAN: {c.panVerified ? "YES" : "NO"} | KRA: {c.kraStatus}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <p>MITC Consent: {c.mitcConsentedAt}</p>
                        <p className="text-[#64748B]">
                          {c.agreementCode} ({c.agreementSigned ? "SIGNED" : "PENDING"})
                        </p>
                      </td>
                      <td className="px-3 py-2.5 font-bold">
                        ₹{c.annualBaseFeePaid.toLocaleString("en-IN")}
                        {c.capLimit > 0 && (
                          <span className="block text-[11px] font-normal text-[#64748B]">
                            Cap: ₹1,51,000 ({c.capCompliant ? "WITHIN LIMIT" : "EXCEEDED"})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge
                          status={c.complianceVerdict === "COMPLIANT" ? "COMPLIANT" : "ACTION_REQUIRED"}
                        />
                        {c.complianceVerdict !== "COMPLIANT" && (
                          <p className="mt-1 text-[11px] text-[#0B5D6B]">{c.complianceVerdict}</p>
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

      {/* TAB 3: Research Reports & 5-Year Archive */}
      {tab === "research" && snap && (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 lg:col-span-5">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-[#0F172A]">
              <Plus className="h-4 w-4 text-[#0B5D6B]" /> Log Signed Research Report (5-Yr Reg 25)
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await submitCompliance(
                  { action: "add_research_report", ...rrForm },
                  "Signed Research Report archived with 5-year retention lock.",
                );
                setRrForm({ ...rrForm, symbol: "", title: "", rationaleSummary: "" });
              }}
              className="mt-3 space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Symbol *"
                  value={rrForm.symbol}
                  onChange={(e) => setRrForm({ ...rrForm, symbol: e.target.value.toUpperCase() })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <select
                  value={rrForm.actionSide}
                  onChange={(e) => setRrForm({ ...rrForm, actionSide: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                  <option value="HOLD">HOLD</option>
                </select>
                <input
                  required
                  type="date"
                  value={rrForm.recommendationDate}
                  onChange={(e) => setRrForm({ ...rrForm, recommendationDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <input
                required
                placeholder="Report Title / Setup *"
                value={rrForm.title}
                onChange={(e) => setRrForm({ ...rrForm, title: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <textarea
                required
                rows={3}
                placeholder="Detailed Research Rationale & Risk Factors *"
                value={rrForm.rationaleSummary}
                onChange={(e) => setRrForm({ ...rrForm, rationaleSummary: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Signed By RA"
                  value={rrForm.signedByAnalyst}
                  onChange={(e) => setRrForm({ ...rrForm, signedByAnalyst: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  placeholder="WhatsApp/Telegram/Call Ref"
                  value={rrForm.channelArchiveRef}
                  onChange={(e) => setRrForm({ ...rrForm, channelArchiveRef: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-3 py-2 text-xs font-semibold text-[#084853]">
                <input
                  type="checkbox"
                  checked={rrForm.publishToWebsite}
                  onChange={(e) => setRrForm({ ...rrForm, publishToWebsite: e.target.checked })}
                />
                <span>Generate Shareable PDF &amp; Publish on Public Website (/performance)</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 font-bold text-white hover:opacity-95"
              >
                Archive Signed Report (Retain 5 Years)
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                5-Year Retained Research Rationale Register ({snap.researchRecords.length})
              </h2>
              <a
                href="/api/admin/compliance/export?format=xlsx&section=research"
                className="rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1 text-xs font-bold text-[#0B5D6B]"
              >
                Excel Export
              </a>
            </div>
            <div className="space-y-2.5 text-xs">
              {snap.researchRecords.map((r) => {
                const isPublished = (snap.publishedReportCodes || []).includes(r.reportCode);
                const pdfUrl = `/api/research/${encodeURIComponent(r.reportCode)}?download=1`;
                return (
                  <div key={r.id} className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0B5D6B]">
                        {r.reportCode} · {r.action} {r.symbol}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        Date: {r.recommendationDate.slice(0, 10)} · Retain Until:{" "}
                        <strong>{r.retentionUntil.slice(0, 10)}</strong>
                      </span>
                    </div>
                    <p className="mt-1 font-bold text-[#0F172A]">{r.title}</p>
                    <p className="mt-0.5 text-[#475569]">{r.rationaleSummary}</p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF]/80 pt-2">
                      <p className="text-[11px] text-[#64748B]">
                        Signed: {r.signedByAnalyst} · Disclosures:{" "}
                        {r.disclosuresAdded ? "Attached" : "Missing"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={pdfUrl}
                          download={`${r.reportCode}.pdf`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                        >
                          <Download className="h-3 w-3" /> Save PDF
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            const fullUrl = `${window.location.origin}/api/research/${encodeURIComponent(r.reportCode)}`;
                            void navigator.clipboard?.writeText(fullUrl);
                            setMsg(`Copied shareable PDF link: ${fullUrl}`);
                          }}
                          className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                        >
                          Copy Share Link
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void submitCompliance(
                              {
                                action: "toggle_publish_research",
                                reportCode: r.reportCode,
                                publish: !isPublished,
                              },
                              `${r.reportCode} ${!isPublished ? "published to website" : "removed from website"}.`
                            )
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            isPublished
                              ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#45C4D6]"
                              : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                          }`}
                        >
                          {isPublished ? "On Website ✓" : "Publish to Website"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Personal Trading & 30-Day Conflict Checker */}
      {tab === "trades" && snap && (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 lg:col-span-5">
            <h2 className="text-base font-bold text-[#0F172A]">
              Log Personal Trade (Auto 30-Day Conflict Check)
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Automatically checks against Market Tips published within ±30 days.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await submitCompliance(
                  { action: "add_personal_trade", ...ptForm },
                  "Personal trade logged and checked against 30-day restriction window.",
                );
                setPtForm({ ...ptForm, symbol: "", quantity: "", tradeValue: "" });
              }}
              className="mt-3 space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Trader Name *"
                  value={ptForm.traderName}
                  onChange={(e) => setPtForm({ ...ptForm, traderName: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <select
                  value={ptForm.relation}
                  onChange={(e) => setPtForm({ ...ptForm, relation: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="SELF">SELF (RA)</option>
                  <option value="SPOUSE">SPOUSE</option>
                  <option value="DEPENDENT">DEPENDENT</option>
                  <option value="RESEARCH_STAFF">RESEARCH STAFF</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Symbol *"
                  value={ptForm.symbol}
                  onChange={(e) => setPtForm({ ...ptForm, symbol: e.target.value.toUpperCase() })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <select
                  value={ptForm.tradeAction}
                  onChange={(e) => setPtForm({ ...ptForm, tradeAction: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
                <input
                  required
                  type="date"
                  value={ptForm.tradeDate}
                  onChange={(e) => setPtForm({ ...ptForm, tradeDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  placeholder="Qty *"
                  value={ptForm.quantity}
                  onChange={(e) => setPtForm({ ...ptForm, quantity: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  required
                  type="number"
                  placeholder="Trade Value ₹ *"
                  value={ptForm.tradeValue}
                  onChange={(e) => setPtForm({ ...ptForm, tradeValue: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 font-bold text-white hover:opacity-95"
              >
                Log &amp; Run 30-Day Conflict Check
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                Personal Trading History ({snap.personalTrades.length})
              </h2>
              <a
                href="/api/admin/compliance/export?format=xlsx&section=trades"
                className="rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1 text-xs font-bold text-[#0B5D6B]"
              >
                Excel Export
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] text-[11px] text-[#64748B] uppercase">
                  <tr>
                    <th className="py-2">Date</th>
                    <th className="py-2">Trader</th>
                    <th className="py-2">Trade</th>
                    <th className="py-2">30-Day Conflict Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {snap.personalTrades.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2 font-mono">{t.tradeDate.slice(0, 10)}</td>
                      <td className="py-2">
                        {t.traderName} ({t.relation})
                      </td>
                      <td className="py-2 font-bold">
                        {t.action} {t.symbol} × {t.quantity} (₹
                        {t.tradeValue.toLocaleString("en-IN")})
                      </td>
                      <td className="py-2">
                        <StatusBadge
                          status={
                            t.restrictionCheckStatus === "CLEAR" ? "COMPLIANT" : "ACTION_REQUIRED"
                          }
                        />
                        {t.matchedTipCode && (
                          <span className="ml-1 text-[11px] text-[#0B5D6B]">
                            Matched: {t.matchedTipCode}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Complaints & Ads / AI Disclosure */}
      {tab === "complaints_ads" && snap && (
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
            <h2 className="text-base font-bold text-[#0F172A]">
              Monthly Investor Complaint Register (Publish by 7th)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2ECEF] text-[11px] text-[#64748B] uppercase">
                  <tr>
                    <th className="py-2">Month</th>
                    <th className="py-2">Pending Start</th>
                    <th className="py-2">Received</th>
                    <th className="py-2">Resolved</th>
                    <th className="py-2">Pending End</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2ECEF]">
                  {snap.monthlyComplaints.map((m) => (
                    <tr key={m.month}>
                      <td className="py-2 font-mono font-bold">{m.month}</td>
                      <td className="py-2">{m.pendingStart}</td>
                      <td className="py-2">{m.received}</td>
                      <td className="py-2">{m.resolved}</td>
                      <td className="py-2 font-bold">{m.pendingEnd}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await submitCompliance(
                  { action: "add_complaint", ...compForm },
                  "Complaint entry logged.",
                );
                setCompForm({ ...compForm, complainantName: "", subject: "" });
              }}
              className="mt-4 space-y-2 border-t border-[#E2ECEF] pt-3 text-xs"
            >
              <p className="font-bold text-[#0F172A]">Log Investor Complaint</p>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={compForm.source}
                  onChange={(e) => setCompForm({ ...compForm, source: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="DIRECT">DIRECT</option>
                  <option value="SCORES">SCORES</option>
                  <option value="SMART_ODR">SMART ODR</option>
                  <option value="RAASB">RAASB</option>
                </select>
                <input
                  required
                  placeholder="Complainant *"
                  value={compForm.complainantName}
                  onChange={(e) => setCompForm({ ...compForm, complainantName: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
                <input
                  required
                  type="date"
                  value={compForm.receivedDate}
                  onChange={(e) => setCompForm({ ...compForm, receivedDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <input
                required
                placeholder="Complaint Subject *"
                value={compForm.subject}
                onChange={(e) => setCompForm({ ...compForm, subject: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#0B5D6B] px-4 py-2 font-bold text-white"
              >
                Add Complaint
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5">
            <h2 className="text-base font-bold text-[#0F172A]">
              Advertisement RAASB Approval &amp; AI Disclosure Register
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await submitCompliance(
                  { action: "add_advertisement", ...adForm },
                  "Advertisement approval logged.",
                );
                setAdForm({ ...adForm, title: "", raasbApprovalRef: "", assetUrlOrRef: "" });
              }}
              className="mt-3 space-y-2 text-xs"
            >
              <input
                required
                placeholder="Campaign / Webinar / Post Title *"
                value={adForm.title}
                onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={adForm.platform}
                  onChange={(e) => setAdForm({ ...adForm, platform: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="YOUTUBE">YOUTUBE</option>
                  <option value="INSTAGRAM">INSTAGRAM</option>
                  <option value="META_ADS">META ADS</option>
                  <option value="GOOGLE_ADS">GOOGLE ADS</option>
                  <option value="WEBINAR">WEBINAR</option>
                  <option value="TELEGRAM">TELEGRAM</option>
                </select>
                <input
                  required
                  type="date"
                  value={adForm.publishedDate}
                  onChange={(e) => setAdForm({ ...adForm, publishedDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
                <input
                  placeholder="RAASB Approval Ref"
                  value={adForm.raasbApprovalRef}
                  onChange={(e) => setAdForm({ ...adForm, raasbApprovalRef: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={adForm.standardDisclaimerOk}
                    onChange={(e) =>
                      setAdForm({ ...adForm, standardDisclaimerOk: e.target.checked })
                    }
                  />
                  Standard Disclaimer
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={adForm.noGuaranteedReturnOk}
                    onChange={(e) =>
                      setAdForm({ ...adForm, noGuaranteedReturnOk: e.target.checked })
                    }
                  />
                  No Guaranteed Returns Claim
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#0B5D6B] px-4 py-2 font-bold text-white"
              >
                Log Advertisement
              </button>
            </form>

            <div className="mt-4 space-y-2 text-xs">
              {snap.ads.map((a) => (
                <div key={a.id} className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                  <p className="font-bold text-[#0F172A]">
                    [{a.platform}] {a.title}
                  </p>
                  <p className="text-[#64748B]">
                    Date: {a.publishedDate.slice(0, 10)} · RAASB Ref:{" "}
                    {a.raasbApprovalRef || "Pending"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Periodic Filings & Annual Reg 25(3) Audit */}
      {tab === "filings" && snap && (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 lg:col-span-5">
            <h2 className="text-base font-bold text-[#0F172A]">
              Add Half-Yearly RAASB / Annual Reg 25(3) Audit Filing
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Half-yearly due within 30 days of 31 Mar &amp; 30 Sep. Annual CA/CS/CMA audit due 30
              Sep &amp; RAASB submission by 31 Oct.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await submitCompliance(
                  { action: "add_periodic_filing", ...filingForm },
                  "Periodic SEBI/RAASB filing record saved.",
                );
              }}
              className="mt-3 space-y-2.5 text-xs"
            >
              <select
                value={filingForm.filingType}
                onChange={(e) => setFilingForm({ ...filingForm, filingType: e.target.value })}
                className="w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
              >
                <option value="ANNUAL_AUDIT_REG_25_3">Annual Audit Reg 25(3) (CA/CS/CMA)</option>
                <option value="HALF_YEARLY_RAASB">Half-Yearly RAASB Report (Mar/Sep)</option>
                <option value="CONTINUATION_FEE">5-Year SEBI Continuation Fee</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Period (e.g. FY 2025-26)"
                  value={filingForm.periodLabel}
                  onChange={(e) => setFilingForm({ ...filingForm, periodLabel: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
                <input
                  required
                  type="date"
                  title="Due Date"
                  value={filingForm.dueDate}
                  onChange={(e) => setFilingForm({ ...filingForm, dueDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="Auditor Name"
                  value={filingForm.auditorName}
                  onChange={(e) => setFilingForm({ ...filingForm, auditorName: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
                <select
                  value={filingForm.auditorQualification}
                  onChange={(e) =>
                    setFilingForm({ ...filingForm, auditorQualification: e.target.value })
                  }
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="CA">CA</option>
                  <option value="CS">CS</option>
                  <option value="CMA">CMA</option>
                </select>
                <input
                  placeholder="Mem. No."
                  value={filingForm.auditorMembershipNo}
                  onChange={(e) =>
                    setFilingForm({ ...filingForm, auditorMembershipNo: e.target.value })
                  }
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={filingForm.status}
                  onChange={(e) => setFilingForm({ ...filingForm, status: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="FILED">FILED</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
                <input
                  type="date"
                  title="Filed Date"
                  value={filingForm.filedDate}
                  onChange={(e) => setFilingForm({ ...filingForm, filedDate: e.target.value })}
                  className="rounded-lg border border-[#E2ECEF] px-2 py-2"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={filingForm.publishedOnWebsite}
                    onChange={(e) =>
                      setFilingForm({ ...filingForm, publishedOnWebsite: e.target.checked })
                    }
                  />
                  Published on Website
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={filingForm.sharedWithClients}
                    onChange={(e) =>
                      setFilingForm({ ...filingForm, sharedWithClients: e.target.checked })
                    }
                  />
                  Shared with Clients
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B5D6B] py-2.5 font-bold text-white hover:opacity-95"
              >
                Save Filing Record
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 lg:col-span-7">
            <h2 className="mb-3 text-base font-bold text-[#0F172A]">
              Periodic Reporting &amp; Audit Tracker ({snap.filings.length})
            </h2>
            <div className="space-y-2.5 text-xs">
              {snap.filings.map((f) => (
                <div key={f.id} className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F172A]">
                      {f.filingType} · {f.periodLabel}
                    </span>
                    <StatusBadge status={f.status} />
                  </div>
                  <p className="mt-1 text-[#475569]">
                    Due: {f.dueDate.slice(0, 10)} · Filed:{" "}
                    {f.filedDate ? f.filedDate.slice(0, 10) : "Pending"}
                  </p>
                  {f.auditorName && (
                    <p className="mt-0.5 text-[#64748B]">
                      Auditor: {f.auditorName} ({f.auditorQualification} · {f.auditorMembershipNo})
                      · Website: {f.publishedOnWebsite ? "YES" : "NO"} · Clients:{" "}
                      {f.sharedWithClients ? "YES" : "NO"}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
