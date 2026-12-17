"use client";

import React from "react";

export interface TelemetryTile {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: "emerald" | "amber" | "sky" | "cyan" | "rose" | "purple" | "orange";
}

/**
 * Shared Institutional FinTech Light KPI Telemetry Strip across all Admin & Client consoles.
 * Zero dark backgrounds and zero gradients.
 */
const TILE_TONE_CLASSES: Record<
  "emerald" | "amber" | "rose" | "blue" | "slate",
  { box: string; label: string; sub: string }
> = {
  emerald: {
    box: "border-[#059669]/25 bg-[#ECFDF5]",
    label: "text-[#059669]",
    sub: "text-[#059669]",
  },
  amber: {
    box: "border-[#E11D48]/25 bg-[#FFF1F2]",
    label: "text-[#E11D48]",
    sub: "text-[#E11D48]",
  },
  rose: {
    box: "border-[#E11D48]/25 bg-[#FFF1F2]",
    label: "text-[#E11D48]",
    sub: "text-[#E11D48]",
  },
  blue: {
    box: "border-[#45C4D6]/35 bg-[#E6F7FA]",
    label: "text-[#0B5D6B]",
    sub: "text-[#475569]",
  },
  slate: {
    box: "border-[#E2ECEF] bg-[#F4FAFB]",
    label: "text-[#475569]",
    sub: "text-[#64748B]",
  },
};

export function AdminTelemetryStrip({ tiles }: { tiles: TelemetryTile[] }) {
  const colsClass =
    tiles.length >= 5
      ? "lg:grid-cols-5"
      : tiles.length === 3
        ? "lg:grid-cols-3"
        : "lg:grid-cols-4";

  return (
    <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] p-4 shadow-xs sm:p-5">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#0B5D6B]"
        aria-hidden="true"
      />
      <div className={`relative grid grid-cols-2 gap-3 sm:gap-4 ${colsClass}`}>
        {tiles.map((t, idx) => {
          const toneKey =
            t.accent === "emerald"
              ? "emerald"
              : t.accent === "amber" || t.accent === "orange"
                ? "amber"
                : t.accent === "rose"
                  ? "rose"
                  : t.accent === "sky" || t.accent === "cyan" || t.accent === "purple"
                    ? "blue"
                    : idx % 2 === 0
                      ? "blue"
                      : "slate";
          const tone = TILE_TONE_CLASSES[toneKey];
          const isLastOddMobile =
            tiles.length % 2 === 1 && idx === tiles.length - 1 ? "col-span-2 lg:col-span-1" : "";

          return (
            <div
              key={`${idx}-${t.label}`}
              className={`rounded-xl border p-3.5 ${tone.box} ${isLastOddMobile}`}
            >
              <p
                className={`text-[10px] font-extrabold tracking-wider uppercase sm:text-[11px] ${tone.label}`}
              >
                {t.label}
              </p>
              <div className="mt-1.5 text-lg font-black tracking-tight text-slate-900 tabular-nums sm:text-2xl">
                {t.value}
              </div>
              {t.sub ? (
                <p className={`mt-1 text-[10px] font-medium sm:text-[11px] ${tone.sub}`}>
                  {t.sub}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
