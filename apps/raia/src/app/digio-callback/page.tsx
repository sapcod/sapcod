"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";

function DigioCallbackInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const flowType = searchParams.get("type") || "esign";
  const statusParam = (searchParams.get("status") || "success").toLowerCase();
  const docId = searchParams.get("digio_doc_id") || searchParams.get("document_id") || "";
  const message = searchParams.get("message") || "";

  const [syncDone, setSyncDone] = useState(false);
  const [closeBlocked, setCloseBlocked] = useState(false);

  const isSuccess = !["failed", "error", "cancelled", "cancel"].includes(statusParam);

  useEffect(() => {
    let active = true;
    const notifyParent = () => {
      const payload = {
        type: "YC_DIGIO_DONE",
        token,
        flowType,
        status: statusParam,
        docId,
        message,
        ts: Date.now(),
      };
      try {
        if ("BroadcastChannel" in window) {
          const ch = new BroadcastChannel("yc_digio_events");
          ch.postMessage(payload);
          ch.close();
        }
      } catch {
        // ignore BroadcastChannel errors
      }
      try {
        if (token) {
          localStorage.setItem(`yc_digio_done_${token}`, JSON.stringify(payload));
        }
      } catch {
        // ignore storage errors
      }
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(payload, window.location.origin);
        }
      } catch {
        // ignore cross-origin opener errors
      }
    };

    const run = async () => {
      if (token) {
        try {
          await fetch(`/api/portal/${encodeURIComponent(token)}?sync=1`, {
            cache: "no-store",
          });
        } catch {
          // parent portal polling will still sync
        }
      }
      if (!active) return;
      setSyncDone(true);
      notifyParent();

      window.setTimeout(() => {
        try {
          window.close();
        } catch {
          // fallback below
        }
        window.setTimeout(() => {
          if (active && !window.closed) {
            setCloseBlocked(true);
          }
        }, 450);
      }, 600);
    };

    void run();
    return () => {
      active = false;
    };
  }, [token, flowType, statusParam, docId, message]);

  return (
    <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E2ECEF] bg-white p-6 text-center shadow-sm sm:p-8">
        {!syncDone ? (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#0B5D6B]" />
            <h1 className="mt-4 text-lg font-bold text-[#0F172A]">
              Syncing Digio {flowType === "kyc" ? "KYC" : "Aadhaar eSign"} Status...
            </h1>
            <p className="mt-1.5 text-xs text-[#475569]">
              Please wait while we verify completion and download your signed record.
            </p>
          </>
        ) : isSuccess ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#0F172A]">
              {flowType === "kyc"
                ? "Digio KYC Completed!"
                : "Aadhaar eSign Completed!"}
            </h1>
            <p className="mt-1.5 text-xs text-[#475569]">
              {message ||
                "Your verification is synced with your onboarding tab. Closing this tab automatically..."}
            </p>
            {docId && (
              <p className="mt-2 font-mono text-[11px] text-[#64748B]">Ref: {docId}</p>
            )}
          </>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E11D48]">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#0F172A]">
              Digio Session Returned ({statusParam})
            </h1>
            <p className="mt-1.5 text-xs text-[#475569]">
              {message || "Returning status to your onboarding portal tab..."}
            </p>
          </>
        )}

        {syncDone && (
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => window.close()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B5D6B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
            >
              <X className="h-3.5 w-3.5" />
              Close This Tab
            </button>
            {closeBlocked && token && (
              <a
                href={`/client-onboarding/${encodeURIComponent(token)}`}
                className="text-xs font-medium text-[#475569] underline hover:text-[#0F172A]"
              >
                Or Continue on Onboarding Portal
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DigioCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-sm text-[var(--text-muted)]">
          Completing Digio verification...
        </div>
      }
    >
      <DigioCallbackInner />
    </Suspense>
  );
}
