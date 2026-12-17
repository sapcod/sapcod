"use client";

import React from "react";

/**
 * Flat Teal & Cyan/Mint page header for Admin consoles supporting Light & Dark themes (zero gradients).
 */
export function AdminPageHeader({
  title,
  badge,
  badgePulse = false,
  description,
  actions,
}: {
  title: React.ReactNode;
  badge?: React.ReactNode;
  badgePulse?: boolean;
  description: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] px-4 py-4 shadow-xs sm:px-6 sm:py-5">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#0B5D6B]"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex h-7 w-1.5 rounded-full bg-[#45C4D6]"
              aria-hidden="true"
            />
            <h1 className="text-xl font-black tracking-tight text-[#0F172A] sm:text-2xl">
              {title}
            </h1>
            {badge ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-3 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
                {badgePulse && (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669]" />
                )}
                {badge}
              </span>
            ) : null}
          </div>
          <p className="mt-1 pl-4 text-xs font-medium text-[#64748B] sm:text-sm">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
