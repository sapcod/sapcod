"use client";

import React from "react";
import { BrandLogo } from "@/components/BrandLogo";

export type InvoiceTemplateLayout = "CLASSIC" | "EMERALD" | "MINIMAL";

export interface InvoiceA4SheetProps {
  templateKey: InvoiceTemplateLayout;
  invoiceNumber?: string;
  paymentDate: string;
  sacCode?: string;
  placeOfSupply?: string;
  clientName?: string;
  registrationId?: string;
  clientMobile?: string;
  clientEmail?: string;
  billingAddress?: string;
  clientGstin?: string;
  panMasked?: string | null;
  packageName?: string;
  durationLabel?: string;
  paymentMode?: string;
  paymentSource?: string;
  transactionRef?: string;
  baseAmount: number;
  gstAmount: number;
  discountAmount?: number;
  totalAmount: number;
  notes?: string;
  isVerified?: boolean;
  compactScale?: boolean;
  printable?: boolean;
}

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function InvoiceA4Sheet({
  templateKey,
  invoiceNumber,
  paymentDate,
  sacCode = "997158",
  placeOfSupply = "Uttar Pradesh (09)",
  clientName,
  registrationId,
  clientMobile,
  clientEmail,
  billingAddress,
  clientGstin,
  panMasked,
  packageName = "Research Advisory Service",
  durationLabel,
  paymentMode = "Online",
  paymentSource,
  transactionRef,
  baseAmount,
  gstAmount,
  discountAmount = 0,
  totalAmount,
  notes,
  isVerified = false,
  compactScale = false,
  printable = false,
}: InvoiceA4SheetProps) {
  const safeGst = Math.max(0, Number(gstAmount || 0));
  const cgst = Number((safeGst / 2).toFixed(2));
  const sgst = Number((safeGst - cgst).toFixed(2));
  const safeBase = Math.max(0, Number(baseAmount || 0));
  const safeDiscount = Math.max(0, Number(discountAmount || 0));
  const safeTotal = Math.max(0, Number(totalAmount || 0));

  return (
    <div
      className={`${printable ? "invoice-a4-print-root" : ""} relative mx-auto flex aspect-[210/297] w-full flex-col justify-between overflow-hidden rounded-lg border border-slate-300 bg-white text-slate-900 shadow-md ${
        compactScale ? "p-4 text-[10px] sm:p-5 sm:text-[10.5px]" : "max-w-[794px] p-8 text-xs sm:p-10"
      }`}
    >
      {/* Top + Middle Document Flow */}
      <div className="space-y-3.5">
        {/* 1. Header Layout per Chosen Company-Logo Template */}
        {templateKey === "EMERALD" ? (
          <div className="flex items-center justify-between rounded-xl border border-[#45C4D6]/40 border-t-4 border-t-[#0B5D6B] bg-[#E6F7FA] p-4 text-[#0F172A]">
            <div className="flex items-center gap-3">
              <div className="shrink-0 rounded-lg border border-[#E2ECEF] bg-white p-1.5 shadow-2xs">
                <BrandLogo tone="light" size="sm" showDemoBadge={false} />
              </div>
              <div>
                <p className={compactScale ? "text-xs font-extrabold text-[#0F172A]" : "text-sm font-extrabold text-[#0F172A]"}>
                  YOUR COMPANY (ADVISORY DESK)
                </p>
                <p className="text-[9.5px] font-semibold text-[#0B5D6B]">
                  Client Onboarding, Research &amp; Advisory Portal
                </p>
                <p className="text-[9px] text-[#475569]">Noida, Uttar Pradesh · yourcompany.com</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase">Tax Invoice</p>
              <p className="font-mono text-xs font-extrabold text-[#0F172A]">
                {invoiceNumber || "AUTO-SERIAL"}
              </p>
              <span className="mt-1 inline-block rounded border border-[#45C4D6]/50 bg-white px-1.5 py-0.5 text-[9px] font-bold text-[#0B5D6B]">
                A4 · 210×297mm
              </span>
            </div>
          </div>
        ) : templateKey === "MINIMAL" ? (
          <div className="border-b-2 border-[#0B5D6B] pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogo tone="light" size="sm" showDemoBadge={false} />
                <div>
                  <p className="text-xs font-extrabold text-[#0F172A]">YOUR COMPANY</p>
                  <p className="text-[9.5px] text-[#64748B]">
                    Research &amp; Advisory Portal · yourcompany.com · Noida, UP
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-black tracking-tight text-[#0F172A]">TAX INVOICE</p>
                <p className="font-mono text-[11px] font-bold text-[#0B5D6B]">
                  #{invoiceNumber || "AUTO-SERIAL"}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-[#F4FAFB] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogo tone="light" size="sm" showDemoBadge={false} />
                <div>
                  <p className="text-xs font-extrabold text-[#0F172A]">YOUR COMPANY</p>
                  <p className="text-[9.5px] text-[#475569]">
                    Research &amp; Advisory Desk (yourcompany.com) · Noida, UP
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-extrabold text-[#0B5D6B]">TAX INVOICE</p>
                <p className="font-mono text-[11px] font-bold text-[#0F172A]">
                  {invoiceNumber || "AUTO-SERIAL"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 2. Billed To & Invoice Details Grid */}
        <div className="grid grid-cols-12 gap-3 rounded-xl border border-[#E2ECEF] p-3">
          <div className="col-span-7 space-y-0.5 pr-2">
            <p className="text-[9px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              Billed To (Client Details)
            </p>
            <p className="text-[11.5px] font-extrabold text-[#0F172A]">
              {clientName || "Customer Name Pending"}
            </p>
            <p className="text-[#475569]">
              Mobile: <span className="font-semibold text-[#0F172A]">{clientMobile || "—"}</span>
              {registrationId ? (
                <>
                  {" · "}Reg ID: <span className="font-mono font-semibold">{registrationId}</span>
                </>
              ) : null}
            </p>
            <p className="truncate text-[#475569]">Email: {clientEmail || "—"}</p>
            <p className="leading-snug text-[#475569]">
              Address: {billingAddress || "Address pending KYC update"}
            </p>
            <div className="flex flex-wrap gap-3 pt-0.5">
              {clientGstin && (
                <p className="font-mono text-[9.5px] font-bold text-[#0F172A]">GSTIN: {clientGstin}</p>
              )}
              {panMasked && (
                <p className="font-mono text-[9.5px] font-semibold text-[#475569]">PAN: {panMasked}</p>
              )}
            </div>
          </div>

          <div className="col-span-5 space-y-0.5 border-l border-[#E2ECEF] pl-3 text-right">
            <p className="text-[9px] font-extrabold tracking-wider text-[#0B5D6B] uppercase">
              Invoice Details
            </p>
            <p className="text-slate-700">
              Invoice Date: <strong className="text-slate-900">{paymentDate || "—"}</strong>
            </p>
            <p className="text-slate-700">
              Place of Supply: <strong>{placeOfSupply || "Uttar Pradesh (09)"}</strong>
            </p>
            <p className="text-slate-700">
              SAC Code: <span className="font-mono font-semibold">{sacCode || "997158"}</span>
            </p>
            <p className="text-slate-700">
              Mode: <strong>{paymentMode || "Online"}</strong>
              {paymentSource ? ` (${paymentSource})` : ""}
            </p>
            {transactionRef && (
              <p className="truncate font-mono text-[9.5px] text-slate-600">Ref: {transactionRef}</p>
            )}
          </div>
        </div>

        {/* 3. Line Items Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-[9.5px] font-bold tracking-wide text-slate-800 uppercase">
            <span className="col-span-6">Description of Advisory Service</span>
            <span className="col-span-2 text-center">SAC</span>
            <span className="col-span-1 text-center">Qty</span>
            <span className="col-span-3 text-right">Taxable (INR)</span>
          </div>
          <div className="grid grid-cols-12 items-center border-t border-slate-100 px-3 py-2.5 text-slate-800">
            <span className="col-span-6 pr-2 font-semibold">
              {packageName || "Research Advisory Service"}
              {durationLabel ? ` (${durationLabel})` : ""}
            </span>
            <span className="col-span-2 text-center font-mono text-slate-600">{sacCode || "997158"}</span>
            <span className="col-span-1 text-center text-slate-600">1</span>
            <span className="col-span-3 text-right font-bold tabular-nums">{formatInr(safeBase)}</span>
          </div>
        </div>

        {/* 4. Totals Summary */}
        <div className="flex justify-end">
          <div className="w-full max-w-[270px] space-y-1 rounded-xl border border-[#E2ECEF] bg-[#F4FAFB] p-3">
            <div className="flex justify-between text-[#475569]">
              <span>Taxable Base Fee</span>
              <span className="font-semibold tabular-nums text-[#0F172A]">{formatInr(safeBase)}</span>
            </div>
            {safeDiscount > 0 && (
              <div className="flex justify-between text-[#059669]">
                <span>Discount</span>
                <span className="font-semibold tabular-nums">- {formatInr(safeDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#475569]">
              <span>CGST (9%)</span>
              <span className="font-semibold tabular-nums text-[#0F172A]">{formatInr(cgst)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>SGST (9%)</span>
              <span className="font-semibold tabular-nums text-[#0F172A]">{formatInr(sgst)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E2ECEF] pt-1 text-[#0F172A]">
              <span>Total GST (18%)</span>
              <span className="font-bold tabular-nums">{formatInr(safeGst)}</span>
            </div>
            <div className="flex justify-between rounded-lg bg-[#E6F7FA] px-2 py-1.5 text-[11.5px] font-extrabold text-[#0B5D6B]">
              <span>Grand Total (INR)</span>
              <span className="tabular-nums">{formatInr(safeTotal)}</span>
            </div>
          </div>
        </div>

        {notes ? (
          <div className="rounded-lg border border-[#E2ECEF] bg-[#F4FAFB] px-3 py-2 text-[9.5px] text-[#475569]">
            <strong className="text-[#0F172A]">Remarks: </strong>
            {notes}
          </div>
        ) : null}
      </div>

      {/* Bottom A4 Footer pinned to Page Base */}
      <div className="mt-4 space-y-2 border-t border-[#E2ECEF] pt-3">
        <div className="flex items-end justify-between gap-4">
          <div className="text-[9px] leading-relaxed text-[#64748B]">
            <p className="font-semibold text-[#475569]">Terms &amp; Disclosures</p>
            <p>Subject to Noida jurisdiction. Computer-generated GST tax invoice.</p>
            <p>Investment in securities market are subject to market risks.</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-[#0F172A]">
              For YOUR COMPANY
            </p>
            <p className="text-[9px] text-[#64748B]">Advisory Desk · yourcompany.com</p>
            <p className="mt-2 inline-block rounded border border-[#059669]/25 bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-bold text-[#059669]">
              {isVerified ? "Admin Verified Tax Invoice" : "Authorized Signatory"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
