"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AlertTriangle, CheckCircle2, XCircle, FileSignature } from "lucide-react";

interface SandboxInfo {
  testMode: boolean;
  digioDocumentId: string;
  status: string;
  agreementCode: string;
  signerName: string;
  signerEmail: string;
  registrationId: string;
  previewUrl: string | null;
}

export default function SandboxEsignPage() {
  const params = useParams<{ docId: string }>();
  const router = useRouter();
  const docId = params?.docId || "";

  const [info, setInfo] = useState<SandboxInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneResult, setDoneResult] = useState<string | null>(null);
  const [testAadhaarMask, setTestAadhaarMask] = useState("999900001234");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("123456");
  const [consentChecked, setConsentChecked] = useState(true);

  useEffect(() => {
    if (!docId) return;
    fetch(`/api/sandbox-esign/${encodeURIComponent(docId)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) setError(j.error || "Document not found");
        else setInfo(j);
      })
      .catch(() => setError("Failed to load sandbox signing session."));
  }, [docId]);

  const triggerOutcome = async (outcome: "SIGNED" | "FAILED") => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/sandbox-esign/${encodeURIComponent(docId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome,
          ...(outcome === "SIGNED" ? { otpCode: otpInput } : {}),
          failureReason:
            outcome === "FAILED" ? "Simulated Aadhaar OTP eSign failure / user cancelled" : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Webhook processing failed.");
      } else {
        const callbackRaw =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("callback")
            : null;
        if (outcome === "SIGNED" && callbackRaw) {
          const sep = callbackRaw.includes("?") ? "&" : "?";
          window.location.replace(
            `${callbackRaw}${sep}status=success&digio_doc_id=${encodeURIComponent(docId)}&message=${encodeURIComponent("Signing Success (SANDBOX)")}`
          );
          return;
        }
        setDoneResult(
          outcome === "SIGNED"
            ? "Sandbox Aadhaar OTP Consent eSign completed and verified via webhook. Signed PDF generated. Closing this tab automatically..."
            : "Simulated eSign failure recorded."
        );
        if (outcome === "SIGNED") {
          try {
            if ("BroadcastChannel" in window) {
              const ch = new BroadcastChannel("yc_digio_events");
              ch.postMessage({ type: "YC_DIGIO_DONE", flowType: "esign", status: "success", docId });
              ch.close();
            }
            if (window.opener && !window.opener.closed) {
              window.opener.postMessage(
                { type: "YC_DIGIO_DONE", flowType: "esign", status: "success", docId },
                window.location.origin
              );
            }
          } catch {
            // ignore
          }
          window.setTimeout(() => {
            window.close();
          }, 800);
        }
      }
    } catch {
      setError("Network error while simulating webhook.");
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] px-4">
        <div className="max-w-md rounded-2xl border border-[#E11D48]/30 bg-white p-6 text-center">
          <XCircle className="mx-auto h-10 w-10 text-[#E11D48]" />
          <p className="mt-3 text-sm text-[#E11D48]">{error}</p>
        </div>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-sm text-[#475569]">
        Loading sandbox eSign session...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-[#45C4D6] bg-white p-6 shadow-md sm:p-8">
        <div className="flex items-start gap-3 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] p-4 text-[#084853]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5D6B]" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold uppercase tracking-wide">
              TEST MODE — DIGIO SANDBOX eSIGN SIMULATOR
            </p>
            <p className="mt-0.5">
              This screen simulates the Digio eSign gateway when live Digio API
              credentials are not configured. It dispatches a real HMAC-signed webhook to{" "}
              <code>/api/webhooks/digio</code> and stamps a <strong>TEST MODE</strong>{" "}
              audit block (never represented as a real legal Aadhaar signature).
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-[#0F172A]">
              <FileSignature className="h-5 w-5 text-[#0B5D6B]" />
              {info.agreementCode}
            </h1>
            <p className="text-xs text-[#475569]">
              Signer: {info.signerName} ({info.signerEmail}) · Doc ID:{" "}
              <span className="font-mono">{info.digioDocumentId}</span>
            </p>
          </div>
          <span className="rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-semibold text-[#084853]">
            Status: {info.status}
          </span>
        </div>

        {info.previewUrl && (
          <div className="mt-4 overflow-hidden rounded-xl border border-[#E2ECEF]">
            <iframe
              src={info.previewUrl}
              title="Agreement Preview"
              className="h-[420px] w-full"
            />
          </div>
        )}

        {doneResult ? (
          <div className="mt-6 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 text-sm text-[#084853]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-[#0B5D6B]" />
              {doneResult}
            </div>
            <button
              type="button"
              onClick={() => router.back()}
              className="mt-3 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white"
            >
              Return to Onboarding Portal
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-[#0F172A]">
                  Simulated Aadhaar OTP Consent Signature (TEST MODE)
                </p>
                <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#084853]">
                  Digio Aadhaar eSign Flow
                </span>
              </div>
              <p className="text-xs text-[#475569]">
                Do NOT enter real Aadhaar numbers in Sandbox test mode. Use dummy test ID{" "}
                <code>999900001234</code> and simulated OTP <code>123456</code>.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#475569]">
                    Test Aadhaar / VID (Dummy Only)
                  </label>
                  <input
                    type="text"
                    value={testAadhaarMask}
                    onChange={(e) => setTestAadhaarMask(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setOtpSent(true)}
                    className="w-full rounded-lg border border-[#0B5D6B] bg-white px-4 py-2 text-xs font-semibold text-[#084853] hover:bg-[#E6F7FA]"
                  >
                    {otpSent ? "Re-send Simulated Aadhaar OTP (123456)" : "Send Simulated Aadhaar OTP"}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div className="rounded-xl border border-[#E2ECEF] bg-white p-3 space-y-2.5">
                  <div>
                    <label className="block text-xs font-medium text-[#475569]">
                      Enter 6-Digit Simulated Aadhaar OTP (Test OTP: <code>123456</code>)
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                      className="mt-1 w-44 rounded-lg border border-[#E2ECEF] px-3 py-2 font-mono text-sm tracking-widest"
                    />
                  </div>
                  <label className="flex items-start gap-2 text-xs text-[#475569]">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      I authorize Digio / UIDAI Aadhaar eSign simulation to stamp my Consent Document (TEST MODE).
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={submitting || !consentChecked || (otpSent && otpInput.length !== 6)}
                onClick={() => triggerOutcome("SIGNED")}
                className="flex-1 rounded-lg bg-[#0B5D6B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#084853] disabled:opacity-60"
              >
                {submitting
                  ? "Verifying Aadhaar OTP & Signing..."
                  : otpSent
                    ? "Verify Aadhaar OTP & Sign Consent Document"
                    : "Sign Consent Document via Aadhaar OTP (Quick Simulate)"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerOutcome("FAILED")}
                className="rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] px-5 py-3 text-sm font-semibold text-[#E11D48] hover:bg-[#FFF1F2] disabled:opacity-60"
              >
                Simulate Signing Failure
              </button>
            </div>
          </div>
        )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
