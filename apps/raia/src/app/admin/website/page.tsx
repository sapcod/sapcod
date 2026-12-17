"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { AdminTelemetryStrip } from "@/components/AdminTelemetryStrip";
import { ServiceLogo } from "@/components/ServiceLogos";
import {
  DEFAULT_WEBSITE_CONFIG,
  type FaqConfig,
  type TestimonialConfig,
  type WebsiteConfig,
  type WhatsappAgentConfig,
} from "@/lib/website-config";
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Globe,
  HelpCircle,
  LayoutTemplate,
  Loader2,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

type SectionTab = "overview" | "whatsapp" | "hero" | "about" | "contact" | "testimonials" | "faqs";

export default function AdminWebsiteControlPage() {
  const [config, setConfig] = useState<WebsiteConfig>(DEFAULT_WEBSITE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingWaId, setUploadingWaId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleWhatsappAvatarUpload = async (targetId: string, file: File) => {
    setUploadingWaId(targetId);
    setMsg(null);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("agentId", targetId);
      fd.append("file", file);
      const res = await fetch("/api/admin/website/whatsapp-avatar", {
        method: "POST",
        body: fd,
      });
      const j = (await res.json()) as { error?: string; avatarUrl?: string };
      if (!res.ok || !j.avatarUrl) {
        setErr(j.error || "Could not upload WhatsApp profile image.");
        return;
      }
      const nextUrl = j.avatarUrl;
      const nextConfig: WebsiteConfig =
        targetId === "header"
          ? { ...config, whatsappHeaderAvatarUrl: nextUrl }
          : {
              ...config,
              whatsappAgents: config.whatsappAgents.map((a) =>
                a.id === targetId ? { ...a, avatarUrl: nextUrl } : a
              ),
            };
      setConfig(nextConfig);

      const saveRes = await fetch("/api/admin/website", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextConfig),
      });
      if (saveRes.ok) {
        setMsg("WhatsApp profile pic updated & published live to website widget.");
      }
    } catch {
      setErr("Network error uploading WhatsApp profile image.");
    } finally {
      setUploadingWaId(null);
    }
  };
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<SectionTab>("overview");

  useEffect(() => {
    fetch("/api/admin/website", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.config) setConfig(json.config);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/website", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Failed to save website configuration.");
      else {
        setConfig(json.config);
        setMsg("Website settings published live across Home, Header, Contact & Footer.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/website", { method: "DELETE" });
      const json = await res.json();
      if (res.ok && json.config) {
        setConfig(json.config);
        setMsg("Website content restored to defaults.");
      }
    } finally {
      setSaving(false);
    }
  };

  // WhatsApp Agents Helpers
  const addWhatsappAgent = () => {
    const next: WhatsappAgentConfig = {
      id: `wa-${Date.now()}`,
      name: "New Support Specialist",
      role: "Advisory Desk",
      phone: "919000000000",
      greetingMessage: "Hello Your Company team, I need assistance.",
      isActive: true,
    };
    setConfig((prev) => ({ ...prev, whatsappAgents: [...prev.whatsappAgents, next] }));
  };

  const updateWhatsappAgent = (id: string, patch: Partial<WhatsappAgentConfig>) => {
    setConfig((prev) => ({
      ...prev,
      whatsappAgents: prev.whatsappAgents.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const removeWhatsappAgent = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      whatsappAgents: prev.whatsappAgents.filter((a) => a.id !== id),
    }));
  };

  // Testimonial Helpers
  const addTestimonial = () => {
    const item: TestimonialConfig = {
      id: `t-${Date.now()}`,
      initials: "TR",
      name: "New Client Name",
      role: "Active Subscriber",
      tag: "Nifty Options",
      avatar: "",
      quote: "Consistent technical discipline and transparent execution!",
    };
    setConfig((prev) => ({ ...prev, testimonials: [...prev.testimonials, item] }));
  };

  const updateTestimonial = (id: string, patch: Partial<TestimonialConfig>) => {
    setConfig((prev) => ({
      ...prev,
      testimonials: prev.testimonials.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const removeTestimonial = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      testimonials: prev.testimonials.filter((t) => t.id !== id),
    }));
  };

  // FAQ Helpers
  const addFaq = () => {
    const num = String(config.faqs.length + 1).padStart(2, "0");
    const item: FaqConfig = {
      id: `faq-${Date.now()}`,
      num,
      category: "Services",
      q: "New Question?",
      a: "Detailed answer for clients.",
    };
    setConfig((prev) => ({ ...prev, faqs: [...prev.faqs, item] }));
  };

  const updateFaq = (id: string, patch: Partial<FaqConfig>) => {
    setConfig((prev) => ({
      ...prev,
      faqs: prev.faqs.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const removeFaq = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((f) => f.id !== id),
    }));
  };

  return (
    <AdminShell>
      {/* Executive Header matching Dashboard */}
      <AdminPageHeader
        title="Website &amp; Multi-WhatsApp Control Center"
        badge="Public Site Controls"
        badgePulse
        description="Manage homepage Hero, Analyst badge, Services & Plans headings, Floating Multi-WhatsApp desks, Contact disclosures, Testimonials, and FAQs live."
        actions={
          <>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB]"
            >
              View Live Site <ExternalLink className="h-3.5 w-3.5 text-[#0B5D6B]" />
            </Link>
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] transition hover:bg-[#E6F7FA] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
            </button>
            <button
              type="button"
              disabled={saving || loading}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Publishing..." : "Save & Publish Website"}
            </button>
          </>
        }
      />

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA] p-3.5 text-sm font-semibold text-[#0B5D6B] shadow-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-2xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3.5 text-sm font-semibold text-[#E11D48] shadow-xs">
          {err}
        </div>
      )}

      {/* Unified Executive Telemetry Strip */}
      <AdminTelemetryStrip
        tiles={[
          {
            label: "Live CTA Button",
            value: config.headerCtaText || "7 Days Free Trial",
            sub: config.expertPhone,
            accent: "emerald",
          },
          {
            label: "WhatsApp Desks",
            value: `${config.whatsappAgents.filter((a) => a.isActive).length} Active`,
            sub: `Widget: ${config.whatsappWidgetEnabled ? "Enabled" : "Hidden"}`,
            accent: "emerald",
          },
          {
            label: "Testimonials",
            value: config.testimonials.length,
            sub: "Published client reviews",
            accent: "amber",
          },
          {
            label: "Published FAQs",
            value: config.faqs.length,
            sub: "Client help center",
            accent: "sky",
          },
          {
            label: "Performance Nav",
            value: config.showPerformanceNav ? "Public On" : "Hidden",
            sub: "SEBI Research & P&L",
            accent: "cyan",
          },
        ]}
      />

      {/* Unified Segmented Tab Bar */}
      <div className="mt-5 inline-flex flex-wrap gap-1 rounded-2xl border border-[#E2ECEF]/90 bg-white p-1.5 shadow-xs">
        {[
          { key: "overview" as const, label: "All Website Pages", icon: LayoutTemplate },
          { key: "whatsapp" as const, label: "WhatsApp Desks", icon: MessageCircle },
          { key: "hero" as const, label: "Hero & Analyst", icon: Sparkles },
          { key: "about" as const, label: "About & Headings", icon: Globe },
          { key: "contact" as const, label: "Contact, Header & Footer", icon: Globe },
          { key: "testimonials" as const, label: "Testimonials", icon: Sparkles },
          { key: "faqs" as const, label: "FAQs", icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.key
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

      {loading ? (
        <div className="mt-6 rounded-3xl border border-[#E2ECEF] bg-white p-12 text-center text-sm text-[#64748B] shadow-xs">
          Loading website configuration...
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-[#E2ECEF]/90 bg-white p-6 shadow-xs sm:p-7">
          {/* 0. WHOLE WEBSITE OVERVIEW & QUICK CONTROLS */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Whole Website Pages &amp; Global Feature Switches
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Manage every public page, ad landing funnel, pricing cards, SEBI disclosures, and live widgets from one unified center.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    title: "Homepage & Landing Showcase",
                    route: "/",
                    desc: "Hero section, Analyst badge, About copy, Services showcase, Testimonials & FAQs.",
                    actionLabel: "Edit Hero & About",
                    onEdit: () => setTab("hero"),
                    logo: null as string | null,
                  },
                  {
                    title: "7-Day Free Trial Ad Landing Page",
                    route: "/free-trial",
                    desc: "Multi-service Google Ads conversion page feeding directly into Lead CRM.",
                    actionLabel: "Edit Trial CTA Text",
                    onEdit: () => setTab("contact"),
                    logo: "google_ads",
                  },
                  {
                    title: "Self-Onboarding & Cashfree Checkout",
                    route: "/register",
                    desc: "Client plan purchase, Cashfree PG settlement, PAN Lite + CVL KRA & Digio eSign.",
                    actionLabel: "Manage Plans & Fees",
                    href: "/admin/plans",
                    logo: "cashfree",
                  },
                  {
                    title: "Public Track Record & SEBI PDFs",
                    route: "/performance",
                    desc: "Live call performance P&L ledger and published Reg 25 Research Report PDFs.",
                    actionLabel: "Manage Research PDFs",
                    href: "/admin/compliance",
                    logo: null,
                  },
                  {
                    title: "Multi-Agent WhatsApp & Contact Desk",
                    route: "/contact-us",
                    desc: "Floating multi-agent WhatsApp selector & inquiry capture synced to CRM.",
                    actionLabel: "Configure WhatsApp Desks",
                    onEdit: () => setTab("whatsapp"),
                    logo: "whatsapp",
                  },
                  {
                    title: "SEBI Investor Charter & Policies",
                    route: "/policies/investor-charter",
                    desc: "Disclosures, SCORES/ODR links, MITC terms, Refund & Privacy policies.",
                    actionLabel: "Edit Compliance Disclosures",
                    onEdit: () => setTab("contact"),
                    logo: "cvl_kra",
                  },
                ].map((card) => (
                  <div
                    key={card.route}
                    className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 transition hover:border-[#45C4D6] hover:bg-white hover:shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {card.logo ? (
                            <ServiceLogo service={card.logo} size={22} />
                          ) : (
                            <ShieldCheck className="h-5 w-5 text-[#0B5D6B]" />
                          )}
                          <h3 className="text-sm font-extrabold text-[#0F172A]">{card.title}</h3>
                        </div>
                        <Link
                          href={card.route}
                          target="_blank"
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF] hover:bg-[#E6F7FA]"
                        >
                          Live <ExternalLink className="h-2.5 w-2.5" />
                        </Link>
                      </div>
                      <p className="mt-1 font-mono text-[11px] font-semibold text-[#64748B]">
                        {card.route}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#475569]">{card.desc}</p>
                    </div>
                    <div className="mt-4">
                      {card.href ? (
                        <Link
                          href={card.href}
                          className="inline-flex w-full items-center justify-center rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                        >
                          {card.actionLabel} →
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={card.onEdit}
                          className="inline-flex w-full items-center justify-center rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] hover:border-[#084853] hover:text-[#084853]"
                        >
                          {card.actionLabel}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-4 sm:grid-cols-2">
                <label className="flex items-center justify-between gap-3 rounded-xl bg-white p-3.5 text-xs font-bold text-[#0F172A] ring-1 ring-[#E2ECEF]">
                  <span>Show Public Performance &amp; Research PDF Link in Site Header</span>
                  <input
                    type="checkbox"
                    checked={config.showPerformanceNav}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, showPerformanceNav: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#0B5D6B]"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 rounded-xl bg-white p-3.5 text-xs font-bold text-[#0F172A] ring-1 ring-[#E2ECEF]">
                  <span>Enable Floating Multi-Agent WhatsApp Widget Globally</span>
                  <input
                    type="checkbox"
                    checked={config.whatsappWidgetEnabled}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        whatsappWidgetEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#0B5D6B]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 1. MULTIPLE WHATSAPP CHAT SUPPORT */}
          {tab === "whatsapp" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Multiple WhatsApp Chat Desks
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Customers see a floating multi-agent WhatsApp selector widget on every page and
                    dedicated cards on the Contact page.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2 text-xs font-bold text-[#0B5D6B]">
                  <input
                    type="checkbox"
                    checked={config.whatsappWidgetEnabled}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, whatsappWidgetEnabled: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#0B5D6B]"
                  />
                  Show Floating Multi-WhatsApp Widget
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-[#475569]">Widget Header Title</label>
                  <input
                    value={config.whatsappWidgetTitle}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, whatsappWidgetTitle: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm focus:border-[#0B5D6B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#475569]">Widget Subtitle</label>
                  <input
                    value={config.whatsappWidgetSubtitle}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, whatsappWidgetSubtitle: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm focus:border-[#0B5D6B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Admin Header Profile Pic for Floating WhatsApp Chat */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#25D366] bg-white text-[#0B5D6B]">
                    {config.whatsappHeaderAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={config.whatsappHeaderAvatarUrl}
                        alt="WhatsApp Chat Admin Avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <MessageCircle className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">
                      WhatsApp Widget Header Admin Profile Pic
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Displayed at the top of the floating WhatsApp chat popup across the public website.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95">
                    {uploadingWaId === "header" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                    {uploadingWaId === "header" ? "Uploading..." : "Upload Admin Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingWaId === "header"}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) void handleWhatsappAvatarUpload("header", f);
                      }}
                      className="hidden"
                    />
                  </label>
                  {config.whatsappHeaderAvatarUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({ ...p, whatsappHeaderAvatarUrl: "" }))
                      }
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    WhatsApp Support Numbers ({config.whatsappAgents.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addWhatsappAgent}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0B5D6B] px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add WhatsApp Agent
                  </button>
                </div>

                {config.whatsappAgents.map((agent) => (
                  <div
                    key={agent.id}
                    className="grid items-end gap-3 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 sm:grid-cols-12"
                  >
                    <div className="flex items-center gap-2.5 sm:col-span-3">
                      <label
                        title={`Upload WhatsApp profile pic for ${agent.name}`}
                        className="group relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-[#25D366]/60 bg-white text-[#0B5D6B]"
                      >
                        {agent.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={agent.avatarUrl}
                            alt={agent.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <MessageCircle className="h-5 w-5" />
                        )}
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-900/25 opacity-0 transition group-hover:opacity-100">
                          {uploadingWaId === agent.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                          ) : (
                            <Camera className="h-3.5 w-3.5 text-white" />
                          )}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingWaId === agent.id}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (f) void handleWhatsappAvatarUpload(agent.id, f);
                          }}
                          className="hidden"
                        />
                      </label>
                      <div className="min-w-0 flex-1">
                        <label className="text-[11px] font-semibold text-[#64748B]">
                          Desk / Agent Name
                        </label>
                        <input
                          value={agent.name}
                          onChange={(e) => updateWhatsappAgent(agent.id, { name: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-semibold text-[#64748B]">
                        Department / Role
                      </label>
                      <input
                        value={agent.role}
                        onChange={(e) => updateWhatsappAgent(agent.id, { role: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-[#64748B]">
                        WhatsApp Number
                      </label>
                      <input
                        value={agent.phone}
                        onChange={(e) => updateWhatsappAgent(agent.id, { phone: e.target.value })}
                        placeholder="919000000000"
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-semibold text-[#64748B]">
                        Auto-Filled Message
                      </label>
                      <input
                        value={agent.greetingMessage}
                        onChange={(e) =>
                          updateWhatsappAgent(agent.id, { greetingMessage: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="flex items-end justify-between gap-2 sm:col-span-1">
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={agent.isActive}
                          onChange={(e) =>
                            updateWhatsappAgent(agent.id, { isActive: e.target.checked })
                          }
                          className="accent-[#0B5D6B]"
                        />
                        Live
                      </label>
                      <button
                        type="button"
                        onClick={() => removeWhatsappAgent(agent.id)}
                        className="rounded-lg p-1.5 text-[#E11D48] hover:bg-[#FFF1F2]"
                        title="Remove agent"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. HERO & ANALYST */}
          {tab === "hero" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Top Hero Pill Badge</label>
                <input
                  value={config.heroBadge}
                  onChange={(e) => setConfig((p) => ({ ...p, heroBadge: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Headline Part 1</label>
                <input
                  value={config.heroTitleStart}
                  onChange={(e) => setConfig((p) => ({ ...p, heroTitleStart: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">
                  Headline Green Highlight
                </label>
                <input
                  value={config.heroTitleHighlight}
                  onChange={(e) => setConfig((p) => ({ ...p, heroTitleHighlight: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Headline Ending</label>
                <input
                  value={config.heroTitleEnd}
                  onChange={(e) => setConfig((p) => ({ ...p, heroTitleEnd: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Hero Primary CTA Text</label>
                <input
                  value={config.heroPrimaryCta}
                  onChange={(e) => setConfig((p) => ({ ...p, heroPrimaryCta: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Hero Subtitle</label>
                <textarea
                  rows={3}
                  value={config.heroSubtitle}
                  onChange={(e) => setConfig((p) => ({ ...p, heroSubtitle: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Analyst Name</label>
                <input
                  value={config.heroAnalystName}
                  onChange={(e) => setConfig((p) => ({ ...p, heroAnalystName: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Analyst Designation</label>
                <input
                  value={config.heroAnalystTitle}
                  onChange={(e) => setConfig((p) => ({ ...p, heroAnalystTitle: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Analyst Reg Text</label>
                <input
                  value={config.heroAnalystReg}
                  onChange={(e) => setConfig((p) => ({ ...p, heroAnalystReg: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {/* 3. ABOUT & PACKAGES SECTION TITLES */}
          {tab === "about" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#475569]">About Badge</label>
                <input
                  value={config.aboutBadge}
                  onChange={(e) => setConfig((p) => ({ ...p, aboutBadge: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">About Highlight Strip</label>
                <input
                  value={config.aboutHighlightBanner}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, aboutHighlightBanner: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">About Title Start</label>
                <input
                  value={config.aboutTitleStart}
                  onChange={(e) => setConfig((p) => ({ ...p, aboutTitleStart: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">About Green Highlight</label>
                <input
                  value={config.aboutTitleHighlight}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, aboutTitleHighlight: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">About Description</label>
                <textarea
                  rows={3}
                  value={config.aboutDescription}
                  onChange={(e) => setConfig((p) => ({ ...p, aboutDescription: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Services Section Title</label>
                <input
                  value={config.servicesTitleStart}
                  onChange={(e) => setConfig((p) => ({ ...p, servicesTitleStart: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">
                  Services Green Highlight
                </label>
                <input
                  value={config.servicesTitleHighlight}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, servicesTitleHighlight: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Services Subtitle</label>
                <input
                  value={config.servicesSubtitle}
                  onChange={(e) => setConfig((p) => ({ ...p, servicesSubtitle: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Packages Heading Start</label>
                <input
                  value={config.packagesTitleStart}
                  onChange={(e) => setConfig((p) => ({ ...p, packagesTitleStart: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">
                  Packages Green Highlight
                </label>
                <input
                  value={config.packagesTitleHighlight}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, packagesTitleHighlight: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {/* 4. CONTACT, HEADER & FOOTER */}
          {tab === "contact" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#475569]">Header CTA Button Label</label>
                <input
                  value={config.headerCtaText}
                  onChange={(e) => setConfig((p) => ({ ...p, headerCtaText: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">
                  Talk to Expert Helpline Phone
                </label>
                <input
                  value={config.expertPhone}
                  onChange={(e) => setConfig((p) => ({ ...p, expertPhone: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Support Email</label>
                <input
                  value={config.supportEmail}
                  onChange={(e) => setConfig((p) => ({ ...p, supportEmail: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Compliance Email</label>
                <input
                  value={config.complianceEmail}
                  onChange={(e) => setConfig((p) => ({ ...p, complianceEmail: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Registered Office</label>
                <input
                  value={config.registeredOffice}
                  onChange={(e) => setConfig((p) => ({ ...p, registeredOffice: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#475569]">Working Office</label>
                <input
                  value={config.workingOffice}
                  onChange={(e) => setConfig((p) => ({ ...p, workingOffice: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#475569]">
                  <input
                    type="checkbox"
                    checked={config.showPerformanceNav}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, showPerformanceNav: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#0B5D6B]"
                  />
                  Show &ldquo;Performance&rdquo; link in main website navigation header
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Footer Description</label>
                <textarea
                  rows={2}
                  value={config.footerSummary}
                  onChange={(e) => setConfig((p) => ({ ...p, footerSummary: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Mandatory Risk Warning</label>
                <textarea
                  rows={3}
                  value={config.mandatoryRiskWarning}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, mandatoryRiskWarning: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#475569]">Copyright Line</label>
                <input
                  value={config.copyrightText}
                  onChange={(e) => setConfig((p) => ({ ...p, copyrightText: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {/* 5. TESTIMONIALS EDITOR */}
          {tab === "testimonials" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Client Testimonials ({config.testimonials.length})
                </h2>
                <button
                  type="button"
                  onClick={addTestimonial}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0B5D6B] px-3.5 py-1.5 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Testimonial
                </button>
              </div>
              {config.testimonials.map((t) => (
                <div
                  key={t.id}
                  className="grid gap-3 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 sm:grid-cols-4"
                >
                  <input
                    value={t.name}
                    onChange={(e) => updateTestimonial(t.id, { name: e.target.value })}
                    placeholder="Client Name"
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold"
                  />
                  <input
                    value={t.role}
                    onChange={(e) => updateTestimonial(t.id, { role: e.target.value })}
                    placeholder="Role / Experience"
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    value={t.tag}
                    onChange={(e) => updateTestimonial(t.id, { tag: e.target.value })}
                    placeholder="Segment Tag"
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      value={t.avatar}
                      onChange={(e) => updateTestimonial(t.id, { avatar: e.target.value })}
                      placeholder="Avatar URL"
                      className="flex-1 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeTestimonial(t.id)}
                      className="rounded-xl border border-[#E11D48]/30 bg-white px-2.5 text-[#E11D48] hover:bg-[#FFF1F2]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={t.quote}
                    onChange={(e) => updateTestimonial(t.id, { quote: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs sm:col-span-4"
                  />
                </div>
              ))}
            </div>
          )}

          {/* 6. FAQ EDITOR */}
          {tab === "faqs" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Website FAQs ({config.faqs.length})
                </h2>
                <button
                  type="button"
                  onClick={addFaq}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0B5D6B] px-3.5 py-1.5 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add FAQ
                </button>
              </div>
              {config.faqs.map((f) => (
                <div
                  key={f.id}
                  className="grid gap-3 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 sm:grid-cols-12"
                >
                  <input
                    value={f.num}
                    onChange={(e) => updateFaq(f.id, { num: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 text-center font-mono text-xs font-bold sm:col-span-1"
                  />
                  <select
                    value={f.category}
                    onChange={(e) => updateFaq(f.id, { category: e.target.value })}
                    className="rounded-xl border border-[#E2ECEF] bg-white px-2.5 py-2 text-xs sm:col-span-3"
                  >
                    {["Getting Started", "Services", "Trading & Research", "Support"].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    value={f.q}
                    onChange={(e) => updateFaq(f.id, { q: e.target.value })}
                    placeholder="Question"
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold sm:col-span-7"
                  />
                  <button
                    type="button"
                    onClick={() => removeFaq(f.id)}
                    className="flex items-center justify-center rounded-xl border border-[#E11D48]/30 bg-white px-2.5 text-[#E11D48] hover:bg-[#FFF1F2] sm:col-span-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <textarea
                    rows={2}
                    value={f.a}
                    onChange={(e) => updateFaq(f.id, { a: e.target.value })}
                    placeholder="Answer"
                    className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs sm:col-span-12"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
