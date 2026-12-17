"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  computeEndDateFromDuration,
  computeGstAndTotal,
  DEFAULT_DELIVERY_CHANNEL,
  DELIVERY_CHANNEL_OPTIONS,
  getTodayIsoDate,
  parsePauseHistory,
  PAYMENT_MODE_OPTIONS,
  withCustomOption,
} from "@/lib/subscription-utils";
import type { SerializedPackageView } from "@/lib/package-utils";
import { ServiceLogo } from "@/components/ServiceLogos";
import { LeadFollowUpHistoryDrawer } from "@/components/LeadFollowUpHistoryDrawer";
import {
  ArrowLeft,
  Link2,
  Copy,
  Check,
  FileText,
  Send,
  ShieldCheck,
  AlertCircle,
  Ban,
  Download,
  RefreshCw,
  ArrowRightLeft,
  Bell,
  Building2,
  PauseCircle,
  PlayCircle,
  Zap,
  History,
  FileSpreadsheet,
  Search,
  CalendarPlus,
  Camera,
  CreditCard,
  Receipt,
  CheckCircle2,
  ExternalLink,
  XCircle,
} from "lucide-react";

interface ClientDetail {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string | null;
  clientCategory: string;
  registrationSource: string;
  profileImageUrl?: string | null;
  activeOnboardingLink?: {
    path: string;
    url: string;
    expiresAt: string;
    createdAt: string | null;
    resendCount: number;
  } | null;
  status: string;
  blockedReason: string | null;
  rejectedReason: string | null;
  isDraft: boolean;
  panMasked: string | null;
  panVerified: boolean;
  kycCompleted: boolean;
  agreementSigned: boolean;
  activatedAt: string | null;
  createdAt: string;
  subscriptions: Array<{
    id: string;
    packageId: string | null;
    selectedPackageIdsJson?: string | null;
    packageName: string;
    segment: string;
    durationLabel: string;
    commencementDate: string | null;
    endDate: string | null;
    agreedFee: number;
    gstAmount: number;
    totalPayable: number;
    deliveryChannel: string;
    deliveryContact: string | null;
    expiryReminderSentAt?: string | null;
    expiryReminderCount?: number;
    isPaused?: boolean;
    pausedAt?: string | null;
    pausedRemainingDays?: number | null;
    pauseReason?: string | null;
    totalPausedDays?: number;
    pauseHistoryJson?: string | null;
    extendedCount?: number;
    lastExtendedAt?: string | null;
    isDraft: boolean;
  }>;
  payments: Array<{
    id: string;
    amountPaid: number;
    remainingAmount: number;
    paymentStatus: string;
    paymentDate: string | null;
    paymentMode: string | null;
    paymentSourceCategory?: string | null;
    paymentSourceName?: string | null;
    transactionReference: string | null;
    gatewayProvider?: string | null;
    gatewayOrderId?: string | null;
    paymentLinkUrl?: string | null;
    paymentLinkStatus?: string | null;
    wireUtrNumber?: string | null;
    wireDetailsJson?: string | null;
    failureCode?: string | null;
    failureReason?: string | null;
    postSuccessFailed?: boolean;
    notes: string | null;
  }>;
  paymentTxLogs?: Array<{
    id: string;
    paymentId: string | null;
    eventType: string;
    gateway: string;
    status: string;
    amount: number;
    orderId: string | null;
    gatewayRef: string | null;
    paymentUrl: string | null;
    failureCode: string | null;
    failureReason: string | null;
    wasPreviouslyPaid: boolean;
    actorType: string;
    actorLabel: string | null;
    createdAt: string;
  }>;
  onboardingTokens: Array<{
    id: string;
    expiresAt: string;
    revokedAt: string | null;
    revokeReason: string | null;
    usedCount: number;
    resendCount: number;
    createdAt: string;
  }>;
  panDocuments: Array<{
    id: string;
    storageKey: string;
    originalFileName: string;
    mimeType: string;
    ocrStatus: string;
    extractedPanMasked: string | null;
    confirmedPanMasked: string | null;
    flaggedForReview: boolean;
  }>;
  panVerificationLogs: Array<{
    id: string;
    provider: string;
    mode: string;
    status: string;
    providerRef: string | null;
    failureReason: string | null;
    createdAt: string;
  }>;
  kycRecords: Array<{
    id: string;
    kraProvider: string | null;
    kraStatus: string | null;
    kraReference: string | null;
    isExistingKycAcceptable: boolean;
    newKycMethod: string | null;
    newKycStatus: string;
    newKycReference: string | null;
    failureReason: string | null;
    providerLogs?: Array<{
      id: string;
      action: string;
      status: string;
      rawStatusCode: string | null;
      payloadMetaJson: string | null;
      createdAt: string;
    }>;
  }>;
  agreements: Array<{
    id: string;
    agreementCode: string;
    status: string;
    currentVersion: number;
    agreementDate: string;
    raSignatureAuthorized: boolean;
    needsAdminReview: boolean;
    failureReason: string | null;
    versions: Array<{
      id: string;
      versionNumber: number;
      unsignedStorageKey: string;
      signedStorageKey: string | null;
      acceptancePassed: boolean;
      acceptanceReportJson: string;
    }>;
    signingRequests: Array<{
      id: string;
      mode: string;
      status: string;
      digioDocumentId: string | null;
      signingUrl: string | null;
      failureReason: string | null;
    }>;
    signingEvents: Array<{
      id: string;
      eventType: string;
      source: string;
      status: string;
      createdAt: string;
    }>;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    templateKey: string;
    recipient: string;
    status: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorType: string;
    actorEmail: string | null;
    action: string;
    createdAt: string;
  }>;
}

interface TipDeliveryItem {
  id: string;
  channel: string;
  recipientTarget: string;
  status: string;
  provider: string;
  providerRef: string | null;
  latencyMs: number;
  errorMessage: string | null;
  createdAt: string;
  tip: {
    id: string;
    tipCode: string;
    symbol: string;
    action: string;
    exchange: string;
    marketCategory: string;
    tradeType: string;
    packageName: string;
    entryPrice: number;
    stopLoss: number;
    target1: number;
    outcomeStatus: string;
    profitLossAmount: number;
    dispatchedAt: string;
  };
}

interface TipDeliverySummary {
  totalDispatches: number;
  receivedCount: number;
  failedCount: number;
  notConfiguredCount: number;
  byChannel: Array<{
    channel: string;
    total: number;
    received: number;
    failed: number;
  }>;
}

interface LifecycleItem {
  id: string;
  timestamp: string;
  category: string;
  title: string;
  subtitle: string;
  status: string;
  actor: string;
  channelOrTarget?: string;
}

interface Readiness {
  ready: boolean;
  reasons: string[];
  checks: Record<string, boolean>;
}

export default function AdminClientDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";

  const [client, setClient] = useState<ClientDetail | null>(null);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [tipDeliveryLogs, setTipDeliveryLogs] = useState<TipDeliveryItem[]>([]);
  const [tipDeliverySummary, setTipDeliverySummary] = useState<TipDeliverySummary | null>(null);
  const [lifecycleTimeline, setLifecycleTimeline] = useState<LifecycleItem[]>([]);
  const [linkedLeadId, setLinkedLeadId] = useState<string | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

  // Filters for Tip Logs & Complete Report
  const [tipStatusFilter, setTipStatusFilter] = useState<"ALL" | "RECEIVED" | "FAILED">("ALL");
  const [tipSearch, setTipSearch] = useState("");
  const [timelineCategory, setTimelineCategory] = useState("ALL");
  const [timelineSearch, setTimelineSearch] = useState("");

  // Pause / Resume Modal
  const [pauseModal, setPauseModal] = useState<"PAUSE_PLAN" | "RESUME_PLAN" | null>(null);
  const [pauseReasonInput, setPauseReasonInput] = useState("");
  const [pauseNotifyClient, setPauseNotifyClient] = useState(true);

  // Extend Plan & Serial GST Invoices
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [extendDays, setExtendDays] = useState("15");
  const [extendReason, setExtendReason] = useState("Extended service validity per approval");
  const [clientInvoices, setClientInvoices] = useState<
    Array<{
      id: string;
      invoiceNumber: string;
      paymentDate: string;
      totalAmount: number;
      status: string;
      downloadUrl: string | null;
    }>
  >([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Onboarding Link State
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [deliveryInfo, setDeliveryInfo] = useState<Record<string, string> | null>(null);
  const [copied, setCopied] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Reject / Suspend Modal
  const [rejectModal, setRejectModal] = useState<"REJECT" | "SUSPEND" | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Mutual Plan Switcher & Reminder State
  const [availablePackages, setAvailablePackages] = useState<SerializedPackageView[]>([]);
  const [planSwitchOpen, setPlanSwitchOpen] = useState(false);
  const [planSelections, setPlanSelections] = useState<
    Array<{ packageId: string; durationLabel: string }>
  >([]);
  const [switchStartDate, setSwitchStartDate] = useState("");
  const [switchReason, setSwitchReason] = useState("Mutual agreement with client");
  const [switchNotifyClient, setSwitchNotifyClient] = useState(true);
  const [reminderSending, setReminderSending] = useState(false);

  // Editable Fields
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [clientCategory, setClientCategory] = useState("Individual");
  const [packageName, setPackageName] = useState("");
  const [segment, setSegment] = useState("");
  const [durationLabel, setDurationLabel] = useState("");
  const [commencementDate, setCommencementDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [agreedFee, setAgreedFee] = useState("0");
  const [gstAmount, setGstAmount] = useState("0");
  const [totalPayable, setTotalPayable] = useState("0");
  const [deliveryChannel, setDeliveryChannel] = useState<string>(DEFAULT_DELIVERY_CHANNEL);
  const [deliveryContact, setDeliveryContact] = useState("");
  const [amountPaid, setAmountPaid] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState("PENDING");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [transactionReference, setTransactionReference] = useState("");

  // Payment Link, Gateway, Auto-Send, Wire & Post-Success Failure Controls
  const [autoSendOnSave, setAutoSendOnSave] = useState(true);
  const [payLinkGateway, setPayLinkGateway] = useState<"CASHFREE" | "PINELABS" | "BANK_WIRE">("CASHFREE");
  const [payLinkAmount, setPayLinkAmount] = useState("0");
  const [payLinkWithKyc, setPayLinkWithKyc] = useState(true);
  const [wireBankName, setWireBankName] = useState("");
  const [wireAccountName, setWireAccountName] = useState("S N SHARMA RESEARCH DESK");
  const [wireAccountNo, setWireAccountNo] = useState("");
  const [wireIfsc, setWireIfsc] = useState("");
  const [wireUpiId, setWireUpiId] = useState("");
  const [wireNotes, setWireNotes] = useState("");
  const [saveAsDefaultBank, setSaveAsDefaultBank] = useState(false);
  const [showFailureBox, setShowFailureBox] = useState(false);
  const [failureCodeInput, setFailureCodeInput] = useState("BANK_SETTLEMENT_REVERSED");
  const [failureReasonInput, setFailureReasonInput] = useState("");
  const [forcePostSuccessFail, setForcePostSuccessFail] = useState(true);
  const [copiedPayLink, setCopiedPayLink] = useState(false);

  const loadClient = useCallback(async () => {
    if (!id) return;
    try {
      const [res, pkgRes, invRes] = await Promise.all([
        fetch(`/api/admin/clients/${id}`, { cache: "no-store" }),
        fetch("/api/packages", { cache: "no-store" }),
        fetch("/api/admin/invoices", { cache: "no-store" }),
      ]);
      const json = await res.json();
      const pkgJson = await pkgRes.json();
      if (invRes.ok) {
        const invJson = await invRes.json();
        const mine = Array.isArray(invJson.invoices)
          ? invJson.invoices.filter((x: { client?: { id?: string } }) => x.client?.id === id)
          : [];
        setClientInvoices(mine);
      }
      if (Array.isArray(pkgJson.packages)) {
        setAvailablePackages(pkgJson.packages);
      }
      if (json.companyPaymentPolicy) {
        const pol = json.companyPaymentPolicy;
        setAutoSendOnSave(Boolean(pol.autoSendPaymentLinkOnSave));
        if (pol.defaultGateway) setPayLinkGateway(pol.defaultGateway);
        if (pol.bankWire) {
          setWireBankName(pol.bankWire.bankName || "");
          setWireAccountName(pol.bankWire.accountName || "");
          setWireAccountNo(pol.bankWire.accountNumber || "");
          setWireIfsc(pol.bankWire.ifscCode || "");
          setWireUpiId(pol.bankWire.upiId || "");
          setWireNotes(pol.bankWire.instructions || "");
        }
      }
      if (json.client) {
        const c: ClientDetail = json.client;
        setClient(c);
        setReadiness(json.activationReadiness);
        setTipDeliveryLogs(json.tipDeliveryLogs || []);
        setTipDeliverySummary(json.tipDeliverySummary || null);
        setLifecycleTimeline(json.lifecycleTimeline || []);
        setLinkedLeadId(Array.isArray(json.crmLeads) && json.crmLeads[0]?.id ? json.crmLeads[0].id : null);
        setFullName(c.fullName);
        setMobile(c.mobile);
        setEmail(c.email);
        setAddress(c.address || "");
        setClientCategory(c.clientCategory || "Individual");

        const todayIso = getTodayIsoDate();
        const s = c.subscriptions[0];
        if (s) {
          const resolvedStart = s.commencementDate ? s.commencementDate.slice(0, 10) : todayIso;
          const resolvedEnd = s.endDate
            ? s.endDate.slice(0, 10)
            : computeEndDateFromDuration(resolvedStart, s.durationLabel || "");
          setPackageName(s.packageName);
          setSegment(s.segment);
          setDurationLabel(s.durationLabel);
          setCommencementDate(resolvedStart);
          setEndDate(resolvedEnd);
          setAgreedFee(String(s.agreedFee));
          setGstAmount(String(s.gstAmount));
          setTotalPayable(String(s.totalPayable));
          setDeliveryChannel(s.deliveryChannel || DEFAULT_DELIVERY_CHANNEL);
          setDeliveryContact(s.deliveryContact || "");
        }

        const p = c.payments[0];
        if (p) {
          setAmountPaid(String(p.amountPaid));
          setPaymentStatus(p.paymentStatus);
          setPaymentDate(p.paymentDate ? p.paymentDate.slice(0, 10) : todayIso);
          setPaymentMode(p.paymentMode || "UPI");
          setTransactionReference(p.transactionReference || "");
          const rem =
            p.remainingAmount > 0
              ? p.remainingAmount
              : Math.max(0, (s?.totalPayable || 0) - p.amountPaid);
          setPayLinkAmount(String(rem || s?.totalPayable || 0));
          if (
            p.gatewayProvider === "PINELABS" ||
            p.gatewayProvider === "BANK_WIRE" ||
            p.gatewayProvider === "CASHFREE"
          ) {
            setPayLinkGateway(p.gatewayProvider);
          }
        } else {
          setPaymentDate(todayIso);
          setPayLinkAmount(String(s?.totalPayable || 0));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  const handleSaveDetails = async (isDraft: boolean) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobile,
          email,
          address,
          clientCategory,
          isDraft,
          subscription: {
            packageName,
            segment,
            durationLabel,
            commencementDate: commencementDate || null,
            endDate: endDate || null,
            agreedFee: Number(agreedFee),
            gstAmount: Number(gstAmount),
            totalPayable: Number(totalPayable),
            deliveryChannel,
            deliveryContact: deliveryContact || null,
          },
          payment: {
            amountPaid: Number(amountPaid),
            paymentStatus,
            paymentDate: paymentDate || null,
            paymentMode,
            transactionReference,
          },
          autoSendPaymentLink: autoSendOnSave,
          paymentGateway: payLinkGateway,
          includeKycLink: payLinkWithKyc,
        }),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Update failed.");
      else {
        setMsg(
          isDraft
            ? "Saved as Draft."
            : autoSendOnSave && paymentStatus !== "PAID"
              ? `Client saved & ${payLinkGateway} payment link synced to Client Panel!`
              : "Client, package & payment details updated."
        );
        await loadClient();
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePaymentLinkAction = async (
    action: "generate_or_update" | "approve_wire" | "report_failure",
    extra?: Record<string, unknown>
  ) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/clients/${id}/payment-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          gateway: payLinkGateway,
          amount: Number(payLinkAmount) > 0 ? Number(payLinkAmount) : undefined,
          includeKycLink: payLinkWithKyc,
          isUpdate: Boolean(client?.payments[0]?.paymentLinkUrl),
          saveAsDefaultBank,
          ...(payLinkGateway === "BANK_WIRE"
            ? {
                wireDetails: {
                  accountName: wireAccountName,
                  bankName: wireBankName,
                  accountNumber: wireAccountNo,
                  ifscCode: wireIfsc,
                  upiId: wireUpiId,
                  instructions: wireNotes,
                },
              }
            : {}),
          ...extra,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Payment action failed.");
      } else {
        setMsg(
          action === "approve_wire"
            ? "Bank Wire payment verified, marked PAID, and GST invoice scheduled!"
            : action === "report_failure"
              ? "Failure / reversal log saved across both Admin & Client Panels."
              : `${json.gateway} payment link (${json.orderId}) synced to Client Panel${json.kycOnboardingUrl ? " alongside KYC link" : ""}!`
        );
        setShowFailureBox(false);
        setFailureReasonInput("");
        await loadClient();
      }
    } catch {
      setErr("Network error performing payment link action.");
    } finally {
      setBusy(false);
    }
  };

  const runClientAction = async (action: string, extra?: Record<string, unknown>) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(
          json.reasons ? `${json.error} (${json.reasons.join("; ")})` : json.error || "Action failed"
        );
      } else {
        setMsg(
          action === "PAUSE_PLAN"
            ? `Plan PAUSED cleanly — ${json.remainingDays ?? 0} remaining days preserved.`
            : action === "RESUME_PLAN"
              ? `Plan RESUMED — ${json.remainingDays ?? 0} remaining days active through ${json.newEndDate}.`
              : action === "EXTEND_PLAN"
                ? `Plan extended cleanly through ${json.newEndDate || "updated date"} & client notified via email.`
                : `Action '${action}' completed.`
        );
        setRejectModal(null);
        setRejectReason("");
        setPauseModal(null);
        setPauseReasonInput("");
        setExtendModalOpen(false);
        setPlanSwitchOpen(false);
        await loadClient();
      }
    } finally {
      setBusy(false);
    }
  };

  const latestSubscription = client?.subscriptions?.[0] || null;

  const expiryStats = useMemo(() => {
    if (!latestSubscription?.endDate) return null;
    const end = new Date(latestSubscription.endDate);
    if (Number.isNaN(end.getTime())) return null;
    const now = new Date();
    const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
    const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const daysRemaining = Math.ceil((endUtc - nowUtc) / (24 * 60 * 60 * 1000));
    return {
      daysRemaining,
      endDateFormatted: latestSubscription.endDate.slice(0, 10),
    };
  }, [latestSubscription]);

  const openPlanSwitchModal = () => {
    const existingIds: string[] = [];
    if (latestSubscription?.selectedPackageIdsJson) {
      try {
        const parsed = JSON.parse(latestSubscription.selectedPackageIdsJson);
        if (Array.isArray(parsed)) {
          for (const x of parsed) {
            if (typeof x === "string" && x.trim()) existingIds.push(x.trim());
          }
        }
      } catch {
        // ignore invalid json
      }
    }
    if (existingIds.length === 0 && latestSubscription?.packageId) {
      existingIds.push(latestSubscription.packageId);
    }

    const initialSelections = availablePackages
      .filter((p) => existingIds.includes(p.id))
      .map((p) => {
        const enabledTiers = p.tiers.filter((t) => t.enabled);
        const matchTier = enabledTiers.find(
          (t) => t.label.toLowerCase() === (durationLabel || "").trim().toLowerCase()
        );
        return {
          packageId: p.id,
          durationLabel: matchTier?.label || enabledTiers[0]?.label || p.durationLabel,
        };
      });

    setPlanSelections(initialSelections);
    setSwitchStartDate(commencementDate || getTodayIsoDate());
    setSwitchReason("Mutual agreement with client");
    setPlanSwitchOpen(true);
  };

  const toggleSwitchPlan = (pkg: SerializedPackageView) => {
    setPlanSelections((prev) => {
      const exists = prev.some((x) => x.packageId === pkg.id);
      if (exists) {
        return prev.filter((x) => x.packageId !== pkg.id);
      }
      const firstTier = pkg.tiers.find((t) => t.enabled);
      return [
        ...prev,
        {
          packageId: pkg.id,
          durationLabel: firstTier?.label || pkg.durationLabel,
        },
      ];
    });
  };

  const updateSwitchPlanDuration = (packageId: string, nextDuration: string) => {
    setPlanSelections((prev) =>
      prev.map((item) =>
        item.packageId === packageId ? { ...item, durationLabel: nextDuration } : item
      )
    );
  };

  const switchSummary = useMemo(() => {
    let baseFee = 0;
    let longestEnd = "";
    const start = switchStartDate || getTodayIsoDate();

    for (const sel of planSelections) {
      const pkg = availablePackages.find((p) => p.id === sel.packageId);
      if (!pkg) continue;
      const tier = pkg.tiers.find((t) => t.enabled && t.label === sel.durationLabel);
      baseFee += tier ? tier.price : pkg.baseFee;
      const computedEnd = computeEndDateFromDuration(start, sel.durationLabel);
      if (computedEnd && (!longestEnd || computedEnd > longestEnd)) {
        longestEnd = computedEnd;
      }
    }

    const { gstAmount: computedGst, totalPayable: computedTotal } = computeGstAndTotal(baseFee);
    return {
      baseFee,
      gstAmount: computedGst,
      totalPayable: computedTotal,
      longestEnd,
    };
  }, [availablePackages, planSelections, switchStartDate]);

  const handleSendExpiryReminder = async () => {
    if (!latestSubscription?.id) return;
    setReminderSending(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId: latestSubscription.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to dispatch renewal reminder.");
      } else {
        setMsg(
          `Renewal reminder sent to ${client?.fullName || "client"} via Email, WhatsApp & SMS.`
        );
        await loadClient();
      }
    } finally {
      setReminderSending(false);
    }
  };

  const handleLinkAction = async (action: "generate" | "resend" | "revoke") => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/clients/${id}/onboarding-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to manage onboarding link.");
      } else {
        if (json.onboardingUrl) {
          let link = String(json.onboardingUrl);
          if (
            typeof window !== "undefined" &&
            window.location.hostname !== "localhost" &&
            window.location.hostname !== "127.0.0.1" &&
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(link)
          ) {
            link = link.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, window.location.origin);
          }
          setGeneratedLink(link);
          setDeliveryInfo(json.delivery);
        } else {
          setGeneratedLink(null);
          setMsg("Active onboarding links revoked.");
        }
        await loadClient();
      }
    } catch (err) {
      setErr(err instanceof Error ? err.message : "Network error while generating onboarding link.");
    } finally {
      setBusy(false);
    }
  };

  const handleAgreementAction = async (
    action:
      | "generate"
      | "regenerate"
      | "send_signing"
      | "resend_signing"
      | "authorize_ra_signature"
      | "sync_signing_status"
      | "cancel_signing"
  ) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/agreements/${id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) setErr(json.error || "Agreement action failed.");
      else {
        const extra =
          action === "sync_signing_status"
            ? ` (Digio status: ${json.digioStatus || json.status || "checked"})`
            : "";
        setMsg(`Agreement action '${action}' completed.${extra}`);
        await loadClient();
      }
    } finally {
      setBusy(false);
    }
  };

  const openPrivateFile = async (
    storageKey: string,
    fileName: string,
    mimeType = "application/pdf",
    inline = true
  ) => {
    const res = await fetch("/api/admin/files/sign-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storageKey, fileName, mimeType, clientId: id, inline }),
    });
    const json = await res.json();
    if (json.url) {
      window.open(json.url, "_blank", "noopener,noreferrer");
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !id) return;
    setUploadingAvatar(true);
    setErr(null);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/admin/clients/${id}/profile-image`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Failed to upload client photo.");
      } else {
        setMsg("Client profile photograph updated across Admin, Staff & Client Portal.");
        await loadClient();
      }
    } catch {
      setErr("Network error uploading client photograph.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <AdminShell>
        <div className="text-sm text-[#64748B]">Loading client record...</div>
      </AdminShell>
    );
  }

  if (!client) {
    return (
      <AdminShell>
        <div className="text-sm text-[#0B5D6B]">Client record not found.</div>
      </AdminShell>
    );
  }

  const latestAgreement = client.agreements[0];
  const latestVersion = latestAgreement?.versions[0];
  const latestKyc = client.kycRecords[0];
  const pauseHistoryEntries = parsePauseHistory(latestSubscription?.pauseHistoryJson);

  return (
    <AdminShell>
      {/* Light Dossier Header + 6-Stage Compliance Progress Strip */}
      <div className="rounded-2xl border border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-white p-5 text-[#0F172A] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link
              href="/admin/clients"
              className="rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-2 text-[#0B5D6B] transition hover:bg-[#E6F7FA]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="relative group shrink-0">
              <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#E2ECEF] bg-[#E6F7FA] text-base font-black text-[#0B5D6B]">
                {client.profileImageUrl ? (
                  <Image
                    src={client.profileImageUrl}
                    alt={client.fullName}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  client.fullName.slice(0, 2).toUpperCase()
                )}
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                title="Upload / Update Client Profile Photo"
                className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA] disabled:opacity-50"
              >
                <Camera className="h-2.5 w-2.5" />
                {uploadingAvatar ? "..." : "Photo"}
              </button>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">{client.fullName}</h1>
                <span className="rounded-md border border-[#E2ECEF] bg-[#E6F7FA] px-2 py-0.5 font-mono text-xs font-semibold text-[#0B5D6B]">
                  {client.registrationId}
                </span>
                <StatusBadge status={client.status} />
                {latestSubscription?.isPaused && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E11D48]/30 bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#E11D48]">
                    <PauseCircle className="h-3 w-3" />
                    PLAN PAUSED ({latestSubscription.pausedRemainingDays ?? 0}d left saved)
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#475569]">
                Source: {client.registrationSource} · Masked PAN:{" "}
                <span className="font-mono font-semibold text-[#0F172A]">
                  {client.panMasked || "Pending"}
                </span>{" "}
                · {client.mobile} · {client.email}
              </p>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            {(client.status === "NEW_REGISTRATION" ||
              client.status === "PENDING_ADMIN_REVIEW" ||
              client.isDraft) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runClientAction("APPROVE_REVIEW")}
                className="rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#084853] sm:px-3.5"
              >
                Approve Review
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => handleLinkAction(client.onboardingTokens.length ? "resend" : "generate")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B] shadow-xs transition hover:bg-[#E6F7FA] sm:px-3.5"
            >
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {client.onboardingTokens.length ? "Resend KYC Link" : "Send KYC Link"}
              </span>
            </button>
            {client.status !== "ACTIVE" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runClientAction("ACTIVATE_CLIENT")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#084853] sm:px-3.5"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> Activate Client
              </button>
            )}
            <button
              type="button"
              onClick={() => setRejectModal("SUSPEND")}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3 py-2 text-xs font-semibold text-[#E11D48] transition hover:bg-[#FFF1F2]"
            >
              <Ban className="h-3.5 w-3.5 shrink-0" /> Suspend / Reject
            </button>
          </div>
        </div>

        {/* 6-Stage Compliance Progress Bar */}
        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#E2ECEF] pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "1. Admin Approved", done: Boolean(readiness?.checks?.adminApproved) },
            { label: "2. Fee Settled", done: Boolean(readiness?.checks?.paymentSatisfied) },
            { label: "3. PAN Verified", done: Boolean(client.panVerified) },
            { label: "4. KYC Clear", done: Boolean(client.kycCompleted) },
            { label: "5. eSign Done", done: Boolean(client.agreementSigned) },
            { label: "6. Active Advisory", done: client.status === "ACTIVE" },
          ].map((step) => (
            <div
              key={step.label}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                step.done
                  ? "border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
                  : "border-[#E2ECEF] bg-[#F4FAFB] text-[#475569]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  step.done ? "bg-[#0B5D6B]" : "bg-[#45C4D6]"
                }`}
              />
              <span className="truncate">{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      {err && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] p-3.5 text-sm text-[#E11D48]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}
      {msg && (
        <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-3.5 text-sm text-[#084853]">
          {msg}
        </div>
      )}

      {/* Admin Final Approval Check Banner before Service Activation */}
      {client.status !== "ACTIVE" && client.kycCompleted && client.agreementSigned && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#45C4D6] bg-[#E6F7FA] px-4 py-3 text-xs text-[#084853] shadow-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D6B]" />
            <div>
              <p className="font-extrabold">
                Ready for Admin Final Approval — KYC &amp; Agreement Signed
              </p>
              <p className="text-[11px] text-[#084853]">
                Confirm all onboarding details &amp; payment are verified to send Service Activation email &amp; unlock tips.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => runClientAction("ACTIVATE_CLIENT")}
            className="rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
          >
            All Details Correct → Approve &amp; Activate
          </button>
        </div>
      )}

      {/* Active / Generated Onboarding & KYC Link (Synced to Client Portal) */}
      {(generatedLink || client.activeOnboardingLink?.url) && (() => {
        const displayLink = generatedLink || client.activeOnboardingLink!.url;
        return (
          <div className="mt-4 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#084853]">
                Active Client KYC &amp; Onboarding Link (Shown Directly in Client Panel):
              </p>
              {client.activeOnboardingLink?.expiresAt && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
                  Expires {new Date(client.activeOnboardingLink.expiresAt).toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                readOnly
                value={displayLink}
                className="flex-1 rounded-lg border border-[#45C4D6] bg-white px-3 py-1.5 font-mono text-xs text-[#0F172A]"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(displayLink);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 text-xs font-semibold text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Link"}
              </button>
              <a
                href={displayLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-white px-3 py-1.5 text-xs font-semibold text-[#084853] hover:bg-[#E6F7FA]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open
              </a>
            </div>
            {deliveryInfo && (
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#084853]">
                <span>
                  Email: <StatusBadge status={deliveryInfo.email} />
                </span>
                <span>
                  SMS: <StatusBadge status={deliveryInfo.sms} />
                </span>
                <span>
                  WhatsApp: <StatusBadge status={deliveryInfo.whatsapp} />
                </span>
              </div>
            )}
          </div>
        );
      })()}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Editable Client, Package & Payment Form */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F172A]">
                Client, Package &amp; Payment Schedule
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {latestSubscription?.isPaused ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#E11D48] ring-1 ring-[#E11D48]/30">
                    <PauseCircle className="h-3 w-3" />
                    PAUSED · {latestSubscription.pausedRemainingDays ?? 0}d Balance Locked
                  </span>
                ) : (
                  expiryStats && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        expiryStats.daysRemaining <= 5
                          ? "bg-[#E6F7FA] text-[#084853] ring-1 ring-[#0B5D6B]/20"
                          : "bg-[#F4FAFB] text-[#475569]"
                      }`}
                    >
                      {expiryStats.daysRemaining === 0
                        ? "Expires Today"
                        : expiryStats.daysRemaining < 0
                          ? `Expired ${Math.abs(expiryStats.daysRemaining)}d ago`
                          : `${expiryStats.daysRemaining}d left`}
                      {latestSubscription?.expiryReminderCount
                        ? ` · Reminded ${latestSubscription.expiryReminderCount}×`
                        : ""}
                    </span>
                  )
                )}

                {latestSubscription && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setPauseReasonInput(
                          latestSubscription.isPaused
                            ? "Client returned and requested to resume advisory tips"
                            : "Client temporarily unable to trade — hold remaining validity"
                        );
                        setPauseModal(latestSubscription.isPaused ? "RESUME_PLAN" : "PAUSE_PLAN");
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        latestSubscription.isPaused
                          ? "bg-[#0B5D6B] text-white hover:bg-[#084853]"
                          : "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48] hover:bg-[#FFF1F2]"
                      }`}
                    >
                      {latestSubscription.isPaused ? (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" /> Resume Plan
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" /> Pause Plan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setExtendModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1 text-xs font-bold text-[#084853] hover:bg-[#E6F7FA]"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" /> Extend Plan
                    </button>
                  </>
                )}

                {latestSubscription && !latestSubscription.isPaused && (
                  <button
                    type="button"
                    disabled={reminderSending}
                    onClick={handleSendExpiryReminder}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-2.5 py-1 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB] disabled:opacity-50"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    {reminderSending ? "Sending..." : "Remind"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={openPlanSwitchModal}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-95"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  Change Plan (Mutual)
                </button>
              </div>
            </div>

            {latestSubscription?.isPaused && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-3 text-xs text-[#E11D48]">
                <div>
                  <p className="font-extrabold">
                    Advisory Plan Currently PAUSED — {latestSubscription.pausedRemainingDays ?? 0} Remaining Days Preserved
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#E11D48]">
                    Tips delivery &amp; expiry reminders are automatically paused since{" "}
                    {latestSubscription.pausedAt
                      ? new Date(latestSubscription.pausedAt).toLocaleDateString("en-IN")
                      : "today"}
                    . Reason: {latestSubscription.pauseReason || "On hold"}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPauseReasonInput("Client requested resuming advisory plan");
                    setPauseModal("RESUME_PLAN");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
                >
                  <PlayCircle className="h-3.5 w-3.5" /> Resume Now ({latestSubscription.pausedRemainingDays ?? 0}d)
                </button>
              </div>
            )}

            {pauseHistoryEntries.length > 0 && (
              <div className="mt-3 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3 text-xs">
                <p className="font-bold text-[#0F172A]">
                  Plan Pause / Resume History (Total Paused: {latestSubscription?.totalPausedDays ?? 0}d)
                </p>
                <div className="mt-2 space-y-1.5">
                  {pauseHistoryEntries.map((ph, idx) => (
                    <div
                      key={`${ph.at}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 ring-1 ring-[#E2ECEF]/70"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            ph.action === "PAUSED"
                              ? "bg-[#FFF1F2] text-[#E11D48]"
                              : "bg-[#E6F7FA] text-[#0B5D6B]"
                          }`}
                        >
                          {ph.action}
                        </span>
                        <span className="font-semibold text-[#0F172A]">
                          {ph.remainingDays}d remaining
                          {ph.newEndDate ? ` → Valid till ${ph.newEndDate}` : ""}
                        </span>
                        <span className="text-[#64748B]">· {ph.reason}</span>
                      </div>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(ph.at).toLocaleString("en-IN")} ({ph.adminEmail})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <label className="text-xs text-[#64748B]">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Mobile</label>
                <input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Client Category</label>
                <select
                  value={clientCategory}
                  onChange={(e) => setClientCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2"
                >
                  <option value="Individual">Individual</option>
                  <option value="HUF">HUF</option>
                  <option value="Non-individual">Non-individual</option>
                  <option value="Accredited Investor">Accredited Investor</option>
                  <option value="Institutional">Institutional</option>
                  <option value="QIB">QIB</option>
                  {!["Individual", "HUF", "Non-individual", "Accredited Investor", "Institutional", "QIB"].includes(clientCategory) && clientCategory && (
                    <option value={clientCategory}>{clientCategory}</option>
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-[#64748B]">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>

              <div>
                <label className="text-xs text-[#64748B]">Package Name</label>
                <input
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Segment</label>
                <input
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Duration</label>
                <input
                  value={durationLabel}
                  onChange={(e) => {
                    const nextDuration = e.target.value;
                    setDurationLabel(nextDuration);
                    const computedEnd = computeEndDateFromDuration(commencementDate, nextDuration);
                    if (computedEnd) setEndDate(computedEnd);
                  }}
                  placeholder="e.g. 2 Months, 30 Days, 1 Year"
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Delivery Channel</label>
                <select
                  value={deliveryChannel}
                  onChange={(e) => setDeliveryChannel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2"
                >
                  {withCustomOption(DELIVERY_CHANNEL_OPTIONS, deliveryChannel).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Commencement Date</label>
                <input
                  type="date"
                  value={commencementDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setCommencementDate(nextStart);
                    const computedEnd = computeEndDateFromDuration(nextStart, durationLabel);
                    if (computedEnd) setEndDate(computedEnd);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Agreed Fee (₹)</label>
                <input
                  type="number"
                  value={agreedFee}
                  onChange={(e) => {
                    const nextFee = e.target.value;
                    setAgreedFee(nextFee);
                    const { gstAmount: calcGst, totalPayable: calcTotal } = computeGstAndTotal(nextFee);
                    setGstAmount(String(calcGst));
                    setTotalPayable(String(calcTotal));
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">GST (₹) — 18% Auto</label>
                <input
                  type="number"
                  value={gstAmount}
                  onChange={(e) => {
                    setGstAmount(e.target.value);
                    const total =
                      Math.round((Number(agreedFee || 0) + Number(e.target.value || 0)) * 100) / 100;
                    setTotalPayable(String(total));
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Total Payable (₹)</label>
                <input
                  type="number"
                  value={totalPayable}
                  onChange={(e) => setTotalPayable(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 font-semibold"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Amount Paid (₹)</label>
                <input
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PAID">PAID</option>
                  <option value="FAILED">FAILED</option>
                  <option value="REFUNDED">REFUNDED</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Payment Date</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2"
                >
                  {withCustomOption(PAYMENT_MODE_OPTIONS, paymentMode).map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-[#64748B]">Transaction Reference</label>
                <input
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              {client.payments[0]?.paymentSourceName && (
                <div>
                  <label className="text-xs text-[#64748B]">Payment Source Ledger</label>
                  <div className="mt-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-3 py-2 text-xs font-bold text-[#0B5D6B]">
                    {client.payments[0].paymentSourceCategory || "COMPANY"} ·{" "}
                    {client.payments[0].paymentSourceName}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECEF] pt-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#475569]">
                  <input
                    type="checkbox"
                    checked={autoSendOnSave}
                    onChange={(e) => setAutoSendOnSave(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B]"
                  />
                  Auto-send/update {payLinkGateway} Payment Link (+ KYC) if unpaid
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveDetails(true)}
                  className="rounded-lg border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveDetails(false)}
                  className="rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>

          {/* Payment Gateway Links (Cashfree / PineLabs / Bank Wire) & Failure Logs */}
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                  <CreditCard className="h-4 w-4 text-[#0B5D6B]" />
                  Payment Link Dispatch &amp; Complete Failure Logs
                </h2>
                <p className="text-xs text-[#64748B]">
                  Send or update Cashfree, PineLabs, or Bank Wire links alongside KYC — synced in real
                  time to Client Panel Billing.
                </p>
              </div>
              {client.payments[0] && (
                <button
                  type="button"
                  onClick={() => {
                    setForcePostSuccessFail(client.payments[0].paymentStatus === "PAID");
                    setShowFailureBox((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] px-3 py-1.5 text-xs font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Log Failure / Post-Success Reversal
                </button>
              )}
            </div>

            {client.payments[0]?.paymentLinkUrl && (
              <div className="mt-3 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA]/70 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#084853]">
                    Active Link ({client.payments[0].gatewayProvider || "Gateway"} ·{" "}
                    {client.payments[0].paymentLinkStatus || client.payments[0].paymentStatus})
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                    Due: ₹{(client.payments[0].remainingAmount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    readOnly
                    value={client.payments[0].paymentLinkUrl}
                    className="flex-1 rounded-lg border border-[#45C4D6] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(client.payments[0].paymentLinkUrl!);
                      setCopiedPayLink(true);
                      setTimeout(() => setCopiedPayLink(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 font-bold text-white"
                  >
                    {copiedPayLink ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedPayLink ? "Copied" : "Copy"}
                  </button>
                  <a
                    href={client.payments[0].paymentLinkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-white px-2.5 py-1.5 font-bold text-[#0B5D6B]"
                  >
                    <ExternalLink className="h-3 w-3" /> Open
                  </a>
                </div>
              </div>
            )}

            {client.payments[0]?.wireUtrNumber &&
              client.payments[0].paymentStatus !== "PAID" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] p-3.5 text-xs text-[#084853]">
                  <div>
                    <p className="font-extrabold">
                      Client Submitted Bank Wire UTR:{" "}
                      <span className="font-mono">{client.payments[0].wireUtrNumber}</span>
                    </p>
                    <p className="mt-0.5 text-[11px]">{client.payments[0].notes}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePaymentLinkAction("approve_wire")}
                      className="rounded-lg bg-[#0B5D6B] px-3 py-1.5 font-bold text-white hover:opacity-95"
                    >
                      Verify &amp; Mark PAID
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handlePaymentLinkAction("report_failure", {
                          failureCode: "WIRE_UTR_REJECTED",
                          failureReason: "Submitted Bank Wire UTR could not be matched in bank statement.",
                          forcePostSuccess: false,
                        })
                      }
                      className="rounded-lg border border-[#E11D48]/30 bg-white px-3 py-1.5 font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
                    >
                      Reject UTR
                    </button>
                  </div>
                </div>
              )}

            {showFailureBox && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2]/70 p-4 text-xs">
                <p className="font-extrabold text-[#E11D48]">
                  Record Gateway Failure or Post-Success Settlement Reversal
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    value={failureCodeInput}
                    onChange={(e) => setFailureCodeInput(e.target.value)}
                    placeholder="Error Code (e.g. BANK_REVERSAL / CHARGEBACK)"
                    className="rounded-lg border border-[#E11D48]/30 bg-white px-3 py-1.5 font-mono"
                  />
                  <label className="flex items-center gap-2 font-semibold text-[#E11D48]">
                    <input
                      type="checkbox"
                      checked={forcePostSuccessFail}
                      onChange={(e) => setForcePostSuccessFail(e.target.checked)}
                    />
                    Post-Success Failure (previously settled PAID)
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={failureReasonInput}
                  onChange={(e) => setFailureReasonInput(e.target.value)}
                  placeholder="Exact reason why payment failed or reversed after settlement..."
                  className="w-full rounded-lg border border-[#E11D48]/30 bg-white px-3 py-2"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFailureBox(false)}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy || !failureReasonInput.trim()}
                    onClick={() =>
                      void handlePaymentLinkAction("report_failure", {
                        failureCode: failureCodeInput,
                        failureReason: failureReasonInput,
                        forcePostSuccess: forcePostSuccessFail,
                      })
                    }
                    className="rounded-lg bg-[#E11D48] px-3.5 py-1.5 font-bold text-white hover:bg-[#BE123C] disabled:opacity-50"
                  >
                    Save Failure Log (Admin + Client Portal)
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div>
                <label className="font-semibold text-[#475569]">Gateway / Mode</label>
                <select
                  value={payLinkGateway}
                  onChange={(e) =>
                    setPayLinkGateway(e.target.value as "CASHFREE" | "PINELABS" | "BANK_WIRE")
                  }
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                >
                  <option value="CASHFREE">Cashfree Payment Link</option>
                  <option value="PINELABS">PineLabs Plural Link</option>
                  <option value="BANK_WIRE">Company Bank Wire Transfer</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#475569]">Payable Amount (₹)</label>
                <input
                  type="number"
                  value={payLinkAmount}
                  onChange={(e) => setPayLinkAmount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2 font-semibold"
                />
              </div>
              <div className="flex flex-col justify-end">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 font-semibold text-[#475569]">
                  <input
                    type="checkbox"
                    checked={payLinkWithKyc}
                    onChange={(e) => setPayLinkWithKyc(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E2ECEF] text-[#0B5D6B]"
                  />
                  Include KYC Link Together
                </label>
              </div>
            </div>

            {payLinkGateway === "BANK_WIRE" && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 text-xs">
                <p className="flex items-center gap-1.5 font-extrabold text-[#0F172A]">
                  <Building2 className="h-3.5 w-3.5 text-[#0B5D6B]" />
                  Admin Bank Account Details for Client Wire Transfer
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    placeholder="Account Holder Name"
                    value={wireAccountName}
                    onChange={(e) => setWireAccountName(e.target.value)}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5"
                  />
                  <input
                    placeholder="Bank Name"
                    value={wireBankName}
                    onChange={(e) => setWireBankName(e.target.value)}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5"
                  />
                  <input
                    placeholder="Bank Account Number"
                    value={wireAccountNo}
                    onChange={(e) => setWireAccountNo(e.target.value)}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 font-mono"
                  />
                  <input
                    placeholder="IFSC Code"
                    value={wireIfsc}
                    onChange={(e) => setWireIfsc(e.target.value.toUpperCase())}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 font-mono"
                  />
                  <input
                    placeholder="UPI ID (optional)"
                    value={wireUpiId}
                    onChange={(e) => setWireUpiId(e.target.value)}
                    className="rounded-lg border border-[#E2ECEF] bg-white px-3 py-1.5 font-mono"
                  />
                  <label className="flex items-center gap-2 font-semibold text-[#475569]">
                    <input
                      type="checkbox"
                      checked={saveAsDefaultBank}
                      onChange={(e) => setSaveAsDefaultBank(e.target.checked)}
                    />
                    Save as Default Company Bank
                  </label>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePaymentLinkAction("generate_or_update")}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {client.payments[0]?.paymentLinkUrl
                  ? `Update & Resend ${payLinkGateway} Link`
                  : `Send ${payLinkGateway} Payment Link${payLinkWithKyc ? " + KYC" : ""}`}
              </button>
              <span className="text-[11px] text-[#64748B]">
                {(client.paymentTxLogs || []).length} transaction log entry(s) saved
              </span>
            </div>

            {(client.paymentTxLogs || []).length > 0 && (
              <div className="mt-4 overflow-x-auto border-t border-[#E2ECEF] pt-3">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2ECEF] text-[#64748B]">
                    <tr>
                      <th className="py-2 pr-2">Event</th>
                      <th className="py-2 pr-2">Gateway / Ref</th>
                      <th className="py-2 pr-2">Amount</th>
                      <th className="py-2 pr-2">Status / Failure Reason</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2ECEF]">
                    {(client.paymentTxLogs || []).map((log) => {
                      const isPostFail =
                        log.wasPreviouslyPaid || log.eventType === "POST_SUCCESS_FAILURE";
                      return (
                        <tr
                          key={log.id}
                          className={isPostFail ? "bg-[#FFF1F2]/70" : "hover:bg-[#F4FAFB]"}
                        >
                          <td className="py-2 pr-2 font-bold text-[#0F172A]">
                            {log.eventType.replace(/_/g, " ")}
                            {isPostFail && (
                              <span className="ml-1 rounded bg-[#E11D48] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                AFTER SUCCESS
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-2 font-mono text-[11px] text-[#475569]">
                            {log.gateway} {log.gatewayRef ? `· ${log.gatewayRef}` : ""}
                          </td>
                          <td className="py-2 pr-2 font-bold text-[#0F172A]">
                            ₹{log.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-2 pr-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isPostFail || log.status.includes("FAIL")
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : log.status === "PAID" || log.status === "SUCCESS"
                                    ? "bg-[#E6F7FA] text-[#084853]"
                                    : "bg-[#F4FAFB] text-[#475569]"
                              }`}
                            >
                              {log.status}
                            </span>
                            {log.failureReason && (
                              <p className="mt-0.5 text-[11px] text-[#E11D48]">
                                {log.failureCode ? `[${log.failureCode}] ` : ""}
                                {log.failureReason}
                              </p>
                            )}
                          </td>
                          <td className="py-2 text-[11px] text-[#64748B]">
                            {new Date(log.createdAt).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Serial GST Invoices (Payment-Date Chronological) */}
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                  <Receipt className="h-4 w-4 text-[#0B5D6B]" /> Serial GST Invoices
                </h2>
                <p className="text-xs text-[#64748B]">
                  Auto-generated 2–3 days after payment date in strict payment-date serial sequence.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const res = await fetch("/api/admin/invoices", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ forceAll: true }),
                    });
                    if (res.ok) {
                      setMsg("Checked and generated due GST invoices.");
                      await loadClient();
                    }
                  } finally {
                    setBusy(false);
                  }
                }}
                className="rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
              >
                Generate Due Invoices
              </button>
            </div>
            {clientInvoices.length === 0 ? (
              <p className="mt-3 text-xs text-[#64748B]">
                No GST invoice scheduled or generated for this client yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                {clientInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#0B5D6B]">
                        {inv.invoiceNumber}
                      </span>{" "}
                      <span className="text-[#475569]">
                        · Payment: {new Date(inv.paymentDate).toLocaleDateString("en-IN")} · ₹
                        {Number(inv.totalAmount).toLocaleString("en-IN")}
                      </span>
                    </div>
                    {inv.downloadUrl ? (
                      <a
                        href={inv.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 font-bold text-white"
                      >
                        <Download className="h-3 w-3" /> Download PDF
                      </a>
                    ) : (
                      <span className="rounded bg-[#E6F7FA] px-2 py-0.5 font-bold text-[#084853]">
                        {inv.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tip Delivery Receipts Log ("Received or Not, How, and When") */}
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                  <Zap className="h-4 w-4 text-[#0B5D6B]" /> Market Tips Delivery Receipt Log
                </h2>
                <p className="text-xs text-[#64748B]">
                  Shows every signal sent for subscribed segments — delivery status, exact channel &amp; timestamp.
                </p>
              </div>
              {tipDeliverySummary && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  <span className="rounded-full bg-[#F4FAFB] px-2.5 py-0.5 text-[#0F172A]">
                    Total: {tipDeliverySummary.totalDispatches}
                  </span>
                  <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[#0B5D6B]">
                    Received: {tipDeliverySummary.receivedCount}
                  </span>
                  <span className="rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[#E11D48]">
                    Failed: {tipDeliverySummary.failedCount}
                  </span>
                </div>
              )}
            </div>

            {tipDeliverySummary && (
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                {tipDeliverySummary.byChannel.map((ch) => (
                  <div
                    key={ch.channel}
                    className="flex items-center justify-between rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3 py-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <ServiceLogo service={ch.channel.toLowerCase()} size={15} />
                      <span className="font-bold text-[#0F172A]">{ch.channel}</span>
                    </div>
                    <span className="tabular-nums text-[11px] font-bold text-[#0B5D6B]">
                      {ch.received}/{ch.total}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  value={tipSearch}
                  onChange={(e) => setTipSearch(e.target.value)}
                  placeholder="Search symbol, tip code, plan..."
                  className="w-full rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
                />
              </div>
              {(["ALL", "RECEIVED", "FAILED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTipStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    tipStatusFilter === st
                      ? "bg-[#0B5D6B] text-white"
                      : "border border-[#E2ECEF] bg-white text-[#475569]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1 text-xs">
              {(() => {
                const q = tipSearch.trim().toLowerCase();
                const visibleTips = tipDeliveryLogs.filter((l) => {
                  const isRec = l.status === "SENT" || l.status === "TEST_MODE";
                  if (tipStatusFilter === "RECEIVED" && !isRec) return false;
                  if (tipStatusFilter === "FAILED" && l.status !== "FAILED") return false;
                  if (!q) return true;
                  return (
                    l.tip.symbol.toLowerCase().includes(q) ||
                    l.tip.tipCode.toLowerCase().includes(q) ||
                    l.tip.packageName.toLowerCase().includes(q) ||
                    l.channel.toLowerCase().includes(q)
                  );
                });

                if (visibleTips.length === 0) {
                  return (
                    <p className="rounded-xl border border-dashed border-[#E2ECEF] py-6 text-center text-[#64748B]">
                      {tipDeliveryLogs.length === 0
                        ? "No tips have been dispatched directly to this client yet."
                        : "No tip receipts match your active filter."}
                    </p>
                  );
                }

                return visibleTips.map((l) => {
                  const isReceived = l.status === "SENT" || l.status === "TEST_MODE";
                  return (
                    <div
                      key={l.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2ECEF]/80 bg-[#F4FAFB] px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ServiceLogo service={l.channel.toLowerCase()} size={14} />
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white ${
                              l.tip.action === "SELL" ? "bg-[#E11D48]" : "bg-[#059669]"
                            }`}
                          >
                            {l.tip.action}
                          </span>
                          <span className="font-bold text-[#0F172A]">{l.tip.symbol}</span>
                          <span className="font-mono text-[10px] text-[#64748B]">
                            ({l.tip.tipCode})
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-[#475569]">
                          Plan: <strong>{l.tip.packageName}</strong> · Via{" "}
                          <strong>{l.channel}</strong> → {l.recipientTarget} ({l.provider},{" "}
                          {l.latencyMs}ms)
                        </p>
                        {l.errorMessage && (
                          <p className="mt-0.5 text-[10px] text-[#E11D48]">{l.errorMessage}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            l.status === "SENT"
                              ? "bg-[#E6F7FA] text-[#0B5D6B]"
                              : l.status === "TEST_MODE"
                                ? "bg-[#FFF1F2] text-[#E11D48]"
                                : l.status === "FAILED"
                                  ? "bg-[#FFF1F2] text-[#E11D48]"
                                  : "bg-[#E2ECEF] text-[#475569]"
                          }`}
                        >
                          {l.status === "SENT"
                            ? "RECEIVED ✓"
                            : l.status === "TEST_MODE"
                              ? "DELIVERED (SANDBOX)"
                              : isReceived
                                ? l.status
                                : l.status.replace(/_/g, " ")}
                        </span>
                        <p className="mt-1 text-[10px] text-[#64748B]">
                          {new Date(l.createdAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Complete Chronological Lifecycle Report (Registration to Present Date) */}
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                  <History className="h-4 w-4 text-[#0B5D6B]" />
                  Complete Lifecycle &amp; Team Activity Report (Registration → Today)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Every Your Company team follow-up, payment, KYC/Digio eSign event, plan pause/resume, and tip dispatch ({lifecycleTimeline.length} total logs).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {linkedLeadId && (
                  <button
                    type="button"
                    onClick={() => setHistoryDrawerOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-1.5 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                  >
                    <History className="h-3.5 w-3.5" /> Team CRM Drawer
                  </button>
                )}
                <a
                  href={`/api/admin/clients/${id}/report?format=excel`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#0B5D6B]" /> Excel
                </a>
                <a
                  href={`/api/admin/clients/${id}/report?format=pdf`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                >
                  <Download className="h-3.5 w-3.5" /> PDF Report
                </a>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {[
                { key: "ALL", label: `All (${lifecycleTimeline.length})` },
                { key: "CRM_TEAM", label: "Team & Follow-Ups" },
                { key: "TIPS_DELIVERY", label: "Tips Delivery" },
                { key: "PLAN_LIFECYCLE", label: "Plan & Pauses" },
                { key: "PAYMENT", label: "Payments" },
                { key: "KYC_COMPLIANCE", label: "KYC & eSign" },
                { key: "NOTIFICATION", label: "Alerts" },
                { key: "ADMIN_AUDIT", label: "Audit" },
              ].map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setTimelineCategory(cat.key)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    timelineCategory === cat.key
                      ? "bg-[#0B5D6B] text-white"
                      : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative mt-2.5">
              <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                value={timelineSearch}
                onChange={(e) => setTimelineSearch(e.target.value)}
                placeholder="Filter complete report by keyword, staff name, tip, or action..."
                className="w-full rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1 text-xs">
              {(() => {
                const q = timelineSearch.trim().toLowerCase();
                const filteredEvents = lifecycleTimeline.filter((ev) => {
                  if (timelineCategory !== "ALL" && ev.category !== timelineCategory) return false;
                  if (!q) return true;
                  return (
                    ev.title.toLowerCase().includes(q) ||
                    ev.subtitle.toLowerCase().includes(q) ||
                    ev.actor.toLowerCase().includes(q) ||
                    ev.category.toLowerCase().includes(q)
                  );
                });

                if (filteredEvents.length === 0) {
                  return (
                    <p className="py-6 text-center text-[#64748B]">
                      No report events match this category/filter.
                    </p>
                  );
                }

                return filteredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#E6F7FA] px-1.5 py-0.5 text-[9px] font-extrabold text-[#0B5D6B]">
                          {ev.category.replace(/_/g, " ")}
                        </span>
                        <span className="font-bold text-[#0F172A]">{ev.title}</span>
                      </div>
                      <span className="text-[10px] text-[#64748B]">
                        {new Date(ev.timestamp).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#475569]">{ev.subtitle}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-[#64748B]">
                      By: {ev.actor} · Status: {ev.status}
                    </p>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Activation Gate, KYC, PAN Docs, Agreement */}
        <div className="space-y-6 lg:col-span-5">
          {/* Activation Readiness */}
          {readiness && (
            <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#0F172A]">Activation Readiness</h2>
              <div className="mt-3 space-y-1.5 text-xs">
                {Object.entries(readiness.checks).map(([k, ok]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="text-[#475569]">{k.replace(/([A-Z])/g, " $1")}</span>
                    <span className={ok ? "font-semibold text-[#0B5D6B]" : "font-semibold text-[#E11D48]"}>
                      {k === "sandboxBlocked" ? (ok ? "Blocked" : "Clear") : ok ? "Passed" : "Pending"}
                    </span>
                  </div>
                ))}
              </div>
              {readiness.reasons.length > 0 && (
                <div className="mt-3 rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] p-2.5 text-xs text-[#084853]">
                  {readiness.reasons.map((r) => (
                    <p key={r}>• {r}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAN & KYC Summary */}
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#0F172A]">PAN & KYC Status</h2>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">PAN Verification</span>
                <StatusBadge status={client.panVerified ? "VERIFIED" : "PENDING"} />
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">CVL KRA Status</span>
                <span className="font-semibold text-[#0F172A]">
                  {latestKyc?.kraStatus || "Not checked"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">KYC Completed</span>
                <StatusBadge status={client.kycCompleted ? "COMPLETED" : latestKyc?.newKycStatus || "PENDING"} />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[#64748B]">Client Portal KYC Link</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${client.activeOnboardingLink ? "bg-[#E6F7FA] text-[#0B5D6B]" : "bg-[#F4FAFB] text-[#475569]"}`}>
                  {client.activeOnboardingLink ? "Synced to Client Panel" : "Not Sent Yet"}
                </span>
              </div>
            </div>

            {client.panDocuments.length > 0 && (
              <div className="mt-3 border-t border-[#E2ECEF] pt-3">
                <p className="text-xs font-semibold text-[#475569]">Uploaded PAN Docs:</p>
                {client.panDocuments.map((d) => (
                  <div key={d.id} className="mt-1.5 flex items-center justify-between text-xs">
                    <span className="truncate text-[#475569]">
                      {d.originalFileName} ({d.ocrStatus})
                    </span>
                    <button
                      type="button"
                      onClick={() => openPrivateFile(d.storageKey, d.originalFileName, d.mimeType)}
                      className="font-semibold text-[#0B5D6B] underline"
                    >
                      View Secure
                    </button>
                  </div>
                ))}
              </div>
            )}

            {(() => {
              const docLogs = (latestKyc?.providerLogs || []).filter(
                (l) =>
                  l.action === "KRA_DOCUMENT_DOWNLOADED" ||
                  l.action === "DIGIO_KYC_MEDIA_DOWNLOADED" ||
                  l.action === "SANDBOX_SELFIE_GEO_CAPTURED"
              );
              if (docLogs.length === 0) return null;
              return (
                <div className="mt-3 border-t border-[#E2ECEF] pt-3">
                  <p className="text-xs font-semibold text-[#475569]">
                    Fetched KRA &amp; KYC Artifacts:
                  </p>
                  {docLogs.map((log) => {
                    let meta: {
                      storageKey?: string;
                      fileName?: string;
                      mimeType?: string;
                      kraAgency?: string;
                      actionType?: string;
                      geo?: { latitude?: number | string; longitude?: number | string };
                    } | null = null;
                    try {
                      meta = log.payloadMetaJson ? JSON.parse(log.payloadMetaJson) : null;
                    } catch {
                      meta = null;
                    }
                    if (!meta?.storageKey || !meta.fileName) return null;
                    return (
                      <div key={log.id} className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-[#475569]">
                          {meta.kraAgency
                            ? `KRA (${meta.kraAgency}): ${meta.fileName}`
                            : `${meta.actionType || log.rawStatusCode || "KYC"}: ${meta.fileName}`}
                          {meta.geo?.latitude && meta.geo?.longitude
                            ? ` · Geo(${meta.geo.latitude}, ${meta.geo.longitude})`
                            : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            openPrivateFile(
                              meta!.storageKey!,
                              meta!.fileName!,
                              meta!.mimeType || "application/pdf"
                            )
                          }
                          className="shrink-0 font-semibold text-[#0B5D6B] underline"
                        >
                          Download
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {latestKyc && !client.kycCompleted && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runClientAction("APPROVE_MANUAL_KYC")}
                className="mt-4 w-full rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-2 text-xs font-semibold text-[#084853] hover:bg-[#E6F7FA]"
              >
                Approve Manual KYC Verification
              </button>
            )}
          </div>

          {/* Agreement Card */}
          <div className="rounded-xl border border-[#E2ECEF] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">12-Page Agreement</h2>
              {latestAgreement && <StatusBadge status={latestAgreement.status} />}
            </div>

            {latestAgreement ? (
              <div className="mt-3 space-y-2 text-xs">
                <p>
                  Code: <span className="font-mono font-semibold">{latestAgreement.agreementCode}</span> (v
                  {latestAgreement.currentVersion})
                </p>
                <p>
                  RA Signature Authorized:{" "}
                  <span className="font-semibold">
                    {latestAgreement.raSignatureAuthorized ? "Yes" : "Pending RA Authorization"}
                  </span>
                </p>
                {latestAgreement.failureReason && (
                  <p className="rounded bg-[#FFF1F2] p-2 text-[#E11D48]">
                    {latestAgreement.failureReason}
                  </p>
                )}
                {latestAgreement.status === "SENT_FOR_SIGNING" &&
                  latestAgreement.signingRequests[0]?.signingUrl && (
                    <div className="rounded-lg border border-[#E2ECEF] bg-[#E6F7FA] p-2.5 text-xs">
                      <p className="font-semibold text-[#084853]">Active eSign Link:</p>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          readOnly
                          value={latestAgreement.signingRequests[0].signingUrl}
                          className="flex-1 rounded border border-[#45C4D6] bg-white px-2 py-1 font-mono text-[11px]"
                        />
                        <a
                          href={latestAgreement.signingRequests[0].signingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded bg-[#0B5D6B] px-2.5 py-1 font-semibold text-white"
                        >
                          Open
                        </a>
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap gap-2 pt-2">
                  {latestVersion?.unsignedStorageKey && (
                    <button
                      type="button"
                      onClick={() =>
                        openPrivateFile(
                          latestVersion.unsignedStorageKey,
                          `${latestAgreement.agreementCode}_v${latestVersion.versionNumber}_Unsigned.pdf`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-3 py-1.5 font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                    >
                      <FileText className="h-3.5 w-3.5" /> View Unsigned
                    </button>
                  )}
                  {latestVersion?.signedStorageKey && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          openPrivateFile(
                            latestVersion.signedStorageKey!,
                            `${latestAgreement.agreementCode}_Signed.pdf`,
                            "application/pdf",
                            false
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 font-semibold text-white hover:bg-[#084853]"
                      >
                        <Download className="h-3.5 w-3.5" /> Download Signed
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runClientAction("RESEND_SIGNED_EMAIL")}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 font-semibold text-[#084853] hover:bg-[#E6F7FA]"
                      >
                        <Send className="h-3.5 w-3.5" /> Email Signed PDF
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAgreementAction("regenerate")}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] px-3 py-1.5 font-semibold text-[#475569] hover:bg-[#F4FAFB]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Regenerate New Version
                  </button>
                  {!latestAgreement.raSignatureAuthorized && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAgreementAction("authorize_ra_signature")}
                      className="rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 font-semibold text-[#084853] hover:bg-[#E6F7FA]"
                    >
                      Authorize RA Signature
                    </button>
                  )}
                  {latestAgreement.status !== "SIGNED" && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAgreementAction(
                            latestAgreement.status === "SENT_FOR_SIGNING"
                              ? "resend_signing"
                              : "send_signing"
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-3 py-1.5 font-semibold text-white hover:opacity-95"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {latestAgreement.status === "SENT_FOR_SIGNING"
                          ? "Resend Signing Link"
                          : "Send for Digio eSign"}
                      </button>
                      {latestAgreement.status === "SENT_FOR_SIGNING" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAgreementAction("sync_signing_status")}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-3 py-1.5 font-semibold text-[#084853] hover:bg-[#E6F7FA]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Sync Digio Status
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAgreementAction("cancel_signing")}
                            className="rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] px-3 py-1.5 font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
                          >
                            Cancel eSign
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3 text-xs text-[#475569]">
                <p>No agreement generated yet.</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAgreementAction("generate")}
                  className="mt-3 rounded-lg bg-[#0B5D6B] px-4 py-2 font-semibold text-white hover:opacity-95"
                >
                  Generate 12-Page Agreement
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mutual Understanding Plan Switcher Modal */}
      {planSwitchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Change / Upgrade Plan (Mutual Understanding)
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Select 1 or multiple advisory plans &amp; durations agreed with{" "}
                  <span className="font-semibold text-[#0F172A]">{client.fullName}</span>. Market
                  Tips targeting, GST schedule, and end date update automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlanSwitchOpen(false)}
                className="rounded-lg border border-[#E2ECEF] px-2.5 py-1 text-xs font-semibold text-[#475569] hover:bg-[#F4FAFB]"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {availablePackages.map((pkg) => {
                const selectedItem = planSelections.find((s) => s.packageId === pkg.id);
                const enabledTiers = pkg.tiers.filter((t) => t.enabled);
                return (
                  <div
                    key={pkg.id}
                    className={`rounded-xl border p-3 transition ${
                      selectedItem
                        ? "border-[#0B5D6B] bg-[#E6F7FA]/40"
                        : "border-[#E2ECEF] bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#0F172A]">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedItem)}
                          onChange={() => toggleSwitchPlan(pkg)}
                          className="h-4 w-4 accent-[#0B5D6B]"
                        />
                        <span>{pkg.name}</span>
                        <span className="rounded-full bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                          {pkg.segment}
                        </span>
                      </label>
                      {selectedItem && (
                        <select
                          value={selectedItem.durationLabel}
                          onChange={(e) => updateSwitchPlanDuration(pkg.id, e.target.value)}
                          className="rounded-lg border border-[#45C4D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A]"
                        >
                          {enabledTiers.map((tier) => (
                            <option key={tier.months} value={tier.label}>
                              {tier.label} — ₹{tier.price.toLocaleString("en-IN")}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-[#475569]">
                  Commencement Date
                </label>
                <input
                  type="date"
                  value={switchStartDate}
                  onChange={(e) => setSwitchStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2 text-sm"
                />
              </div>
              <div className="rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] px-3.5 py-2 text-xs">
                <p className="text-[#475569]">
                  Selected Plans: <span className="font-bold">{planSelections.length}</span>{" "}
                  {switchSummary.longestEnd ? `· Valid till ${switchSummary.longestEnd}` : ""}
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#0F172A]">
                  Total: ₹{switchSummary.totalPayable.toLocaleString("en-IN")}{" "}
                  <span className="text-[11px] font-normal text-[#64748B]">
                    (Base ₹{switchSummary.baseFee.toLocaleString("en-IN")} + 18% GST ₹
                    {switchSummary.gstAmount.toLocaleString("en-IN")})
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-semibold text-[#475569]">
                Mutual Understanding Note / Reason *
              </label>
              <input
                value={switchReason}
                onChange={(e) => setSwitchReason(e.target.value)}
                placeholder="e.g. Client requested shift to Commodity + Index F&O via call"
                className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2 text-sm"
              />
            </div>

            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[#475569]">
              <input
                type="checkbox"
                checked={switchNotifyClient}
                onChange={(e) => setSwitchNotifyClient(e.target.checked)}
                className="h-4 w-4 accent-[#0B5D6B]"
              />
              Notify client immediately via Email, WhatsApp &amp; SMS of plan change
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPlanSwitchOpen(false)}
                className="rounded-lg border border-[#E2ECEF] px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || planSelections.length === 0 || !switchReason.trim()}
                onClick={() =>
                  runClientAction("CHANGE_PLAN_MUTUAL", {
                    selectedPlans: planSelections,
                    commencementDate: switchStartDate,
                    reason: switchReason,
                    notifyClient: switchNotifyClient,
                  })
                }
                className="rounded-lg bg-[#0B5D6B] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                {busy ? "Updating Plan..." : "Confirm Mutual Plan Change"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause / Resume Subscription Modal */}
      {pauseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#0F172A]">
              {pauseModal === "PAUSE_PLAN" ? (
                <>
                  <PauseCircle className="h-5 w-5 text-[#E11D48]" /> Pause Subscription Plan
                </>
              ) : (
                <>
                  <PlayCircle className="h-5 w-5 text-[#0B5D6B]" /> Resume Subscription Plan
                </>
              )}
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              {pauseModal === "PAUSE_PLAN"
                ? `Lock ${expiryStats ? Math.max(1, expiryStats.daysRemaining) : "remaining"} remaining days for ${client.fullName}. Tips delivery will pause immediately until resumed.`
                : `Restore ${latestSubscription?.pausedRemainingDays ?? 0} preserved remaining days starting today and restart segment tips immediately.`}
            </p>
            <textarea
              rows={3}
              value={pauseReasonInput}
              onChange={(e) => setPauseReasonInput(e.target.value)}
              placeholder={
                pauseModal === "PAUSE_PLAN"
                  ? "Reason for pausing plan (e.g. Client busy/travelling for 10 days)..."
                  : "Reason / note for resuming plan..."
              }
              className="mt-3 w-full rounded-lg border border-[#E2ECEF] p-3 text-sm"
            />
            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-[#475569]">
              <input
                type="checkbox"
                checked={pauseNotifyClient}
                onChange={(e) => setPauseNotifyClient(e.target.checked)}
                className="h-4 w-4 accent-[#0B5D6B]"
              />
              Notify client via Email &amp; WhatsApp
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPauseModal(null)}
                className="rounded-lg border border-[#E2ECEF] px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runClientAction(pauseModal, {
                    subscriptionId: latestSubscription?.id,
                    reason: pauseReasonInput,
                    notifyClient: pauseNotifyClient,
                  })
                }
                className={`rounded-lg px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50 ${
                  pauseModal === "PAUSE_PLAN"
                    ? "bg-[#E11D48] hover:bg-[#BE123C]"
                    : "bg-[#0B5D6B] hover:opacity-95"
                }`}
              >
                {busy
                  ? "Processing..."
                  : pauseModal === "PAUSE_PLAN"
                    ? "Confirm Pause Plan"
                    : "Confirm Resume Plan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Extend Plan Validity Modal */}
      {extendModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0F172A]">
              Extend Service Validity &amp; Send Email
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Add complimentary or paid extension days to {client.fullName}&apos;s active plan.
              Service Extended email is sent automatically.
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-[#475569]">Extra Days *</label>
                <input
                  type="number"
                  min={1}
                  max={730}
                  value={extendDays}
                  onChange={(e) => setExtendDays(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-[#475569]">Reason / Audit Note</label>
                <input
                  value={extendReason}
                  onChange={(e) => setExtendReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2ECEF] px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExtendModalOpen(false)}
                className="rounded-lg border border-[#E2ECEF] px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runClientAction("EXTEND_PLAN", {
                    subscriptionId: latestSubscription?.id,
                    extraDays: Number(extendDays) || 15,
                    reason: extendReason,
                  })
                }
                className="rounded-lg bg-[#0B5D6B] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#084853] disabled:opacity-50"
              >
                {busy ? "Extending..." : "Extend & Notify Client"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject / Suspend Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0F172A]">
              {rejectModal === "REJECT" ? "Reject Registration" : "Suspend Client"}
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Provide an audit reason. Active onboarding tokens will be revoked immediately.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason..."
              className="mt-3 w-full rounded-lg border border-[#E2ECEF] p-3 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="rounded-lg border border-[#E2ECEF] px-3 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => runClientAction("SUSPEND", { reason: rejectReason })}
                className="rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Confirm Suspend
              </button>
              <button
                type="button"
                onClick={() => runClientAction("REJECT", { reason: rejectReason })}
                className="rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team CRM Follow-Up History Drawer */}
      <LeadFollowUpHistoryDrawer
        key={historyDrawerOpen && linkedLeadId ? linkedLeadId : "closed"}
        leadId={historyDrawerOpen ? linkedLeadId : null}
        viewerRole="admin"
        onClose={() => setHistoryDrawerOpen(false)}
        onActivityLogged={loadClient}
      />
    </AdminShell>
  );
}
