"use client";

import React from "react";

interface BrandLogoProps {
  /** Kept for API compatibility; renders cleanly in Institutional FinTech Light theme */
  tone?: "light" | "dark";
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  showDemoBadge?: boolean;
  className?: string;
}

export function BrandLogo({
  subtitle,
  size = "md",
  showDemoBadge = true,
  className = "",
}: BrandLogoProps) {
  const markSizes =
    size === "sm"
      ? "h-8 w-8 rounded-lg text-xs"
      : size === "lg"
        ? "h-11 w-11 rounded-xl text-base"
        : "h-9 w-9 rounded-xl text-sm";

  const titleClass =
    size === "sm"
      ? "text-sm font-black tracking-tight"
      : size === "lg"
        ? "text-xl font-black tracking-tight"
        : "text-base font-black tracking-tight";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Flat Coastal Oceanic Teal & Mint Monogram Badge (Zero Gradients) */}
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-[#E2ECEF] bg-[#F4FAFB] font-black shadow-2xs ${markSizes}`}
        aria-hidden="true"
      >
        <span className="absolute inset-x-0 top-0 h-1 bg-[#0B5D6B]" />
        <span className="absolute inset-x-0 bottom-0 h-1 bg-[#45C4D6]" />
        <span className="relative z-10 flex items-center justify-center leading-none tracking-tighter">
          <span className="text-[#0F172A]">Y</span>
          <span className="text-[#0B5D6B]">C</span>
        </span>
      </span>

      {/* Solid Typographic Wordmark */}
      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-1.5">
          <span className={`${titleClass} text-[#0F172A]`}>
            Your <span className="text-[#0B5D6B]">Company</span>
          </span>
          {showDemoBadge && (
            <span className="rounded-full border border-[#45C4D6]/40 bg-[#E6F7FA] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#0B5D6B] uppercase">
              DEMO
            </span>
          )}
        </span>
        {subtitle && (
          <span className="mt-1 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
