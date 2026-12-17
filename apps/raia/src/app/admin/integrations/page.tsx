"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import { StatusBadge } from "@/components/StatusBadge";
import { ServiceLogo } from "@/components/ServiceLogos";
import {
  IntegrationsExtraSections,
  type ExtraIntegrationItem,
} from "@/components/IntegrationsExtraSections";
import {
  Activity,
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Laptop,
  Layers,
  Rocket,
  Save,
  ShieldCheck,
  Sparkles,
  Wifi,
} from "lucide-react";

type IntegrationKey =
  | "pan_verification"
  | "cvl_kra"
  | "new_kyc"
  | "digio_esign";

interface IntegrationItem {
  key: string;
  name: string;
  provider: string;
  mode: string;
  configured: boolean;
  missingEnvVars: string[];
  notes: string;
  values: Record<string, string | boolean>;
  secretStatus: Record<string, { hasValue: boolean; masked: string }>;
}

interface SettingItem {
  id: string;
  key: string;
  description: string | null;
  value: Record<string, unknown> | string[];
}

type PresetId = "localhost_test" | "live_server_test" | "live_production";

export default function IntegrationsPage() {
  const [sectionTab, setSectionTab] = useState<
    "kyc" | "payments" | "messaging" | "workspace_ads" | "logs"
  >("kyc");
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [logsBundle, setLogsBundle] = useState<{
    recentNotifications: Array<{
      id: string;
      channel: string;
      templateKey: string;
      recipient: string;
      subject: string | null;
      status: string;
      failureReason: string | null;
      createdAt: string;
    }>;
    recentWebhooks: Array<{
      id: string;
      provider: string;
      eventType: string;
      status: string;
      createdAt: string;
      payloadJson: string;
    }>;
    recentPanLogs: Array<{
      id: string;
      provider: string;
      mode: string;
      status: string;
      failureReason: string | null;
      createdAt: string;
      client?: { fullName: string; registrationId: string } | null;
    }>;
    recentKycLogs: Array<{
      id: string;
      provider: string;
      action: string;
      status: string;
      rawStatusCode: string | null;
      createdAt: string;
      client?: { fullName: string; registrationId: string } | null;
    }>;
    recentTipLogs: Array<{
      id: string;
      channel: string;
      recipientTarget: string;
      status: string;
      errorMessage: string | null;
      createdAt: string;
      tip?: { tipCode: string; symbol: string } | null;
    }>;
    recentAuditLogs: Array<{
      id: string;
      actorEmail: string | null;
      action: string;
      entityType: string | null;
      createdAt: string;
    }>;
    recentVoiceLogs?: Array<{
      id: string;
      callType: string;
      recipientName: string;
      recipientMobile: string;
      provider: string;
      status: string;
      outcome: string | null;
      createdAt: string;
    }>;
    recentScraperLogs?: Array<{
      id: string;
      source: string;
      query: string;
      providerUsed: string;
      status: string;
      leadsFound: number;
      createdAt: string;
    }>;
    recentEmailLogs?: Array<{
      id: string;
      targetType: string;
      subject: string;
      formatMode: string;
      sentCount: number;
      createdAt: string;
    }>;
    recentPushLogs?: Array<{
      id: string;
      title: string;
      targetAudience: string;
      totalRecipients: number;
      createdAt: string;
    }>;
  }>({
    recentNotifications: [],
    recentWebhooks: [],
    recentPanLogs: [],
    recentKycLogs: [],
    recentTipLogs: [],
    recentAuditLogs: [],
    recentVoiceLogs: [],
    recentScraperLogs: [],
    recentEmailLogs: [],
    recentPushLogs: [],
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Digio form state
  const [digioProvider, setDigioProvider] = useState("sandbox");
  const [digioEnv, setDigioEnv] = useState("sandbox");
  const [digioClientId, setDigioClientId] = useState("");
  const [digioClientSecret, setDigioClientSecret] = useState("");
  const [digioKycClientId, setDigioKycClientId] = useState("");
  const [digioKycClientSecret, setDigioKycClientSecret] = useState("");
  const [digioWebhookSecret, setDigioWebhookSecret] = useState("");
  const [digioTemplateName, setDigioTemplateName] = useState("DIGILOCKER_AADHAAR_PAN");

  // CVL KRA form state
  const [cvlProvider, setCvlProvider] = useState("sandbox");
  const [cvlApiUrl, setCvlApiUrl] = useState("https://api.kracvl.com/int/api/GetToken");
  const [cvlUsername, setCvlUsername] = useState("DEMO_ADMIN");
  const [cvlPosCode, setCvlPosCode] = useState("");
  const [cvlPassword, setCvlPassword] = useState("");
  const [cvlAesKey, setCvlAesKey] = useState("");
  const [cvlApiKey, setCvlApiKey] = useState("");
  const [cvlWhitelistedIp, setCvlWhitelistedIp] = useState("");
  const [useCvlInLiveTest, setUseCvlInLiveTest] = useState(true);

  // Quick Tester state
  const [testPanNumber, setTestPanNumber] = useState("");
  const [testPanName, setTestPanName] = useState("");
  const [testPanDob, setTestPanDob] = useState("");
  const [testKraAgency, setTestKraAgency] = useState<"AUTO" | "CVL" | "NDML" | "CAMS">("AUTO");
  const [panTestOutput, setPanTestOutput] = useState<{
    panResult: Record<string, unknown>;
    kraResult: Record<string, unknown>;
  } | null>(null);
  const [digioTestOutput, setDigioTestOutput] = useState<Record<string, unknown> | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/integrations", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to load integration settings.");
        return;
      }

      const items = (json.integrations || []) as IntegrationItem[];
      setIntegrations(items);
      setSettings(json.settings || []);
      setLogsBundle({
        recentNotifications: json.recentNotifications || [],
        recentWebhooks: json.recentWebhooks || [],
        recentPanLogs: json.recentPanLogs || [],
        recentKycLogs: json.recentKycLogs || [],
        recentTipLogs: json.recentTipLogs || [],
        recentAuditLogs: json.recentAuditLogs || [],
        recentVoiceLogs: json.recentVoiceLogs || [],
        recentScraperLogs: json.recentScraperLogs || [],
        recentEmailLogs: json.recentEmailLogs || [],
        recentPushLogs: json.recentPushLogs || [],
      });

      const digioItem = items.find((i) => i.key === "digio_esign");
      if (digioItem) {
        setDigioProvider(String(digioItem.values.provider || "sandbox"));
        setDigioEnv(String(digioItem.values.environment || "sandbox"));
        setDigioClientId(String(digioItem.values.clientId || ""));
        setDigioKycClientId(String(digioItem.values.kycClientId || ""));
        setDigioTemplateName(
          String(digioItem.values.kycTemplateName || "DIGILOCKER_AADHAAR_PAN")
        );
        setDigioClientSecret("");
        setDigioKycClientSecret("");
        setDigioWebhookSecret("");
      }

      const cvlItem = items.find((i) => i.key === "cvl_kra");
      if (cvlItem) {
        setCvlProvider(String(cvlItem.values.provider || "sandbox"));
        setCvlApiUrl(String(cvlItem.values.apiUrl || "https://api.kracvl.com/int/api/GetToken"));
        setCvlUsername(String(cvlItem.values.username || "DEMO_ADMIN"));
        setCvlPosCode(String(cvlItem.values.posCode || ""));
        setCvlWhitelistedIp(String(cvlItem.values.whitelistedIp || ""));
        setCvlPassword("");
        setCvlAesKey("");
        setCvlApiKey("");
      }
    } catch {
      setErr("Network error while loading integration settings.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const byKey = useMemo(() => {
    const map: Partial<Record<IntegrationKey, IntegrationItem>> = {};
    for (const item of integrations) {
      if (
        item.key === "pan_verification" ||
        item.key === "cvl_kra" ||
        item.key === "new_kyc" ||
        item.key === "digio_esign"
      ) {
        map[item.key] = item;
      }
    }
    return map;
  }, [integrations]);

  const digioItem = byKey.digio_esign;
  const cvlItem = byKey.cvl_kra;
  const panItem = byKey.pan_verification;

  const activePreset: PresetId = useMemo(() => {
    const digioProv = String(digioItem?.values?.provider || "sandbox");
    const env = String(digioItem?.values?.environment || "sandbox");
    const panProv = String(panItem?.values?.provider || "sandbox");
    if (digioProv === "digio" && env === "production" && panProv === "digio") {
      return "live_production";
    }
    if (digioProv === "digio" && env === "sandbox" && panProv === "digio") {
      return "live_server_test";
    }
    return "localhost_test";
  }, [digioItem, panItem]);

  const activationSetting = settings.find((s) => s.key === "activation_rules");
  const activationVal = (activationSetting?.value || {}) as Record<string, boolean>;

  const buildDigioPayload = (override?: { provider?: string; environment?: string }) => {
    const prov = override?.provider ?? digioProvider;
    const env = override?.environment ?? digioEnv;
    const payload: Record<string, unknown> = {
      provider: prov,
      environment: env,
      baseUrl: env === "production" ? "https://api.digio.in" : "https://ext.digio.in:444",
      clientId: digioClientId.trim(),
      kycClientId: digioKycClientId.trim(),
      kycTemplateName: digioTemplateName.trim() || "DIGILOCKER_AADHAAR_PAN",
    };
    if (digioClientSecret.trim()) payload.clientSecret = digioClientSecret.trim();
    if (digioKycClientSecret.trim()) payload.kycClientSecret = digioKycClientSecret.trim();
    if (digioWebhookSecret.trim()) payload.webhookSecret = digioWebhookSecret.trim();
    return payload;
  };

  const buildCvlPayload = (overrideProvider?: string) => {
    const payload: Record<string, unknown> = {
      provider: overrideProvider ?? cvlProvider,
      apiUrl: cvlApiUrl.trim() || "https://api.kracvl.com/int/api/GetToken",
      username: cvlUsername.trim() || "ADMIN",
      posCode: cvlPosCode.trim(),
      whitelistedIp: cvlWhitelistedIp.trim(),
    };
    if (cvlPassword.trim()) payload.password = cvlPassword.trim();
    if (cvlAesKey.trim()) payload.aesKey = cvlAesKey.trim();
    if (cvlApiKey.trim()) payload.apiKey = cvlApiKey.trim();
    return payload;
  };

  const applyPreset = async (preset: PresetId) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_kyc_preset",
          preset,
          useCvlInLiveTest,
          digioValues: buildDigioPayload({
            provider: preset === "localhost_test" ? "sandbox" : "digio",
            environment: preset === "live_production" ? "production" : "sandbox",
          }),
          cvlValues: buildCvlPayload(
            preset === "localhost_test"
              ? "sandbox"
              : preset === "live_production"
                ? "cvlkra"
                : undefined
          ),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Could not switch mode.");
      } else {
        const label =
          preset === "localhost_test"
            ? "Localhost Testing (Offline Simulator)"
            : preset === "live_server_test"
              ? "Live Server Test (Digio Sandbox ext.digio.in:444)"
              : "Live Server Production (Digio api.digio.in + CVL KRA)";
        setMsg(`Mode switched to: ${label}`);
        await loadData();
      }
    } catch {
      setErr("Network error while updating mode.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDigio = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const payload = buildDigioPayload();
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_integration",
          integrationKey: "digio_esign",
          values: payload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to save Digio settings.");
        return;
      }

      // Keep PAN Verification & New KYC aligned automatically with Digio
      const targetPanKyc = digioProvider === "digio" ? "digio" : "sandbox";
      await Promise.all([
        fetch("/api/admin/integrations", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_integration",
            integrationKey: "pan_verification",
            values: { provider: targetPanKyc },
          }),
        }),
        fetch("/api/admin/integrations", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_integration",
            integrationKey: "new_kyc",
            values: { provider: targetPanKyc },
          }),
        }),
      ]);

      setMsg("Digio settings saved & linked to PAN Verification, DigiLocker KYC, and eSign.");
      await loadData();
    } catch {
      setErr("Network error while saving Digio settings.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCvl = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_integration",
          integrationKey: "cvl_kra",
          values: buildCvlPayload(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to save CVL KRA settings.");
      } else {
        setMsg("CVL KRA settings saved successfully.");
        await loadData();
      }
    } catch {
      setErr("Network error while saving CVL KRA settings.");
    } finally {
      setBusy(false);
    }
  };

  const handleTestDigio = async () => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    setDigioTestOutput(null);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_digio" }),
      });
      const json = await res.json();
      setDigioTestOutput(json.digioResult || json);
      if (json.success) {
        setMsg("Digio connection OK! Credentials authenticated successfully.");
      } else {
        setErr("Digio connection failed. Check Client ID / Client Secret and Environment.");
      }
    } catch {
      setErr("Network error while testing Digio.");
    } finally {
      setBusy(false);
    }
  };

  const handleTestPanVerify = async () => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    setPanTestOutput(null);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_pan_verify",
          panNumber: testPanNumber,
          printedName: testPanName,
          dob: testPanDob,
          kraAgency: testKraAgency,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "PAN & CVL KRA test failed.");
      } else {
        setPanTestOutput({ panResult: json.panResult, kraResult: json.kraResult });
        if (json.success) {
          setMsg(`PAN Verified (${json.panResult?.status})! KRA Status: ${json.kraResult?.kraStatusCode}`);
        } else {
          setErr(json.panResult?.failureReason || "PAN did not verify.");
        }
      }
    } catch {
      setErr("Network error while running PAN test.");
    } finally {
      setBusy(false);
    }
  };

  const updateActivationRules = async (patch: Record<string, unknown>) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "activation_rules",
          value: {
            ...activationVal,
            ...patch,
          },
        }),
      });
      if (res.ok) {
        setMsg("KYC & Activation policy updated.");
        await loadData();
      } else {
        setErr("Failed to update policy.");
      }
    } finally {
      setBusy(false);
    }
  };

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/digio`
      : "/api/webhooks/digio";

  return (
    <AdminShell>
      {/* Executive Header matching Dashboard */}
      <AdminPageHeader
        title="Integrations &amp; Delivery Logs"
        badge="Connected Gateways & SEBI"
        badgePulse
        description="Manage Digio DigiLocker KYC & eSign, CVL KRA, Payment Gateways, SMS, WhatsApp, Gmail/SMTP, Telegram channels, and webhook logs."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] shadow-2xs">
            Webhook: <code className="font-mono text-[#0B5D6B]">/api/webhooks/digio</code>
          </span>
        }
      />

      {/* Executive Telemetry Strip */}
      <AdminTelemetryStrip
        tiles={[
          {
            label: "Digio PAN, KYC & eSign",
            value: digioItem?.mode || "SANDBOX",
            sub: `Provider: ${digioItem?.provider || "SANDBOX"}`,
            accent: "emerald",
          },
          {
            label: "CVL KRA Check",
            value: cvlItem?.mode || "SANDBOX",
            sub: `Provider: ${cvlItem?.provider || "SANDBOX"}`,
            accent: "sky",
          },
          {
            label: "Payment Gateways",
            value:
              integrations.filter(
                (i) => ["cashfree_pg", "pinelabs_pg"].includes(i.key) && i.configured
              ).length > 0
                ? "Configured"
                : "Sandbox",
            sub: "Cashfree PG · PineLabs",
            accent: "amber",
          },
          {
            label: "Messaging & Channels",
            value: `${
              integrations.filter(
                (i) =>
                  ["whatsapp", "telegram", "sms", "email", "google_gmail"].includes(i.key) &&
                  i.configured
              ).length
            } Active`,
            sub: "WhatsApp · Telegram · SMTP · SMS",
            accent: "cyan",
          },
          {
            label: "Ads, Workspace & AI",
            value: `${
              integrations.filter(
                (i) =>
                  [
                    "google_ads",
                    "meta_ads",
                    "google_drive",
                    "google_notes",
                    "voice_agent",
                    "data_scraper",
                  ].includes(i.key) && i.configured
              ).length
            } Active`,
            sub: "Ads · Drive · Notes · Voice · Scraper",
            accent: "emerald",
          },
        ]}
      />

      {/* Quick Visual Status Map Across All Platforms */}
      <div className="mt-4 rounded-2xl border border-[#E2ECEF]/90 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-extrabold tracking-wider text-[#64748B] uppercase">
            Quick Jump:
          </span>
          {[
            { key: "digio_esign", label: "Digio eSign/KYC", tab: "kyc" as const },
            { key: "cvl_kra", label: "CVL KRA", tab: "kyc" as const },
            { key: "cashfree_pg", label: "Cashfree", tab: "payments" as const },
            { key: "pinelabs_pg", label: "PineLabs", tab: "payments" as const },
            { key: "whatsapp", label: "WhatsApp", tab: "messaging" as const },
            { key: "telegram", label: "Telegram", tab: "messaging" as const },
            { key: "sms", label: "SMS", tab: "messaging" as const },
            { key: "email", label: "Email/Gmail", tab: "messaging" as const },
            { key: "google_ads", label: "Google Ads", tab: "workspace_ads" as const },
            { key: "meta_ads", label: "Meta Ads", tab: "workspace_ads" as const },
            { key: "voice_agent", label: "AI Voice", tab: "workspace_ads" as const },
            { key: "data_scraper", label: "Scraper API", tab: "workspace_ads" as const },
          ].map((svc) => {
            const found = integrations.find((i) => i.key === svc.key);
            const active = found?.mode === "LIVE";
            return (
              <button
                key={svc.key}
                type="button"
                onClick={() => setSectionTab(svc.tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  sectionTab === svc.tab
                    ? "border-[#45C4D6] bg-[#E6F7FA] text-[#0B5D6B]"
                    : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-white"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    active ? "bg-[#0B5D6B]" : "bg-[#45C4D6]"
                  }`}
                />
                {svc.label}
              </button>
            );
          })}
        </div>
      </div>

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] p-3.5 text-sm font-semibold text-[#084853] shadow-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D6B]" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3.5 text-sm font-semibold text-[#E11D48] shadow-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Segmented Navigation Bar */}
      <div className="mt-4 inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-1.5 shadow-xs">
        {[
          { k: "kyc", label: "KYC, PAN & eSign", icon: ShieldCheck },
          { k: "payments", label: "Payments PG", icon: Layers },
          { k: "messaging", label: "WhatsApp, SMS, Email & TG", icon: Layers },
          { k: "workspace_ads", label: "Ads, Drive, Notes & AI", icon: Sparkles },
          { k: "logs", label: "Audit & Webhook Logs", icon: Activity },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.k}
              type="button"
              onClick={() => setSectionTab(t.k as typeof sectionTab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                sectionTab === t.k
                  ? "bg-[#0B5D6B] text-white shadow-xs"
                  : "text-[#475569] hover:bg-[#F4FAFB] hover:text-[#0F172A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {sectionTab === "kyc" && (
        <>
          {/* STEP 1: Simple 3-Mode Selector */}
      <div className="mt-5 rounded-3xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              Step 1 · Choose Environment Mode
            </p>
            <h2 className="mt-0.5 text-base font-extrabold text-[#0F172A]">
              Where are you testing or running right now?
            </h2>
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-1.5 text-xs font-semibold text-[#475569]">
            <input
              type="checkbox"
              checked={useCvlInLiveTest}
              onChange={(e) => setUseCvlInLiveTest(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#0B5D6B]"
            />
            Use CVL KRA API during Live Server Test
          </label>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {/* Mode 1: Localhost Testing */}
          <div
            className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
              activePreset === "localhost_test"
                ? "border-[#0B5D6B] bg-[#E6F7FA]/60 ring-2 ring-[#0B5D6B]/20"
                : "border-[#E2ECEF] bg-[#F4FAFB] hover:border-[#E2ECEF]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#084853]">
                  <Laptop className="h-5 w-5" />
                </span>
                {activePreset === "localhost_test" && (
                  <span className="rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                    Active
                  </span>
                )}
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-[#0F172A]">
                1. Localhost Testing
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Test the full onboarding workflow locally (<code>localhost:3000</code>) without
                external IP restrictions using the built-in offline simulator.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => applyPreset("localhost_test")}
              className="mt-4 w-full rounded-xl bg-[#0B5D6B] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#084853] disabled:opacity-50"
            >
              {activePreset === "localhost_test" ? "Re-Apply Localhost Test" : "Use Localhost Test"}
            </button>
          </div>

          {/* Mode 2: Live Server Test (Sandbox) */}
          <div
            className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
              activePreset === "live_server_test"
                ? "border-[#0B5D6B] bg-[#E6F7FA]/60 ring-2 ring-[#0B5D6B]/20"
                : "border-[#E2ECEF] bg-[#F4FAFB] hover:border-[#E2ECEF]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#084853]">
                  <Globe className="h-5 w-5" />
                </span>
                {activePreset === "live_server_test" && (
                  <span className="rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                    Active
                  </span>
                )}
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-[#0F172A]">
                2. Live Server Test (Sandbox)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Test real PAN/Name/DOB verification, DigiLocker KYC, and eSign against{" "}
                <strong>Digio Sandbox</strong> (<code>ext.digio.in:444</code>).
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => applyPreset("live_server_test")}
              className="mt-4 w-full rounded-xl bg-[#0B5D6B] px-3 py-2.5 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              {activePreset === "live_server_test"
                ? "Re-Apply Live Server Test"
                : "Use Live Server Test"}
            </button>
          </div>

          {/* Mode 3: Live Server Production */}
          <div
            className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
              activePreset === "live_production"
                ? "border-[#0B5D6B] bg-[#E6F7FA]/60 ring-2 ring-[#0B5D6B]/20"
                : "border-[#E2ECEF] bg-[#F4FAFB] hover:border-[#E2ECEF]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#0B5D6B]">
                  <Rocket className="h-5 w-5" />
                </span>
                {activePreset === "live_production" && (
                  <span className="rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                    Active
                  </span>
                )}
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-[#0F172A]">
                3. Live Server Production
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                For live customers using <strong>Digio Production</strong> (<code>api.digio.in</code>)
                and Live CVL KRA with strict SEBI enforcement.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => applyPreset("live_production")}
              className="mt-4 w-full rounded-xl border border-[#0B5D6B] bg-white px-3 py-2.5 text-xs font-bold text-[#0B5D6B] transition hover:bg-[#E6F7FA] disabled:opacity-50"
            >
              {activePreset === "live_production"
                ? "Production Mode Active"
                : "Switch to Production"}
            </button>
          </div>
        </div>
      </div>

      {/* STEP 2: Digio & CVL KRA Cards */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Card 1: Digio */}
        <form
          onSubmit={handleSaveDigio}
          className="overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
            <div className="flex items-center gap-3">
              <ServiceLogo service="digio" size={28} />
              <div>
                <p className="text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                  Step 2A · Digio Unified KYC &amp; eSign
                </p>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Digio (PAN + Aadhaar KYC + eSign)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Saving your Digio keys powers PAN verification, DigiLocker KYC, and Aadhaar eSign together.
                </p>
              </div>
            </div>
            <StatusBadge status={digioItem?.mode || "SANDBOX"} />
          </div>
          <div className="p-6">

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#475569]">Digio Mode</label>
              <select
                value={digioProvider}
                onChange={(e) => setDigioProvider(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
              >
                <option value="digio">Digio API (Real Sandbox / Production)</option>
                <option value="sandbox">Offline Simulator (Test Only)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">Environment</label>
              <select
                value={digioEnv}
                onChange={(e) => setDigioEnv(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
              >
                <option value="sandbox">Sandbox (ext.digio.in:444)</option>
                <option value="production">Production (api.digio.in)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#475569]">Digio Client ID</label>
              <input
                type="text"
                value={digioClientId}
                onChange={(e) => setDigioClientId(e.target.value)}
                placeholder="DIGIO_CLIENT_ID"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#475569]">Digio Client Secret</label>
                {digioItem?.secretStatus?.clientSecret?.hasValue && (
                  <span className="text-[10px] font-bold text-[#0B5D6B]">
                    Saved ({digioItem.secretStatus.clientSecret.masked})
                  </span>
                )}
              </div>
              <input
                type="password"
                value={digioClientSecret}
                onChange={(e) => setDigioClientSecret(e.target.value)}
                placeholder={
                  digioItem?.secretStatus?.clientSecret?.hasValue
                    ? "Leave blank to keep saved"
                    : "DIGIO_CLIENT_SECRET"
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#475569]">
                Digio KYC Client ID <span className="font-normal text-[#64748B]">(Optional)</span>
              </label>
              <input
                type="text"
                value={digioKycClientId}
                onChange={(e) => setDigioKycClientId(e.target.value)}
                placeholder="Same as Client ID if blank"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#475569]">
                  Digio KYC Client Secret <span className="font-normal text-[#64748B]">(Optional)</span>
                </label>
                {digioItem?.secretStatus?.kycClientSecret?.hasValue && (
                  <span className="text-[10px] font-bold text-[#0B5D6B]">
                    Saved ({digioItem.secretStatus.kycClientSecret.masked})
                  </span>
                )}
              </div>
              <input
                type="password"
                value={digioKycClientSecret}
                onChange={(e) => setDigioKycClientSecret(e.target.value)}
                placeholder={
                  digioItem?.secretStatus?.kycClientSecret?.hasValue
                    ? "Leave blank to keep saved"
                    : "DIGIO_KYC_CLIENT_SECRET"
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#475569]">Webhook Secret</label>
                {digioItem?.secretStatus?.webhookSecret?.hasValue && (
                  <span className="text-[10px] font-bold text-[#0B5D6B]">
                    Saved ({digioItem.secretStatus.webhookSecret.masked})
                  </span>
                )}
              </div>
              <input
                type="password"
                value={digioWebhookSecret}
                onChange={(e) => setDigioWebhookSecret(e.target.value)}
                placeholder={
                  digioItem?.secretStatus?.webhookSecret?.hasValue
                    ? "Leave blank to keep saved"
                    : "DIGIO_WEBHOOK_SECRET"
                }
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#475569]">
                DigiLocker Template (Aadhaar Only)
              </label>
              <input
                type="text"
                value={digioTemplateName}
                onChange={(e) => setDigioTemplateName(e.target.value)}
                placeholder="DIGILOCKER_AADHAAR_PAN"
                className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[11px]">
            <span className="truncate font-mono text-[#475569]">
              Webhook URL: <strong>{webhookUrl}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(webhookUrl);
                setCopiedWebhook(true);
                setTimeout(() => setCopiedWebhook(false), 2000);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-bold text-[#475569] ring-1 ring-[#E2ECEF] hover:bg-[#F4FAFB]"
            >
              {copiedWebhook ? <Check className="h-3 w-3 text-[#0B5D6B]" /> : <Copy className="h-3 w-3" />}
              {copiedWebhook ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save Digio Settings
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleTestDigio}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB] disabled:opacity-50"
            >
              <Wifi className="h-3.5 w-3.5 text-[#0B5D6B]" />
              Test Digio Connection
            </button>
          </div>

          {digioTestOutput && (
            <pre className="mt-3 max-h-40 overflow-auto rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-[11px] text-[#475569]">
              {JSON.stringify(digioTestOutput, null, 2)}
            </pre>
          )}
          </div>
        </form>

        {/* Card 2: CVL KRA */}
        <form
          onSubmit={handleSaveCvl}
          className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E2ECEF]/90 bg-white shadow-xs"
        >
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-[#E2ECEF] bg-[#F4FAFB] px-6 py-4">
              <div className="flex items-center gap-3">
                <ServiceLogo service="cvl_kra" size={28} />
                <div>
                  <p className="text-[10px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
                    Step 2B · CVL KRA Registry
                  </p>
                  <h2 className="text-base font-extrabold text-[#0F172A]">
                    CVL KRA (Existing KYC Check)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Checks whether a client already holds a registered KRA KYC or requires fresh Aadhaar KYC.
                  </p>
                </div>
              </div>
              <StatusBadge status={cvlItem?.mode || "SANDBOX"} />
            </div>
            <div className="px-6 pt-2">

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">CVL KRA Mode</label>
                <select
                  value={cvlProvider}
                  onChange={(e) => setCvlProvider(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  <option value="cvlkra">CVL KRA Live API (api.kracvl.com)</option>
                  <option value="sandbox">Sandbox (Offline Test Mode)</option>
                  <option value="digio">Digio KRA API (Uses Digio Keys)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">CVL KRA Token URL</label>
                <input
                  type="text"
                  value={cvlApiUrl}
                  onChange={(e) => setCvlApiUrl(e.target.value)}
                  placeholder="https://api.kracvl.com/int/api/GetToken"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#475569]">CVL User ID</label>
                <input
                  type="text"
                  value={cvlUsername}
                  onChange={(e) => setCvlUsername(e.target.value)}
                  placeholder="ADMIN"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#475569]">POS Code</label>
                <input
                  type="text"
                  value={cvlPosCode}
                  onChange={(e) => setCvlPosCode(e.target.value)}
                  placeholder="DEMO_POS_CODE"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#475569]">CVL Password</label>
                  {cvlItem?.secretStatus?.password?.hasValue && (
                    <span className="text-[10px] font-bold text-[#0B5D6B]">
                      Saved ({cvlItem.secretStatus.password.masked})
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={cvlPassword}
                  onChange={(e) => setCvlPassword(e.target.value)}
                  placeholder={
                    cvlItem?.secretStatus?.password?.hasValue
                      ? "Leave blank to keep saved"
                      : "Enter CVL Password"
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#475569]">Whitelisted Server IP</label>
                <input
                  type="text"
                  value={cvlWhitelistedIp}
                  onChange={(e) => setCvlWhitelistedIp(e.target.value)}
                  placeholder="Demo Server IP (e.g. 127.0.0.1)"
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#475569]">AES Key</label>
                  {cvlItem?.secretStatus?.aesKey?.hasValue && (
                    <span className="text-[10px] font-bold text-[#0B5D6B]">
                      Saved ({cvlItem.secretStatus.aesKey.masked})
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={cvlAesKey}
                  onChange={(e) => setCvlAesKey(e.target.value)}
                  placeholder={
                    cvlItem?.secretStatus?.aesKey?.hasValue
                      ? "Leave blank to keep saved"
                      : "32-char AES Key"
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#475569]">API Key</label>
                  {cvlItem?.secretStatus?.apiKey?.hasValue && (
                    <span className="text-[10px] font-bold text-[#0B5D6B]">
                      Saved ({cvlItem.secretStatus.apiKey.masked})
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={cvlApiKey}
                  onChange={(e) => setCvlApiKey(e.target.value)}
                  placeholder={
                    cvlItem?.secretStatus?.apiKey?.hasValue
                      ? "Leave blank to keep saved"
                      : "32-char API Key"
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono text-xs text-[#0F172A]"
                />
              </div>
            </div>
            </div>
          </div>

          <div className="px-6 pb-6 pt-4">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save CVL KRA Settings
            </button>
          </div>
        </form>
      </div>

      {/* STEP 3: Quick PAN & CVL KRA Tester */}
      <div className="mt-6 rounded-3xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              Step 3 · Verify Now
            </p>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Test PAN &amp; CVL KRA Instantly
            </h2>
            <p className="text-xs text-[#64748B]">
              Enter any PAN number, printed name, and date of birth to verify live PAN &amp; KRA connectivity immediately.
            </p>
          </div>

          {activationSetting && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-semibold text-[#475569]">
                <span>KRA Order:</span>
                <select
                  value={String(activationVal.defaultKraAgency || "AUTO")}
                  onChange={(e) =>
                    updateActivationRules({ defaultKraAgency: e.target.value })
                  }
                  className="rounded border border-[#E2ECEF] bg-white px-2 py-1 text-xs font-bold text-[#0F172A]"
                >
                  <option value="AUTO">AUTO (CVL → NDML → CAMS)</option>
                  <option value="CVL">CVL</option>
                  <option value="NDML">NDML</option>
                  <option value="CAMS">CAMS</option>
                </select>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-semibold text-[#475569]">
                <span>Always Run End-to-End KYC (Selfie + Geo)</span>
                <input
                  type="checkbox"
                  checked={Boolean(activationVal.alwaysRequireEndToEndKyc)}
                  onChange={() =>
                    updateActivationRules({
                      alwaysRequireEndToEndKyc: !activationVal.alwaysRequireEndToEndKyc,
                    })
                  }
                  className="h-4 w-4 accent-[#0B5D6B]"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs font-semibold text-[#475569]">
                <ShieldCheck className="h-4 w-4 text-[#0B5D6B]" />
                <span>Allow Sandbox Activation</span>
                <input
                  type="checkbox"
                  checked={Boolean(activationVal.allowSandboxForActivation)}
                  onChange={() =>
                    updateActivationRules({
                      allowSandboxForActivation: !activationVal.allowSandboxForActivation,
                    })
                  }
                  className="h-4 w-4 accent-[#0B5D6B]"
                />
              </label>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-5">
          <input
            type="text"
            value={testPanNumber}
            onChange={(e) => setTestPanNumber(e.target.value.toUpperCase())}
            placeholder="PAN (e.g. ABCPE1234F)"
            maxLength={10}
            className="rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 font-mono text-xs uppercase text-[#0F172A]"
          />
          <input
            type="text"
            value={testPanName}
            onChange={(e) => setTestPanName(e.target.value)}
            placeholder="Full Name as on PAN"
            className="rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs text-[#0F172A]"
          />
          <input
            type="date"
            value={testPanDob}
            onChange={(e) => setTestPanDob(e.target.value)}
            className="rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs text-[#0F172A]"
          />
          <select
            value={testKraAgency}
            onChange={(e) =>
              setTestKraAgency(e.target.value as "AUTO" | "CVL" | "NDML" | "CAMS")
            }
            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2.5 text-xs font-semibold text-[#0F172A]"
          >
            <option value="AUTO">AUTO (CVL/NDML/CAMS)</option>
            <option value="CVL">CVL KRA</option>
            <option value="NDML">NDML KRA</option>
            <option value="CAMS">CAMS KRA</option>
          </select>
          <button
            type="button"
            disabled={busy || !testPanNumber || !testPanName || !testPanDob}
            onClick={handleTestPanVerify}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {busy ? "Checking..." : "Test PAN & KRA"}
          </button>
        </div>

        {panTestOutput && (
          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
              <p className="font-bold text-[#0F172A]">PAN Verification Output</p>
              <pre className="mt-1.5 max-h-48 overflow-auto text-[11px] text-[#475569]">
                {JSON.stringify(panTestOutput.panResult, null, 2)}
              </pre>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
              <p className="font-bold text-[#0F172A]">CVL KRA Output</p>
              <pre className="mt-1.5 max-h-48 overflow-auto text-[11px] text-[#475569]">
                {JSON.stringify(panTestOutput.kraResult, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
        </>
      )}

      {sectionTab !== "kyc" && (
        <IntegrationsExtraSections
          viewTab={sectionTab}
          integrations={integrations as ExtraIntegrationItem[]}
          recentNotifications={logsBundle.recentNotifications}
          recentWebhooks={logsBundle.recentWebhooks}
          recentPanLogs={logsBundle.recentPanLogs}
          recentKycLogs={logsBundle.recentKycLogs}
          recentTipLogs={logsBundle.recentTipLogs}
          recentAuditLogs={logsBundle.recentAuditLogs}
          recentVoiceLogs={logsBundle.recentVoiceLogs}
          recentScraperLogs={logsBundle.recentScraperLogs}
          recentEmailLogs={logsBundle.recentEmailLogs}
          recentPushLogs={logsBundle.recentPushLogs}
          onRefresh={loadData}
          onFeedback={(m, e) => {
            if (m !== undefined) setMsg(m);
            if (e !== undefined) setErr(e ?? null);
          }}
        />
      )}
    </AdminShell>
  );
}
