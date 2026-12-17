"use client";

import React from "react";

const STATUS_STYLE_MAP: Record<string, { badge: string; dot: string }> = {
  // Positive / Verified / Completed / Profit (--state-success: #059669 on #ECFDF5)
  ACTIVE: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  SIGNED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  PAID: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  VERIFIED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  COMPLETED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  KYC_COMPLETED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  KYC_EXISTING_FOUND: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  AGREEMENT_SIGNED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  APPROVED_BY_ADMIN: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  CUSTOMER_VERIFIED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  PAN_VERIFIED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  TARGET_1_HIT: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  TARGET_2_HIT: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  PROFIT_BOOKED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  PARTIAL_PROFIT: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  COMPLIANT: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  VALID: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  FILED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },
  PUBLISHED: {
    badge: "bg-[#ECFDF5] text-[#059669] ring-1 ring-inset ring-[#059669]/25",
    dot: "bg-[#059669]",
  },

  // In-Flight / Live / Dispatched (Primary Teal #0B5D6B on Active Tint #E6F7FA)
  LIVE: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#45C4D6]",
  },
  ACTIVE_OPEN: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#45C4D6]",
  },
  FOLLOW_UP: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  TRAILING_SL: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  DISPATCHED: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  SENT: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  NEW_REGISTRATION: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  ONBOARDING_LINK_SENT: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  AGREEMENT_GENERATED: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  AGREEMENT_SENT_FOR_SIGNING: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  SENT_FOR_SIGNING: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },
  GENERATED: {
    badge: "bg-[#E6F7FA] text-[#0B5D6B] ring-1 ring-inset ring-[#45C4D6]/40",
    dot: "bg-[#0B5D6B]",
  },

  // Warning / Error / Inactive Pill (--state-error: #E11D48 on #FFF1F2)
  ACTION_REQUIRED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  EXPIRING_SOON: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  TEST_MODE: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  SANDBOX: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  TEST_VERIFIED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  PARTIAL: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  PENDING: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  PENDING_ADMIN_REVIEW: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  PAN_PENDING: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  NEW_KYC_IN_PROGRESS: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  PENDING_MANUAL_VERIFICATION: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  ACTIVATION_PENDING: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  OVERDUE: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  PARTIAL_LOSS: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  SL_HIT: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  REJECTED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  FAILED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  SUSPENDED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  NOT_CONFIGURED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  EXPIRED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },
  CANCELLED: {
    badge: "bg-[#FFF1F2] text-[#E11D48] ring-1 ring-inset ring-[#E11D48]/25",
    dot: "bg-[#E11D48]",
  },

  // Muted Subtle Neutral / Breakeven
  NOT_SET: {
    badge: "bg-[#F4FAFB] text-[#475569] ring-1 ring-inset ring-[#E2ECEF]",
    dot: "bg-[#64748B]",
  },
  COST_TO_COST: {
    badge: "bg-[#F4FAFB] text-[#475569] ring-1 ring-inset ring-[#E2ECEF]",
    dot: "bg-[#64748B]",
  },
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const clean = status || "UNKNOWN";
  const style = STATUS_STYLE_MAP[clean] || {
    badge: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20",
    dot: "bg-slate-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {clean.replace(/_/g, " ")}
    </span>
  );
}
