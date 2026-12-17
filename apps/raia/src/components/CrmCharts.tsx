"use client";

import React from "react";

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  sublabel?: string;
  color: string;
}

export function InteractiveDonutChart({
  title,
  subtitle,
  slices,
  centerValue,
  centerLabel,
  activeKey,
  onSelect,
}: {
  title: string;
  subtitle?: string;
  slices: DonutSlice[];
  centerValue: string | number;
  centerLabel: string;
  activeKey?: string;
  onSelect?: (key: string) => void;
}) {
  const total = slices.reduce((s, item) => s + item.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const cumulative = slices.reduce<Array<DonutSlice & { dash: number; offset: number }>>(
    (acc, sl) => {
      const priorSum = acc.reduce((sum, item) => sum + item.value, 0);
      const frac = total > 0 ? sl.value / total : 0;
      const dash = frac * circumference;
      const offset = total > 0 ? -((priorSum / total) * circumference) : 0;
      acc.push({ ...sl, dash, offset });
      return acc;
    },
    [],
  );

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] p-5 shadow-xs">
      <div>
        <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-[#64748B]">{subtitle}</p>}
      </div>

      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="var(--surface-border)"
              strokeWidth="18"
            />
            {total > 0 &&
              cumulative.map((sl) => {
                const isSelected = activeKey && activeKey !== "ALL" && activeKey === sl.key;
                const dimmed = activeKey && activeKey !== "ALL" && activeKey !== sl.key;
                return (
                  <circle
                    key={sl.key}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="transparent"
                    stroke={sl.color}
                    strokeWidth={isSelected ? "22" : "18"}
                    strokeDasharray={`${sl.dash} ${circumference}`}
                    strokeDashoffset={sl.offset}
                    opacity={dimmed ? 0.35 : 1}
                    className={onSelect ? "cursor-pointer transition-all duration-200" : ""}
                    onClick={() => onSelect?.(sl.key)}
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-extrabold text-[#0F172A]">{centerValue}</span>
            <span className="text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
              {centerLabel}
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-1.5">
          {slices.map((sl) => {
            const pct = total > 0 ? Math.round((sl.value / total) * 100) : 0;
            const isActive = activeKey === sl.key;
            return (
              <button
                key={sl.key}
                type="button"
                onClick={() => onSelect?.(sl.key)}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                  isActive
                    ? "bg-[#E6F7FA] ring-1 ring-[#0B5D6B]"
                    : "hover:bg-[#F4FAFB]"
                }`}
              >
                <span className="flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: sl.color }}
                  />
                  <span className="truncate">{sl.label}</span>
                </span>
                <span className="ml-2 shrink-0 text-[11px] font-bold text-[#0F172A]">
                  {sl.value} ({pct}%)
                  {sl.sublabel ? (
                    <span className="ml-1 font-normal text-[#64748B]">{sl.sublabel}</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface ColumnBarItem {
  key: string;
  label: string;
  count: number;
  amount: number;
  color: string;
  filterKey?: string;
}

export function ClosingColumnGraph({
  title,
  subtitle,
  bars,
  activeFilter,
  onSelect,
}: {
  title: string;
  subtitle?: string;
  bars: ColumnBarItem[];
  activeFilter?: string;
  onSelect?: (filterKey: string) => void;
}) {
  const maxCount = Math.max(1, ...bars.map((b) => b.count));

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] p-5 shadow-xs">
      <div>
        <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-[#64748B]">{subtitle}</p>}
      </div>

      <div className="mt-5 grid grid-cols-5 items-end gap-2 pt-2">
        {bars.map((b) => {
          const heightPct = b.count > 0 ? Math.max(18, Math.round((b.count / maxCount) * 100)) : 6;
          const isActive = b.filterKey && activeFilter === b.filterKey;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => b.filterKey && onSelect?.(b.filterKey)}
              className={`group flex flex-col items-center rounded-xl p-1.5 transition ${
                isActive ? "bg-[#E6F7FA] ring-1 ring-[#0B5D6B]" : "hover:bg-[#F4FAFB]"
              }`}
            >
              <span className="text-[10px] font-extrabold text-[#0F172A]">
                ₹{b.amount >= 1000 ? `${(b.amount / 1000).toFixed(1)}k` : b.amount}
              </span>
              <div className="mt-1 flex h-28 w-full items-end justify-center px-1.5">
                <div
                  className="w-full max-w-[34px] rounded-t-lg transition-all duration-300 group-hover:opacity-90"
                  style={{ height: `${heightPct}%`, backgroundColor: b.color }}
                />
              </div>
              <span className="mt-1.5 text-xs font-extrabold text-[#0F172A]">{b.count}</span>
              <span className="mt-0.5 line-clamp-2 text-center text-[10px] font-medium leading-tight text-[#64748B]">
                {b.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LeadTrendAreaGraph({
  title,
  subtitle,
  points,
}: {
  title: string;
  subtitle?: string;
  points: Array<{ label: string; count: number; value: number }>;
}) {
  const w = 360;
  const h = 115;
  const padX = 16;
  const padY = 14;
  const maxVal = Math.max(1, ...points.map((p) => p.count));

  const coords = points.map((p, idx) => {
    const x =
      points.length > 1
        ? padX + (idx / (points.length - 1)) * (w - padX * 2)
        : w / 2;
    const y = h - padY - (p.count / maxVal) * (h - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${h - padY} L ${coords[0].x} ${h - padY} Z`
      : "";

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2ECEF] bg-[#FFFFFF] p-5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-[#64748B]">{subtitle}</p>}
        </div>
        <span className="rounded-full bg-[#E6F7FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D6B]">
          {points.reduce((s, p) => s + p.count, 0)} leads (7d)
        </span>
      </div>

      <div className="mt-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full overflow-visible">
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const gy = h - padY - frac * (h - padY * 2);
            return (
              <line
                key={frac}
                x1={padX}
                y1={gy}
                x2={w - padX}
                y2={gy}
                stroke="var(--surface-border)"
                strokeDasharray="3 3"
              />
            );
          })}
          {areaPath && <path d={areaPath} fill="#45C4D6" fillOpacity="0.16" />}
          {linePath && (
            <path d={linePath} fill="none" stroke="#0B5D6B" strokeWidth="2.5" strokeLinecap="round" />
          )}
          {coords.map((c) => (
            <g key={c.label}>
              <circle cx={c.x} cy={c.y} r="4" fill="var(--surface-card)" stroke="#45C4D6" strokeWidth="2.5" />
              <text
                x={c.x}
                y={c.y - 8}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="var(--text-main)"
              >
                {c.count}
              </text>
            </g>
          ))}
        </svg>

        <div className="mt-1 flex justify-between px-1 text-[10px] font-medium text-[#64748B]">
          {points.map((p) => (
            <span key={p.label}>{p.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
