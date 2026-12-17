"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { AdminPageHeader } from "@/components/AdminPageHeader";
import { InvoiceA4Sheet } from "@/components/InvoiceA4Sheet";
import { StatusBadge } from "@/components/StatusBadge";
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Maximize2,
  Plus,
  Printer,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";

type TemplateKey = "CLASSIC" | "EMERALD" | "MINIMAL";

interface InvoiceEditableMeta {
  clientName?: string;
  registrationId?: string;
  clientEmail?: string;
  clientMobile?: string;
  billingAddress?: string;
  clientGstin?: string;
  placeOfSupply?: string;
  sacCode?: string;
  packageName?: string;
  durationLabel?: string;
  paymentMode?: string;
  paymentSource?: string;
  transactionRef?: string;
  discountAmount?: number;
  notes?: string;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  clientId: string;
  paymentId: string | null;
  paymentDate: string;
  eligibleAt: string;
  status: string;
  templateKey: string;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  paymentSource: string | null;
  verifiedAt: string | null;
  sentAt: string | null;
  downloadUrl: string | null;
  metadata: InvoiceEditableMeta;
  client: {
    id: string;
    registrationId: string;
    fullName: string;
    mobile: string;
    email: string;
    address: string | null;
  };
  payment?: {
    paymentMode: string | null;
    paymentSourceCategory: string | null;
    paymentSourceName: string | null;
    transactionReference: string | null;
  } | null;
}

interface ClientPickerOption {
  id: string;
  registrationId: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string | null;
  panMasked?: string | null;
  subscriptions: Array<{
    packageName: string;
    segment: string;
    durationLabel: string;
    agreedFee: number;
    gstAmount: number;
    totalPayable: number;
  }>;
  payments: Array<{
    paymentMode: string | null;
    paymentSourceName: string | null;
    transactionReference: string | null;
    paymentDate: string | null;
    amountPaid: number;
  }>;
  registrations?: Array<{
    addressInput: string | null;
    packageNameInput: string;
    preferredDuration: string;
  }>;
  invoices?: Array<{
    metadataJson: string | null;
  }>;
}

interface MobileLookupState {
  status: "idle" | "searching" | "found" | "not_found";
  message: string;
  panMasked?: string | null;
}

function normalizeMobile10(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

const TEMPLATE_OPTIONS: Array<{
  key: TemplateKey;
  title: string;
  subtitle: string;
  accent: string;
}> = [
  {
    key: "CLASSIC",
    title: "1. Classic Corporate Ledger",
    subtitle: "Crisp formal frame, logo left, full GST compliance grid",
    accent: "border-[#0B5D6B] bg-[#F4FAFB]",
  },
  {
    key: "EMERALD",
    title: "2. Executive Emerald Pro",
    subtitle: "Emerald & Navy institutional header with YC brand card & GST box",
    accent: "border-[#059669] bg-[#ECFDF5]/70",
  },
  {
    key: "MINIMAL",
    title: "3. Minimalist Modern Tax Receipt",
    subtitle: "Clean airy layout with logo mark & cobalt hairline",
    accent: "border-[#0B5D6B] bg-[#E6F7FA]/70",
  },
];

export default function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [clients, setClients] = useState<ClientPickerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  // Create OR Edit Modal state
  const [editorMode, setEditorMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [mobileLookupInput, setMobileLookupInput] = useState("");
  const [mobileLookupState, setMobileLookupState] = useState<MobileLookupState>({
    status: "idle",
    message: "",
    panMasked: null,
  });
  const [fullA4Zoom, setFullA4Zoom] = useState(false);
  const [editingIsVerified, setEditingIsVerified] = useState(false);
  const lookupSeqRef = useRef(0);
  const lastLookedUpMobileRef = useRef("");
  const [templateKey, setTemplateKey] = useState<TemplateKey>("CLASSIC");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [baseAmount, setBaseAmount] = useState("10000");
  const [gstAmount, setGstAmount] = useState("1800");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [totalAmount, setTotalAmount] = useState("11800");
  const [meta, setMeta] = useState<InvoiceEditableMeta>({
    clientName: "",
    registrationId: "",
    clientEmail: "",
    clientMobile: "",
    billingAddress: "",
    clientGstin: "",
    placeOfSupply: "Uttar Pradesh (09)",
    sacCode: "997158",
    packageName: "Research Advisory Service",
    durationLabel: "1 Month",
    paymentMode: "UPI",
    paymentSource: "Axis",
    transactionRef: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/invoices", { cache: "no-store" });
      const j = await res.json();
      if (res.ok) {
        setInvoices(j.invoices || []);
        setClients(j.clients || []);
      } else {
        setErr(j.error || "Failed to load invoices.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "ALL" && inv.status !== statusFilter) return false;
      if (!q) return true;
      const name = (inv.metadata?.clientName || inv.client.fullName).toLowerCase();
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        name.includes(q) ||
        inv.client.registrationId.toLowerCase().includes(q) ||
        inv.client.mobile.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, search]);

  const recalcTotals = (nextBaseStr: string, nextGstStr?: string, nextDiscStr?: string) => {
    const b = Math.max(0, Number(nextBaseStr) || 0);
    const g =
      nextGstStr !== undefined
        ? Math.max(0, Number(nextGstStr) || 0)
        : Number((b * 0.18).toFixed(2));
    const d = Math.max(0, Number(nextDiscStr ?? discountAmount) || 0);
    setBaseAmount(nextBaseStr);
    if (nextGstStr === undefined) setGstAmount(String(g));
    setTotalAmount(String(Math.max(0, Number((b + g - d).toFixed(2)))));
  };

  const applyClientOption = (c: ClientPickerOption, sourceHint?: string) => {
    setSelectedClientId(c.id);
    const sub = c.subscriptions[0];
    const pay = c.payments[0];
    const reg = c.registrations?.[0];
    let savedGstin = "";
    let savedPos = "Uttar Pradesh (09)";
    if (c.invoices?.[0]?.metadataJson) {
      try {
        const parsed = JSON.parse(c.invoices[0].metadataJson) as InvoiceEditableMeta;
        savedGstin = parsed.clientGstin || "";
        savedPos = parsed.placeOfSupply || savedPos;
      } catch {
        // ignore invalid metadata JSON
      }
    }
    const addr = c.address?.trim() || reg?.addressInput?.trim() || "";
    const b =
      sub?.agreedFee && sub.agreedFee > 0
        ? String(sub.agreedFee)
        : pay?.amountPaid
          ? String(Number((pay.amountPaid / 1.18).toFixed(2)))
          : "10000";
    const g =
      sub?.gstAmount !== undefined && sub.gstAmount >= 0
        ? String(sub.gstAmount)
        : Number((Number(b) * 0.18).toFixed(2)).toString();
    const tot =
      sub?.totalPayable && sub.totalPayable > 0
        ? String(sub.totalPayable)
        : String(Number((Number(b) + Number(g)).toFixed(2)));

    setBaseAmount(b);
    setGstAmount(g);
    setDiscountAmount("0");
    setTotalAmount(tot);
    setMobileLookupInput(c.mobile);
    if (pay?.paymentDate) setPaymentDate(pay.paymentDate.slice(0, 10));
    setMeta({
      clientName: c.fullName,
      registrationId: c.registrationId,
      clientEmail: c.email,
      clientMobile: c.mobile,
      billingAddress: addr,
      clientGstin: savedGstin,
      placeOfSupply: savedPos,
      sacCode: "997158",
      packageName: sub?.packageName || reg?.packageNameInput || "Research Advisory Service",
      durationLabel: sub?.durationLabel || reg?.preferredDuration || "1 Month",
      paymentMode: pay?.paymentMode || "UPI",
      paymentSource: pay?.paymentSourceName || "Axis",
      transactionRef: pay?.transactionReference || "",
      notes: "",
    });
    setMobileLookupState({
      status: "found",
      message:
        sourceHint ||
        `Auto-filled all details for ${c.fullName} (${c.registrationId})${addr ? " including KYC address" : ""}.`,
      panMasked: c.panMasked || null,
    });
  };

  const handleSelectClientForCreate = (cid: string) => {
    if (!cid) {
      setSelectedClientId("");
      return;
    }
    const c = clients.find((x) => x.id === cid);
    if (!c) return;
    lastLookedUpMobileRef.current = normalizeMobile10(c.mobile);
    applyClientOption(c);
  };

  const lookupCustomerByMobile = async (rawMobile: string, force = false) => {
    const mobile10 = normalizeMobile10(rawMobile);
    if (mobile10.length < 10 && (!force || mobile10.length < 6)) {
      setMobileLookupState({ status: "idle", message: "", panMasked: null });
      return;
    }
    if (!force && mobile10 === lastLookedUpMobileRef.current) {
      return;
    }
    lastLookedUpMobileRef.current = mobile10;

    // Immediate local match when present in pre-loaded clients
    const localClient = clients.find((c) => normalizeMobile10(c.mobile) === mobile10);
    if (localClient) {
      applyClientOption(localClient);
    }

    const seq = ++lookupSeqRef.current;
    if (!localClient) {
      setMobileLookupState({
        status: "searching",
        message: `Searching customer & KYC records for ${mobile10}...`,
        panMasked: null,
      });
    }

    try {
      const res = await fetch(
        `/api/admin/invoices?lookupMobile=${encodeURIComponent(mobile10)}`,
        { cache: "no-store" }
      );
      if (seq !== lookupSeqRef.current) return;
      const data = await res.json();
      if (res.ok && data.found && data.match) {
        const m = data.match;
        setSelectedClientId(m.clientId || "");
        setBaseAmount(String(m.baseAmount ?? 10000));
        setGstAmount(String(m.gstAmount ?? 1800));
        setDiscountAmount("0");
        setTotalAmount(String(m.totalAmount ?? 11800));
        if (m.paymentDate) setPaymentDate(String(m.paymentDate).slice(0, 10));
        setMeta((prev) => ({
          ...prev,
          clientName: m.fullName || prev.clientName,
          registrationId: m.registrationId || prev.registrationId,
          clientEmail: m.email || prev.clientEmail,
          clientMobile: m.mobile || rawMobile,
          billingAddress: m.billingAddress ?? "",
          clientGstin: m.clientGstin || "",
          placeOfSupply: m.placeOfSupply || "Uttar Pradesh (09)",
          sacCode: prev.sacCode || "997158",
          packageName: m.packageName || "Research Advisory Service",
          durationLabel: m.durationLabel || "1 Month",
          paymentMode: m.paymentMode || "UPI",
          paymentSource: m.paymentSource || "Axis",
          transactionRef: m.transactionRef || "",
        }));
        setMobileLookupState({
          status: "found",
          message:
            data.source === "CLIENT"
              ? `Auto-filled Client: ${m.fullName} (${m.registrationId})${m.billingAddress ? " with stored KYC Address" : ""}`
              : `Auto-filled CRM Lead: ${m.fullName} (${m.registrationId}) — a client profile will link automatically on save.`,
          panMasked: m.panMasked || null,
        });
      } else if (!localClient) {
        setSelectedClientId("");
        setMobileLookupState({
          status: "not_found",
          message: `No existing client or lead found for ${mobile10}. Fill customer details below to generate an A4 invoice.`,
          panMasked: null,
        });
      }
    } catch {
      if (seq === lookupSeqRef.current && !localClient) {
        setMobileLookupState({
          status: "not_found",
          message: "Mobile lookup unavailable; enter details manually below.",
          panMasked: null,
        });
      }
    }
  };

  const handleMobileNumberInputChange = (rawVal: string, syncSource: "top" | "field") => {
    setMobileLookupInput(rawVal);
    setMeta((prev) => ({ ...prev, clientMobile: rawVal }));
    if (syncSource === "top" || editorMode === "create") {
      if (normalizeMobile10(rawVal).length >= 10) {
        void lookupCustomerByMobile(rawVal);
      } else {
        lastLookedUpMobileRef.current = "";
        setMobileLookupState({ status: "idle", message: "", panMasked: null });
      }
    }
  };

  const handlePrintA4 = () => {
    if (typeof window === "undefined") return;
    document.body.classList.add("printing-a4-invoice");
    const cleanup = () => {
      document.body.classList.remove("printing-a4-invoice");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1200);
  };

  const openCreateModal = () => {
    setEditorMode("create");
    setEditingId(null);
    setEditingIsVerified(false);
    setFullA4Zoom(false);
    setSelectedClientId("");
    setMobileLookupInput("");
    lastLookedUpMobileRef.current = "";
    setMobileLookupState({ status: "idle", message: "", panMasked: null });
    setTemplateKey("CLASSIC");
    setInvoiceNumber("");
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setBaseAmount("10000");
    setGstAmount("1800");
    setDiscountAmount("0");
    setTotalAmount("11800");
    setMeta({
      clientName: "",
      registrationId: "",
      clientEmail: "",
      clientMobile: "",
      billingAddress: "",
      clientGstin: "",
      placeOfSupply: "Uttar Pradesh (09)",
      sacCode: "997158",
      packageName: "Research Advisory Service",
      durationLabel: "1 Month",
      paymentMode: "UPI",
      paymentSource: "Axis",
      transactionRef: "",
      notes: "",
    });
  };

  const openEditModal = (inv: InvoiceRow) => {
    setEditorMode("edit");
    setEditingId(inv.id);
    setEditingIsVerified(inv.status === "VERIFIED" || inv.status === "SENT");
    setFullA4Zoom(false);
    setSelectedClientId(inv.clientId);
    const mob = inv.metadata?.clientMobile || inv.client.mobile;
    setMobileLookupInput(mob);
    lastLookedUpMobileRef.current = normalizeMobile10(mob);
    setMobileLookupState({ status: "idle", message: "", panMasked: null });
    setTemplateKey((inv.templateKey as TemplateKey) || "CLASSIC");
    setInvoiceNumber(inv.invoiceNumber);
    setPaymentDate(inv.paymentDate.slice(0, 10));
    setBaseAmount(String(inv.baseAmount));
    setGstAmount(String(inv.gstAmount));
    setDiscountAmount(String(inv.metadata?.discountAmount ?? 0));
    setTotalAmount(String(inv.totalAmount));
    setMeta({
      clientName: inv.metadata?.clientName || inv.client.fullName,
      registrationId: inv.metadata?.registrationId || inv.client.registrationId,
      clientEmail: inv.metadata?.clientEmail || inv.client.email,
      clientMobile: inv.metadata?.clientMobile || inv.client.mobile,
      billingAddress: inv.metadata?.billingAddress ?? (inv.client.address || ""),
      clientGstin: inv.metadata?.clientGstin || "",
      placeOfSupply: inv.metadata?.placeOfSupply || "Uttar Pradesh (09)",
      sacCode: inv.metadata?.sacCode || "997158",
      packageName: inv.metadata?.packageName || "Research Advisory Service",
      durationLabel: inv.metadata?.durationLabel || "",
      paymentMode: inv.metadata?.paymentMode || inv.payment?.paymentMode || "UPI",
      paymentSource: inv.metadata?.paymentSource || inv.paymentSource || inv.payment?.paymentSourceName || "",
      transactionRef: inv.metadata?.transactionRef || inv.payment?.transactionReference || "",
      notes: inv.metadata?.notes || "",
    });
  };

  const saveEditor = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      if (editorMode === "create") {
        const res = await fetch("/api/admin/invoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "create_custom",
            clientId: selectedClientId,
            invoiceNumber: invoiceNumber.trim() || undefined,
            paymentDate,
            templateKey,
            baseAmount: Number(baseAmount),
            gstAmount: Number(gstAmount),
            totalAmount: Number(totalAmount),
            paymentSource: meta.paymentSource,
            metadata: { ...meta, discountAmount: Number(discountAmount) || 0 },
          }),
        });
        const j = await res.json();
        if (!res.ok) setErr(j.error || "Could not create invoice.");
        else {
          setMsg(
            `Invoice ${j.invoiceNumber} created cleanly (pending Admin verification before customer send).`
          );
          setEditorMode(null);
          await loadData();
        }
      } else if (editorMode === "edit" && editingId) {
        const res = await fetch("/api/admin/invoices", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingId,
            action: "update",
            invoiceNumber: invoiceNumber.trim(),
            paymentDate,
            templateKey,
            baseAmount: Number(baseAmount),
            gstAmount: Number(gstAmount),
            totalAmount: Number(totalAmount),
            paymentSource: meta.paymentSource || null,
            metadata: { ...meta, discountAmount: Number(discountAmount) || 0 },
          }),
        });
        const j = await res.json();
        if (!res.ok) setErr(j.error || "Could not update invoice.");
        else {
          setMsg(`Invoice ${invoiceNumber} saved & PDF re-rendered with ${templateKey} template.`);
          await loadData();
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const runInvoiceAction = async (
    id: string,
    action: "verify" | "send_to_client" | "verify_and_send"
  ) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Invoice action failed.");
      else {
        setMsg(
          action === "verify"
            ? "Invoice marked as Admin Verified. Ready to download or send to customer."
            : `Verified invoice ${j.invoiceNumber || ""} dispatched to customer (${j.status}).`
        );
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <AdminPageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Receipt className="h-6 w-6 text-[#0B5D6B]" /> GST Tax Invoices &amp; Verification Desk
          </span>
        }
        badge={`${invoices.length} Invoices`}
        badgePulse
        description="Invoices stay in review until Admin verifies. Generate custom bills across 3 company-logo layouts, export PDF or Excel, and send after approval."
        actions={
          <>
            <a
              href="/api/admin/invoices?format=xlsx"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3.5 py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export All Excel (.xlsx)
            </a>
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
                  const j = await res.json();
                  if (res.ok) {
                    setMsg(`Generated ${j.generatedCount ?? 0} pending invoices for Admin review.`);
                    await loadData();
                  } else {
                    setErr(j.error || "Sweep failed.");
                  }
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-xl border border-[#E2ECEF] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
            >
              Process Scheduled Queue
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" /> Generate Client Invoice
            </button>
          </>
        }
      />

      {/* Light Summary Strip */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white p-4 text-[#0F172A] shadow-sm sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          {[
            {
              label: "Total Invoices",
              val: invoices.length,
              sub: "All generated & queued",
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/60",
            },
            {
              label: "Pending Verification",
              val: invoices.filter((i) => i.status === "GENERATED").length,
              sub: "Awaiting Admin check",
              tone: "text-[#E11D48]",
              card: "border-[#E11D48]/30 bg-[#FFF1F2]/70",
            },
            {
              label: "Verified Ready",
              val: invoices.filter((i) => i.status === "VERIFIED").length,
              sub: "Approved for dispatch",
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/60",
            },
            {
              label: "Sent to Customers",
              val: invoices.filter((i) => i.status === "SENT").length,
              sub: "Delivered via Email",
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/60",
            },
            {
              label: "Total Billed Value",
              val: `₹${Math.round(
                invoices.reduce((acc, i) => acc + Number(i.totalAmount || 0), 0)
              ).toLocaleString("en-IN")}`,
              sub: "Gross incl. 18% GST",
              tone: "text-[#0B5D6B]",
              card: "border-[#E2ECEF] bg-[#E6F7FA]/70",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className={`rounded-xl border p-3 ${tile.card}`}
            >
              <p className={`text-[10px] font-bold tracking-wider uppercase sm:text-[11px] ${tile.tone}`}>
                {tile.label}
              </p>
              <p className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0F172A] sm:text-2xl">
                {tile.val}
              </p>
              <p className="mt-0.5 text-[10px] text-[#475569] sm:text-[11px]">{tile.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {msg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2ECEF] bg-[#E6F7FA] px-4 py-2.5 text-xs font-bold text-[#084853]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-4 py-2.5 text-xs font-bold text-[#E11D48]">
          {err}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2ECEF] bg-white p-4">
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { k: "ALL", label: `All (${invoices.length})` },
            { k: "GENERATED", label: "Pending Verification" },
            { k: "VERIFIED", label: "Verified (Ready)" },
            { k: "SENT", label: "Sent to Customer" },
            { k: "SCHEDULED", label: "Scheduled (2-3d)" },
          ].map((pill) => (
            <button
              key={pill.k}
              type="button"
              onClick={() => setStatusFilter(pill.k)}
              className={`rounded-full px-3 py-1 font-bold transition ${
                statusFilter === pill.k
                  ? "bg-[#0B5D6B] text-white"
                  : "border border-[#E2ECEF] bg-[#F4FAFB] text-[#475569] hover:bg-[#F4FAFB]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#64748B]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice no, client, reg ID, mobile..."
            className="w-full rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] py-1.5 pr-3 pl-8 text-xs focus:border-[#0B5D6B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Invoices Table */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2ECEF] bg-[#F4FAFB] text-[11px] font-bold tracking-wider text-[#475569] uppercase">
              <tr>
                <th className="px-4 py-3">Invoice No. &amp; Template</th>
                <th className="px-4 py-3">Client &amp; KYC Address</th>
                <th className="px-4 py-3">Payment Date &amp; Source</th>
                <th className="px-4 py-3">Amounts (INR)</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECEF]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                    Loading GST invoices...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                    No invoices match this filter. Click &ldquo;Generate Client Invoice&rdquo; above to create one.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const name = inv.metadata?.clientName || inv.client.fullName;
                  const addr = inv.metadata?.billingAddress ?? inv.client.address;
                  return (
                    <tr key={inv.id} className="hover:bg-[#F4FAFB]">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-[#0B5D6B]">{inv.invoiceNumber}</p>
                        <span className="mt-1 inline-block rounded bg-[#F4FAFB] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                          Layout: {inv.templateKey || "CLASSIC"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0F172A]">{name}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {inv.client.registrationId} · {inv.metadata?.clientMobile || inv.client.mobile}
                        </p>
                        {addr && (
                          <p className="mt-0.5 max-w-xs truncate text-[10px] text-[#64748B]" title={addr}>
                            {addr}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono font-semibold text-[#0F172A]">
                          {inv.paymentDate.slice(0, 10)}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {inv.metadata?.paymentSource || inv.paymentSource || inv.metadata?.paymentMode || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0F172A]">
                          ₹{Number(inv.totalAmount).toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Base ₹{Number(inv.baseAmount).toLocaleString("en-IN")} + GST ₹{Number(inv.gstAmount).toLocaleString("en-IN")}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inv.status} />
                        {inv.verifiedAt && (
                          <p className="mt-1 text-[10px] text-[#0B5D6B]">
                            Verified {new Date(inv.verifiedAt).toLocaleDateString("en-IN")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(inv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
                          >
                            <Edit3 className="h-3 w-3" /> Edit &amp; Template
                          </button>
                          {inv.status !== "VERIFIED" && inv.status !== "SENT" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void runInvoiceAction(inv.id, "verify")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#084853]"
                            >
                              <ShieldCheck className="h-3 w-3" /> Verify
                            </button>
                          )}
                          <a
                            href={`/api/admin/invoices?format=pdf&id=${encodeURIComponent(inv.id)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#084853]"
                          >
                            <Download className="h-3 w-3" /> PDF
                          </a>
                          <a
                            href={`/api/admin/invoices?format=xlsx&id=${encodeURIComponent(inv.id)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                          >
                            <FileSpreadsheet className="h-3 w-3" /> Excel
                          </a>
                          {(inv.status === "VERIFIED" || inv.status === "SENT") && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void runInvoiceAction(inv.id, "send_to_client")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D6B] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                            >
                              <Send className="h-3 w-3" /> {inv.status === "SENT" ? "Resend" : "Send Email"}
                            </button>
                          )}
                          {inv.status !== "SENT" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                if (!window.confirm(`Delete invoice ${inv.invoiceNumber}?`)) return;
                                await fetch(`/api/admin/invoices?id=${encodeURIComponent(inv.id)}`, {
                                  method: "DELETE",
                                });
                                await loadData();
                              }}
                              className="rounded-lg border border-[#E11D48]/30 bg-[#FFF1F2] p-1 text-[#E11D48] hover:bg-[#FFF1F2]"
                              title="Delete draft/un-sent invoice"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Invoice Editor + A4 Size (210mm x 297mm) Live Preview Modal */}
      {editorMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-3 sm:p-5">
          <div className="max-h-[95vh] w-full max-w-7xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between border-b border-[#E2ECEF] pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    {editorMode === "create"
                      ? "Generate Custom / On-Demand Client Invoice"
                      : `Modify Invoice ${invoiceNumber} (All Fields Editable)`}
                  </h2>
                  <span className="rounded-full border border-[#E2ECEF] bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
                    A4 Size (210 × 297 mm)
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Enter customer mobile number to auto-fill all customer &amp; KYC details automatically, customize any field, preview in true A4 size, verify, and download or print A4 PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorMode(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-12">
              {/* LEFT 6 COLS: Full Editable Form + Mobile Auto-Fill */}
              <div className="space-y-4 text-xs lg:col-span-6">
                {editorMode === "create" && (
                  <div className="space-y-3 rounded-2xl border border-[#E2ECEF] bg-[#E6F7FA]/60 p-3.5">
                    <div>
                      <label className="flex items-center gap-1.5 font-extrabold text-[#0B5D6B]">
                        <Smartphone className="h-3.5 w-3.5" />
                        Customer Mobile Number (Auto-Fill Customer &amp; KYC Details) *
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          type="tel"
                          autoFocus
                          value={mobileLookupInput}
                          onChange={(e) => handleMobileNumberInputChange(e.target.value, "top")}
                          placeholder="Type 10-digit mobile (e.g. 9876543210) to auto-fill..."
                          className="flex-1 rounded-xl border border-[#45C4D6] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#0F172A] focus:border-[#0B5D6B] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void lookupCustomerByMobile(mobileLookupInput, true)}
                          className="rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95"
                        >
                          Lookup
                        </button>
                        {(mobileLookupInput || meta.clientName) && (
                          <button
                            type="button"
                            onClick={openCreateModal}
                            className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {mobileLookupState.status !== "idle" && (
                        <p
                          className={`mt-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                            mobileLookupState.status === "found"
                              ? "border border-[#059669]/30 bg-[#ECFDF5] text-[#059669]"
                              : mobileLookupState.status === "searching"
                                ? "border border-[#E2ECEF] bg-[#E6F7FA] text-[#084853]"
                                : "border border-[#E11D48]/30 bg-[#FFF1F2] text-[#E11D48]"
                          }`}
                        >
                          {mobileLookupState.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="font-bold text-[#475569]">
                        Or Pick From Existing Clients ({clients.length})
                      </label>
                      <select
                        value={selectedClientId}
                        onChange={(e) => handleSelectClientForCreate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 font-semibold"
                      >
                        <option value="">-- Enter mobile above or pick a saved client --</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.fullName} ({c.registrationId}) · {c.mobile}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="font-bold text-[#475569]">
                    Choose Invoice Template Layout (All include Your Company Header)
                  </label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                    {TEMPLATE_OPTIONS.map((tpl) => (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => setTemplateKey(tpl.key)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          templateKey === tpl.key
                            ? `${tpl.accent} ring-2 ring-[#0B5D6B]`
                            : "border-[#E2ECEF] bg-white hover:bg-[#F4FAFB]"
                        }`}
                      >
                        <p className="font-extrabold text-[#0F172A]">{tpl.title}</p>
                        <p className="mt-0.5 text-[10px] text-[#475569]">{tpl.subtitle}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="font-bold text-[#475569]">Invoice Number</label>
                    <input
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      placeholder="Auto INV-YC-YYYY-NNNN"
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Invoice / Payment Date *</label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">SAC Code</label>
                    <input
                      value={meta.sacCode || "997158"}
                      onChange={(e) => setMeta({ ...meta, sacCode: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-bold text-[#475569]">Client / Billing Name *</label>
                    <input
                      value={meta.clientName || ""}
                      onChange={(e) => setMeta({ ...meta, clientName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Registration ID</label>
                    <input
                      value={meta.registrationId || ""}
                      onChange={(e) => setMeta({ ...meta, registrationId: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Client Email *</label>
                    <input
                      value={meta.clientEmail || ""}
                      onChange={(e) => setMeta({ ...meta, clientEmail: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Client Mobile *</label>
                    <input
                      value={meta.clientMobile || ""}
                      onChange={(e) => handleMobileNumberInputChange(e.target.value, "field")}
                      placeholder="10-digit mobile triggers auto-fill"
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="font-bold text-[#475569]">
                      Customer Billing Address (Auto-filled from KYC if available)
                    </label>
                    <textarea
                      rows={2}
                      value={meta.billingAddress || ""}
                      onChange={(e) => setMeta({ ...meta, billingAddress: e.target.value })}
                      placeholder="Full address with State & PIN"
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <div>
                      <label className="font-bold text-[#475569]">Client GSTIN (Opt.)</label>
                      <input
                        value={meta.clientGstin || ""}
                        onChange={(e) => setMeta({ ...meta, clientGstin: e.target.value.toUpperCase() })}
                        placeholder="09AAAAA0000A1Z5"
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-1.5 font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#475569]">Place of Supply</label>
                      <input
                        value={meta.placeOfSupply || ""}
                        onChange={(e) => setMeta({ ...meta, placeOfSupply: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-1.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-bold text-[#475569]">Service / Advisory Plan Description</label>
                    <input
                      value={meta.packageName || ""}
                      onChange={(e) => setMeta({ ...meta, packageName: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Duration</label>
                    <input
                      value={meta.durationLabel || ""}
                      onChange={(e) => setMeta({ ...meta, durationLabel: e.target.value })}
                      placeholder="e.g. 2 Months, 3 Months + 15 Days"
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="font-bold text-[#475569]">Base Fee (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={baseAmount}
                      onChange={(e) => recalcTotals(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">GST 18% (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={gstAmount}
                      onChange={(e) => recalcTotals(baseAmount, e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Discount (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={discountAmount}
                      onChange={(e) => {
                        setDiscountAmount(e.target.value);
                        recalcTotals(baseAmount, gstAmount, e.target.value);
                      }}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Grand Total (₹)</label>
                    <input
                      type="number"
                      step="any"
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#45C4D6] bg-[#E6F7FA] px-3 py-2 font-extrabold text-[#0B5D6B]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="font-bold text-[#475569]">Payment Mode</label>
                    <input
                      value={meta.paymentMode || ""}
                      onChange={(e) => setMeta({ ...meta, paymentMode: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Payment Source</label>
                    <input
                      value={meta.paymentSource || ""}
                      onChange={(e) => setMeta({ ...meta, paymentSource: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#475569]">Transaction Ref</label>
                    <input
                      value={meta.transactionRef || ""}
                      onChange={(e) => setMeta({ ...meta, transactionRef: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-[#475569]">Custom Notes / Remarks on Invoice</label>
                  <input
                    value={meta.notes || ""}
                    onChange={(e) => setMeta({ ...meta, notes: e.target.value })}
                    placeholder="Optional notes printed at bottom of invoice"
                    className="mt-1 w-full rounded-xl border border-[#E2ECEF] px-3 py-2"
                  />
                </div>
              </div>

              {/* RIGHT 6 COLS: Live A4 Size (210mm x 297mm) Sheet Preview */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-[#F4FAFB] p-4 lg:col-span-6">
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-extrabold tracking-wider text-[#475569] uppercase">
                        Live A4 Size Preview ({templateKey})
                      </p>
                      <p className="text-[10px] font-semibold text-[#64748B]">
                        Exact ISO A4 portrait proportions (210 × 297 mm)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFullA4Zoom(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2ECEF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:bg-[#F4FAFB]"
                      >
                        <Maximize2 className="h-3 w-3" /> Full A4 View
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintA4}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#45C4D6] bg-[#E6F7FA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                      >
                        <Printer className="h-3 w-3" /> Print A4
                      </button>
                    </div>
                  </div>

                  <InvoiceA4Sheet
                    templateKey={templateKey}
                    invoiceNumber={invoiceNumber}
                    paymentDate={paymentDate}
                    sacCode={meta.sacCode}
                    placeOfSupply={meta.placeOfSupply}
                    clientName={meta.clientName}
                    registrationId={meta.registrationId}
                    clientMobile={meta.clientMobile}
                    clientEmail={meta.clientEmail}
                    billingAddress={meta.billingAddress}
                    clientGstin={meta.clientGstin}
                    panMasked={mobileLookupState.panMasked}
                    packageName={meta.packageName}
                    durationLabel={meta.durationLabel}
                    paymentMode={meta.paymentMode}
                    paymentSource={meta.paymentSource}
                    transactionRef={meta.transactionRef}
                    baseAmount={Number(baseAmount || 0)}
                    gstAmount={Number(gstAmount || 0)}
                    discountAmount={Number(discountAmount || 0)}
                    totalAmount={Number(totalAmount || 0)}
                    notes={meta.notes}
                    isVerified={editingIsVerified}
                    compactScale
                    printable={!fullA4Zoom}
                  />
                </div>

                <div className="mt-4 space-y-2 border-t border-[#E2ECEF] pt-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={saveEditor}
                    className="w-full rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    {busy
                      ? "Saving & Building PDF..."
                      : editorMode === "create"
                        ? "Create Invoice (Pending Verification)"
                        : "Save All Edits & Rebuild Logo PDF"}
                  </button>
                  {editorMode === "edit" && editingId && (
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`/api/admin/invoices?format=pdf&id=${encodeURIComponent(editingId)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E2ECEF] bg-white py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4FAFB]"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                      <a
                        href={`/api/admin/invoices?format=xlsx&id=${encodeURIComponent(editingId)}`}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#45C4D6] bg-[#E6F7FA] py-2 text-xs font-bold text-[#0B5D6B] hover:bg-[#E6F7FA]"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                      </a>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runInvoiceAction(editingId, "verify_and_send")}
                        className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B5D6B] py-2.5 text-xs font-bold text-white hover:bg-[#084853]"
                      >
                        <Send className="h-3.5 w-3.5" /> Verify &amp; Send Invoice Email to Customer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Scale A4 Sheet Lightbox (210mm x 297mm / 794px width) */}
      {editorMode && fullA4Zoom && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center overflow-y-auto bg-slate-900/25 p-4 sm:p-6">
          <div className="mb-4 flex w-full max-w-[794px] items-center justify-between rounded-xl bg-white px-4 py-2.5 shadow-lg">
            <div>
              <p className="text-sm font-extrabold text-[#0F172A]">
                Full A4 Size Invoice Preview (210 × 297 mm)
              </p>
              <p className="text-[11px] text-[#64748B]">
                {templateKey} Layout · Print or export matches this exact A4 sheet
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrintA4}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save A4 PDF
              </button>
              <button
                type="button"
                onClick={() => setFullA4Zoom(false)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2ECEF] bg-white px-3 py-2 text-xs font-bold text-[#475569] hover:bg-[#F4FAFB]"
              >
                <X className="h-3.5 w-3.5" /> Close Full View
              </button>
            </div>
          </div>
          <InvoiceA4Sheet
            templateKey={templateKey}
            invoiceNumber={invoiceNumber}
            paymentDate={paymentDate}
            sacCode={meta.sacCode}
            placeOfSupply={meta.placeOfSupply}
            clientName={meta.clientName}
            registrationId={meta.registrationId}
            clientMobile={meta.clientMobile}
            clientEmail={meta.clientEmail}
            billingAddress={meta.billingAddress}
            clientGstin={meta.clientGstin}
            panMasked={mobileLookupState.panMasked}
            packageName={meta.packageName}
            durationLabel={meta.durationLabel}
            paymentMode={meta.paymentMode}
            paymentSource={meta.paymentSource}
            transactionRef={meta.transactionRef}
            baseAmount={Number(baseAmount || 0)}
            gstAmount={Number(gstAmount || 0)}
            discountAmount={Number(discountAmount || 0)}
            totalAmount={Number(totalAmount || 0)}
            notes={meta.notes}
            isVerified={editingIsVerified}
            printable={true}
          />
        </div>
      )}
    </AdminShell>
  );
}
