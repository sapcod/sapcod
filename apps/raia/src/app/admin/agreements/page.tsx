"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { ClosingColumnGraph, InteractiveDonutChart } from "@/components/CrmCharts";
import {
  FileText,
  Download,
  Send,
  RefreshCw,
  XCircle,
  History,
  Search,
  FileSignature,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";

interface AgreementItem {
  id: string;
  agreementCode: string;
  status: string;
  currentVersion: number;
  agreementDate: string;
  needsAdminReview: boolean;
  failureReason: string | null;
  createdAt: string;
  client: {
    id: string;
    registrationId: string;
    fullName: string;
    subscriptions: Array<{ packageName: string }>;
  };
  template: { name: string; version: string };
  versions: Array<{
    versionNumber: number;
    unsignedStorageKey: string;
    signedStorageKey: string | null;
    acceptancePassed: boolean;
    generatedAt: string;
  }>;
  signingRequests: Array<{
    id: string;
    mode: string;
    status: string;
    digioDocumentId: string | null;
    signingUrl: string | null;
    createdAt: string;
    completedAt: string | null;
  }>;
  signingEvents: Array<{
    id: string;
    eventType: string;
    source: string;
    status: string;
    createdAt: string;
  }>;
}

const STATUS_TABS = ["ALL", "SIGNED", "SENT_FOR_SIGNING", "GENERATED", "FAILED"] as const;

export default function AdminAgreementsPage() {
  const [agreements, setAgreements] = useState<AgreementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [historyItem, setHistoryItem] = useState<AgreementItem | null>(null);
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<string>("ALL");

  const loadAgreements = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/agreements", { cache: "no-store" });
      const json = await res.json();
      setAgreements(json.agreements || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgreements();
  }, [loadAgreements]);

  const runAction = async (clientId: string, action: string) => {
    setBusyId(clientId);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/agreements/${clientId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      setMessage(res.ok ? `Completed: ${action.replace(/_/g, " ")}` : json.error || "Action failed");
      await loadAgreements();
    } finally {
      setBusyId(null);
    }
  };

  const openFile = async (
    clientId: string,
    storageKey: string,
    fileName: string,
    inline: boolean
  ) => {
    const res = await fetch("/api/admin/files/sign-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storageKey, fileName, clientId, inline }),
    });
    const json = await res.json();
    if (json.url) window.open(json.url, "_blank", "noopener,noreferrer");
  };

  const summary = useMemo(() => {
    const total = agreements.length;
    const signed = agreements.filter((a) => a.status === "SIGNED").length;
    const awaitingSign = agreements.filter((a) => a.status === "SENT_FOR_SIGNING").length;
    const reviewOrFailed = agreements.filter(
      (a) => a.needsAdminReview || a.status === "FAILED"
    ).length;
    return { total, signed, awaitingSign, reviewOrFailed };
  }, [agreements]);

  const filteredAgreements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agreements.filter((ag) => {
      if (statusTab !== "ALL" && ag.status !== statusTab) return false;
      if (!q) return true;
      return (
        ag.agreementCode.toLowerCase().includes(q) ||
        ag.client.fullName.toLowerCase().includes(q) ||
        ag.client.registrationId.toLowerCase().includes(q)
      );
    });
  }, [agreements, search, statusTab]);

  return (
    <AdminShell>
      <AdminPageHeader
        title="Agreement Lifecycle Desk"
        badge={`${summary.signed}/${summary.total} Signed`}
        badgePulse
        description="Track 12-page SEBI Research Analyst agreements, Digio Aadhaar eSign workflows, and signed PDF archives."
      />

      {/* Summary KPI Strip — 2-Column Grid on Mobile */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] sm:text-xs">
            <span>Total Agreements</span>
            <FileSignature className="h-4 w-4 text-[#64748B]" />
          </div>
          <p className="tabular-nums mt-2 text-xl font-bold text-[#0F172A] sm:text-2xl">
            {summary.total}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] sm:text-xs">
            <span>Executed / Signed</span>
            <CheckCircle2 className="h-4 w-4 text-[#0B5D6B]" />
          </div>
          <p className="tabular-nums mt-2 text-xl font-bold text-[#0B5D6B] sm:text-2xl">
            {summary.signed}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] sm:text-xs">
            <span>Awaiting Client eSign</span>
            <Clock className="h-4 w-4 text-[#0B5D6B]" />
          </div>
          <p className="tabular-nums mt-2 text-xl font-bold text-[#0B5D6B] sm:text-2xl">
            {summary.awaitingSign}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs sm:p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] sm:text-xs">
            <span>Needs Review / Failed</span>
            <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
          </div>
          <p className="tabular-nums mt-2 text-xl font-bold text-[#E11D48] sm:text-2xl">
            {summary.reviewOrFailed}
          </p>
        </div>
      </div>

      {message && (
        <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3 text-sm font-medium text-[#084853]">
          {message}
        </div>
      )}

      {/* Visual Agreement Lifecycle Charts */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InteractiveDonutChart
          title="Agreement Execution Status"
          subtitle="Click any stage to filter client agreements below."
          centerValue={summary.total}
          centerLabel="TOTAL"
          activeKey={statusTab === "ALL" ? undefined : statusTab}
          onSelect={(k) => setStatusTab(statusTab === k ? "ALL" : k)}
          slices={[
            { key: "SIGNED", label: "Signed", value: summary.signed, color: "#059669" },
            {
              key: "SENT_FOR_SIGNING",
              label: "Awaiting eSign",
              value: summary.awaitingSign,
              color: "#0B5D6B",
            },
            {
              key: "ADMIN_REVIEW_REQUIRED",
              label: "Review / Failed",
              value: summary.reviewOrFailed,
              color: "#E11D48",
            },
            {
              key: "GENERATED",
              label: "Generated Draft",
              value: Math.max(
                0,
                summary.total - summary.signed - summary.awaitingSign - summary.reviewOrFailed
              ),
              color: "#64748b",
            },
          ]}
        />

        <ClosingColumnGraph
          title="eSign & Compliance Funnel"
          subtitle="Live distribution across Digio signing milestones."
          activeFilter={statusTab === "ALL" ? undefined : statusTab}
          onSelect={(k) => setStatusTab(statusTab === k ? "ALL" : k)}
          bars={[
            {
              key: "ALL",
              label: "All Docs",
              count: summary.total,
              amount: summary.total * 1000,
              color: "#0f172a",
              filterKey: "ALL",
            },
            {
              key: "GENERATED",
              label: "Generated",
              count: Math.max(
                0,
                summary.total - summary.signed - summary.awaitingSign - summary.reviewOrFailed
              ),
              amount: 0,
              color: "#64748b",
              filterKey: "GENERATED",
            },
            {
              key: "SENT_FOR_SIGNING",
              label: "Sent eSign",
              count: summary.awaitingSign,
              amount: summary.awaitingSign * 1000,
              color: "#0B5D6B",
              filterKey: "SENT_FOR_SIGNING",
            },
            {
              key: "SIGNED",
              label: "Signed",
              count: summary.signed,
              amount: summary.signed * 1000,
              color: "#059669",
              filterKey: "SIGNED",
            },
            {
              key: "ADMIN_REVIEW_REQUIRED",
              label: "Review Req",
              count: summary.reviewOrFailed,
              amount: summary.reviewOrFailed * 1000,
              color: "#E11D48",
              filterKey: "ADMIN_REVIEW_REQUIRED",
            },
          ]}
        />
      </div>

      {/* Filter Bar */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                statusTab === tab
                  ? "bg-[#0B5D6B] text-white shadow-xs"
                  : "border border-[#E2ECEF] bg-white text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {tab === "ALL" ? "All" : tab.replace(/_/g, " ")}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter agreement code or client..."
            className="w-full rounded-xl border border-[#E2ECEF] bg-white py-2 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF]/90 bg-white shadow-xs">
        {/* Mobile Agreement Cards */}
        <div className="divide-y divide-[#E2ECEF] md:hidden">
          {loading ? (
            <p className="px-4 py-10 text-center text-xs text-[#64748B]">Loading agreements...</p>
          ) : filteredAgreements.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-[#64748B]">
              No matching agreements found.
            </p>
          ) : (
            filteredAgreements.map((ag) => {
              const latestVer = ag.versions[0];
              const latestReq = ag.signingRequests[0];
              return (
                <div key={ag.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-[#0F172A]">
                        {ag.agreementCode} · v{ag.currentVersion}
                      </p>
                      <Link
                        href={`/admin/clients/${ag.client.id}`}
                        className="mt-0.5 block truncate text-sm font-semibold text-[#0B5D6B] hover:underline"
                      >
                        {ag.client.fullName}
                      </Link>
                      <p className="text-[11px] text-[#64748B]">
                        {ag.client.registrationId} ·{" "}
                        {ag.client.subscriptions[0]?.packageName || "—"}
                      </p>
                    </div>
                    <StatusBadge status={ag.status} />
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4FAFB] p-2.5 text-[11px] text-[#475569]">
                    <span>Agmt: {new Date(ag.agreementDate).toLocaleDateString("en-IN")}</span>
                    <span className="truncate font-mono">
                      Ref: {latestReq?.digioDocumentId || "—"}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {latestVer?.unsignedStorageKey && (
                      <button
                        type="button"
                        onClick={() =>
                          openFile(
                            ag.client.id,
                            latestVer.unsignedStorageKey,
                            `${ag.agreementCode}_Unsigned.pdf`,
                            true
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E2ECEF] py-2 text-xs font-semibold text-[#475569]"
                      >
                        <FileText className="h-3.5 w-3.5" /> Preview
                      </button>
                    )}
                    {latestVer?.signedStorageKey && (
                      <button
                        type="button"
                        onClick={() =>
                          openFile(
                            ag.client.id,
                            latestVer.signedStorageKey!,
                            `${ag.agreementCode}_Signed.pdf`,
                            false
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0B5D6B] py-2 text-xs font-semibold text-white"
                      >
                        <Download className="h-3.5 w-3.5" /> Signed PDF
                      </button>
                    )}
                    {ag.status !== "SIGNED" && (
                      <button
                        type="button"
                        disabled={busyId === ag.client.id}
                        onClick={() =>
                          runAction(
                            ag.client.id,
                            ag.status === "SENT_FOR_SIGNING"
                              ? "resend_signing"
                              : "send_signing"
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0B5D6B] py-2 text-xs font-semibold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {ag.status === "SENT_FOR_SIGNING" ? "Resend eSign" : "Send eSign"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setHistoryItem(ag)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E2ECEF] py-2 text-xs font-semibold text-[#475569]"
                    >
                      <History className="h-3.5 w-3.5" /> History
                    </button>
                  </div>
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
                <th className="px-4 py-3.5">Agreement ID</th>
                <th className="px-4 py-3.5">Client / Reg ID</th>
                <th className="px-4 py-3.5">Package</th>
                <th className="px-4 py-3.5">Dates</th>
                <th className="px-4 py-3.5">Digio Ref</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                    Loading agreements...
                  </td>
                </tr>
              ) : filteredAgreements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                    No matching agreements found.
                  </td>
                </tr>
              ) : (
                filteredAgreements.map((ag) => {
                  const latestVer = ag.versions[0];
                  const latestReq = ag.signingRequests[0];
                  return (
                    <tr key={ag.id} className="transition hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3.5">
                        <p className="font-mono font-semibold text-[#0F172A]">
                          {ag.agreementCode}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          v{ag.currentVersion} · {ag.template.version}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/admin/clients/${ag.client.id}`}
                          className="font-semibold text-[#0B5D6B] hover:underline"
                        >
                          {ag.client.fullName}
                        </Link>
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {ag.client.registrationId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#475569]">
                        {ag.client.subscriptions[0]?.packageName || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-[#475569]">
                        <p>Agmt: {new Date(ag.agreementDate).toLocaleDateString("en-IN")}</p>
                        <p>
                          Gen:{" "}
                          {latestVer
                            ? new Date(latestVer.generatedAt).toLocaleDateString("en-IN")
                            : "—"}
                        </p>
                        {latestReq?.completedAt && (
                          <p className="font-semibold text-[#0B5D6B]">
                            Signed:{" "}
                            {new Date(latestReq.completedAt).toLocaleDateString("en-IN")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-[#475569]">
                        {latestReq?.digioDocumentId || "—"}
                        {latestReq?.mode === "SANDBOX" && (
                          <span className="ml-1 rounded bg-[#FFF1F2] px-1 py-0.5 text-[10px] font-bold text-[#E11D48]">
                            TEST
                          </span>
                        )}
                        {ag.status === "SENT_FOR_SIGNING" && latestReq?.signingUrl && (
                          <div className="mt-1">
                            <a
                              href={latestReq.signingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-sans text-[11px] font-semibold text-[#0B5D6B] underline"
                            >
                              Open eSign Link →
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={ag.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {latestVer?.unsignedStorageKey && (
                            <button
                              type="button"
                              onClick={() =>
                                openFile(
                                  ag.client.id,
                                  latestVer.unsignedStorageKey,
                                  `${ag.agreementCode}_Unsigned.pdf`,
                                  true
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-[11px] font-medium hover:bg-[#F4FAFB]"
                            >
                              <FileText className="h-3 w-3" /> Preview
                            </button>
                          )}
                          {latestVer?.signedStorageKey && (
                            <button
                              type="button"
                              onClick={() =>
                                openFile(
                                  ag.client.id,
                                  latestVer.signedStorageKey!,
                                  `${ag.agreementCode}_Signed.pdf`,
                                  false
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#084853]"
                            >
                              <Download className="h-3 w-3" /> Signed PDF
                            </button>
                          )}
                          {ag.status !== "SIGNED" && (
                            <button
                              type="button"
                              disabled={busyId === ag.client.id}
                              onClick={() =>
                                runAction(
                                  ag.client.id,
                                  ag.status === "SENT_FOR_SIGNING"
                                    ? "resend_signing"
                                    : "send_signing"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-95"
                            >
                              <Send className="h-3 w-3" />
                              {ag.status === "SENT_FOR_SIGNING" ? "Resend" : "Send eSign"}
                            </button>
                          )}
                          {ag.status === "SENT_FOR_SIGNING" && (
                            <button
                              type="button"
                              onClick={() => runAction(ag.client.id, "cancel_signing")}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E11D48]/30 px-2.5 py-1 text-[11px] text-[#E11D48] hover:bg-[#FFF1F2]"
                            >
                              <XCircle className="h-3 w-3" /> Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => runAction(ag.client.id, "regenerate")}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-[11px] hover:bg-[#F4FAFB]"
                          >
                            <RefreshCw className="h-3 w-3" /> New Ver
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryItem(ag)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-[11px] hover:bg-[#F4FAFB]"
                          >
                            <History className="h-3 w-3" /> History
                          </button>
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

      {historyItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-[2px]">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-[#0F172A]">
              Signing History — {historyItem.agreementCode}
            </h2>
            <div className="mt-4 space-y-2 text-xs">
              {historyItem.signingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2.5"
                >
                  <div>
                    <p className="font-semibold text-[#0F172A]">{ev.eventType}</p>
                    <p className="text-[#64748B]">
                      Source: {ev.source} · Status: {ev.status}
                    </p>
                  </div>
                  <span className="text-[#64748B]">
                    {new Date(ev.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setHistoryItem(null)}
              className="mt-5 w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-semibold text-white hover:opacity-95"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
