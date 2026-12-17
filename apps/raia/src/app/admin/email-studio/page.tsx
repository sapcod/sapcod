"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Code2,
  Eye,
  FileText,
  LayoutTemplate,
  Loader2,
  Mail,
  RefreshCw,
  Send,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";

interface PresetTemplate {
  key: string;
  name: string;
  description: string;
  defaultSubject: string;
  html: string;
}

interface ClientItem {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  status: string;
}

interface PackageItem {
  id: string;
  name: string;
  segment: string;
}

interface StaffItem {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

interface EmailLogItem {
  id: string;
  subject: string;
  formatMode: string;
  targetType: string;
  targetFilter: string | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
}

export default function AdminEmailStudioPage() {
  const [templates, setTemplates] = useState<PresetTemplate[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [staff, setStaff] = useState<StaffItem[]>([]);
  const [logs, setLogs] = useState<EmailLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [targetType, setTargetType] = useState<
    "SINGLE_CLIENT" | "CLIENT_FILTER" | "PLAN_SUBSCRIBERS" | "STAFF" | "CUSTOM_EMAILS"
  >("SINGLE_CLIENT");
  const [targetFilter, setTargetFilter] = useState("ALL");
  const [packageId, setPackageId] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [customEmailsText, setCustomEmailsText] = useState("");

  const [contentMode, setContentMode] = useState<"HTML_TEMPLATE" | "CUSTOM_HTML" | "PLAIN_TEXT">(
    "HTML_TEMPLATE"
  );
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("");
  const [subject, setSubject] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [textContent, setTextContent] = useState("");
  const [showPreview, setShowPreview] = useState(true);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadStudio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/email-studio", { cache: "no-store" });
      const json = (await res.json()) as {
        templates: PresetTemplate[];
        clients: ClientItem[];
        packages: PackageItem[];
        staff: StaffItem[];
        logs: EmailLogItem[];
        error?: string;
      };
      if (!res.ok) {
        showToast("err", json.error || "Failed to load Email Studio.");
        return;
      }
      setTemplates(json.templates || []);
      setClients(json.clients || []);
      setPackages(json.packages || []);
      setStaff(json.staff || []);
      setLogs(json.logs || []);
      if (json.templates?.length) {
        const firstTpl = json.templates[0];
        setSelectedTemplateKey((prev) => prev || firstTpl.key);
        setSubject((prev) => prev || firstTpl.defaultSubject);
        setHtmlContent((prev) => prev || firstTpl.html);
      }
      if (json.packages?.length) {
        const firstPkg = json.packages[0].id;
        setPackageId((prev) => prev || firstPkg);
      }
      if (json.clients?.length) {
        const firstClient = json.clients[0].id;
        setSelectedClientIds((prev) => (prev.length > 0 ? prev : [firstClient]));
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadStudio();
    }, 0);
    return () => clearTimeout(id);
  }, [loadStudio]);

  const applyPreset = (tpl: PresetTemplate) => {
    setContentMode("HTML_TEMPLATE");
    setSelectedTemplateKey(tpl.key);
    setSubject(tpl.defaultSubject);
    setHtmlContent(tpl.html);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/admin/email-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetFilter,
          packageId,
          clientIds: selectedClientIds,
          staffIds: selectedStaffIds,
          customEmailsText,
          subject,
          contentMode,
          templateKey: selectedTemplateKey,
          htmlContent,
          textContent,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        showToast("err", json.error || "Email dispatch failed.");
        return;
      }
      showToast("ok", json.message || "Email campaign dispatched!");
      await loadStudio();
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <AdminPageHeader
          badge="Custom Client & Staff Mailer"
          title="HTML & Plain-Text Email Studio"
          description="Design or paste any professional responsive HTML email template or send plain-text announcements with live preview and full delivery logs."
          actions={
            <button
              type="button"
              onClick={() => void loadStudio()}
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
              label: "Dispatch Mode",
              value: "HTML & Text",
              sub: "SMTP & Gmail Gateway Synced",
              accent: "emerald",
            },
            {
              label: "Reachable Clients",
              value: clients.length,
              sub: "Verified CRM & Portal contacts",
              accent: "sky",
            },
            {
              label: "Staff Recipients",
              value: staff.length,
              sub: "Active internal team directory",
              accent: "amber",
            },
            {
              label: "Dispatched Campaigns",
              value: logs.length,
              sub: "Logged in Audit & Email Archive",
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

        {loading ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-white">
            <Loader2 className="h-7 w-7 animate-spin text-[#0B5D6B]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Left Composer */}
            <form
              onSubmit={(e) => void handleSend(e)}
              className="space-y-5 rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm xl:col-span-7"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-[#475569]">Recipient Group</label>
                  <select
                    value={targetType}
                    onChange={(e) =>
                      setTargetType(
                        e.target.value as
                          | "SINGLE_CLIENT"
                          | "CLIENT_FILTER"
                          | "PLAN_SUBSCRIBERS"
                          | "STAFF"
                          | "CUSTOM_EMAILS"
                      )
                    }
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2.5 font-semibold"
                  >
                    <option value="SINGLE_CLIENT">Selected Client(s)</option>
                    <option value="CLIENT_FILTER">Filtered Client Segment</option>
                    <option value="PLAN_SUBSCRIBERS">Subscribers of a Plan</option>
                    <option value="STAFF">Internal Company Staff</option>
                    <option value="CUSTOM_EMAILS">Custom Email Addresses</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-[#475569]">Format Mode</label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setContentMode("HTML_TEMPLATE")}
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-bold ${
                        contentMode === "HTML_TEMPLATE"
                          ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                          : "border-[#E2ECEF] text-[#475569]"
                      }`}
                    >
                      <LayoutTemplate className="h-3.5 w-3.5" />
                      Templates
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentMode("CUSTOM_HTML")}
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-bold ${
                        contentMode === "CUSTOM_HTML"
                          ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                          : "border-[#E2ECEF] text-[#475569]"
                      }`}
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      Raw HTML
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentMode("PLAIN_TEXT")}
                      className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-bold ${
                        contentMode === "PLAIN_TEXT"
                          ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                          : "border-[#E2ECEF] text-[#475569]"
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Plain Text
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic Target Sub-controls */}
              {targetType === "SINGLE_CLIENT" && (
                <div className="text-xs">
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Select Client(s)
                  </label>
                  <select
                    value={selectedClientIds[0] || ""}
                    onChange={(e) => setSelectedClientIds([e.target.value])}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.registrationId}) — {c.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === "CLIENT_FILTER" && (
                <div className="text-xs">
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Client Cohort
                  </label>
                  <select
                    value={targetFilter}
                    onChange={(e) => setTargetFilter(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  >
                    <option value="ALL">All Non-Deleted Clients ({clients.length})</option>
                    <option value="ACTIVE_ONLY">Active Paid Clients Only</option>
                    <option value="KYC_COMPLETED">KYC Verified Clients</option>
                    <option value="ONBOARDING_PENDING">Onboarding Pending Clients</option>
                  </select>
                </div>
              )}

              {targetType === "PLAN_SUBSCRIBERS" && (
                <div className="text-xs">
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Advisory Plan
                  </label>
                  <select
                    value={packageId}
                    onChange={(e) => setPackageId(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.segment})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === "STAFF" && (
                <div className="text-xs">
                  <p className="font-semibold text-[#475569] mb-1">
                    Leave unchecked to send to all {staff.length} active staff, or pick specific staff:
                  </p>
                  <div className="max-h-28 overflow-y-auto rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-2 space-y-1">
                    {staff.map((s) => (
                      <label key={s.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedStaffIds.includes(s.id)}
                          onChange={() =>
                            setSelectedStaffIds((prev) =>
                              prev.includes(s.id)
                                ? prev.filter((x) => x !== s.id)
                                : [...prev, s.id]
                            )
                          }
                        />
                        <span>
                          {s.fullName} ({s.email})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {targetType === "CUSTOM_EMAILS" && (
                <div className="text-xs">
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Comma or Line-Separated Email Addresses
                  </label>
                  <textarea
                    rows={2}
                    placeholder="client1@example.com, investor2@example.com"
                    value={customEmailsText}
                    onChange={(e) => setCustomEmailsText(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] p-2.5"
                  />
                </div>
              )}

              {contentMode === "HTML_TEMPLATE" && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                  {templates.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => applyPreset(t)}
                      className={`rounded-xl border p-3 text-left transition ${
                        selectedTemplateKey === t.key
                          ? "border-[#0B5D6B] bg-[#E6F7FA]"
                          : "border-[#E2ECEF] hover:bg-[#F4FAFB]"
                      }`}
                    >
                      <p className="font-bold text-[#0F172A]">{t.name}</p>
                      <p className="mt-1 text-[10px] text-[#64748B]">{t.description}</p>
                    </button>
                  ))}
                </div>
              )}

              <div className="text-xs">
                <label className="mb-1 block font-semibold text-[#475569]">
                  Email Subject Line (supports <code>{"{{name}}"}</code>)
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>

              {contentMode === "PLAIN_TEXT" ? (
                <div className="text-xs">
                  <label className="mb-1 block font-semibold text-[#475569]">
                    Plain-Text Message Body
                  </label>
                  <textarea
                    rows={10}
                    required
                    placeholder="Write clean text email (supports {{name}} and {{email}})..."
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] p-3.5 text-sm"
                  />
                </div>
              ) : (
                <div className="text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="font-semibold text-[#475569]">
                      Responsive HTML Source (supports Mailchimp / Beefree / Stripo / Custom HTML)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPreview((p) => !p)}
                      className="inline-flex items-center gap-1 font-bold text-[#E11D48]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {showPreview ? "Preview Visible" : "Show Preview"}
                    </button>
                  </div>
                  <textarea
                    rows={11}
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    className="w-full rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/40 p-3.5 font-mono text-[11px] text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-6 py-3 text-xs font-bold text-white shadow-xs hover:bg-[#084853] disabled:opacity-50"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Dispatch Email Campaign
              </button>
            </form>

            {/* Right Live Preview & Logs */}
            <div className="space-y-6 xl:col-span-5">
              {showPreview && contentMode !== "PLAIN_TEXT" && (
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    <Eye className="h-4 w-4 text-[#E11D48]" />
                    Live Rendered HTML Preview
                  </h2>
                  <iframe
                    title="Email HTML Preview"
                    sandbox=""
                    srcDoc={htmlContent
                      .replaceAll("{{name}}", "Sample Investor")
                      .replaceAll("{{email}}", "investor@example.com")}
                    className="mt-3 h-[420px] w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB]"
                  />
                </div>
              )}

              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <Mail className="h-4 w-4 text-[#0B5D6B]" />
                  Recent Dispatches ({logs.length})
                </h2>
                <div className="mt-3 max-h-80 space-y-2.5 overflow-y-auto text-xs">
                  {logs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[#0F172A] truncate">{l.subject}</p>
                        <span className="rounded bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#084853]">
                          {l.formatMode}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        To: {l.targetFilter || l.targetType} · Sent: {l.sentCount}/{l.recipientCount} ·{" "}
                        {new Date(l.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                  {logs.length === 0 && (
                    <p className="text-xs text-[#64748B]">No custom emails dispatched yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
