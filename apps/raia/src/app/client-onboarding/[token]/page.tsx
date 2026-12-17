"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Lock,
  Upload,
  FileText,
  ShieldCheck,
  PhoneCall,
  RefreshCw,
  ExternalLink,
  Download,
  Edit3,
  Save,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { StatusBadge } from "@/components/StatusBadge";
import { SiteFooter } from "@/components/SiteFooter";

interface PortalState {
  tokenValid: boolean;
  verified: boolean;
  otpRequired?: boolean;
  expiresAt?: string;
  modes?: {
    digioMode: string;
    panMode: string;
    kraMode: string;
    newKycMode: string;
  };
  workflowPolicy?: {
    alwaysRequireEndToEndKyc: boolean;
    defaultKraAgency: "AUTO" | "CVL" | "NDML" | "CAMS";
  };
  telegramChannelJoinUrl?: string | null;
  kraDocument?: {
    fileName: string;
    kraAgency: string;
    kraStatus: string | null;
    kraReference: string | null;
    downloadUrl: string;
  } | null;
  kycArtifacts?: Array<{
    actionType: string;
    fileName: string;
    mimeType: string;
    downloadUrl: string;
    geo?: { latitude?: number | string; longitude?: number | string; address?: string } | null;
  }>;
  client?: {
    id: string;
    registrationId: string;
    fullName: string;
    mobile: string;
    email: string;
    address: string | null;
    clientCategory: string;
    status: string;
    blockedReason: string | null;
    contactVerifiedAt: string | null;
    packageConfirmedAt: string | null;
    panVerified: boolean;
    panMasked: string | null;
    kycCompleted: boolean;
    agreementSigned: boolean;
    activatedAt: string | null;
  };
  subscription?: {
    packageName: string;
    segment: string;
    durationLabel: string;
    commencementDate: string | null;
    endDate: string | null;
    agreedFee: number;
    gstAmount: number;
    totalPayable: number;
    deliveryChannel: string;
  } | null;
  payment?: {
    amountPaid: number;
    remainingAmount: number;
    paymentStatus: string;
    paymentDate: string | null;
    paymentMode: string | null;
    transactionReference: string | null;
  } | null;
  panDocument?: {
    id: string;
    originalFileName: string;
    ocrStatus: string;
    extractedPanMasked: string | null;
    extractedName: string | null;
    extractedDob: string | null;
  } | null;
  panVerification?: {
    status: string;
    mode: string;
    provider: string;
    providerRef: string | null;
    failureReason: string | null;
  } | null;
  kycRecord?: {
    kraStatus: string | null;
    kraReference: string | null;
    isExistingKycAcceptable: boolean;
    newKycRequired: boolean;
    newKycMethod: string | null;
    newKycStatus: string;
    newKycReference: string | null;
    authorizationUrl?: string | null;
    digioRequestId?: string | null;
    currentStep: string | null;
    completedSteps: string[];
    failureReason: string | null;
  } | null;
  agreement?: {
    id: string;
    agreementCode: string;
    status: string;
    currentVersion: number;
    acceptancePassed: boolean;
    previewUrl: string | null;
    signedDownloadUrl: string | null;
    signingRequest?: {
      mode: string;
      status: string;
      signingUrl: string | null;
      digioDocumentId: string | null;
      failureReason: string | null;
    } | null;
  } | null;
}

const STEPS = [
  "Verify Contact",
  "Confirm Package",
  "PAN Verification",
  "KYC",
  "Agreement",
  "Completed",
];

function formatDate(val: string | null | undefined) {
  if (!val) return "To be confirmed";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ClientOnboardingPortalPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";

  const [state, setState] = useState<PortalState | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Step 1: Contact Verification
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [mobileOtp, setMobileOtp] = useState("");

  // Step 2: Contact Admin modal
  const [showContactAdmin, setShowContactAdmin] = useState(false);

  // Step 3: PAN Upload & OCR Confirmation
  const [panDocId, setPanDocId] = useState<string | null>(null);
  const [ocrWarnings, setOcrWarnings] = useState<string[]>([]);
  const [panPreviewUrl, setPanPreviewUrl] = useState<string | null>(null);
  const [panNumber, setPanNumber] = useState("");
  const [printedName, setPrintedName] = useState("");
  const [editingProfileName, setEditingProfileName] = useState(false);
  const [draftProfileName, setDraftProfileName] = useState("");
  const [savingProfileName, setSavingProfileName] = useState(false);
  const [ocrSuggestedName, setOcrSuggestedName] = useState<string | null>(null);
  const [dob, setDob] = useState("");
  const [manualCorrection, setManualCorrection] = useState(false);
  const [kraAgency, setKraAgency] = useState<"AUTO" | "CVL" | "NDML" | "CAMS">("AUTO");

  // Step 4: Sandbox End-to-End KYC (Aadhaar + PAN + Selfie w/ Geo + Invoice Billing Address)
  const [sandboxAadhaarLast4, setSandboxAadhaarLast4] = useState("1234");
  const [kycAddress, setKycAddress] = useState("");
  const [sandboxSelfieDataUrl, setSandboxSelfieDataUrl] = useState<string | null>(null);
  const [sandboxSelfieName, setSandboxSelfieName] = useState<string | null>(null);
  const [sandboxGeo, setSandboxGeo] = useState<{ lat: number; lng: number; acc?: number } | null>(null);

  // Step 5: Agreement Consent
  const [consentAccepted, setConsentAccepted] = useState(false);

  const loadState = useCallback(async (opts?: { sync?: boolean }) => {
    if (!token) return;
    try {
      const qs = opts?.sync ? "?sync=1" : "";
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}${qs}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setFatalError(json.error || "Unable to open onboarding link.");
      } else {
        setState(json);
        if (json.client?.fullName) {
          setPrintedName((prev) => prev || json.client.fullName);
        }
        if (json.client?.address) {
          setKycAddress((prev) => prev || json.client.address);
        }
      }
    } catch {
      setFatalError("Network error while loading your onboarding session.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const urlParams =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const hasDigioReturnParams = Boolean(
      urlParams && (urlParams.has("status") || urlParams.has("digio_doc_id"))
    );

    if (hasDigioReturnParams && typeof window !== "undefined") {
      // If Digio ever returned into a popup with window.opener, notify opener & close this duplicate tab cleanly
      if (window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage(
            { type: "YC_DIGIO_DONE", token, status: urlParams?.get("status") || "success" },
            window.location.origin
          );
        } catch {
          // ignore
        }
      }
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, "", cleanUrl);
    }

    fetch(
      `/api/portal/${encodeURIComponent(token)}${hasDigioReturnParams ? "?sync=1" : ""}`,
      { cache: "no-store" }
    )
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setFatalError(json.error || "Unable to open onboarding link.");
        } else {
          setState(json);
          if (json.client?.fullName) {
            setPrintedName((prev) => prev || json.client.fullName);
          }
        }
      })
      .catch(() => {
        if (active) setFatalError("Network error while loading your onboarding session.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const computeCurrentStepIndex = (s: PortalState | null): number => {
    if (!s || !s.verified || !s.client) return 0;
    const c = s.client;
    const agStatus = s.agreement?.status;
    if (
      c.status === "ACTIVE" ||
      c.status === "AGREEMENT_SIGNED" ||
      c.status === "ACTIVATION_PENDING" ||
      (c.agreementSigned && agStatus === "SIGNED")
    ) {
      return 5;
    }
    if (c.kycCompleted) return 4;
    if (c.panVerified) return 3;
    if (c.packageConfirmedAt) return 2;
    return 1;
  };

  const currentStep = computeCurrentStepIndex(state);

  // Instant cross-tab sync when /digio-callback or /esign-sandbox finishes & auto-closes
  useEffect(() => {
    if (!token) return;
    const handleSyncSignal = () => {
      void loadState({ sync: true });
    };

    let bc: BroadcastChannel | null = null;
    try {
      if ("BroadcastChannel" in window) {
        bc = new BroadcastChannel("yc_digio_events");
        bc.onmessage = (evt) => {
          if (evt.data?.type === "YC_DIGIO_DONE" && (!evt.data.token || evt.data.token === token)) {
            handleSyncSignal();
          }
        };
      }
    } catch {
      bc = null;
    }

    const onWindowMessage = (evt: MessageEvent) => {
      if (evt.origin !== window.location.origin) return;
      if (evt.data?.type === "YC_DIGIO_DONE" && (!evt.data.token || evt.data.token === token)) {
        handleSyncSignal();
      }
    };
    const onStorage = (evt: StorageEvent) => {
      if (evt.key === `yc_digio_done_${token}`) {
        handleSyncSignal();
      }
    };
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible" && (currentStep === 3 || currentStep === 4)) {
        handleSyncSignal();
      }
    };

    window.addEventListener("message", onWindowMessage);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      if (bc) bc.close();
      window.removeEventListener("message", onWindowMessage);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [token, currentStep, loadState]);

  // Auto-poll Digio status when waiting on Step 4 (Live DigiKYC) or Step 5 (eSign opened in new tab)
  const shouldAutoPollDigio =
    Boolean(state?.verified) &&
    ((currentStep === 3 &&
      Boolean(state?.kycRecord?.digioRequestId) &&
      !String(state?.kycRecord?.digioRequestId).startsWith("KID_SBX_") &&
      !state?.client?.kycCompleted) ||
      (currentStep === 4 &&
        Boolean(state?.agreement?.signingRequest?.signingUrl) &&
        !state?.client?.agreementSigned));

  useEffect(() => {
    if (!shouldAutoPollDigio) return;
    const timer = window.setInterval(() => {
      void loadState({ sync: true });
    }, 2500);
    return () => window.clearInterval(timer);
  }, [shouldAutoPollDigio, loadState]);

  const handleVerifyContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile,
          email,
          ...(otpSent ? { emailOtp, mobileOtp } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Verification failed.");
      } else if (json.otpRequired && !json.verified) {
        setOtpSent(true);
        setActionMessage(json.message);
      } else {
        await loadState();
      }
    } catch {
      setActionError("Network error during verification.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmPackage = async () => {
    setActionError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/confirm-package`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) setActionError(json.error || "Failed to confirm package.");
      else await loadState();
    } catch {
      setActionError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const handlePanFileUpload = async (file: File) => {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/pan-upload`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Failed to upload PAN document.");
      } else {
        setPanDocId(json.panDocumentId);
        setPanPreviewUrl(json.previewUrl);
        setOcrWarnings(json.ocr?.warnings || []);
        if (json.ocr?.extractedPan) setPanNumber(json.ocr.extractedPan);
        if (json.ocr?.extractedName) {
          setPrintedName(json.ocr.extractedName);
          if (
            state?.client?.fullName &&
            json.ocr.extractedName.trim().toLowerCase() !==
              state.client.fullName.trim().toLowerCase()
          ) {
            setOcrSuggestedName(json.ocr.extractedName);
            setDraftProfileName(json.ocr.extractedName);
          } else {
            setOcrSuggestedName(null);
          }
        }
        if (json.ocr?.extractedDob) setDob(json.ocr.extractedDob);
        setActionMessage(
          json.ocr?.status === "SUCCEEDED"
            ? "OCR extracted your PAN details. Please review and confirm below."
            : "PAN uploaded. Verify or enter any missing fields manually below."
        );
      }
    } catch {
      setActionError("Upload failed. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfileName = async (targetName: string) => {
    const clean = targetName.trim().replace(/\s+/g, " ");
    if (clean.length < 2) {
      setActionError("Please enter a valid full name (minimum 2 characters).");
      return;
    }
    setActionError(null);
    setActionMessage(null);
    setSavingProfileName(true);
    try {
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/pan-verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Failed to save updated name.");
      } else {
        const savedName = json.fullName || clean;
        setPrintedName(savedName);
        setDraftProfileName(savedName);
        setEditingProfileName(false);
        setOcrSuggestedName(null);
        setState((prev) =>
          prev?.client
            ? {
                ...prev,
                client: { ...prev.client, fullName: savedName, blockedReason: null },
              }
            : prev
        );
        setActionMessage(
          `Name updated & saved as "${savedName}". It is now synced to your Client profile and will continue across PAN verification, KYC, Agreement, and all next steps.`
        );
        await loadState();
      }
    } catch {
      setActionError("Network error while saving your updated name.");
    } finally {
      setSavingProfileName(false);
    }
  };

  const handlePanVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/pan-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          panNumber,
          printedName,
          dob,
          manualCorrectionFlag: manualCorrection,
          panDocumentId: panDocId,
          kraAgency,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "PAN verification failed.");
      } else {
        if (json.kraDocumentDownloadUrl) {
          setActionMessage(
            `PAN verified & KRA (${json.kraAgency || "CVL"}) document fetched and downloaded!`
          );
        }
        await loadState();
      }
    } catch {
      setActionError("Network error during PAN & KYC check.");
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureGeoLocation = () => {
    setActionError(null);
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSandboxGeo({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            acc: Math.round(pos.coords.accuracy),
          });
          setActionMessage("GPS Location captured for Selfie with Geo verification.");
        },
        () => {
          setSandboxGeo({ lat: 19.076, lng: 72.8777 });
          setActionMessage("Browser GPS permission unavailable; using Sandbox Test Geo (19.0760, 72.8777).");
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      setSandboxGeo({ lat: 19.076, lng: 72.8777 });
      setActionMessage("Using Sandbox Test Geo (19.0760, 72.8777).");
    }
  };

  const handleSelfieFileSelect = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSandboxSelfieDataUrl(reader.result);
        setSandboxSelfieName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const openDigioGatewayTab = (windowName: string, label: string) => {
    const popup = window.open("about:blank", windowName);
    if (popup && !popup.closed) {
      try {
        popup.document.open();
        popup.document.write(
          `<!doctype html><html><head><title>${label}</title></head><body style="margin:0;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f4f7f9;color:#0f172a;"><div style="text-align:center;padding:24px;"><p style="font-size:16px;font-weight:700;margin:0 0 8px;">Connecting to Digio Gateway...</p><p style="font-size:13px;color:#475569;margin:0;">Please wait while we open your secure Aadhaar session.</p></div></body></html>`
        );
        popup.document.close();
      } catch {
        // ignore if blocked by browser
      }
    }
    return {
      navigate: (targetUrl: string) => {
        if (!targetUrl || targetUrl.includes("/client-onboarding/")) {
          if (popup && !popup.closed) popup.close();
          setActionError("Invalid Digio redirect URL received. Please click Cancel & Re-initiate.");
          return false;
        }
        if (popup && !popup.closed) {
          popup.location.href = targetUrl;
          popup.focus();
        } else {
          window.open(targetUrl, windowName);
        }
        return true;
      },
      close: () => {
        if (popup && !popup.closed) popup.close();
      },
    };
  };

  const handleKycAction = async (
    action:
      | "retry_kra"
      | "start_new_kyc"
      | "sync_digio_kyc"
      | "regenerate_digio_token"
      | "cancel_esign"
      | "advance_sandbox_step"
      | "submit_sandbox_e2e_kyc"
      | "complete_sandbox_kyc"
      | "save_kyc_address",
    step?: string
  ) => {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    const opensDigioTab = action === "start_new_kyc" || action === "regenerate_digio_token";
    const tab = opensDigioTab ? openDigioGatewayTab("yc_digio_kyc_tab", "Digio KYC") : null;
    try {
      const payload: Record<string, unknown> = { action, step };
      if (action === "retry_kra") payload.kraAgency = kraAgency;
      if (action === "save_kyc_address") payload.address = kycAddress;
      if (action === "submit_sandbox_e2e_kyc") {
        payload.aadhaarLast4 = sandboxAadhaarLast4;
        payload.address = kycAddress;
        payload.selfieDataUrl = sandboxSelfieDataUrl;
        payload.geoLat = sandboxGeo?.lat ?? 19.076;
        payload.geoLng = sandboxGeo?.lng ?? 72.8777;
        payload.geoAccuracy = sandboxGeo?.acc ?? 25;
      }
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/kyc-step`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        tab?.close();
        setActionError(json.error || "KYC action failed.");
      } else {
        if (opensDigioTab && json.authorizationUrl) {
          tab?.navigate(json.authorizationUrl);
        } else {
          tab?.close();
        }
        if (json.message) setActionMessage(json.message);
        await loadState();
      }
    } catch {
      tab?.close();
      setActionError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const handleProceedToSign = async () => {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    const tab = openDigioGatewayTab("yc_digio_esign_tab", "Digio Aadhaar eSign");
    try {
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/agreement-sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentAccepted }),
      });
      const json = await res.json();
      if (!res.ok) {
        tab.close();
        setActionError(json.error || "Unable to start eSign.");
      } else if (json.signingUrl) {
        const opened = tab.navigate(json.signingUrl);
        if (opened) {
          setActionMessage(
            "Digio Aadhaar eSign opened in a new browser tab. Complete signing there — that tab will close automatically and your Signed PDF will appear here."
          );
        }
        await loadState();
      } else {
        tab.close();
        setActionError("Digio did not return a signing URL. Please try again.");
      }
    } catch {
      tab.close();
      setActionError("Network error while starting eSign.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-sm text-[#475569]">
        Loading secure onboarding portal...
      </div>
    );
  }

  if (fatalError || !state?.tokenValid) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] px-4">
        <div className="max-w-md rounded-2xl border border-[#E2ECEF] bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-[#E11D48]" />
          <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Onboarding Link Unavailable</h1>
          <p className="mt-2 text-sm text-[#475569]">{fatalError}</p>
          <p className="mt-4 text-xs text-[#64748B]">
            Support: desk@yourcompany.com · +91 9000000000
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <header className="sticky top-0 z-30 border-b border-[#E2ECEF]/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center">
            <BrandLogo tone="light" size="md" subtitle="Onboarding Wizard" />
          </div>
          {state.client && (
            <div className="text-right">
              <p className="font-mono text-xs font-bold text-[#475569] sm:text-sm">
                {state.client.registrationId}
              </p>
              <StatusBadge status={state.client.status} />
            </div>
          )}
        </div>
      </header>

      {/* 6-Step Progress Indicator */}
      <div className="border-b border-[#E2ECEF] bg-white">
        <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {STEPS.map((label, idx) => {
              const done = idx < currentStep || (idx === 5 && currentStep === 5);
              const active = idx === currentStep;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold sm:text-sm ${
                    done
                      ? "border-[#E2ECEF] bg-[#E6F7FA] text-[#0B5D6B]"
                      : active
                        ? "border-[#0B5D6B] bg-[#0B5D6B] text-white shadow-xs"
                        : "border-[#E2ECEF] bg-[#F4FAFB] text-[#64748B]"
                  }`}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
                    {done ? "✓" : idx + 1}
                  </span>
                  <span className="truncate">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {actionError && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-4 text-sm text-[#E11D48]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
        {actionMessage && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 text-sm text-[#084853]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* STEP 1: Verify Mobile & Email */}
        {currentStep === 0 && (
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Lock className="h-5 w-5 text-[#0B5D6B]" />
              <h1 className="text-xl font-bold">Verify Your Registered Contact Details</h1>
            </div>
            <p className="mt-2 text-sm text-[#475569]">
              Enter your registered mobile number and email address to unlock your
              onboarding session.
            </p>
            <form onSubmit={handleVerifyContact} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#0F172A]">
                  Registered Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="mt-1.5 w-full rounded-lg border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0F172A]">
                  Registered Email ID *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="mt-1.5 w-full rounded-lg border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                />
              </div>

              {otpSent && (
                <div className="grid gap-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#084853]">
                      Email OTP *
                    </label>
                    <input
                      type="text"
                      required
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="mt-1 w-full rounded-lg border border-[#E11D48]/30 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#084853]">
                      Mobile OTP (if received)
                    </label>
                    <input
                      type="text"
                      value={mobileOtp}
                      onChange={(e) => setMobileOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="mt-1 w-full rounded-lg border border-[#E11D48]/30 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#0B5D6B] px-5 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {busy ? "Verifying..." : "Verify & Continue"}
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: Read-Only Package & Payment Confirmation */}
        {currentStep === 1 && state.client && (
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-bold text-[#0F172A]">
              Package & Payment Confirmation
            </h1>
            <p className="mt-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-3.5 py-2.5 text-sm font-medium text-[#084853]">
              Please verify your package and payment details before proceeding.
            </p>

            <div className="mt-6 overflow-hidden rounded-xl border border-[#E2ECEF]">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-[#E2ECEF]">
                  {[
                    ["Client Name", state.client.fullName],
                    ["Email", state.client.email],
                    ["Mobile", state.client.mobile],
                    ["Selected Package", state.subscription?.packageName || "-"],
                    ["Segment", state.subscription?.segment || "-"],
                    ["Subscription Duration", state.subscription?.durationLabel || "-"],
                    ["Start Date", formatDate(state.subscription?.commencementDate)],
                    ["End Date", formatDate(state.subscription?.endDate)],
                    [
                      "Agreed Fee",
                      `₹${(state.subscription?.agreedFee || 0).toLocaleString("en-IN")}`,
                    ],
                    [
                      "GST / Statutory Charges",
                      `₹${(state.subscription?.gstAmount || 0).toLocaleString("en-IN")}`,
                    ],
                    [
                      "Total Amount",
                      `₹${(state.subscription?.totalPayable || 0).toLocaleString("en-IN")}`,
                    ],
                    [
                      "Amount Paid",
                      `₹${(state.payment?.amountPaid || 0).toLocaleString("en-IN")}`,
                    ],
                    ["Payment Status", state.payment?.paymentStatus || "PENDING"],
                    ["Payment Date", formatDate(state.payment?.paymentDate)],
                    ["Transaction Reference", state.payment?.transactionReference || "-"],
                  ].map(([k, v]) => (
                    <tr key={k} className="odd:bg-[#F4FAFB]">
                      <td className="w-48 px-4 py-2.5 font-medium text-[#475569]">{k}</td>
                      <td className="px-4 py-2.5 font-semibold text-[#0F172A]">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowContactAdmin(!showContactAdmin)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2ECEF] px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#F4FAFB]"
              >
                <PhoneCall className="h-4 w-4" />
                Contact Admin (Details Incorrect?)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmPackage}
                className="rounded-lg bg-[#0B5D6B] px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {busy ? "Confirming..." : "Continue"}
              </button>
            </div>

            {showContactAdmin && (
              <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-sm text-[#475569]">
                <p className="font-semibold text-[#0F172A]">
                  Admin-approved fields cannot be edited directly.
                </p>
                <p className="mt-1">
                  To update your package, fee, or payment reference, contact Your Company:
                </p>
                <p className="mt-2 font-mono text-xs">
                  Email: desk@yourcompany.com · Phone: +91 9000000000 ·
                  Reference: {state.client.registrationId}
                </p>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: PAN Upload, OCR & Verification */}
        {currentStep === 2 && state.client && (
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-bold text-[#0F172A]">
              PAN Card Upload & Verification
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Upload your PAN card image or PDF for automatic OCR extraction, then confirm
              your PAN and Date of Birth for verification.
            </p>

            {/* Change & Save Client Name Before PAN Verification */}
            <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold tracking-wide text-[#64748B] uppercase">
                    Registered Profile Name (Matched Against PAN)
                  </p>
                  {!editingProfileName && (
                    <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                      {state.client.fullName}
                    </p>
                  )}
                </div>
                {!editingProfileName && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftProfileName(printedName || state.client?.fullName || "");
                      setEditingProfileName(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#45C4D6] bg-white px-3 py-1.5 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Change Name
                  </button>
                )}
              </div>

              {editingProfileName ? (
                <div className="mt-3 space-y-2.5">
                  <p className="text-xs text-[#475569]">
                    Enter your exact legal name as printed on your PAN card and click{" "}
                    <strong>Save Name</strong> first. Your Client profile, KYC, Agreement,
                    and further steps will automatically use this saved name.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={draftProfileName}
                      onChange={(e) => setDraftProfileName(e.target.value)}
                      placeholder="Full legal name as printed on PAN card"
                      className="min-w-[220px] flex-1 rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingProfileName}
                      onClick={() => void handleSaveProfileName(draftProfileName)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingProfileName ? "Saving..." : "Save Name"}
                    </button>
                    <button
                      type="button"
                      disabled={savingProfileName}
                      onClick={() => setEditingProfileName(false)}
                      className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  If your name on PAN card differs from your registered name above, click{" "}
                  <strong>Change Name</strong> and save it first before verifying PAN.
                </p>
              )}
            </div>

            {ocrSuggestedName &&
              ocrSuggestedName.trim().toLowerCase() !==
                state.client.fullName.trim().toLowerCase() && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-4 py-2.5 text-xs text-[#084853]">
                  <span>
                    Uploaded PAN card shows{" "}
                    <strong>&ldquo;{ocrSuggestedName}&rdquo;</strong> instead of{" "}
                    <strong>&ldquo;{state.client.fullName}&rdquo;</strong>. Save the PAN
                    name to your profile first:
                  </span>
                  <button
                    type="button"
                    disabled={savingProfileName}
                    onClick={() => void handleSaveProfileName(ocrSuggestedName)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 font-bold text-white hover:bg-[#084853] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" /> Save &ldquo;{ocrSuggestedName}&rdquo;
                  </button>
                </div>
              )}

            {state.modes?.panMode === "SANDBOX" && (
              <div className="mt-3 rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] px-3.5 py-2 text-xs text-[#E11D48]">
                <strong>TEST MODE (Sandbox):</strong> PAN & KRA checks are running against
                sandbox adapters. (Tip: PAN ending in <code>N</code> triggers New KYC
                branch; ending in <code>M</code> simulates DOB mismatch.)
              </div>
            )}

            <div className="mt-5 rounded-xl border-2 border-dashed border-[#E2ECEF] bg-[#F4FAFB] p-6 text-center">
              <Upload className="mx-auto h-8 w-8 text-[#64748B]" />
              <p className="mt-2 text-sm font-medium text-[#475569]">
                Upload PAN Card (JPG, PNG, WebP, or PDF · Max 8 MB)
              </p>
              <label className="mt-3 inline-block cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0B5D6B] shadow-sm ring-1 ring-[#E2ECEF] hover:bg-[#F4FAFB]">
                <span>{panDocId ? "Re-upload PAN Document" : "Choose File"}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePanFileUpload(f);
                  }}
                />
              </label>
              {panPreviewUrl && (
                <p className="mt-2 text-xs text-[#0B5D6B]">
                  Uploaded securely ·{" "}
                  <a
                    href={panPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    View Private Upload
                  </a>
                </p>
              )}
              {ocrWarnings.length > 0 && (
                <div className="mt-3 rounded-lg bg-[#FFF1F2] p-2.5 text-left text-xs text-[#E11D48]">
                  {ocrWarnings.map((w) => (
                    <p key={w}>• {w}</p>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handlePanVerifySubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A]">
                    PAN Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="ABCPE1234F"
                    className="mt-1.5 w-full rounded-lg border border-[#E2ECEF] px-3.5 py-2.5 font-mono text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A]">
                    Date of Birth (as on PAN) *
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A]">
                    Printed Name on PAN Card *
                  </label>
                  <input
                    type="text"
                    required
                    value={printedName}
                    onChange={(e) => setPrintedName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                  />
                  {printedName.trim().length >= 2 &&
                    printedName.trim().toLowerCase() !==
                      state.client.fullName.trim().toLowerCase() && (
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] text-[#084853]">
                        <span>Name differs from profile (&ldquo;{state.client.fullName}&rdquo;).</span>
                        <button
                          type="button"
                          disabled={savingProfileName}
                          onClick={() => void handleSaveProfileName(printedName)}
                          className="font-bold text-[#0B5D6B] underline hover:text-[#084853]"
                        >
                          Save as Client Name first
                        </button>
                      </div>
                    )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A]">
                    Search PAN with KRA [CVL / NDML / CAMS]
                  </label>
                  <select
                    value={kraAgency}
                    onChange={(e) =>
                      setKraAgency(e.target.value as "AUTO" | "CVL" | "NDML" | "CAMS")
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#E2ECEF] bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="AUTO">AUTO — Search All (CVL → NDML → CAMS)</option>
                    <option value="CVL">CVL KRA</option>
                    <option value="NDML">NDML KRA</option>
                    <option value="CAMS">CAMS KRA</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#475569]">
                <input
                  type="checkbox"
                  checked={manualCorrection}
                  onChange={(e) => setManualCorrection(e.target.checked)}
                />
                I manually entered or corrected fields from OCR output (flags record for
                compliance review).
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#0B5D6B] px-5 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {busy
                  ? "Searching PAN with KRA [CVL / NDML / CAMS]..."
                  : "Verify PAN & Search KRA [CVL / NDML / CAMS]"}
              </button>
            </form>
          </div>
        )}

        {/* STEP 4: KRA Document Download & End-to-End KYC (Aadhaar + PAN + Selfie w/ Geo) */}
        {currentStep === 3 && state.client && (
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-bold text-[#0F172A]">
              KRA Verification &amp; End-to-End KYC
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              PAN ({state.client.panMasked}) is validated. Track your KRA document fetch and
              End-to-End KYC (Aadhaar + PAN + Selfie with Geo) status below:
            </p>

            <div className="mt-5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#475569]">
                  KRA Check ({state.kraDocument?.kraAgency || kraAgency})
                </span>
                <StatusBadge status={state.kycRecord?.kraStatus || "PENDING"} />
              </div>
              {state.kycRecord?.kraReference && (
                <p className="text-xs text-[#64748B]">
                  Reference: <span className="font-mono">{state.kycRecord.kraReference}</span>
                </p>
              )}
              {state.kraDocument?.downloadUrl && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs text-[#084853]">
                  <span>
                    <strong>KRA Document Fetched &amp; Downloaded:</strong>{" "}
                    {state.kraDocument.fileName} ({state.kraDocument.kraAgency})
                  </span>
                  <a
                    href={state.kraDocument.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-[#0B5D6B] px-3 py-1 font-semibold text-white hover:bg-[#084853]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download KRA Doc
                  </a>
                </div>
              )}
              {state.kycRecord?.failureReason && (
                <p className="text-xs text-[#E11D48]">
                  {state.kycRecord.failureReason}
                </p>
              )}
            </div>

            {state.kycRecord?.newKycStatus === "PENDING_MANUAL_VERIFICATION" && (
              <div className="mt-5 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-4 text-sm text-[#E11D48]">
                <p className="font-semibold">KRA Record Unavailable — Complete End-to-End KYC</p>
                <p className="mt-1 text-xs">
                  Automated KRA check did not return a verified record. Retry KRA check across{" "}
                  <code>[CVL / NDML / CAMS]</code> or start End-to-End KYC (Aadhaar + PAN +
                  Selfie with Geo) via Digio.
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleKycAction("retry_kra")}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E11D48] bg-white px-4 py-2 text-xs font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry KRA ({kraAgency})
                  </button>
                  {state.modes?.newKycMode !== "NOT_CONFIGURED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleKycAction("start_new_kyc")}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Start End-to-End Digio KYC
                    </button>
                  )}
                </div>
              </div>
            )}

            {state.kycRecord?.newKycRequired &&
              state.kycRecord.newKycStatus !== "PENDING_MANUAL_VERIFICATION" && (
                <div className="mt-6 space-y-4">
                  <div className="rounded-xl border border-[#E2ECEF] p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        Aadhaar Confirmation via DigiLocker ({state.kycRecord.newKycMethod || "Digio DigiLocker"})
                      </h2>
                      <StatusBadge status={state.kycRecord.newKycStatus} />
                    </div>
                    {state.modes?.newKycMode === "SANDBOX" ? (
                      <div className="mt-3 space-y-4">
                        <div className="rounded-lg bg-[#FFF1F2] px-3 py-2 text-xs text-[#E11D48]">
                          <strong>TEST MODE (Sandbox):</strong> PAN is already verified. Only{" "}
                          <strong>Aadhaar Card confirmation</strong> via DigiLocker is required to
                          proceed to Aadhaar OTP Consent eSign.
                        </div>

                        <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 space-y-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#475569]">
                              Simulated Aadhaar Last 4 Digits (Dummy Only)
                            </label>
                            <input
                              type="text"
                              maxLength={4}
                              value={sandboxAadhaarLast4}
                              onChange={(e) =>
                                setSandboxAadhaarLast4(e.target.value.replace(/\D/g, ""))
                              }
                              className="mt-1 w-48 rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 font-mono text-xs"
                              placeholder="1234"
                            />
                            <p className="mt-1 text-[11px] text-[#64748B]">
                              PAN already verified: <span className="font-mono">{state.client.panMasked}</span>
                            </p>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#475569]">
                              Correspondence / Billing Address (Stored for Tax Invoice)
                            </label>
                            <textarea
                              rows={2}
                              value={kycAddress}
                              onChange={(e) => setKycAddress(e.target.value)}
                              placeholder="House / Flat, Street, City, State, PIN Code"
                              className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <details className="text-xs text-[#475569]">
                            <summary className="cursor-pointer font-semibold text-[#475569]">
                              Optional: Attach Geo Location / Selfie (not required for Aadhaar-only DigiLocker)
                            </summary>
                            <div className="mt-2 grid gap-3 sm:grid-cols-2">
                              <button
                                type="button"
                                onClick={handleCaptureGeoLocation}
                                className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F4FAFB]"
                              >
                                {sandboxGeo
                                  ? `Geo Captured (${sandboxGeo.lat}, ${sandboxGeo.lng})`
                                  : "Capture GPS Location"}
                              </button>
                              <label className="cursor-pointer rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 text-center text-xs font-semibold text-[#0B5D6B] hover:bg-[#F4FAFB]">
                                <span>{sandboxSelfieName ? `Selected: ${sandboxSelfieName}` : "Upload Optional Selfie"}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  capture="user"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleSelfieFileSelect(f);
                                  }}
                                />
                              </label>
                            </div>
                          </details>
                        </div>

                        <button
                          type="button"
                          disabled={busy || sandboxAadhaarLast4.length < 4}
                          onClick={() => handleKycAction("submit_sandbox_e2e_kyc")}
                          className="w-full rounded-lg bg-[#0B5D6B] px-5 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
                        >
                          {busy
                            ? "Validating Aadhaar & Generating Agreement..."
                            : "Validate Aadhaar via DigiLocker (Sandbox) & Proceed to eSign"}
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-4">
                        <p className="text-xs font-semibold text-[#084853]">
                          Confirm Only Aadhaar Card via Digio DigiLocker
                        </p>
                        <p className="mt-1 text-xs text-[#084853]">
                          PAN is already validated. In DigiLocker, approve{" "}
                          <strong>only your Aadhaar Card</strong> (no PAN or extra documents are
                          needed). Once Aadhaar is confirmed, the DigiLocker tab will close
                          automatically and take you straight to Consent eSign. Your Aadhaar address
                          is saved for GST invoice generation.
                        </p>
                        <div className="mt-3 rounded-lg border border-[#E2ECEF] bg-white/80 p-3">
                          <label className="block text-[11px] font-semibold text-[#475569]">
                            Confirm Billing Address (Auto-updated from Aadhaar after DigiLocker, or save manually):
                          </label>
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            <input
                              type="text"
                              value={kycAddress}
                              onChange={(e) => setKycAddress(e.target.value)}
                              placeholder="City, State, PIN Code..."
                              className="min-w-[220px] flex-1 rounded-lg border border-[#E2ECEF] px-3 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              disabled={busy || kycAddress.trim().length < 5}
                              onClick={() => handleKycAction("save_kyc_address")}
                              className="rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA] disabled:opacity-50"
                            >
                              Save Address
                            </button>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2.5">
                          {state.kycRecord.authorizationUrl ? (
                            <button
                              type="button"
                              onClick={() => {
                                const url = state.kycRecord?.authorizationUrl;
                                if (url) {
                                  const tab = openDigioGatewayTab(
                                    "yc_digio_kyc_tab",
                                    "Digio DigiLocker Aadhaar Verification"
                                  );
                                  tab.navigate(url);
                                }
                              }}
                              className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Confirm Aadhaar in DigiLocker
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleKycAction("start_new_kyc")}
                              className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Start Aadhaar DigiLocker Verification
                            </button>
                          )}
                          {state.kycRecord.digioRequestId && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleKycAction("regenerate_digio_token")}
                              className="inline-flex items-center gap-2 rounded-lg border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                            >
                              Refresh Session Link
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleKycAction("sync_digio_kyc")}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#45C4D6] bg-white px-4 py-2 text-xs font-semibold text-[#084853] hover:bg-[#E6F7FA]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Verify &amp; Sync KYC Status
                          </button>
                        </div>
                      </div>
                    )}

                    {state.kycArtifacts && state.kycArtifacts.length > 0 && (
                      <div className="mt-3 space-y-1.5 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                        <p className="font-semibold text-[#0F172A]">Downloaded KYC Media &amp; Geo Artifacts:</p>
                        {state.kycArtifacts.map((art) => (
                          <div key={art.fileName} className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[#475569]">
                              {art.actionType}: <span className="font-mono">{art.fileName}</span>
                              {art.geo?.latitude && art.geo?.longitude
                                ? ` (Geo: ${art.geo.latitude}, ${art.geo.longitude})`
                                : ""}
                            </span>
                            <a
                              href={art.downloadUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-semibold text-[#0B5D6B] underline"
                            >
                              Download
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
          </div>
        )}

        {/* STEP 5: 12-Page Agreement Preview, Client Consent & eSign */}
        {currentStep === 4 && state.client && (
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold text-[#0F172A]">
                  Review Agreement & Digital eSign
                </h1>
                <p className="text-xs text-[#64748B]">
                  Agreement Code: {state.agreement?.agreementCode || "Generating..."} ·
                  12-Page SEBI Research Analyst Terms & Client Consent
                </p>
              </div>
              {state.agreement?.previewUrl && (
                <a
                  href={state.agreement.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Open PDF in New Tab
                </a>
              )}
            </div>

            {state.agreement?.previewUrl ? (
              <div className="mt-4 overflow-hidden rounded-xl border border-[#E2ECEF] bg-[#F4FAFB]">
                <iframe
                  src={state.agreement.previewUrl}
                  title="Your Company 12-Page Agreement Preview"
                  className="h-[520px] w-full"
                />
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-4 text-sm text-[#E11D48]">
                Agreement preview is being prepared or pending Admin review.
              </div>
            )}

            <div className="mt-5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4">
              <label className="flex items-start gap-3 text-sm text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4"
                />
                <span>
                  I have read and understood all 12 pages of the Terms & Conditions
                  Agreement, <strong>Client Consent (Page 9)</strong>, and{" "}
                  <strong>Annexure B – MITC (Pages 10–12)</strong>, and I agree to
                  digitally sign every page of this agreement package.
                </span>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {state.agreement?.signingRequest?.signingUrl ? (
                <div className="w-full space-y-3">
                  <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3.5 text-xs text-[#084853]">
                    <strong>Signing In Progress:</strong> Your Digio eSign session is ready (Doc ID:{" "}
                    <span className="font-mono">
                      {state.agreement.signingRequest.digioDocumentId}
                    </span>
                    ). Complete Aadhaar eSign in the new Digio tab — this portal automatically checks
                    status and updates your Admin/Compliance record as soon as signing finishes.
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleKycAction("cancel_esign")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E11D48]/30 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
                    >
                      Cancel &amp; Re-initiate
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => loadState({ sync: true })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2ECEF] px-4 py-2.5 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      I Completed Aadhaar OTP eSign — Sync Status
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = state.agreement?.signingRequest?.signingUrl;
                        if (url) {
                          const tab = openDigioGatewayTab(
                            "yc_digio_esign_tab",
                            "Digio Aadhaar eSign"
                          );
                          tab.navigate(url);
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#084853]"
                    >
                      Sign Consent via Aadhaar OTP
                      <ExternalLink className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy || !consentAccepted}
                  onClick={handleProceedToSign}
                  className="ml-auto inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {busy ? "Creating Digio eSign Session..." : "Proceed to Digio eSign (Opens in New Tab)"}
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: Completed (Thank You Screen) */}
        {currentStep === 5 && state.client && (
          <div className="rounded-2xl border border-[#E2ECEF] bg-white p-6 shadow-sm sm:p-8">
            <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-5 sm:p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F7FA] text-[#0B5D6B]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">
                Thank You, {state.client.fullName}!
              </h1>
              <p className="mt-1 text-base font-semibold text-[#084853]">
                Your KYC &amp; Digital Agreement eSign is Successfully Completed.
              </p>
              <p className="mt-2 text-sm text-[#475569]">
                {state.client.status === "ACTIVE"
                  ? "Your Company demo account is now ACTIVE. Advisory services may commence as per your schedule."
                  : "Your signed agreement and KYC records have been synced with Your Company Compliance. Final account activation is underway."}
              </p>
              {state.agreement?.agreementCode && (
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-[#084853]">
                  <span className="rounded-md bg-white px-2.5 py-1 ring-1 ring-[#E2ECEF]">
                    Agreement: <span className="font-mono font-bold">{state.agreement.agreementCode}</span>
                  </span>
                  {state.agreement.signingRequest?.digioDocumentId && (
                    <span className="rounded-md bg-white px-2.5 py-1 ring-1 ring-[#E2ECEF]">
                      Digio Doc ID:{" "}
                      <span className="font-mono font-bold">
                        {state.agreement.signingRequest.digioDocumentId}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {state.client.blockedReason && state.client.status !== "ACTIVE" && (
              <div className="mt-4 rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] p-3 text-xs text-[#E11D48]">
                <strong>Activation Note:</strong> {state.client.blockedReason}
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                ["Client Registered", "Completed"],
                ["Mobile & Email Verification", "Completed"],
                ["PAN & DOB Verification", state.client.panVerified ? "Completed" : "Pending"],
                ["KYC Verification", state.client.kycCompleted ? "Completed" : "Pending"],
                ["Agreement Signed", state.client.agreementSigned ? "Completed" : "Pending"],
                ["Client Status", state.client.status],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-lg border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
                >
                  <span className="text-[#475569]">{k}</span>
                  <StatusBadge status={v} />
                </div>
              ))}
            </div>

            {state.client.kycCompleted && state.client.agreementSigned && (
              <div className="mt-5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/80 p-4 sm:p-5">
                <p className="text-sm font-bold text-[#0F172A]">
                  Join this Telegram channel for upcoming trades
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Your KYC and 12-Page Agreement eSign are complete. Join the official Your Company
                  Telegram delivery channel so you never miss live research calls once activated.
                </p>
                <a
                  href={state.telegramChannelJoinUrl || "https://t.me/yourcompany"}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                >
                  Join Telegram Channel <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {(state.agreement?.signedDownloadUrl || state.kraDocument?.downloadUrl || (state.kycArtifacts && state.kycArtifacts.length > 0)) && (
              <div className="mt-6 flex flex-wrap gap-3">
                {state.agreement?.signedDownloadUrl && (
                  <a
                    href={state.agreement.signedDownloadUrl}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
                  >
                    <Download className="h-4 w-4" />
                    Download Signed Consent PDF
                  </a>
                )}
                {state.kraDocument?.downloadUrl && (
                  <a
                    href={state.kraDocument.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E2ECEF] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F4FAFB]"
                  >
                    <Download className="h-4 w-4" />
                    Download KRA Document ({state.kraDocument.kraAgency})
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
