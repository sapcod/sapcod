"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClientShell } from "@/components/ClientShell";
import {
  ClientBillingView,
  ClientKycVaultView,
  ClientOverviewView,
  ClientPlansView,
  ClientProfileView,
} from "@/components/ClientAccountViews";
import {
  ClientAffiliateView,
  ClientJournalView,
  ClientSupportView,
  ClientTipsFeedView,
  type TradeFormState,
} from "@/components/ClientTradingViews";
import {
  isTipOpenStatus,
  normalizePortalTab,
  type PortalResponse,
  type PortalSection,
  type SubscriptionItem,
  type TipItem,
  type TradeJournalItem,
} from "@/types/client-portal";
import { XCircle } from "lucide-react";

type ClientTab = Exclude<PortalSection, "notifications">;

function ClientQueryTabSync({ onTab }: { onTab: (tab: ClientTab) => void }) {
  const sp = useSearchParams();
  const rawTab = sp.get("tab");
  useEffect(() => {
    onTab(rawTab ? normalizePortalTab(rawTab) : "overview");
  }, [rawTab, onTab]);
  return null;
}

export default function ClientPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<PortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ClientTab>("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Profile editor state
  const [addressEdit, setAddressEdit] = useState("");
  const [categoryEdit, setCategoryEdit] = useState("RETAIL");
  const [fullNameEdit, setFullNameEdit] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Pause dialog state
  const [pauseModalSub, setPauseModalSub] = useState<SubscriptionItem | null>(null);
  const [pauseReason, setPauseReason] = useState("");

  // Trade Journal form state
  const [tradeForm, setTradeForm] = useState<TradeFormState>({
    symbol: "",
    segment: "Nifty Options",
    side: "BUY",
    entryPrice: "",
    exitPrice: "",
    quantity: "1",
    status: "CLOSED",
    strategyTag: "",
    tipCode: "",
    notes: "",
    tradeDate: "",
  });
  const [closeTradeTarget, setCloseTradeTarget] = useState<TradeJournalItem | null>(null);
  const [closeExitPrice, setCloseExitPrice] = useState("");

  // Affiliate one-click join note
  const [affPromotionPlan, setAffPromotionPlan] = useState("");
  const [affPayoutDetails, setAffPayoutDetails] = useState("");

  // Support chat state
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [newTicketSubject, setNewTicketSubject] = useState("");
  const [newTicketCategory, setNewTicketCategory] = useState("GENERAL");
  const [newTicketBody, setNewTicketBody] = useState("");
  const [replyText, setReplyText] = useState("");

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadPortal = useCallback(
    async (silent = false, showSpinner = false) => {
      if (!silent) setLoading(true);
      if (showSpinner) setRefreshing(true);
      try {
        const res = await fetch("/api/client/portal", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/client/login");
          return;
        }
        const json = (await res.json()) as PortalResponse & { error?: string };
        if (!res.ok) {
          showToast("err", json.error || "Unable to load client portal.");
          return;
        }
        setData(json);
        if (!silent) {
          setAddressEdit(json.client.address || "");
          setCategoryEdit(json.client.clientCategory || "Individual");
          setFullNameEdit(json.client.fullName || "");
          if (json.supportThreads.length > 0) {
            setSelectedThreadId((prev) => prev || json.supportThreads[0].id);
          }
        }
      } catch {
        if (!silent) showToast("err", "Network error loading portal.");
      } finally {
        if (!silent) setLoading(false);
        if (showSpinner) setRefreshing(false);
      }
    },
    [router, showToast]
  );

  useEffect(() => {
    const syncTimer = setTimeout(() => {
      void loadPortal(false);
    }, 0);
    const poll = setInterval(() => {
      void loadPortal(true);
    }, 20000);
    return () => {
      clearTimeout(syncTimer);
      clearInterval(poll);
    };
  }, [loadPortal]);

  const handleSelectSection = useCallback(
    (next: ClientTab) => {
      setActiveTab(next);
      const targetUrl = next === "overview" ? "/client" : `/client?tab=${next}`;
      router.replace(targetUrl, { scroll: false });
    },
    [router]
  );

  const callPortalAction = async (
    key: string,
    payload: Record<string, unknown>,
    successMsg?: string
  ) => {
    setBusyAction(key);
    try {
      const res = await fetch("/api/client/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        showToast("err", json.error || "Action failed.");
        return false;
      }
      showToast("ok", json.message || successMsg || "Updated successfully.");
      await loadPortal(true);
      return true;
    } catch {
      showToast("err", "Network error.");
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/client/profile-image", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast("err", json.error || "Failed to upload photo.");
        return;
      }
      showToast("ok", "Profile photo updated.");
      await loadPortal(true);
    } catch {
      showToast("err", "Upload failed.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleLogout = async () => {
    await fetch("/api/client/auth", { method: "DELETE" });
    router.replace("/client/login");
  };

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    showToast("ok", `${label} copied to clipboard.`);
  };

  const handleLogTipToJournal = (tip: TipItem) => {
    setTradeForm({
      symbol: tip.symbol,
      segment: `${tip.marketCategory} · ${tip.tradeType}`,
      side: tip.action === "SELL" ? "SELL" : "BUY",
      entryPrice: tip.entryPrice ? String(tip.entryPrice) : "",
      exitPrice: tip.exitPrice ? String(tip.exitPrice) : "",
      quantity: "1",
      status: tip.exitPrice ? "CLOSED" : "OPEN",
      strategyTag: tip.packageName,
      tipCode: tip.tipCode,
      notes: tip.rationale ? tip.rationale.slice(0, 140) : `Synced from ${tip.tipCode}`,
      tradeDate: new Date(tip.dispatchedAt).toISOString().slice(0, 10),
    });
    handleSelectSection("journal");
    showToast("ok", `Pre-filled Trade Journal from ${tip.tipCode} (${tip.symbol}).`);
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7f9]">
        <div className="flex items-center gap-3 rounded-3xl border border-[#E2ECEF]/80 bg-white px-6 py-4 shadow-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0B5D6B]" /> <span className="text-sm font-medium text-[#475569]">
            Authenticating Client Portal session...
          </span>
        </div>
      </div>
    );
  }

  const { client, pauseRules } = data;
  const siteOrigin = typeof window !== "undefined" ? window.location.origin : "";
  const openTipsCount = data.tips.filter((t) => isTipOpenStatus(t.outcomeStatus)).length;
  const openSupportCount = data.supportThreads.filter((t) => t.status !== "RESOLVED").length;

  return (
    <ClientShell
      client={client}
      activeSection={activeTab}
      onSelectSection={handleSelectSection}
      badges={{
        openTipsCount,
        openSupportCount,
        unreadNotifications: data.unreadNotificationsCount,
      }}
      onLogout={handleLogout}
    >
      <Suspense fallback={null}>
        <ClientQueryTabSync onTab={setActiveTab} />
      </Suspense>

      {toast && (
        <div
          className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-bold shadow-xs sm:text-sm ${
            toast.type === "ok"
              ? "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
              : "border-[#45C4D6] bg-[#E6F7FA] text-[#084853]"
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs underline opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {(!client.kycCompleted || !client.agreementSigned) &&
        (data.activeOnboardingLink || data.kyc?.authorizationUrl || data.agreement?.signingUrl) && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#45C4D6] bg-[#E6F7FA] px-4 py-3.5 shadow-xs">
            <div className="min-w-0">
              <p className="text-xs font-black text-[#0F172A]">
                Action Required: Admin KYC / Onboarding Link Available
              </p>
              <p className="text-[11px] text-[#475569]">
                Complete your pending SEBI verification directly from this link without searching
                emails.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.activeOnboardingLink && (
                <a
                  href={data.activeOnboardingLink.path}
                  className="rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                >
                  Open KYC Link →
                </a>
              )}
              {!client.kycCompleted && data.kyc?.authorizationUrl && (
                <a
                  href={data.kyc.authorizationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#E11D48] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#BE123C]"
                >
                  Open DigiLocker →
                </a>
              )}
              {!client.agreementSigned && data.agreement?.signingUrl && (
                <a
                  href={data.agreement.signingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                >
                  Sign Agreement →
                </a>
              )}
              <button
                type="button"
                onClick={() => handleSelectSection("kyc")}
                className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                KYC Vault
              </button>
            </div>
          </div>
        )}

      {data.activePaymentLink &&
        (data.activePaymentLink.paymentStatus !== "PAID" ||
          data.activePaymentLink.postSuccessFailed) && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-xs ${
              data.activePaymentLink.postSuccessFailed ||
              data.activePaymentLink.paymentStatus === "FAILED"
                ? "border-[#E11D48]/30 bg-[#FFF1F2]"
                : "border-[#45C4D6] bg-[#E6F7FA]"
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-black text-[#0F172A]">
                {data.activePaymentLink.postSuccessFailed
                  ? "Urgent: Previous Payment Failed / Reversed After Settlement"
                  : data.activePaymentLink.gatewayProvider === "BANK_WIRE"
                    ? "Bank Wire Transfer Instructions Available"
                    : `Advisory Payment Link Active (${data.activePaymentLink.gatewayProvider || "Gateway"})`}
              </p>
              <p className="text-[11px] text-[#475569]">
                Payable: ₹
                {(data.activePaymentLink.remainingAmount || 0).toLocaleString("en-IN")} · Status:{" "}
                <strong>
                  {data.activePaymentLink.paymentLinkStatus || data.activePaymentLink.paymentStatus}
                </strong>
                {data.activePaymentLink.failureReason
                  ? ` · ${data.activePaymentLink.failureReason}`
                  : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.activePaymentLink.paymentLinkUrl && (
                <a
                  href={data.activePaymentLink.paymentLinkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#084853]"
                >
                  {data.activePaymentLink.gatewayProvider === "BANK_WIRE"
                    ? "View Wire & Submit UTR →"
                    : "Pay Now →"}
                </a>
              )}
              <button
                type="button"
                onClick={() => handleSelectSection("billing")}
                className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                Billing &amp; Logs
              </button>
            </div>
          </div>
        )}

      {activeTab === "overview" && (
        <ClientOverviewView
          data={data}
          refreshing={refreshing}
          onRefresh={() => void loadPortal(true, true)}
          onNavigate={handleSelectSection}
        />
      )}

      {activeTab === "profile" && (
        <ClientProfileView
          data={data}
          fullNameEdit={fullNameEdit}
          setFullNameEdit={setFullNameEdit}
          categoryEdit={categoryEdit}
          setCategoryEdit={setCategoryEdit}
          addressEdit={addressEdit}
          setAddressEdit={setAddressEdit}
          uploadingPhoto={uploadingPhoto}
          busyAction={busyAction}
          fileInputRef={fileInputRef}
          onPhotoUpload={(e) => void handlePhotoUpload(e)}
          onSaveProfile={() =>
            void callPortalAction(
              "profile",
              {
                action: "update_profile",
                address: addressEdit,
                clientCategory: categoryEdit,
                ...(client.panVerified || client.agreementSigned
                  ? {}
                  : { fullName: fullNameEdit }),
              },
              "Profile saved successfully."
            )
          }
          onNavigate={handleSelectSection}
        />
      )}

      {activeTab === "kyc" && (
        <ClientKycVaultView data={data} onNavigate={handleSelectSection} />
      )}

      {activeTab === "plans" && (
        <ClientPlansView
          data={data}
          busyAction={busyAction}
          onOpenPauseModal={(sub) => {
            setPauseModalSub(sub);
            setPauseReason("");
          }}
          onResumePlan={(subId) =>
            void callPortalAction(
              `resume-${subId}`,
              {
                action: "resume_plan",
                subscriptionId: subId,
                reason: "Resumed from Client Portal",
              },
              "Subscription resumed and synced with Admin!"
            )
          }
          onNavigate={handleSelectSection}
        />
      )}

      {activeTab === "billing" && (
        <ClientBillingView
          data={data}
          busyAction={busyAction}
          onSubmitWireUtr={(paymentId, utrNumber, notes) =>
            void callPortalAction(
              "submit-wire",
              {
                action: "submit_wire_utr",
                paymentId,
                utrNumber,
                notes,
              },
              "Bank Wire UTR submitted and synced with Admin!"
            )
          }
          onNavigate={handleSelectSection}
        />
      )}

      {activeTab === "tips" && (
        <ClientTipsFeedView
          data={data}
          onLogTipToJournal={handleLogTipToJournal}
          onNavigate={handleSelectSection}
        />
      )}

      {activeTab === "journal" && (
        <ClientJournalView
          data={data}
          tradeForm={tradeForm}
          setTradeForm={setTradeForm}
          busyAction={busyAction}
          onSyncTips={() =>
            void callPortalAction(
              "sync-tips",
              { action: "sync_tips_to_journal" },
              "Subscribed Market Tips synced into your Trade Journal!"
            )
          }
          onNavigate={handleSelectSection}
          onAddTrade={() =>
            void (async () => {
              const ok = await callPortalAction(
                "add-trade",
                {
                  action: "add_trade_journal",
                  ...tradeForm,
                  entryPrice: Number(tradeForm.entryPrice),
                  exitPrice: tradeForm.exitPrice ? Number(tradeForm.exitPrice) : null,
                  quantity: Number(tradeForm.quantity) || 1,
                  status: tradeForm.exitPrice ? "CLOSED" : "OPEN",
                },
                "Trade entry added to journal!"
              );
              if (ok) {
                setTradeForm((f) => ({
                  ...f,
                  symbol: "",
                  entryPrice: "",
                  exitPrice: "",
                  tipCode: "",
                  notes: "",
                }));
              }
            })()
          }
          onOpenCloseModal={(t) => {
            setCloseTradeTarget(t);
            setCloseExitPrice("");
          }}
          onDeleteTrade={(id) =>
            void callPortalAction(
              `del-trade-${id}`,
              { action: "delete_trade_journal", id },
              "Entry deleted."
            )
          }
        />
      )}

      {activeTab === "affiliate" && (
        <ClientAffiliateView
          data={data}
          siteOrigin={siteOrigin}
          affPromotionPlan={affPromotionPlan}
          setAffPromotionPlan={setAffPromotionPlan}
          affPayoutDetails={affPayoutDetails}
          setAffPayoutDetails={setAffPayoutDetails}
          busyAction={busyAction}
          onApplyAffiliate={() =>
            void callPortalAction("apply-aff", {
              action: "apply_affiliate",
              promotionPlan: affPromotionPlan,
              payoutDetails: affPayoutDetails,
            })
          }
          onCopy={copyText}
          onNavigate={handleSelectSection}
        />
      )}

      {activeTab === "support" && (
        <ClientSupportView
          data={data}
          selectedThreadId={selectedThreadId}
          setSelectedThreadId={setSelectedThreadId}
          newTicketSubject={newTicketSubject}
          setNewTicketSubject={setNewTicketSubject}
          newTicketCategory={newTicketCategory}
          setNewTicketCategory={setNewTicketCategory}
          newTicketBody={newTicketBody}
          setNewTicketBody={setNewTicketBody}
          replyText={replyText}
          setReplyText={setReplyText}
          busyAction={busyAction}
          onNavigate={handleSelectSection}
          onCreateTicket={async (attachment) => {
            const ok = await callPortalAction(
              "create-ticket",
              {
                action: "create_support_thread",
                subject: newTicketSubject,
                category: newTicketCategory,
                body: newTicketBody,
                attachmentStorageKey: attachment?.storageKey ?? null,
                attachmentFileName: attachment?.fileName ?? null,
                attachmentMimeType: attachment?.mimeType ?? null,
                attachmentSizeBytes: attachment?.sizeBytes ?? null,
              },
              "Support conversation started!"
            );
            if (ok) {
              setNewTicketSubject("");
              setNewTicketBody("");
            }
            return ok;
          }}
          onSendReply={async (threadId, attachment) => {
            const ok = await callPortalAction("reply", {
              action: "send_support_message",
              threadId,
              body: replyText,
              attachmentStorageKey: attachment?.storageKey ?? null,
              attachmentFileName: attachment?.fileName ?? null,
              attachmentMimeType: attachment?.mimeType ?? null,
              attachmentSizeBytes: attachment?.sizeBytes ?? null,
            });
            if (ok) setReplyText("");
            return ok;
          }}
        />
      )}

      {/* Pause Reason Modal */}
      {pauseModalSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">
                Pause Subscription: {pauseModalSub.packageName}
              </h3>
              <button
                type="button"
                onClick={() => setPauseModalSub(null)}
                className="text-[#64748B] hover:text-[#475569]"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-[#475569]">
              Remaining validity (
              <strong>{Math.max(0, pauseModalSub.daysRemaining ?? 0)} days</strong>) will be frozen
              immediately and synced with Admin. Used pauses after this:{" "}
              <strong>
                {pauseModalSub.pausedCount + 1} / {pauseRules.maxPausesPerSubscription}
              </strong>
              .
            </p>
            <textarea
              rows={3}
              value={pauseReason}
              onChange={(e) => setPauseReason(e.target.value)}
              placeholder={
                pauseRules.requireReason
                  ? "Reason for pausing plan (required by Admin)..."
                  : "Reason for pausing plan (optional)..."
              }
              className="mt-3 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-xs"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPauseModalSub(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  busyAction === "modal-pause" ||
                  (pauseRules.requireReason && pauseReason.trim().length < 4)
                }
                onClick={async () => {
                  const ok = await callPortalAction(
                    "modal-pause",
                    {
                      action: "pause_plan",
                      subscriptionId: pauseModalSub.id,
                      reason: pauseReason,
                    },
                    "Plan paused and synced to Admin."
                  );
                  if (ok) setPauseModalSub(null);
                }}
                className="rounded-xl bg-[#E11D48] px-4 py-2 text-xs font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
              >
                Confirm Pause
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Trade Modal */}
      {closeTradeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#0F172A]">
              Close Trade: {closeTradeTarget.symbol}
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              Entry Price: ₹{closeTradeTarget.entryPrice} ({closeTradeTarget.side} ×{" "}
              {closeTradeTarget.quantity})
            </p>
            <input
              type="number"
              step="0.05"
              placeholder="Exit Price (₹)"
              value={closeExitPrice}
              onChange={(e) => setCloseExitPrice(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[#E2ECEF] px-3.5 py-2.5 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCloseTradeTarget(null)}
                className="rounded-xl border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!closeExitPrice || Number(closeExitPrice) <= 0}
                onClick={async () => {
                  const ok = await callPortalAction(
                    "close-trade",
                    {
                      action: "close_trade_journal",
                      id: closeTradeTarget.id,
                      exitPrice: Number(closeExitPrice),
                    },
                    "Trade closed and P&L updated!"
                  );
                  if (ok) setCloseTradeTarget(null);
                }}
                className="rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
              >
                Close &amp; Calculate P&amp;L
              </button>
            </div>
          </div>
        </div>
      )}
    </ClientShell>
  );
}
