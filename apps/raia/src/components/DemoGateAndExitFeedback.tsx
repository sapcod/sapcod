"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  MessageSquareHeart,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  User,
} from "lucide-react";

const STORAGE_VERIFIED_KEY = "yc_demo_visitor_verified_v1";
const STORAGE_FEEDBACK_KEY = "yc_demo_feedback_done_v1";

const FEEDBACK_TAGS = [
  "UI & Motion Design",
  "Client / Staff / Admin Panels",
  "KYC & eSign Workflow",
  "Billing & Plans",
  "Needs Custom Changes",
];

const NEXT_STEP_OPTIONS = [
  {
    id: "Book Customization Call",
    title: "Book Customization Call",
    sub: "Discuss white-labeling & custom features",
  },
  {
    id: "Buy White-Label License",
    title: "Buy White-Label Platform",
    sub: "Launch under your own domain & brand",
  },
  {
    id: "Request Custom Quote",
    title: "Request Custom Quote",
    sub: "Get pricing & timeline for your setup",
  },
  {
    id: "Just Exploring Demo",
    title: "Just Exploring Demo",
    sub: "Reviewing capabilities for later",
  },
];

interface StoredVisitor {
  id: string;
  fullName?: string | null;
  email: string;
  mobile: string;
}

export function DemoGateAndExitFeedback() {
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [gateEnabled, setGateEnabled] = useState(true);
  const [exitFeedbackEnabled, setExitFeedbackEnabled] = useState(true);
  const [verifiedLead, setVerifiedLead] = useState<StoredVisitor | null>(null);
  const [feedbackDone, setFeedbackDone] = useState(false);

  // OTP Gate state
  const [step, setStep] = useState<"details" | "otp">("details");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [pendingLeadId, setPendingLeadId] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  // Exit Feedback Modal state
  const [showExitModal, setShowExitModal] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["UI & Motion Design"]);
  const [nextStepChoice, setNextStepChoice] = useState<string>("Book Customization Call");
  const [comment, setComment] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Exempt admin panel and internal gateway callback/sandbox routes
  const isExemptRoute =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/digio-callback") ||
    pathname?.startsWith("/esign-sandbox") ||
    pathname?.startsWith("/client-onboarding") ||
    pathname?.startsWith("/pay");

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const rawLead = localStorage.getItem(STORAGE_VERIFIED_KEY);
        if (rawLead) {
          const parsed = JSON.parse(rawLead) as StoredVisitor;
          if (parsed?.id && parsed?.email) {
            setVerifiedLead(parsed);
          }
        }
        if (localStorage.getItem(STORAGE_FEEDBACK_KEY) === "true") {
          setFeedbackDone(true);
        }
      } catch {
        // ignore storage read error
      }
      fetch("/api/demo-gate/status")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && typeof data.gateEnabled === "boolean") {
            setGateEnabled(data.gateEnabled);
          }
          if (data && typeof data.exitFeedbackEnabled === "boolean") {
            setExitFeedbackEnabled(data.exitFeedbackEnabled);
          }
        })
        .catch(() => {})
        .finally(() => {
          setHydrated(true);
        });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Force exit-intent / beforeunload interception until feedback is submitted
  useEffect(() => {
    if (!hydrated || !exitFeedbackEnabled || !verifiedLead || feedbackDone || isExemptRoute) return;

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 10) {
        setShowExitModal(true);
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      setShowExitModal(true);
      e.preventDefault();
      e.returnValue = "";
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hydrated, verifiedLead, feedbackDone, isExemptRoute]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    setGateBusy(true);
    try {
      const res = await fetch("/api/demo-gate/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || undefined,
          mobile: mobile.trim(),
          email: email.trim(),
          sourcePage: pathname || "/",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setGateError(json.error || "Unable to send 4-digit OTP.");
        return;
      }
      setPendingLeadId(json.leadId);
      setStep("otp");
    } catch {
      setGateError("Network error while sending 4-digit OTP.");
    } finally {
      setGateBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingLeadId) return;
    setGateError(null);
    setGateBusy(true);
    try {
      const res = await fetch("/api/demo-gate/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: pendingLeadId,
          otp: otpInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setGateError(json.error || "Invalid 4-digit OTP.");
        return;
      }
      const leadData: StoredVisitor = json.lead;
      try {
        localStorage.setItem(STORAGE_VERIFIED_KEY, JSON.stringify(leadData));
      } catch {
        // ignore storage error
      }
      setVerifiedLead(leadData);
      window.dispatchEvent(new CustomEvent("yc_demo_unlocked"));
    } catch {
      setGateError("Network error while verifying OTP.");
    } finally {
      setGateBusy(false);
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackBusy(true);
    try {
      const res = await fetch("/api/demo-gate/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: verifiedLead?.id,
          email: verifiedLead?.email,
          mobile: verifiedLead?.mobile,
          rating,
          tags: selectedTags,
          comment: comment.trim(),
          nextStepChoice,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedbackError(json.error || "Unable to save feedback.");
        return;
      }
      try {
        localStorage.setItem(STORAGE_FEEDBACK_KEY, "true");
      } catch {
        // ignore storage error
      }
      setFeedbackDone(true);
      setFeedbackSuccess(true);
      window.setTimeout(() => {
        setShowExitModal(false);
      }, 2200);
    } catch {
      setFeedbackError("Network error while submitting feedback.");
    } finally {
      setFeedbackBusy(false);
    }
  };

  if (!hydrated || isExemptRoute) {
    return null;
  }

  return (
    <>
      {/* 1. REQUIRED 4-DIGIT EMAIL OTP DEMO ACCESS GATE */}
      {gateEnabled && !verifiedLead && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-gate-title"
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#071015]/80 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#45C4D6]/50 bg-white text-[#0F172A] shadow-2xl">
            <div className="h-1.5 w-full bg-[#0B5D6B]" />

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Motion-Graphic Security & Verification Stage */}
              <div className="flex flex-col justify-between border-b border-[#45C4D6]/20 bg-[#071015] p-6 text-[#F8FAFC] md:col-span-5 md:border-r md:border-b-0">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6]/30 bg-[#0E1F28] px-2.5 py-1 text-[10px] font-black tracking-wider text-[#45C4D6] uppercase">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#059669]" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#059669]" />
                    </span>
                    SapCod Demo Gateway
                  </span>
                  <h3 className="mt-3 text-lg font-black text-white">
                    Instant 4-Digit Email Verification
                  </h3>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Verify your Mobile &amp; Email once to unlock all Client, Staff &amp; Admin
                    demo panels.
                  </p>
                </div>

                {/* Animated Orbital Security Scanner SVG */}
                <div className="my-5 flex items-center justify-center">
                  <svg viewBox="0 0 200 150" className="h-36 w-full max-w-[200px]" aria-hidden="true">
                    {/* Rotating Dashed Orbital Ring */}
                    <circle
                      cx="100"
                      cy="75"
                      r="52"
                      fill="none"
                      stroke="#45C4D6"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                      strokeOpacity="0.55"
                    >
                      <animateTransform
                        attributeName="transform"
                        type="rotate"
                        from="0 100 75"
                        to="360 100 75"
                        dur="14s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    {/* Counter-Rotating Inner Ring */}
                    <circle
                      cx="100"
                      cy="75"
                      r="38"
                      fill="none"
                      stroke="#059669"
                      strokeWidth="1.5"
                      strokeDasharray="10 6"
                      strokeOpacity="0.7"
                    >
                      <animateTransform
                        attributeName="transform"
                        type="rotate"
                        from="360 100 75"
                        to="0 100 75"
                        dur="10s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    {/* Center Shield Badge */}
                    <circle cx="100" cy="75" r="24" fill="#0B5D6B" stroke="#45C4D6" strokeWidth="2" />
                    <text
                      x="100"
                      y="73"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="9"
                      fontWeight="900"
                    >
                      4-DIGIT
                    </text>
                    <text
                      x="100"
                      y="84"
                      textAnchor="middle"
                      fill="#E6F7FA"
                      fontSize="8"
                      fontWeight="800"
                    >
                      OTP GATE
                    </text>
                  </svg>
                </div>

                <div className="space-y-2 rounded-xl border border-[#45C4D6]/20 bg-[#0E1F28] p-3 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Step 1</span>
                    <span className={step === "details" ? "font-bold text-[#45C4D6]" : "text-[#059669]"}>
                      Mobile &amp; Email
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Step 2</span>
                    <span className={step === "otp" ? "font-bold text-[#45C4D6]" : "text-[#64748B]"}>
                      4-Digit Email OTP
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Interactive Verification Form */}
              <div className="p-6 sm:p-7 md:col-span-7">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6F7FA] text-[#0B5D6B]">
                    <KeyRound className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="demo-gate-title" className="text-xl font-black text-[#0F172A]">
                      {step === "details" ? "Unlock Live Demo Access" : "Enter 4-Digit Email OTP"}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {step === "details"
                        ? "Enter your details to receive a 4-digit verification code"
                        : `Code sent to ${email}`}
                    </p>
                  </div>
                </div>

                {gateError && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs font-semibold text-[#E11D48]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{gateError}</span>
                  </div>
                )}

                {step === "details" ? (
                  <form onSubmit={handleSendOtp} className="mt-5 space-y-3.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        Your Name
                      </label>
                      <div className="relative">
                        <User className="absolute top-3 left-3.5 h-4 w-4 text-[#64748B]" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        10-Digit Mobile Number *
                      </label>
                      <div className="relative">
                        <Phone className="absolute top-3 left-3.5 h-4 w-4 text-[#64748B]" />
                        <input
                          type="tel"
                          required
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        Email Address (For 4-Digit OTP) *
                      </label>
                      <div className="relative">
                        <Mail className="absolute top-3 left-3.5 h-4 w-4 text-[#64748B]" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@company.com"
                          className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={gateBusy}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                    >
                      {gateBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Sending 4-Digit Code...
                        </>
                      ) : (
                        <>
                          Send 4-Digit Verification Code <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                    <div className="rounded-xl border border-[#45C4D6]/40 bg-[#E6F7FA] p-3 text-xs font-semibold text-[#084853]">
                      A 4-digit verification code has been sent to{" "}
                      <strong className="text-[#0B5D6B]">{email}</strong>. Please check your inbox
                      (and spam folder).
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        Enter 4-Digit OTP *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        autoFocus
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="0000"
                        className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-3 text-center font-mono text-2xl font-black tracking-[0.6em] text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={gateBusy || otpInput.length !== 4}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                    >
                      {gateBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Verifying OTP...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" /> Verify &amp; Access Demo
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
                      <button
                        type="button"
                        onClick={() => {
                          setStep("details");
                          setGateError(null);
                        }}
                        className="hover:text-[#0B5D6B]"
                      >
                        ← Change Email / Mobile
                      </button>
                      <button
                        type="button"
                        disabled={gateBusy}
                        onClick={(e) => void handleSendOtp(e as unknown as React.FormEvent)}
                        className="text-[#0B5D6B] hover:underline"
                      >
                        Resend 4-Digit OTP
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. FLOATING DEMO EXIT / FEEDBACK TRIGGER PILL (ONCE VERIFIED) */}
      {verifiedLead && !feedbackDone && (
        <button
          type="button"
          onClick={() => setShowExitModal(true)}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-[#45C4D6]/60 bg-[#071015] px-4 py-2.5 text-xs font-black text-white shadow-xl transition hover:bg-[#0B5D6B]"
        >
          <span className="h-2 w-2 rounded-full bg-[#059669]" />
          Finish Demo &amp; Rate
        </button>
      )}

      {/* 3. FORCED EXIT FEEDBACK & NEXT-STEP MOTION-GRAPHIC POPUP */}
      {showExitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-exit-feedback-title"
          className="fixed inset-0 z-[65] flex items-center justify-center overflow-y-auto bg-[#071015]/80 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#45C4D6]/50 bg-white text-[#0F172A] shadow-2xl">
            <div className="h-1.5 w-full bg-[#059669]" />

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Motion-Graphic Next-Step Launchpad */}
              <div className="flex flex-col justify-between border-b border-[#45C4D6]/20 bg-[#071015] p-6 text-[#F8FAFC] md:col-span-5 md:border-r md:border-b-0">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/40 bg-[#0E1F28] px-2.5 py-1 text-[10px] font-black tracking-wider text-[#45C4D6] uppercase">
                    <Sparkles className="h-3 w-3 text-[#059669]" />
                    Before You Leave
                  </span>
                  <h3 className="mt-3 text-lg font-black text-white">
                    Ready to Launch Under Your Brand?
                  </h3>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Tell us how the demo felt and what step you want to take next with SapCod.
                  </p>
                </div>

                {/* Animated Launchpad Trajectory SVG */}
                <div className="my-5 flex items-center justify-center">
                  <svg viewBox="0 0 210 135" className="h-32 w-full max-w-[210px]" aria-hidden="true">
                    <path
                      d="M 20 110 Q 95 95 182 24"
                      fill="none"
                      stroke="#45C4D6"
                      strokeWidth="2"
                      strokeDasharray="5 5"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="20"
                        to="0"
                        dur="1.4s"
                        repeatCount="indefinite"
                      />
                    </path>
                    <circle cx="24" cy="108" r="14" fill="#0E1F28" stroke="#45C4D6" strokeWidth="1.5" />
                    <text x="24" y="111" textAnchor="middle" fill="#E6F7FA" fontSize="7.5" fontWeight="800">
                      DEMO
                    </text>

                    <circle cx="104" cy="74" r="16" fill="#0B5D6B" stroke="#45C4D6" strokeWidth="1.5" />
                    <text x="104" y="77" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800">
                      CUSTOM
                    </text>

                    <circle cx="182" cy="24" r="16" fill="#059669">
                      <animate attributeName="r" values="14;18;14" dur="1.8s" repeatCount="indefinite" />
                    </circle>
                    <text x="182" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="900">
                      LIVE
                    </text>
                  </svg>
                </div>

                <div className="rounded-xl border border-[#45C4D6]/20 bg-[#0E1F28] p-3 text-[11px] text-[#94A3B8]">
                  <p className="font-bold text-[#F8FAFC]">100% White-Label Delivery</p>
                  <p className="mt-0.5">Custom Domain · Branding · Gateways · Source Handover</p>
                </div>
              </div>

              {/* Right Feedback & Next Step Form */}
              <div className="p-6 sm:p-7 md:col-span-7">
                {feedbackSuccess ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h2 className="mt-4 text-xl font-black text-[#0F172A]">
                      Thank You for Your Feedback!
                    </h2>
                    <p className="mt-1.5 text-sm text-[#475569]">
                      Your response &amp; next-step preference have been saved for the SapCod team.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitFeedback} className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2
                          id="demo-exit-feedback-title"
                          className="flex items-center gap-2 text-xl font-black text-[#0F172A]"
                        >
                          <MessageSquareHeart className="h-5 w-5 text-[#0B5D6B]" />
                          Ye Demo Kaisa Laga?
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          Please share your quick rating and next step before exiting.
                        </p>
                      </div>
                    </div>

                    {feedbackError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-2.5 text-xs font-semibold text-[#E11D48]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{feedbackError}</span>
                      </div>
                    )}

                    {/* 1-5 Star Rating */}
                    <div>
                      <label className="mb-1.5 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        Rate Your Experience ({rating}/5)
                      </label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setRating(starVal)}
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                              starVal <= rating
                                ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0B5D6B]"
                                : "border-[#E2ECEF] bg-[#F4FAFB] text-[#94A3B8]"
                            }`}
                          >
                            <Star className={`h-5 w-5 ${starVal <= rating ? "fill-current" : ""}`} />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Tags */}
                    <div>
                      <label className="mb-1.5 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        What stood out?
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {FEEDBACK_TAGS.map((tag) => {
                          const active = selectedTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleTag(tag)}
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                                active
                                  ? "border-[#0B5D6B] bg-[#0B5D6B] text-white"
                                  : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:border-[#45C4D6]"
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Next Step Selection */}
                    <div>
                      <label className="mb-1.5 block text-[11px] font-extrabold tracking-wide text-[#475569] uppercase">
                        Aage Kya Karna Chahte Hain? (Next Step) *
                      </label>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {NEXT_STEP_OPTIONS.map((opt) => {
                          const active = nextStepChoice === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setNextStepChoice(opt.id)}
                              className={`rounded-xl border p-2.5 text-left transition ${
                                active
                                  ? "border-[#0B5D6B] bg-[#E6F7FA] text-[#0F172A] ring-1 ring-[#0B5D6B]"
                                  : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:border-[#45C4D6]"
                              }`}
                            >
                              <p className="text-xs font-extrabold text-[#0F172A]">{opt.title}</p>
                              <p className="text-[10px] text-[#64748B]">{opt.sub}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <textarea
                        rows={2}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Any custom features or changes you want for your business? (Optional)"
                        className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={feedbackBusy}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#084853] disabled:opacity-60"
                    >
                      {feedbackBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Saving Feedback...
                        </>
                      ) : (
                        <>
                          Submit Feedback &amp; Continue <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
