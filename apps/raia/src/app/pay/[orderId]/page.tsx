"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";

interface OrderPayload {
  orderId: string;
  paymentId: string;
  clientName: string;
  registrationId: string;
  packageName: string;
  segment: string;
  durationLabel: string;
  agreedFee: number;
  gstAmount: number;
  totalPayable: number;
  amountPaid: number;
  remainingAmount: number;
  paymentStatus: string;
  paymentLinkStatus: string | null;
  gatewayProvider: string;
  paymentMode: string | null;
  wireDetails: {
    accountName: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    branchName: string;
    upiId: string;
    instructions: string;
  } | null;
  wireUtrNumber: string | null;
  failureCode: string | null;
  failureReason: string | null;
  postSuccessFailed: boolean;
  canSimulateSandbox: boolean;
  recentLogs: Array<{
    id: string;
    eventType: string;
    gateway: string;
    status: string;
    amount: number;
    failureCode: string | null;
    failureReason: string | null;
    wasPreviouslyPaid: boolean;
    createdAt: string;
  }>;
}

export default function HostedOrderPaymentPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId || "";

  const [order, setOrder] = useState<OrderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [utrNumber, setUtrNumber] = useState("");
  const [wireNotes, setWireNotes] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/payments/${encodeURIComponent(orderId)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Unable to load payment details.");
      } else {
        setOrder(json);
        if (json.wireUtrNumber) {
          setUtrNumber((prev) => prev || json.wireUtrNumber);
        }
      }
    } catch {
      setErr("Network error loading payment order.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOrder();
    }, 0);
    return () => clearTimeout(t);
  }, [loadOrder]);

  function copyVal(key: string, val: string) {
    if (!val || typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1600);
  }

  async function runAction(action: string, payload: Record<string, unknown>) {
    setBusy(action);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/payments/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Payment action failed.");
      } else {
        setMsg(
          json.message ||
            (action === "sandbox_complete"
              ? "Payment settled & GST invoice scheduled!"
              : action === "submit_wire_utr"
                ? "Wire UTR submitted successfully."
                : "Failure / reversal log recorded across Admin & Client Panels.")
        );
        await loadOrder();
      }
    } catch {
      setErr("Network error submitting payment action.");
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center yc-canvas bg-[var(--canvas-primary)] text-sm font-semibold text-[#475569]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#0B5D6B]" />
        Loading secure payment link...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center yc-canvas bg-[var(--canvas-primary)] p-6 text-center">
        <XCircle className="h-10 w-10 text-[#E11D48]" />
        <h1 className="mt-3 text-lg font-extrabold text-[#0F172A]">Payment Link Unavailable</h1>
        <p className="mt-1 text-sm text-[#475569]">{err || "Order not found."}</p>
        <Link
          href="/client?tab=billing"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Return to Client Portal
        </Link>
      </div>
    );
  }

  const payable = order.remainingAmount > 0 ? order.remainingAmount : order.totalPayable;

  return (
    <div className="min-h-screen yc-canvas bg-[var(--canvas-primary)] text-[var(--text-main)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/client?tab=billing"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Client Portal Billing
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-bold text-[#0B5D6B] ring-1 ring-[#E2ECEF]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D6B]" />
            Your Company · yourcompany.com
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-sm">
          <div className="border-t-4 border-t-[#0B5D6B] border-b border-[#E2ECEF] bg-[#E6F7FA]/70 p-6 text-[#0F172A]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B5D6B]">
                  {order.gatewayProvider === "BANK_WIRE"
                    ? "Bank Wire Transfer Instructions"
                    : `${order.gatewayProvider} Hosted Payment Link`}
                </p>
                <h1 className="mt-1 text-2xl font-black">
                  ₹{payable.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </h1>
                <p className="mt-1 text-xs text-[#475569]">
                  {order.clientName} ({order.registrationId}) · {order.packageName}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                  order.paymentStatus === "PAID" && !order.postSuccessFailed
                    ? "border border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
                    : order.postSuccessFailed || order.paymentStatus === "FAILED"
                      ? "bg-[#E11D48] text-white"
                      : "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                }`}
              >
                {order.postSuccessFailed
                  ? "POST-SUCCESS FAILED"
                  : order.paymentLinkStatus || order.paymentStatus}
              </span>
            </div>
          </div>

          <div className="space-y-5 p-6">
            {msg && (
              <div className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-3 text-xs font-bold text-[#084853]">
                {msg}
              </div>
            )}
            {err && (
              <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-3 text-xs font-bold text-[#E11D48]">
                {err}
              </div>
            )}

            {(order.postSuccessFailed || order.paymentStatus === "FAILED") && order.failureReason && (
              <div className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-4 text-xs text-[#E11D48]">
                <p className="flex items-center gap-1.5 font-extrabold text-[#E11D48]">
                  <AlertTriangle className="h-4 w-4" />
                  {order.postSuccessFailed
                    ? "Settlement Reversed / Failed After Initial Confirmation"
                    : "Last Payment Attempt Failed"}
                </p>
                <p className="mt-1 font-mono text-[11px] font-bold">
                  Code: {order.failureCode || "FAILED"}
                </p>
                <p className="mt-0.5">{order.failureReason}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[#64748B]">Order Ref</p>
                <p className="mt-0.5 font-mono font-bold text-[#0F172A]">{order.orderId}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Plan Segment</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">{order.segment}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Tenure</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">{order.durationLabel}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Fee + 18% GST</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  ₹{order.agreedFee.toLocaleString("en-IN")} + ₹{order.gstAmount.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {order.gatewayProvider === "BANK_WIRE" && order.wireDetails && (
              <div className="space-y-4 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/50 p-5 text-xs">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#0B5D6B]" />
                  <h2 className="text-sm font-extrabold text-[#0F172A]">
                    Company Bank Wire / NEFT / RTGS / UPI Details
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    ["Beneficiary Name", order.wireDetails.accountName, "accName"],
                    ["Bank Name", order.wireDetails.bankName, "bankName"],
                    ["Account Number", order.wireDetails.accountNumber, "accNo"],
                    ["IFSC Code", order.wireDetails.ifscCode, "ifsc"],
                    ["Branch", order.wireDetails.branchName, "branch"],
                    ["UPI ID", order.wireDetails.upiId, "upi"],
                  ]
                    .filter(([, v]) => Boolean(v))
                    .map(([label, val, k]) => (
                      <div
                        key={k}
                        className="flex items-center justify-between rounded-xl bg-white px-3 py-2 ring-1 ring-[#E2ECEF]"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase text-[#64748B]">{label}</p>
                          <p className="truncate font-mono font-bold text-[#0F172A]">{val}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyVal(k, val)}
                          className="ml-2 rounded-lg bg-[#F4FAFB] px-2 py-1 text-[10px] font-bold text-[#475569] hover:bg-[#E6F7FA]"
                        >
                          {copiedField === k ? <Check className="h-3 w-3 text-[#0B5D6B]" /> : <Copy className="h-3 w-3" />}
                        </button>
                      </div>
                    ))}
                </div>
                {order.wireDetails.instructions && (
                  <p className="rounded-xl bg-white/90 p-3 text-[11px] text-[#475569] ring-1 ring-[#E2ECEF]/70">
                    {order.wireDetails.instructions}
                  </p>
                )}

                {order.paymentStatus !== "PAID" && (
                  <div className="space-y-2.5 border-t border-[#E2ECEF]/80 pt-3">
                    <p className="font-extrabold text-[#0F172A]">
                      Submit Bank UTR / Transaction Reference After Transfer
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="Enter 12-digit UTR / IMPS / NEFT Ref"
                        className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={wireNotes}
                        onChange={(e) => setWireNotes(e.target.value)}
                        placeholder="Sender bank / note (optional)"
                        className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busy === "submit_wire_utr" || utrNumber.trim().length < 5}
                      onClick={() =>
                        void runAction("submit_wire_utr", { utrNumber, notes: wireNotes })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                    >
                      {busy === "submit_wire_utr" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      Submit UTR for Verification
                    </button>
                  </div>
                )}
              </div>
            )}

            {order.canSimulateSandbox && (
              <div className="space-y-3 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-5 text-xs">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#0B5D6B]" />
                  <h2 className="text-sm font-extrabold text-[#0F172A]">
                    {order.gatewayProvider} Sandbox Interactive Test Checkout
                  </h2>
                </div>
                <p className="text-[#475569]">
                  Simulate payment completion, decline, or post-success settlement reversal to verify
                  full logging in both Admin &amp; Client Panels.
                </p>
                <div className="flex flex-wrap gap-2">
                  {order.paymentStatus !== "PAID" && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void runAction("sandbox_complete", {})}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete Payment (Success)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() =>
                      void runAction("sandbox_fail", {
                        forcePostSuccess: order.paymentStatus === "PAID",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-4 py-2 text-xs font-bold text-[#084853] hover:bg-[#E6F7FA] disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {order.paymentStatus === "PAID"
                      ? "Simulate Post-Success Failure / Reversal"
                      : "Simulate Gateway Failure"}
                  </button>
                </div>
              </div>
            )}

            {order.recentLogs.length > 0 && (
              <div className="space-y-2 border-t border-[#E2ECEF] pt-4 text-xs">
                <p className="font-extrabold uppercase tracking-wider text-[#64748B]">
                  Transaction Audit Logs ({order.recentLogs.length})
                </p>
                <div className="space-y-1.5">
                  {order.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                        log.wasPreviouslyPaid || log.eventType === "POST_SUCCESS_FAILURE"
                          ? "border-[#E11D48]/30 bg-[#FFF1F2]/70"
                          : "border-[#E2ECEF] bg-[#F4FAFB]"
                      }`}
                    >
                      <div>
                        <span className="font-bold text-[#0F172A]">
                          {log.eventType.replace(/_/g, " ")}
                        </span>{" "}
                        <span className="text-[#64748B]">({log.gateway})</span>
                        {log.failureReason && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#E11D48]">
                            {log.failureCode ? `[${log.failureCode}] ` : ""}
                            {log.failureReason}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(log.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
