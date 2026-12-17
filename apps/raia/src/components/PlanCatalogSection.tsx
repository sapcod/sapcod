"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { SerializedPackageView } from "@/lib/package-utils";
import { ArrowRight, CheckCircle2, Sparkles, CalendarClock } from "lucide-react";

export function PlanCatalogSection({ packages }: { packages: SerializedPackageView[] }) {
  const [segmentFilter, setSegmentFilter] = useState<string>("ALL");
  const [selectedDurations, setSelectedDurations] = useState<Record<string, string>>({});

  const segments = useMemo(() => {
    const uniq = Array.from(new Set(packages.map((p) => p.segment).filter(Boolean)));
    return ["ALL", ...uniq];
  }, [packages]);

  const filtered = useMemo(() => {
    if (segmentFilter === "ALL") return packages;
    return packages.filter((p) => p.segment === segmentFilter);
  }, [packages, segmentFilter]);

  return (
    <section id="plans" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7FA] px-3 py-1 text-xs font-bold tracking-wider text-[#0B5D6B] uppercase ring-1 ring-[#E2ECEF]">
            <Sparkles className="h-3.5 w-3.5 text-[#0B5D6B]" /> Transparent Demo Pricing
          </span>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
            Research Advisory <span className="text-[#0B5D6B]">Demo Plans</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base">
            Choose your preferred market segment and select 1, 3, 6, or 12 months from the tenure dropdown to preview exact subscription fees before registering.
          </p>
        </div>

        {/* Segment Filter Pills */}
        {segments.length > 2 && (
          <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
            {segments.map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setSegmentFilter(seg)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  segmentFilter === seg
                    ? "bg-[#0B5D6B] text-white shadow-sm"
                    : "border border-[#E2ECEF] bg-white text-[#475569] hover:border-[#45C4D6] hover:text-[#0F172A]"
                }`}
              >
                {seg === "ALL" ? "All Segments" : seg}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-[#E2ECEF] bg-white p-12 text-center text-sm text-[#64748B]">
          No research advisory plans available in this category yet.
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((pkg) => {
            const enabledTiers = pkg.tiers.filter((t) => t.enabled && t.price > 0);
            const fallbackTier = {
              months: 1,
              label: pkg.durationLabel,
              price: pkg.baseFee,
              enabled: true,
            };
            const tierOptions = enabledTiers.length > 0 ? enabledTiers : [fallbackTier];
            const selectedLabel = selectedDurations[pkg.id] ?? tierOptions[0].label;
            const currentTier =
              tierOptions.find((t) => t.label === selectedLabel) || tierOptions[0];

            const gstAmount = Math.round(currentTier.price * (pkg.gstRate / 100));
            const totalPayable = currentTier.price + gstAmount;
            const perMonth = Math.round(currentTier.price / Math.max(1, currentTier.months));

            return (
              <article
                key={pkg.id}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E2ECEF] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#45C4D6] hover:shadow-md"
              >
                <div>
                  {/* Institutional FinTech Light Cover Banner (Zero Dark, Zero Gradients) */}
                  <div className="relative h-44 w-full overflow-hidden border-b border-[#E2ECEF] border-t-4 border-t-[#0B5D6B] bg-[#E6F7FA]">
                    {pkg.imageSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pkg.imageSrc}
                        alt={pkg.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="relative flex h-full flex-col justify-between p-5 text-[#0F172A]">
                        <span className="relative z-10 inline-flex w-fit items-center gap-1 rounded-full border border-[#E2ECEF] bg-white px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#0B5D6B] uppercase">
                          DEMO DESK · {pkg.segment}
                        </span>
                        <div className="relative z-10">
                          <p className="text-[11px] font-bold text-[#0B5D6B]">Your Company Advisory</p>
                          <p className="mt-0.5 line-clamp-1 text-lg font-black text-[#0F172A]">
                            {pkg.name}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Top Overlay Badges */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
                      {pkg.imageSrc && (
                        <span className="rounded-full border border-[#E2ECEF] bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#084853]">
                          {pkg.segment}
                        </span>
                      )}
                      {pkg.badgeText && (
                        <span className="ml-auto rounded-full bg-[#0B5D6B] px-3 py-1 text-[10px] font-extrabold tracking-wide text-white uppercase shadow-xs">
                          {pkg.badgeText}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Plan Content */}
                  <div className="p-5">
                    <h3 className="text-lg font-bold tracking-tight text-[#0F172A]">
                      {pkg.name}
                    </h3>
                    {pkg.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#475569]">
                        {pkg.description}
                      </p>
                    )}

                    <ul className="mt-4 space-y-2 border-t border-[#E2ECEF] pt-3.5 text-xs text-[#475569]">
                      {pkg.highlights.slice(0, 4).map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D6B]" />
                          <span className="leading-snug">{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Interactive Duration Dropdown + Price Footer */}
                <div className="border-t border-[#E2ECEF] bg-[#F4FAFB] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`dur-${pkg.id}`}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#475569] uppercase"
                    >
                      <CalendarClock className="h-3.5 w-3.5 text-[#0B5D6B]" />
                      Duration
                    </label>
                    <select
                      id={`dur-${pkg.id}`}
                      value={currentTier.label}
                      onChange={(e) =>
                        setSelectedDurations((prev) => ({
                          ...prev,
                          [pkg.id]: e.target.value,
                        }))
                      }
                      className="rounded-xl border border-[#E2ECEF] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] shadow-2xs transition focus:border-[#0B5D6B] focus:outline-none"
                    >
                      {tierOptions.map((t) => (
                        <option key={t.months} value={t.label}>
                          {t.label} — ₹{t.price.toLocaleString("en-IN")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-3.5 flex items-baseline justify-between">
                    <div>
                      <p className="tabular-nums text-2xl font-extrabold tracking-tight text-[#0F172A]">
                        ₹{currentTier.price.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        + {pkg.gstRate}% GST · Total ₹{totalPayable.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <span className="tabular-nums rounded-lg bg-[#E6F7FA] px-2 py-1 text-[11px] font-semibold text-[#084853] ring-1 ring-[#0B5D6B]/20">
                      ₹{perMonth.toLocaleString("en-IN")}/mo
                    </span>
                  </div>

                  <Link
                    href={`/register?packageId=${encodeURIComponent(pkg.id)}&duration=${encodeURIComponent(currentTier.label)}`}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                  >
                    Buy {currentTier.label} · Demo Pay <ArrowRight className="h-3.5 w-3.5 text-white" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
