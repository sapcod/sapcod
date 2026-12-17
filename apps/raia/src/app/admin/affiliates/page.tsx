"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Award,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  MousePointerClick,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { buildAffiliateEmbedHtml } from "@/lib/affiliate-html";

interface PartnerRow {
  id: string;
  affiliateCode: string;
  fullName: string;
  email: string;
  mobile: string;
  source: string;
  status: string;
  commissionType: string;
  commissionRate: number;
  promotionPlan: string | null;
  websiteOrSocial: string | null;
  payoutMethod: string | null;
  payoutDetails: string | null;
  pixelUrl: string | null;
  createdAt: string;
  metrics: {
    clicks: number;
    impressions: number;
    incomplete: number;
    complete: number;
    paidConversions: number;
    commissionEarned: number;
    commissionPaid: number;
    conversionRatePct: number;
  };
}

interface ClickRow {
  id: string;
  eventType: string;
  ipAddress: string | null;
  userAgent: string | null;
  referrerUrl: string | null;
  landingPath: string | null;
  registrationStage: string;
  leadName: string | null;
  leadEmail: string | null;
  leadMobile: string | null;
  createdAt: string;
  affiliatePartner: { affiliateCode: string; fullName: string; status: string };
  asset: { id: string; title: string; assetType: string } | null;
}

interface AssetRow {
  id: string;
  title: string;
  assetType: string;
  bannerText: string | null;
  bannerCtaText: string | null;
  imageUrl: string | null;
  targetUrl: string;
  bannerWidth: number;
  bannerHeight: number;
  dimensions: string | null;
  utmCampaign: string | null;
  isActive: boolean;
  createdAt: string;
}

interface CommissionRow {
  id: string;
  grossAmount: number;
  commissionAmount: number;
  status: string;
  notes: string | null;
  payoutReference: string | null;
  createdAt: string;
  affiliatePartner: { affiliateCode: string; fullName: string; email: string };
  client: { id: string; registrationId: string; fullName: string; mobile: string } | null;
}

interface AffiliateSettings {
  defaultCommissionType: "PERCENTAGE" | "FIXED_INR";
  defaultCommissionRate: number;
  attributionWindowDays: number;
  autoApproveCommissionOnPaid: boolean;
  minimumPayoutInr: number;
  allowPublicSignup: boolean;
}

interface AffiliatesApiResponse {
  partners: PartnerRow[];
  assets: AssetRow[];
  clicks: ClickRow[];
  completeRegistrations: ClickRow[];
  incompleteRegistrations: ClickRow[];
  commissions: CommissionRow[];
  settings: AffiliateSettings;
}

type AffTab = "partners" | "assets" | "clicks" | "registrations" | "commissions" | "settings";

const BANNER_SIZE_PRESETS = [
  { id: "300x250", label: "300 × 250 px — Medium Rectangle (Most Popular)", w: 300, h: 250 },
  { id: "728x90", label: "728 × 90 px — Leaderboard Banner", w: 728, h: 90 },
  { id: "160x600", label: "160 × 600 px — Wide Skyscraper", w: 160, h: 600 },
  { id: "300x600", label: "300 × 600 px — Half Page Ad", w: 300, h: 600 },
  { id: "320x100", label: "320 × 100 px — Mobile Leaderboard", w: 320, h: 100 },
  { id: "1080x1080", label: "1080 × 1080 px — Square Social / Instagram", w: 1080, h: 1080 },
  { id: "1200x628", label: "1200 × 628 px — Facebook / LinkedIn Ad", w: 1200, h: 628 },
  { id: "custom", label: "Custom Width × Height (px)", w: 0, h: 0 },
];

const formatInr = (val: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val || 0);

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function AdminAffiliatesPage() {
  const [data, setData] = useState<AffiliatesApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<AffTab>("partners");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add Affiliate Partner modal state
  const [addPartnerOpen, setAddPartnerOpen] = useState(false);
  const [partnerForm, setPartnerForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    affiliateCode: "",
    status: "APPROVED" as "APPROVED" | "PENDING",
    commissionType: "PERCENTAGE" as "PERCENTAGE" | "FIXED_INR",
    commissionRate: 15,
    websiteOrSocial: "",
    payoutMethod: "UPI" as "UPI" | "BANK_TRANSFER",
    payoutDetails: "",
    pixelUrl: "",
    promotionPlan: "",
  });

  // Banner & Link Creator state
  const bannerFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [sizePreset, setSizePreset] = useState("300x250");
  const [assetForm, setAssetForm] = useState({
    title: "",
    assetType: "BANNER" as "BANNER" | "LINK",
    targetUrl: "/register",
    imageUrl: "",
    bannerWidth: 300,
    bannerHeight: 250,
    bannerText: "",
    bannerCtaText: "Start 7 Days Free Trial",
    utmCampaign: "",
  });

  // Partner selector to copy personalized embed/tracking URLs
  const [previewPartnerCode, setPreviewPartnerCode] = useState("");
  const [rateEdits, setRateEdits] = useState<Record<string, number>>({});
  const [settingsForm, setSettingsForm] = useState<AffiliateSettings | null>(null);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/affiliates", { cache: "no-store" });
      const json = (await res.json()) as AffiliatesApiResponse & { error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Failed to load affiliate manager.");
        return;
      }
      setData(json);
      setSettingsForm(json.settings);
      const map: Record<string, number> = {};
      for (const p of json.partners) map[p.id] = p.commissionRate;
      setRateEdits(map);
      const firstApproved = json.partners.find((p) => p.status === "APPROVED");
      setPreviewPartnerCode((prev) => prev || firstApproved?.affiliateCode || "");
    } catch {
      showToast("err", "Network error loading affiliate manager.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const approvedPartners = useMemo(
    () => (data?.partners || []).filter((p) => p.status === "APPROVED"),
    [data]
  );

  const patchAffiliate = async (key: string, payload: Record<string, unknown>, msg: string) => {
    setBusyId(key);
    try {
      const res = await fetch("/api/affiliates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Update failed.");
        return;
      }
      showToast("ok", msg);
      await loadData();
    } catch {
      showToast("err", "Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId("create-partner");
    try {
      const res = await fetch("/api/affiliates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminAction: "create_partner",
          ...partnerForm,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        showToast("err", json.error || "Failed to add partner.");
        return;
      }
      showToast("ok", json.message || "Affiliate partner created.");
      setPartnerForm({
        fullName: "",
        email: "",
        mobile: "",
        affiliateCode: "",
        status: "APPROVED",
        commissionType: "PERCENTAGE",
        commissionRate: data?.settings.defaultCommissionRate ?? 15,
        websiteOrSocial: "",
        payoutMethod: "UPI",
        payoutDetails: "",
        pixelUrl: "",
        promotionPlan: "",
      });
      setAddPartnerOpen(false);
      await loadData();
    } catch {
      showToast("err", "Network error adding partner.");
    } finally {
      setBusyId(null);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/affiliates/banner-upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !json.imageUrl) {
        showToast("err", json.error || "Failed to upload banner image.");
        return;
      }
      setAssetForm((f) => ({
        ...f,
        assetType: "BANNER",
        imageUrl: json.imageUrl!,
        title: f.title || file.name.replace(/\.[^.]+$/, ""),
      }));
      showToast("ok", "Banner image uploaded! Complete details and click Publish Creative.");
    } catch {
      showToast("err", "Network error uploading image.");
    } finally {
      setUploadingBanner(false);
      if (bannerFileInputRef.current) bannerFileInputRef.current.value = "";
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (assetForm.assetType === "BANNER" && !assetForm.imageUrl && !assetForm.bannerText) {
      showToast("err", "Upload a banner image or enter banner headline copy.");
      return;
    }
    setBusyId("create-asset");
    try {
      const res = await fetch("/api/affiliates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminAction: "create_asset",
          ...assetForm,
          dimensions: `${assetForm.bannerWidth}x${assetForm.bannerHeight}`,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Failed to create affiliate asset.");
        return;
      }
      showToast("ok", "Affiliate creative published! Active for all approved partners & Client Portal.");
      setAssetForm({
        title: "",
        assetType: "BANNER",
        targetUrl: "/register",
        imageUrl: "",
        bannerWidth: 300,
        bannerHeight: 250,
        bannerText: "",
        bannerCtaText: "Start 7 Days Free Trial",
        utmCampaign: "",
      });
      setSizePreset("300x250");
      await loadData();
    } catch {
      showToast("err", "Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCopy = (txt: string, label: string) => {
    void navigator.clipboard.writeText(txt);
    showToast("ok", `${label} copied to clipboard.`);
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const totalClicks = data?.partners.reduce((s, p) => s + p.metrics.clicks, 0) ?? 0;
  const totalImpressions = data?.partners.reduce((s, p) => s + p.metrics.impressions, 0) ?? 0;
  const totalCommission = data?.partners.reduce((s, p) => s + p.metrics.commissionEarned, 0) ?? 0;
  const pendingApprovals = data?.partners.filter((p) => p.status === "PENDING").length ?? 0;
  const sampleCode = previewPartnerCode || "YOUR_CODE";

  const draftEmbed = useMemo(
    () =>
      buildAffiliateEmbedHtml({
        origin: origin || "https://yourcompany.com",
        affiliateCode: sampleCode,
        assetId: "ASSET_ID",
        title: assetForm.title || "Your Company Banner",
        assetType: assetForm.assetType,
        imageUrl: assetForm.imageUrl || null,
        bannerWidth: assetForm.bannerWidth,
        bannerHeight: assetForm.bannerHeight,
        bannerText: assetForm.bannerText || null,
        bannerCtaText: assetForm.bannerCtaText || null,
      }),
    [
      origin,
      sampleCode,
      assetForm.title,
      assetForm.assetType,
      assetForm.imageUrl,
      assetForm.bannerWidth,
      assetForm.bannerHeight,
      assetForm.bannerText,
      assetForm.bannerCtaText,
    ]
  );

  return (
    <AdminShell>
      <div className="space-y-6">
        <AdminPageHeader
          badge="Growth & Partner Attribution"
          badgePulse
          title="Affiliate Program Command Center"
          description="Create & approve affiliate partners, upload custom sized banner creatives (300x250, 728x90, custom), manage referral links, and audit clicks/IPs/pixels."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab("partners");
                  setAddPartnerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Affiliate Partner
              </button>
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] shadow-2xs transition hover:bg-[#F4FAFB] hover:text-[#084853]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#0B5D6B]" />
                Refresh Reports
              </button>
            </div>
          }
        />

        {/* Light Executive Strip matching Dashboard */}
        <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-sm sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2]/70 p-3">
              <p className="text-[11px] font-bold uppercase text-[#E11D48]">Pending Approval</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{pendingApprovals}</p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
              <p className="text-[11px] font-bold uppercase text-[#0B5D6B]">Approved Partners</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{approvedPartners.length}</p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
              <p className="text-[11px] font-bold uppercase text-[#0B5D6B]">Banner Creatives</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{data?.assets.length ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3">
              <p className="text-[11px] font-bold uppercase text-[#0B5D6B]">Clicks / Views</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                {totalClicks}{" "}
                <span className="text-xs font-semibold text-[#64748B]">/ {totalImpressions}</span>
              </p>
            </div>
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3">
              <p className="text-[11px] font-bold uppercase text-[#0B5D6B]">Total Commission</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{formatInr(totalCommission)}</p>
            </div>
          </div>
        </div>

        {toast && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-bold ${
              toast.type === "ok"
                ? "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
                : "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
            }`}
          >
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} className="underline">
              Close
            </button>
          </div>
        )}

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "partners", label: `Partners & Approvals (${data?.partners.length ?? 0})`, icon: UserCheck },
              { id: "assets", label: `Banners & Links Studio (${data?.assets.length ?? 0})`, icon: ImageIcon },
              { id: "clicks", label: `Clicks & IP Logs (${data?.clicks.length ?? 0})`, icon: MousePointerClick },
              { id: "registrations", label: "Complete vs Incomplete", icon: Award },
              { id: "commissions", label: "Commission & Payouts", icon: Wallet },
              { id: "settings", label: "Program Rules", icon: Settings2 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "bg-[#0B5D6B] text-white shadow-sm"
                    : "border border-[#E2ECEF] bg-white text-[#475569] hover:bg-[#F4FAFB]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {loading || !data ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-[#E2ECEF] bg-white">
            <Loader2 className="h-7 w-7 animate-spin text-[#0B5D6B]" />
          </div>
        ) : (
          <>
            {/* TAB 1: PARTNERS & DIRECT CREATION */}
            {tab === "partners" && (
              <div className="space-y-5">
                {addPartnerOpen && (
                  <form
                    onSubmit={(e) => void handleCreatePartner(e)}
                    className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-[#E2ECEF] pb-3">
                      <div>
                        <h3 className="text-base font-extrabold text-[#0F172A]">
                          Create Affiliate Partner Directly
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          Auto-links existing client accounts by email/mobile and issues an instant referral link when Approved.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAddPartnerOpen(false)}
                        className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Partner Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rahul Market Signals"
                          value={partnerForm.fullName}
                          onChange={(e) => setPartnerForm((f) => ({ ...f, fullName: e.target.value }))}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Email Address *</label>
                        <input
                          type="email"
                          required
                          placeholder="partner@domain.com"
                          value={partnerForm.email}
                          onChange={(e) => setPartnerForm((f) => ({ ...f, email: e.target.value }))}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">10-Digit Mobile *</label>
                        <input
                          type="tel"
                          required
                          placeholder="9876543210"
                          value={partnerForm.mobile}
                          onChange={(e) => setPartnerForm((f) => ({ ...f, mobile: e.target.value }))}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">
                          Custom Affiliate Code (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="Leave blank to auto-generate (e.g. AFF-FINPRO)"
                          value={partnerForm.affiliateCode}
                          onChange={(e) =>
                            setPartnerForm((f) => ({ ...f, affiliateCode: e.target.value.toUpperCase() }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Approval Status</label>
                        <select
                          value={partnerForm.status}
                          onChange={(e) =>
                            setPartnerForm((f) => ({
                              ...f,
                              status: e.target.value as "APPROVED" | "PENDING",
                            }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-semibold"
                        >
                          <option value="APPROVED">APPROVED (Active Immediately)</option>
                          <option value="PENDING">PENDING (Requires Later Approval)</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-bold text-[#475569]">Commission Type</label>
                          <select
                            value={partnerForm.commissionType}
                            onChange={(e) =>
                              setPartnerForm((f) => ({
                                ...f,
                                commissionType: e.target.value as "PERCENTAGE" | "FIXED_INR",
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2ECEF] px-2 py-2"
                          >
                            <option value="PERCENTAGE">% Share</option>
                            <option value="FIXED_INR">₹ Fixed</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block font-bold text-[#475569]">Rate</label>
                          <input
                            type="number"
                            min={0}
                            value={partnerForm.commissionRate}
                            onChange={(e) =>
                              setPartnerForm((f) => ({
                                ...f,
                                commissionRate: Number(e.target.value),
                              }))
                            }
                            className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Website / YouTube</label>
                        <input
                          type="text"
                          placeholder="https://youtube.com/@partner"
                          value={partnerForm.websiteOrSocial}
                          onChange={(e) =>
                            setPartnerForm((f) => ({ ...f, websiteOrSocial: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Payout UPI / Bank</label>
                        <input
                          type="text"
                          placeholder="partner@upi or Account Details"
                          value={partnerForm.payoutDetails}
                          onChange={(e) =>
                            setPartnerForm((f) => ({ ...f, payoutDetails: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">S2S Postback Pixel URL</label>
                        <input
                          type="url"
                          placeholder="https://tracker.com/postback?event={event}&amount={amount}"
                          value={partnerForm.pixelUrl}
                          onChange={(e) => setPartnerForm((f) => ({ ...f, pixelUrl: e.target.value }))}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAddPartnerOpen(false)}
                        className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-bold text-[#475569]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busyId === "create-partner"}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-5 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                      >
                        {busyId === "create-partner" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <UserPlus className="h-3.5 w-3.5" />
                        )}
                        Save &amp; Create Affiliate
                      </button>
                    </div>
                  </form>
                )}

                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#0F172A]">
                        Registered Affiliate Partners ({data.partners.length})
                      </h2>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        Referral links remain strictly blocked until approved by Admin.
                      </p>
                    </div>
                    {!addPartnerOpen && (
                      <button
                        type="button"
                        onClick={() => setAddPartnerOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B5D6B] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        + Add Affiliate Partner
                      </button>
                    )}
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                        <tr>
                          <th className="py-2 pr-3">Partner &amp; Tracking URL</th>
                          <th className="py-2 pr-3">Contact &amp; Origin</th>
                          <th className="py-2 pr-3">Traffic &amp; Funnel</th>
                          <th className="py-2 pr-3">Commission Rate</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">Admin Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2ECEF]">
                        {data.partners.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 pr-3">
                              <p className="font-bold text-[#0F172A]">{p.fullName}</p>
                              <div className="mt-0.5 flex items-center gap-1.5">
                                <span className="font-mono font-bold text-[#0B5D6B]">
                                  {p.affiliateCode}
                                </span>
                                {p.status === "APPROVED" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy(`${origin}/r/${p.affiliateCode}`, "Referral URL")
                                    }
                                    className="inline-flex items-center gap-1 rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                                  >
                                    <Copy className="h-3 w-3" /> Copy Link
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3 pr-3 text-[#475569]">
                              <p>{p.email}</p>
                              <p>
                                {p.mobile} ·{" "}
                                <span className="rounded bg-[#F4FAFB] px-1.5 py-0.5 text-[10px] font-bold">
                                  {p.source}
                                </span>
                              </p>
                            </td>
                            <td className="py-3 pr-3">
                              <p>
                                Clicks: <strong>{p.metrics.clicks}</strong> · Views:{" "}
                                <strong>{p.metrics.impressions}</strong>
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                Incomplete: {p.metrics.incomplete} · Complete: {p.metrics.complete} (
                                {p.metrics.conversionRatePct}%)
                              </p>
                            </td>
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  className="w-16 rounded-lg border border-[#E2ECEF] px-2 py-1 text-xs font-bold"
                                  value={rateEdits[p.id] ?? p.commissionRate}
                                  onChange={(e) =>
                                    setRateEdits((prev) => ({
                                      ...prev,
                                      [p.id]: Number(e.target.value),
                                    }))
                                  }
                                />
                                <span className="text-[11px]">
                                  {p.commissionType === "FIXED_INR" ? "₹" : "%"}
                                </span>
                              </div>
                              <p className="mt-1 font-bold text-[#0B5D6B]">
                                Earned: {formatInr(p.metrics.commissionEarned)}
                              </p>
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  p.status === "APPROVED"
                                    ? "bg-[#E6F7FA] text-[#084853]"
                                    : p.status === "REJECTED"
                                      ? "bg-[#FFF1F2] text-[#E11D48]"
                                      : "bg-[#FFF1F2] text-[#E11D48]"
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap gap-1.5">
                                {p.status !== "APPROVED" && (
                                  <button
                                    type="button"
                                    disabled={busyId === `app-${p.id}`}
                                    onClick={() =>
                                      void patchAffiliate(
                                        `app-${p.id}`,
                                        {
                                          action: "update_partner_status",
                                          partnerId: p.id,
                                          status: "APPROVED",
                                          commissionRate: rateEdits[p.id] ?? p.commissionRate,
                                        },
                                        `${p.affiliateCode} approved & link activated!`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white hover:bg-[#084853]"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                )}
                                {p.status === "APPROVED" && (
                                  <button
                                    type="button"
                                    disabled={busyId === `save-${p.id}`}
                                    onClick={() =>
                                      void patchAffiliate(
                                        `save-${p.id}`,
                                        {
                                          action: "update_partner_status",
                                          partnerId: p.id,
                                          status: "APPROVED",
                                          commissionRate: rateEdits[p.id] ?? p.commissionRate,
                                        },
                                        `Commission updated for ${p.affiliateCode}`
                                      )
                                    }
                                    className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                                  >
                                    Save Rate
                                  </button>
                                )}
                                {p.status !== "REJECTED" && (
                                  <button
                                    type="button"
                                    disabled={busyId === `rej-${p.id}`}
                                    onClick={() =>
                                      void patchAffiliate(
                                        `rej-${p.id}`,
                                        {
                                          action: "update_partner_status",
                                          partnerId: p.id,
                                          status: "REJECTED",
                                          rejectionReason: "Rejected by Admin",
                                        },
                                        `${p.affiliateCode} paused/rejected.`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#E6F7FA] px-2.5 py-1.5 font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    {p.status === "APPROVED" ? "Deactivate" : "Reject"}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {data.partners.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-[#64748B]">
                              No affiliate partners yet. Click <strong>Add Affiliate Partner</strong>{" "}
                              above or share <code>/affiliate</code>.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PRO BANNER & LINK CREATIVE STUDIO */}
            {tab === "assets" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => void handleCreateAsset(e)}
                  className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm lg:col-span-5 xl:col-span-4"
                >
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                    <Plus className="h-4 w-4 text-[#0B5D6B]" />
                    Create Banner Creative or Campaign Link
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Upload exact ad creatives (e.g. 300×250, 728×90) and bind a referral landing URL for Client Portal &amp; Affiliate Partners.
                  </p>

                  <div className="mt-4 space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block font-bold text-[#475569]">
                        Campaign / Banner Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Nifty Intraday 300x250 Sidebar Ad"
                        value={assetForm.title}
                        onChange={(e) => setAssetForm((f) => ({ ...f, title: e.target.value }))}
                        className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Material Type</label>
                        <select
                          value={assetForm.assetType}
                          onChange={(e) =>
                            setAssetForm((f) => ({
                              ...f,
                              assetType: e.target.value as "BANNER" | "LINK",
                            }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-semibold"
                        >
                          <option value="BANNER">Image / Display Banner</option>
                          <option value="LINK">Tracked Text / Deep Link</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">
                          Size Preset (px)
                        </label>
                        <select
                          value={sizePreset}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSizePreset(val);
                            const preset = BANNER_SIZE_PRESETS.find((p) => p.id === val);
                            if (preset && preset.w > 0) {
                              setAssetForm((f) => ({
                                ...f,
                                bannerWidth: preset.w,
                                bannerHeight: preset.h,
                              }));
                            }
                          }}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-semibold"
                        >
                          {BANNER_SIZE_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Width (px)</label>
                        <input
                          type="number"
                          min={20}
                          max={4000}
                          value={assetForm.bannerWidth}
                          onChange={(e) => {
                            setSizePreset("custom");
                            setAssetForm((f) => ({
                              ...f,
                              bannerWidth: Number(e.target.value) || 300,
                            }));
                          }}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">Height (px)</label>
                        <input
                          type="number"
                          min={20}
                          max={4000}
                          value={assetForm.bannerHeight}
                          onChange={(e) => {
                            setSizePreset("custom");
                            setAssetForm((f) => ({
                              ...f,
                              bannerHeight: Number(e.target.value) || 250,
                            }));
                          }}
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                        />
                      </div>
                    </div>

                    {/* Direct Banner Image Upload */}
                    <div className="rounded-xl border border-dashed border-[#45C4D6] bg-[#E6F7FA]/40 p-3.5">
                      <label className="block font-bold text-[#0F172A]">
                        Banner Creative Image (PNG, JPG, WebP, GIF · Max 5 MB)
                      </label>
                      <input
                        ref={bannerFileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => void handleBannerUpload(e)}
                        className="hidden"
                      />
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={uploadingBanner}
                          onClick={() => bannerFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                        >
                          {uploadingBanner ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          {uploadingBanner ? "Uploading Image..." : "Upload Banner Image"}
                        </button>
                        {assetForm.imageUrl && (
                          <button
                            type="button"
                            onClick={() => setAssetForm((f) => ({ ...f, imageUrl: "" }))}
                            className="rounded-lg border border-[#E11D48]/30 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#E11D48]"
                          >
                            Remove Image
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="Or paste image URL (auto-filled after upload)"
                        value={assetForm.imageUrl}
                        onChange={(e) => setAssetForm((f) => ({ ...f, imageUrl: e.target.value }))}
                        className="mt-2 w-full rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                      />
                      {assetForm.imageUrl && (
                        <div className="mt-3 overflow-hidden rounded-lg border border-[#E2ECEF] bg-white p-2 text-center">
                          <p className="mb-1 text-[10px] font-bold text-[#64748B]">
                            Creative Preview ({assetForm.bannerWidth} × {assetForm.bannerHeight} px)
                          </p>
                          <div className="flex justify-center overflow-auto">
                            <Image
                              src={assetForm.imageUrl}
                              alt="Banner Preview"
                              width={assetForm.bannerWidth}
                              height={assetForm.bannerHeight}
                              unoptimized
                              className="max-h-56 w-auto rounded object-contain border border-[#E2ECEF]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block font-bold text-[#475569]">
                        Destination Landing Link / Page URL *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="/register or https://yourcompany.com/plans/..."
                        value={assetForm.targetUrl}
                        onChange={(e) => setAssetForm((f) => ({ ...f, targetUrl: e.target.value }))}
                        className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {[
                          { label: "Registration Desk", path: "/register" },
                          { label: "Free Trial Page", path: "/free-trial" },
                          { label: "Home / Plans", path: "/#services" },
                          { label: "Performance", path: "/performance" },
                        ].map((preset) => (
                          <button
                            key={preset.path}
                            type="button"
                            onClick={() => setAssetForm((f) => ({ ...f, targetUrl: preset.path }))}
                            className="rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-semibold text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">
                          CTA Button Label
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Join Free Trial"
                          value={assetForm.bannerCtaText}
                          onChange={(e) =>
                            setAssetForm((f) => ({ ...f, bannerCtaText: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-[#475569]">UTM Campaign</label>
                        <input
                          type="text"
                          placeholder="e.g. nifty_300x250"
                          value={assetForm.utmCampaign}
                          onChange={(e) =>
                            setAssetForm((f) => ({ ...f, utmCampaign: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-bold text-[#475569]">
                        Banner Text / Ad Copy (Optional Fallback)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="SEBI Registered Research Desk · Trade with Discipline..."
                        value={assetForm.bannerText}
                        onChange={(e) =>
                          setAssetForm((f) => ({ ...f, bannerText: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                      />
                    </div>

                    {/* Auto-Generated Website HTML Embed Code Preview */}
                    <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                          <Code2 className="h-3.5 w-3.5 text-[#0B5D6B]" />
                          Auto-Generated Website HTML + Pixel Code
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(draftEmbed.embedHtml, "Preview HTML + Pixel Code")}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:bg-[#E6F7FA] hover:text-[#084853]"
                        >
                          <Copy className="h-3 w-3" />
                          Copy HTML
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        Live preview for partners ({sampleCode}). Approved affiliates automatically get this HTML personalized with their referral code in Client Portal.
                      </p>
                      <textarea
                        readOnly
                        rows={4}
                        value={draftEmbed.embedHtml}
                        onFocus={(e) => e.currentTarget.select()}
                        className="mt-2 w-full resize-none rounded-lg border border-[#E2ECEF] bg-white p-2 font-mono text-[10.5px] leading-relaxed text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busyId === "create-asset" || uploadingBanner}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                    >
                      {busyId === "create-asset" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      Publish Affiliate Material
                    </button>
                  </div>
                </form>

                {/* Published Materials Gallery — 2 Cards Per Row */}
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm lg:col-span-7 xl:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECEF] pb-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                        <Link2 className="h-4 w-4 text-[#0B5D6B]" />
                        Active Banners &amp; Campaign Links ({data.assets.length})
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Automatically synced with approved Client Portal affiliates and Public Partner Dashboard.
                      </p>
                    </div>
                    {approvedPartners.length > 0 && (
                      <div className="text-xs">
                        <label className="mr-1.5 font-semibold text-[#475569]">Preview Code:</label>
                        <select
                          value={previewPartnerCode}
                          onChange={(e) => setPreviewPartnerCode(e.target.value)}
                          className="rounded-lg border border-[#E2ECEF] px-2.5 py-1.5 font-mono font-bold text-[#E11D48]"
                        >
                          {approvedPartners.map((p) => (
                            <option key={p.id} value={p.affiliateCode}>
                              {p.affiliateCode} ({p.fullName})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {data.assets.map((a) => {
                      const { trackLink, embedHtml: embedSnippet } = buildAffiliateEmbedHtml({
                        origin: origin || "https://yourcompany.com",
                        affiliateCode: sampleCode,
                        assetId: a.id,
                        title: a.title,
                        assetType: a.assetType,
                        imageUrl: a.imageUrl || null,
                        bannerWidth: a.bannerWidth,
                        bannerHeight: a.bannerHeight,
                        bannerText: a.bannerText,
                        bannerCtaText: a.bannerCtaText,
                      });

                      return (
                        <div
                          key={a.id}
                          className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs"
                        >
                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h3 className="text-sm font-extrabold text-[#0F172A] truncate">
                                    {a.title}
                                  </h3>
                                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#475569] border border-[#E2ECEF]">
                                    {a.assetType} · {a.bannerWidth}×{a.bannerHeight} px
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      a.isActive
                                        ? "bg-[#E6F7FA] text-[#084853]"
                                        : "bg-[#E2ECEF] text-[#475569]"
                                    }`}
                                  >
                                    {a.isActive ? "ACTIVE" : "PAUSED"}
                                  </span>
                                </div>
                                <p className="mt-1 inline-flex items-center gap-1 text-[#64748B]">
                                  Destination:{" "}
                                  <strong className="text-[#0F172A] truncate">{a.targetUrl}</strong>{" "}
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void patchAffiliate(
                                      `asset-${a.id}`,
                                      { action: "toggle_asset", assetId: a.id, isActive: !a.isActive },
                                      `Asset ${a.isActive ? "paused" : "activated"}.`
                                    )
                                  }
                                  className="rounded-lg border border-[#E2ECEF] bg-white px-2 py-1 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                                >
                                  {a.isActive ? "Pause" : "Activate"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void patchAffiliate(
                                      `del-${a.id}`,
                                      { action: "delete_asset", assetId: a.id },
                                      "Affiliate asset deleted."
                                    )
                                  }
                                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#FFF1F2] hover:text-[#E11D48]"
                                  title="Delete Asset"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>

                            {a.imageUrl && (
                              <div className="mt-3 flex h-44 items-center justify-center overflow-hidden rounded-xl border border-[#E2ECEF] bg-white p-2.5">
                                <Image
                                  src={a.imageUrl}
                                  alt={a.title}
                                  width={a.bannerWidth || 300}
                                  height={a.bannerHeight || 250}
                                  unoptimized
                                  className="max-h-40 w-auto rounded object-contain"
                                />
                              </div>
                            )}

                            {a.bannerText && (
                              <p className="mt-2 rounded-lg bg-white border border-[#E2ECEF] p-2.5 font-medium text-[#0F172A] line-clamp-2">
                                {a.bannerText}
                              </p>
                            )}

                            <div className="mt-3">
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                                <span>Website HTML + Pixel Embed</span>
                                <span className="font-mono text-[#0B5D6B]">{sampleCode}</span>
                              </div>
                              <textarea
                                readOnly
                                rows={3}
                                value={embedSnippet}
                                onFocus={(e) => e.currentTarget.select()}
                                className="mt-1 w-full resize-none rounded-lg border border-[#E2ECEF] bg-white p-2 font-mono text-[10px] leading-relaxed text-[#475569] focus:border-[#0B5D6B] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-[#E2ECEF]/70">
                            <button
                              type="button"
                              onClick={() => handleCopy(trackLink, "Tracked Partner URL")}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 font-bold text-[#475569] hover:bg-[#F4FAFB]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              Copy Link ({sampleCode})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(embedSnippet, "HTML Banner + Pixel Embed")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white hover:bg-[#084853]"
                            >
                              <Code2 className="h-3.5 w-3.5" />
                              Copy HTML + Pixel
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {data.assets.length === 0 && (
                      <div className="rounded-xl border border-dashed border-[#E2ECEF] py-10 text-center text-xs text-[#64748B] md:col-span-2">
                        Upload a banner image (e.g. 300×250 px) on the left and add your destination URL to create your first affiliate banner.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CLICKS, IPs & IMPRESSIONS */}
            {tab === "clicks" && (
              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Real-Time Click, IP Address &amp; Impression Audit ({data.clicks.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                      <tr>
                        <th className="py-2 pr-3">Timestamp</th>
                        <th className="py-2 pr-3">Partner</th>
                        <th className="py-2 pr-3">Event Type</th>
                        <th className="py-2 pr-3">Visitor IP</th>
                        <th className="py-2 pr-3">Asset / Referrer</th>
                        <th className="py-2">Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2ECEF]">
                      {data.clicks.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-3 text-[#475569]">{formatDateTime(c.createdAt)}</td>
                          <td className="py-2.5 pr-3 font-bold">
                            {c.affiliatePartner.affiliateCode}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold">{c.eventType}</td>
                          <td className="py-2.5 pr-3 font-mono text-[#475569]">
                            {c.ipAddress || "—"}
                          </td>
                          <td className="py-2.5 pr-3 text-[#475569]">
                            {c.asset ? c.asset.title : c.landingPath || "/"}
                            {c.referrerUrl && (
                              <span className="block truncate max-w-[200px] text-[10px] text-[#64748B]">
                                {c.referrerUrl}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5">
                            <span className="rounded-full bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-bold">
                              {c.registrationStage}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {data.clicks.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-[#64748B]">
                            No click or impression events tracked yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 4: COMPLETE VS INCOMPLETE */}
            {tab === "registrations" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                  <h2 className="text-base font-bold text-[#084853]">
                    Complete Registrations ({data.completeRegistrations.length})
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Visitors who submitted full plan registration or paid subscriptions.
                  </p>
                  <div className="mt-4 space-y-2.5 text-xs">
                    {data.completeRegistrations.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/40 p-3.5">
                        <div className="flex justify-between font-bold text-[#0F172A]">
                          <span>
                            {r.leadName || "Registered Client"} · {r.leadMobile}
                          </span>
                          <span className="text-[#084853]">{r.registrationStage}</span>
                        </div>
                        <p className="mt-1 text-[#475569]">
                          {r.leadEmail} · Partner: <strong>{r.affiliatePartner.affiliateCode}</strong> · IP:{" "}
                          {r.ipAddress}
                        </p>
                      </div>
                    ))}
                    {data.completeRegistrations.length === 0 && (
                      <p className="text-xs text-[#64748B]">No complete registrations tracked yet.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E11D48]/30 bg-white p-6 shadow-sm">
                  <h2 className="text-base font-bold text-[#E11D48]">
                    Incomplete Registrations / Trial Leads ({data.incompleteRegistrations.length})
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Visitors who entered contact/lead details via affiliate link without finishing KYC/payment.
                  </p>
                  <div className="mt-4 space-y-2.5 text-xs">
                    {data.incompleteRegistrations.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2]/40 p-3.5">
                        <div className="flex justify-between font-bold text-[#0F172A]">
                          <span>
                            {r.leadName || "Lead Prospect"} · {r.leadMobile}
                          </span>
                          <span className="text-[#E11D48]">INCOMPLETE_LEAD</span>
                        </div>
                        <p className="mt-1 text-[#475569]">
                          {r.leadEmail} · Partner: <strong>{r.affiliatePartner.affiliateCode}</strong> · IP:{" "}
                          {r.ipAddress} · {formatDateTime(r.createdAt)}
                        </p>
                      </div>
                    ))}
                    {data.incompleteRegistrations.length === 0 && (
                      <p className="text-xs text-[#64748B]">No incomplete affiliate leads yet.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: COMMISSIONS */}
            {tab === "commissions" && (
              <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Commission &amp; Payout Ledger ({data.commissions.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                      <tr>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Affiliate Partner</th>
                        <th className="py-2 pr-3">Client</th>
                        <th className="py-2 pr-3">Sale Value</th>
                        <th className="py-2 pr-3">Commission</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Payout Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2ECEF]">
                      {data.commissions.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-3 text-[#475569]">{formatDateTime(c.createdAt)}</td>
                          <td className="py-2.5 pr-3 font-bold">
                            {c.affiliatePartner.fullName} ({c.affiliatePartner.affiliateCode})
                          </td>
                          <td className="py-2.5 pr-3">
                            {c.client?.fullName || "—"} ({c.client?.registrationId || "—"})
                          </td>
                          <td className="py-2.5 pr-3">{formatInr(c.grossAmount)}</td>
                          <td className="py-2.5 pr-3 font-black text-[#0B5D6B]">
                            {formatInr(c.commissionAmount)}
                          </td>
                          <td className="py-2.5 pr-3 font-bold">{c.status}</td>
                          <td className="py-2.5">
                            {c.status !== "PAID" && c.status !== "CANCELLED" && (
                              <button
                                type="button"
                                onClick={() =>
                                  void patchAffiliate(
                                    `pay-${c.id}`,
                                    {
                                      action: "update_commission_status",
                                      commissionId: c.id,
                                      status: "PAID",
                                      payoutReference: `SETTLED-${new Date().toISOString().slice(0, 10)}`,
                                    },
                                    "Commission marked PAID."
                                  )
                                }
                                className="rounded-lg bg-[#0B5D6B] px-3 py-1 font-bold text-white hover:bg-[#084853]"
                              >
                                Mark Paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {data.commissions.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-[#64748B]">
                            No commissions earned yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 6: GLOBAL SETTINGS */}
            {tab === "settings" && settingsForm && (
              <div className="max-w-2xl rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Global Affiliate Commission &amp; Attribution Settings
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-[#475569]">
                      Default Commission Type
                    </label>
                    <select
                      value={settingsForm.defaultCommissionType}
                      onChange={(e) =>
                        setSettingsForm((s) =>
                          s
                            ? {
                                ...s,
                                defaultCommissionType: e.target.value as "PERCENTAGE" | "FIXED_INR",
                              }
                            : s
                        )
                      }
                      className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED_INR">Fixed INR Flat (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#475569]">
                      Default Commission Rate
                    </label>
                    <input
                      type="number"
                      value={settingsForm.defaultCommissionRate}
                      onChange={(e) =>
                        setSettingsForm((s) =>
                          s ? { ...s, defaultCommissionRate: Number(e.target.value) } : s
                        )
                      }
                      className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#475569]">
                      Cookie Attribution Window (Days)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.attributionWindowDays}
                      onChange={(e) =>
                        setSettingsForm((s) =>
                          s ? { ...s, attributionWindowDays: Number(e.target.value) } : s
                        )
                      }
                      className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#475569]">
                      Minimum Payout Threshold (₹)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.minimumPayoutInr}
                      onChange={(e) =>
                        setSettingsForm((s) =>
                          s ? { ...s, minimumPayoutInr: Number(e.target.value) } : s
                        )
                      }
                      className="w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={settingsForm.autoApproveCommissionOnPaid}
                      onChange={(e) =>
                        setSettingsForm((s) =>
                          s ? { ...s, autoApproveCommissionOnPaid: e.target.checked } : s
                        )
                      }
                    />
                    Auto-approve affiliate commissions when client payment verifies PAID
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={settingsForm.allowPublicSignup}
                      onChange={(e) =>
                        setSettingsForm((s) =>
                          s ? { ...s, allowPublicSignup: e.target.checked } : s
                        )
                      }
                    />
                    Allow public partner applications on /affiliate
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void patchAffiliate(
                      "save-settings",
                      { action: "save_settings", ...settingsForm },
                      "Global affiliate rules updated."
                    )
                  }
                  className="mt-5 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#084853]"
                >
                  Save Program Settings
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
