"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { SerializedPackageView } from "@/lib/package-utils";
import { fireBrowserPixelEvent } from "@/components/AdPixelManager";
import { captureAndReadClientUtms } from "@/lib/utm-tracking";
import {
  CheckCircle2,
  AlertCircle,
  Shield,
  IndianRupee,
  Check,
  Sparkles,
  Lock,
  FileCheck2,
  ArrowRight,
  Clock,
  Layers,
  CreditCard,
  ShieldCheck,
  PhoneCall,
} from "lucide-react";

declare global {
  interface Window {
    Cashfree?: (opts: { mode: "production" | "sandbox" }) => {
      checkout: (opts: {
        paymentSessionId: string;
        redirectTarget?: "_modal" | "_self" | "_blank";
      }) => Promise<{ error?: { message?: string }; paymentDetails?: unknown }>;
    };
  }
}

function loadCashfreeSdk(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Cashfree) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.getElementById("cashfree-v3-sdk");
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Cashfree)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.id = "cashfree-v3-sdk";
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Cashfree));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface SelectedPlanChoice {
  packageId: string;
  durationLabel: string;
}

function buildInitialSelection(
  packages: SerializedPackageView[],
  initialPkgId?: string,
  initialDuration?: string
): SelectedPlanChoice[] {
  if (packages.length === 0) return [];
  const chosen = packages.find((p) => p.id === initialPkgId) || packages[0];
  const enabledTiers = chosen.tiers.filter((t) => t.enabled && t.price > 0);
  const desired = (initialDuration || "").trim().toLowerCase();
  const matchingTier = enabledTiers.find((t) => t.label.toLowerCase() === desired);
  return [
    {
      packageId: chosen.id,
      durationLabel: matchingTier?.label || enabledTiers[0]?.label || chosen.durationLabel,
    },
  ];
}

export function ClientRegistrationSection({
  packages,
  controlledPlans,
  onChangePlans,
  initialPackageId,
  initialDuration,
}: {
  packages: SerializedPackageView[];
  controlledPlans?: SelectedPlanChoice[];
  onChangePlans?: React.Dispatch<React.SetStateAction<SelectedPlanChoice[]>>;
  initialPackageId?: string;
  initialDuration?: string;
}) {
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [clientCategory, setClientCategory] = useState("Individual");
  const [mitcAccepted, setMitcAccepted] = useState(false);
  const [internalPlans, setInternalPlans] = useState<SelectedPlanChoice[]>(() =>
    buildInitialSelection(packages, initialPackageId, initialDuration)
  );

  const selectedPlans = controlledPlans ?? internalPlans;
  const setSelectedPlans = onChangePlans ?? setInternalPlans;

  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sandboxModal, setSandboxModal] = useState<{
    orderId: string;
    totalPayable: number;
    packageSummary: string;
  } | null>(null);
  const [success, setSuccess] = useState<{
    registrationId: string;
    status: string;
    message: string;
    selectedSummary: string;
    totalPayable: number;
    paidViaCashfree?: boolean;
    onboardingUrl?: string | null;
  } | null>(null);

  // Auto-verify if redirected back from Cashfree PG (?cf_order_id=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const cfOrderId = params.get("cf_order_id");
    if (!cfOrderId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setPaying(true);
      fetch("/api/checkout/cashfree/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: cfOrderId }),
      })
        .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
        .then(({ ok, j }) => {
          if (!active) return;
          if (!ok) {
            setError(j.error || "Cashfree payment verification failed.");
          } else {
            setSuccess({
              registrationId: j.registrationId || cfOrderId,
              status: j.clientStatus || "ONBOARDING_LINK_SENT",
              message:
                "Payment confirmed via Cashfree! Redirecting you directly to KYC & 12-page eSign Verification...",
              selectedSummary: `Cashfree Order ${cfOrderId}`,
              totalPayable: Number(j.amountPaid || 0),
              paidViaCashfree: true,
              onboardingUrl: j.onboardingUrl || null,
            });
            if (j.onboardingUrl) {
              window.setTimeout(() => {
                window.location.assign(j.onboardingUrl);
              }, 1100);
            }
          }
        })
        .catch(() => {
          if (active) setError("Unable to verify Cashfree return status.");
        })
        .finally(() => {
          if (active) setPaying(false);
        });
    });
    return () => {
      active = false;
    };
  }, []);

  const togglePlan = (pkg: SerializedPackageView) => {
    setSelectedPlans((prev) => {
      const exists = prev.some((s) => s.packageId === pkg.id);
      if (exists) {
        return prev.length > 1 ? prev.filter((s) => s.packageId !== pkg.id) : prev;
      }
      const enabledTiers = pkg.tiers.filter((t) => t.enabled && t.price > 0);
      return [
        ...prev,
        {
          packageId: pkg.id,
          durationLabel: enabledTiers[0]?.label || pkg.durationLabel,
        },
      ];
    });
  };

  const updatePlanDuration = (pkgId: string, durationLabel: string) => {
    setSelectedPlans((prev) =>
      prev.map((item) => (item.packageId === pkgId ? { ...item, durationLabel } : item))
    );
  };

  const pricingBreakdown = useMemo(() => {
    const lines = selectedPlans
      .map((choice) => {
        const pkg = packages.find((p) => p.id === choice.packageId);
        if (!pkg) return null;
        const tiers = pkg.tiers.filter((t) => t.enabled && t.price > 0);
        const tier =
          tiers.find((t) => t.label === choice.durationLabel) ||
          tiers[0] || { label: pkg.durationLabel, price: pkg.baseFee, months: 1 };
        const fee = tier.price;
        const gst = Math.round(fee * ((pkg.gstRate || 18) / 100) * 100) / 100;
        return {
          packageId: pkg.id,
          name: pkg.name,
          segment: pkg.segment,
          durationLabel: tier.label,
          fee,
          gst,
          total: fee + gst,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const totalBase = lines.reduce((sum, l) => sum + l.fee, 0);
    const totalGst = Math.round(lines.reduce((sum, l) => sum + l.gst, 0) * 100) / 100;
    const totalPayable = Math.round((totalBase + totalGst) * 100) / 100;
    const sebiCapExceeded =
      (clientCategory === "Individual" || clientCategory === "HUF") && totalBase > 151000;

    return { lines, totalBase, totalGst, totalPayable, sebiCapExceeded };
  }, [selectedPlans, packages, clientCategory]);

  const verifyCashfreeOrder = async (orderId: string, selectedSummary: string, totalPayable: number) => {
    setPaying(true);
    try {
      const res = await fetch("/api/checkout/cashfree/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Payment not completed yet. Please try again.");
        return;
      }
      setSandboxModal(null);
      fireBrowserPixelEvent("Purchase", {
        value: totalPayable,
        currency: "INR",
        contentName: selectedSummary,
        eventId: json.pixelEventId || `purchase_${orderId}`,
      });
      setSuccess({
        registrationId: json.registrationId || orderId,
        status: json.clientStatus || "ONBOARDING_LINK_SENT",
        message:
          "Payment received & verified via Cashfree! Redirecting you directly to PAN, KYC & 12-Page MITC eSign...",
        selectedSummary,
        totalPayable,
        paidViaCashfree: true,
        onboardingUrl: json.onboardingUrl || null,
      });
      if (json.onboardingUrl) {
        window.setTimeout(() => {
          window.location.assign(json.onboardingUrl);
        }, 1100);
      }
    } catch {
      setError("Network error while verifying payment.");
    } finally {
      setPaying(false);
    }
  };

  const handleCashfreePayNow = async () => {
    if (selectedPlans.length === 0) {
      setError("Select at least one Research Advisory Plan.");
      return;
    }
    if (!fullName.trim() || !mobile.trim() || !email.trim()) {
      setError("Please fill Full Name, Mobile Number, and Email Address first.");
      return;
    }
    if (pricingBreakdown.sebiCapExceeded) {
      setError(
        "SEBI RA Fee Cap Alert: Base fee for Individual / HUF clients cannot exceed ₹1,51,000 (+ GST) per year.",
      );
      return;
    }
    if (!mitcAccepted) {
      setError(
        "Please tick the SEBI Terms & Conditions and MITC consent checkbox before proceeding to payment.",
      );
      return;
    }

    setError(null);
    setPaying(true);
    const summaryLabel = pricingBreakdown.lines
      .map((l) => `${l.name} (${l.durationLabel})`)
      .join(", ");

    try {
      const res = await fetch("/api/checkout/cashfree/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobile,
          email,
          address,
          clientCategory,
          selectedPlans,
          mitcAccepted: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to initiate Cashfree checkout.");
        setPaying(false);
        return;
      }

      fireBrowserPixelEvent("InitiateCheckout", {
        value: pricingBreakdown.totalPayable,
        currency: "INR",
        contentName: summaryLabel,
        eventId: json.pixelEventId,
      });

      if (json.mode === "SANDBOX") {
        setSandboxModal({
          orderId: json.orderId,
          totalPayable: json.totalPayable,
          packageSummary: summaryLabel,
        });
        setPaying(false);
        return;
      }

      const sdkOk = await loadCashfreeSdk();
      if (!sdkOk || !window.Cashfree) {
        setError("Unable to load Cashfree Checkout SDK. Please disable blockers or retry.");
        setPaying(false);
        return;
      }

      const cf = window.Cashfree({
        mode: json.environment === "production" ? "production" : "sandbox",
      });
      const checkoutResult = await cf.checkout({
        paymentSessionId: json.paymentSessionId,
        redirectTarget: "_modal",
      });

      if (checkoutResult?.error) {
        setError(checkoutResult.error.message || "Cashfree payment cancelled or failed.");
        setPaying(false);
        return;
      }

      await verifyCashfreeOrder(json.orderId, summaryLabel, json.totalPayable);
    } catch {
      setError("Unable to reach Cashfree Payment Gateway. Please try again.");
      setPaying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPlans.length === 0) {
      setError("Select at least one Research Advisory Plan.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const primary = selectedPlans[0];
      const tracked = captureAndReadClientUtms();
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobile,
          email,
          packageId: primary.packageId,
          preferredDuration: primary.durationLabel,
          selectedPlans,
          address,
          utmSource: tracked.utmSource,
          utmMedium: tracked.utmMedium,
          utmCampaign: tracked.utmCampaign,
          utmContent: tracked.utmContent,
          value1: tracked.value1,
          value2: tracked.value2,
          value3: tracked.value3,
          value4: tracked.value4,
          value5: tracked.value5,
          sourcePage: tracked.sourcePage,
          gclid: tracked.gclid,
          fbclid: tracked.fbclid,
          adCampaignId: tracked.adCampaignId,
          landingUrl: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Registration failed.");
      } else {
        const chosenLabel = pricingBreakdown.lines
          .map((l) => `${l.name} (${l.durationLabel})`)
          .join(", ");
        fireBrowserPixelEvent("Lead", {
          value: pricingBreakdown.totalPayable,
          currency: "INR",
          contentName: chosenLabel,
          eventId: json.pixelEventId,
        });
        setSuccess({
          registrationId: json.registrationId,
          status: json.status,
          message: json.message,
          selectedSummary: chosenLabel,
          totalPayable: pricingBreakdown.totalPayable,
        });
        setFullName("");
        setMobile("");
        setEmail("");
        setAddress("");
      }
    } catch {
      setError("Network error while submitting registration. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="register-form" className="scroll-mt-24 py-14 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#0B5D6B] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" /> Interactive Demo Enrollment
          </span>
          <h2 className="mt-3 text-2xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
            Client Registration &amp;{" "}
            <span className="text-[#0B5D6B] underline decoration-[#45C4D6] decoration-2 underline-offset-4">
              Demo Activation Form
            </span>
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-xs text-[#475569] sm:text-sm">
            Bundle one or multiple Advisory Plans below, preview combined 18% GST total instantly,
            and get activated for zero-delay research alerts across ALL channels.
          </p>
        </div>

        {success ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-md sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F7FA] text-[#0B5D6B] shadow-xs">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
              {success.paidViaCashfree
                ? "Thank You! Payment Confirmed & Onboarding Ready"
                : "Thank You for Registering with Your Company!"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">{success.message}</p>

            {!success.paidViaCashfree && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/80 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B5D6B] text-white">
                  <PhoneCall className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[#0B5D6B]">
                    Our Advisory Team Will Call You Shortly
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                    Your details have been added to our Lead CRM Desk and assigned to a research
                    advisor. Expect a callback soon to assist with plan confirmation, KYC &amp;
                    onboarding.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 space-y-2.5 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Registration ID</span>
                <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
                  {success.registrationId}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Current Status</span>
                <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-xs font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20">
                  {success.paidViaCashfree
                    ? "PAID (CASHFREE) · KYC & ESIGN PENDING"
                    : "NEW REGISTRATION / PENDING REVIEW"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-[#64748B]">Selected Plan(s)</span>
                <span className="text-right font-semibold text-[#0F172A]">
                  {success.selectedSummary}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#E2ECEF] pt-3 text-base font-extrabold text-[#0B5D6B]">
                <span>
                  {success.paidViaCashfree ? "Paid Amount (incl. GST)" : "Total Combined Fee (incl. GST)"}
                </span>
                <span className="tabular-nums">
                  ₹{success.totalPayable.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#E2ECEF]/80 bg-[#E6F7FA]/70 p-4 text-xs leading-relaxed text-[#084853]">
              Please save your Registration ID. Complete PAN Verification, CVL KRA check, and
              12-page MITC Agreement eSign inside your encrypted portal before research delivery
              begins.
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {success.onboardingUrl && (
                <Link
                  href={success.onboardingUrl}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
                >
                  Complete PAN &amp; KYC Now <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSuccess(null)}
                className="rounded-xl border border-[#E2ECEF] bg-white px-5 py-2.5 text-sm font-bold text-[#0F172A] shadow-xs transition hover:bg-[#F4FAFB]"
              >
                Buy / Register Another Plan
              </button>
              <Link
                href="/performance"
                className="rounded-xl border border-[#E2ECEF] bg-white px-5 py-2.5 text-sm font-semibold text-[#475569] transition hover:bg-[#F4FAFB]"
              >
                View Live P&amp;L Ledger
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left 8 Cols */}
            <div className="space-y-5 lg:col-span-8">
              <div className="flex items-start gap-3 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/70 px-4 py-3.5 text-xs text-[#084853]">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                <div>
                  <span className="font-bold">Privacy-First Onboarding:</span> PAN, Date of Birth,
                  and Aadhaar are <strong>never</strong> requested on this public form. They are
                  collected only inside your encrypted single-view onboarding portal.
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-3.5 text-sm font-medium text-[#E11D48]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1: Contact Details */}
              <div className="rounded-3xl border border-[#E2ECEF] bg-white p-5 shadow-xs sm:p-7">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B5D6B] text-xs font-bold text-white">
                    1
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A]">
                      Investor Contact Details
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Onboarding links &amp; real-time trading alerts map directly to your contact.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Full Legal Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit mobile"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rahul@example.com"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Client Category (SEBI Compliance) *
                    </label>
                    <select
                      value={clientCategory}
                      onChange={(e) => setClientCategory(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    >
                      <option value="Individual">Individual (₹1,51,000/yr Cap Applies)</option>
                      <option value="HUF">HUF (₹1,51,000/yr Cap Applies)</option>
                      <option value="Non-individual">Non-Individual / Corporate</option>
                      <option value="Accredited Investor">Accredited Investor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Residential / Registered Address (Optional)
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House/Flat No., City, State, PIN"
                      className="mt-1.5 w-full rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0B5D6B] focus:ring-2 focus:ring-[#0B5D6B]/15 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Multi-Service Plan Selection */}
              <div className="rounded-3xl border border-[#E2ECEF] bg-white p-5 shadow-xs sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B5D6B] text-xs font-bold text-white">
                      2
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#0F172A]">
                        Select Advisory Services ({selectedPlans.length} Selected)
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Check one or multiple plans &amp; choose 1 / 3 / 6 / 12 Months tenure.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7FA] px-3 py-1 text-[11px] font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20">
                    Multi-Plan Bundle Ready
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {packages.map((p) => {
                    const chosenItem = selectedPlans.find((s) => s.packageId === p.id);
                    const isChecked = Boolean(chosenItem);
                    const availableTiers = p.tiers.filter((t) => t.enabled && t.price > 0);
                    const activeTier =
                      availableTiers.find((t) => t.label === chosenItem?.durationLabel) ||
                      availableTiers[0];

                    return (
                      <div
                        key={p.id}
                        className={`rounded-2xl border p-4 transition-all ${isChecked
                          ? "border-[#0B5D6B] bg-[#E6F7FA]/40 shadow-xs ring-1 ring-[#0B5D6B]"
                          : "border-[#E2ECEF] bg-white hover:border-[#E2ECEF]"
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => togglePlan(p)}
                          className="flex w-full items-start gap-3 text-left"
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${isChecked
                              ? "border-[#0B5D6B] bg-[#0B5D6B] text-white"
                              : "border-[#E2ECEF] bg-white text-transparent"
                              }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <p className="text-sm font-bold text-[#0F172A]">{p.name}</p>
                              {p.badgeText && (
                                <span className="rounded-full bg-[#E6F7FA] px-2 py-0.5 text-[10px] font-bold text-[#0B5D6B] ring-1 ring-[#0B5D6B]/20">
                                  {p.badgeText}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                              {p.segment} · Starts ₹
                              {(availableTiers[0]?.price || p.baseFee).toLocaleString("en-IN")}
                            </p>
                          </div>
                        </button>

                        {isChecked && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECEF]/60 pt-2.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569]">
                              <Clock className="h-3 w-3 text-[#0B5D6B]" />
                              Tenure:
                            </span>
                            <select
                              value={chosenItem?.durationLabel || ""}
                              onChange={(e) => updatePlanDuration(p.id, e.target.value)}
                              className="rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
                            >
                              {availableTiers.map((t) => (
                                <option key={t.months} value={t.label}>
                                  {t.label} — ₹{t.price.toLocaleString("en-IN")}
                                </option>
                              ))}
                            </select>
                            <span className="tabular-nums text-xs font-extrabold text-[#0B5D6B]">
                              ₹{(activeTier?.price || p.baseFee).toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 4 Cols: Order & Tax Summary Card */}
            <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
              <div className="overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white shadow-sm">
                <div className="border-b border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-[#E6F7FA] px-5 py-4 text-[#0F172A]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#084853] uppercase">
                      <IndianRupee className="h-3.5 w-3.5 text-[#0B5D6B]" />
                      Demo Subscription Summary
                    </span>
                    <span className="rounded-full bg-[#0B5D6B] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {pricingBreakdown.lines.length} Plan
                      {pricingBreakdown.lines.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  {pricingBreakdown.lines.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      Select one or more Advisory Plans to view your combined total.
                    </p>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {pricingBreakdown.lines.map((line) => (
                        <div
                          key={line.packageId}
                          className="flex items-start justify-between gap-3 border-b border-[#E2ECEF] pb-2"
                        >
                          <div>
                            <p className="font-bold text-[#0F172A]">{line.name}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {line.segment} · {line.durationLabel}
                            </p>
                          </div>
                          <span className="tabular-nums font-bold text-[#0F172A]">
                            ₹{line.fee.toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}

                      <div className="flex items-center justify-between pt-1 text-[#475569]">
                        <span>Subtotal Fee</span>
                        <span className="tabular-nums font-semibold">
                          ₹{pricingBreakdown.totalBase.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span>Statutory GST (18%)</span>
                        <span className="tabular-nums">
                          ₹{pricingBreakdown.totalGst.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E2ECEF] pt-3 text-base font-extrabold text-[#0B5D6B]">
                        <span>Total Payable</span>
                        <span className="tabular-nums">
                          ₹{pricingBreakdown.totalPayable.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  )}

                  {pricingBreakdown.sebiCapExceeded && (
                    <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3 text-[11px] font-medium text-[#084853]">
                      SEBI RA Regulation 15A limit exceeded: Individual / HUF annual base fee
                      cannot exceed ₹1,51,000 (+ GST). Reduce tenure or number of plans.
                    </div>
                  )}

                  <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-[11px] leading-relaxed text-[#475569]">
                    <input
                      type="checkbox"
                      checked={mitcAccepted}
                      onChange={(e) => setMitcAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#0B5D6B]"
                    />
                    <span>
                      I accept the{" "}
                      <Link
                        href="/policies/terms-and-conditions"
                        target="_blank"
                        className="font-bold text-[#0B5D6B] underline"
                      >
                        Terms &amp; Conditions
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/policies/standard-disclosures"
                        target="_blank"
                        className="font-bold text-[#0B5D6B] underline"
                      >
                        SEBI MITC / Disclosures
                      </Link>{" "}
                      before fee payment (Non-cash mode only; pro-rata refund applies on early
                      termination).
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleCashfreePayNow}
                    disabled={
                      paying ||
                      loading ||
                      pricingBreakdown.lines.length === 0 ||
                      pricingBreakdown.sebiCapExceeded
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#0B5D6B] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" />
                    {paying
                      ? "Processing Cashfree Payment..."
                      : `Buy & Pay Online · ₹${pricingBreakdown.totalPayable.toLocaleString("en-IN")}`}
                  </button>

                  <button
                    type="submit"
                    disabled={loading || paying || pricingBreakdown.lines.length === 0}
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full border border-[#E2ECEF] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] transition hover:bg-[#F4FAFB] disabled:opacity-60"
                  >
                    {loading
                      ? "Submitting Registration..."
                      : "Register Free & Pay After Admin Call"}
                    {!loading && <ArrowRight className="h-3.5 w-3.5" />}
                  </button>

                  <p className="mt-3 text-center text-[11px] text-[#64748B]">
                    Secured by <strong>Cashfree PG</strong> (UPI / Cards / NetBanking) · Default
                    Delivery: <strong>ALL Channels</strong>
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-[#E2ECEF] bg-white p-5 shadow-xs">
                <h3 className="text-xs font-bold tracking-wider text-[#0F172A] uppercase">
                  6-Step Verified Activation
                </h3>
                <ul className="mt-3.5 space-y-3 text-xs text-[#475569]">
                  <li className="flex items-start gap-2.5">
                    <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                    <span>
                      Selected plans auto-map to real-time Market Tips delivery upon activation.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                    <span>
                      Receive an encrypted single-view onboarding link for PAN &amp; CVL KRA check.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
                    <span>
                      eSign your bespoke 12-page SEBI RA Agreement seamlessly via Digio.
                    </span>
                  </li>
                </ul>
              </div>
            </aside>
          </form>
        )}
      </div>

      {/* Built-in Cashfree PG Sandbox Test Modal (when Cashfree PG is in SANDBOX mode) */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#E2ECEF] bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-2.5 text-[#0B5D6B]">
              <ShieldCheck className="h-6 w-6" />
              <h3 className="text-lg font-extrabold text-[#0F172A]">
                Cashfree PG Sandbox Checkout
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Cashfree PG is currently running in <strong>SANDBOX TEST MODE</strong>. Switch
              Cashfree PG to Live in Admin Panel → Integrations for real UPI/Card charges.
            </p>
            <div className="mt-4 space-y-2 rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Order ID</span>
                <span className="font-mono font-bold text-[#0F172A]">{sandboxModal.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Plans</span>
                <span className="text-right font-semibold text-[#0F172A]">
                  {sandboxModal.packageSummary}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E2ECEF] pt-2 text-sm font-extrabold text-[#0B5D6B]">
                <span>Amount</span>
                <span>₹{sandboxModal.totalPayable.toLocaleString("en-IN")}</span>
              </div>
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                disabled={paying}
                onClick={() =>
                  verifyCashfreeOrder(
                    sandboxModal.orderId,
                    sandboxModal.packageSummary,
                    sandboxModal.totalPayable,
                  )
                }
                className="flex-1 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
              >
                {paying ? "Verifying..." : "Simulate Cashfree Paid"}
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={() => setSandboxModal(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2.5 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
