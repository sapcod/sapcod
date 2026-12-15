'use client';

import React from 'react';

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

export function PortalPieChart({
  title,
  subtitle,
  slices,
  centerLabel,
  centerValue,
}: {
  title: string;
  subtitle?: string;
  slices: PieSlice[];
  centerLabel: string;
  centerValue: string | number;
}) {
  const total = slices.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div
      className="portal-card"
      style={{
        padding: '20px',
        borderRadius: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>{title}</h3>
        {subtitle && (
          <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '136px', height: '136px', flexShrink: 0 }}>
          <svg viewBox="0 0 136 136" width="136" height="136" style={{ transform: 'rotate(-90deg)' }}>
            <circle
              cx="68"
              cy="68"
              r={radius}
              fill="none"
              stroke="#E2ECEF"
              strokeWidth="18"
            />
            {total > 0 &&
              slices.map((slice) => {
                const pct = Math.max(0, slice.value) / total;
                const dash = pct * circumference;
                const offset = -cumulative * circumference;
                cumulative += pct;
                if (dash <= 0) return null;
                return (
                  <circle
                    key={slice.label}
                    cx="68"
                    cy="68"
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth="18"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                  />
                );
              })}
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--portal-text-main)' }}>
              {centerValue}
            </span>
            <span style={{ fontSize: '0.64rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
              {centerLabel}
            </span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '140px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {slices.map((s) => {
            const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
            return (
              <div
                key={s.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--portal-text-secondary)', fontWeight: 600 }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: s.color }} />
                  {s.label}
                </span>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {s.value} ({pct}%)
                </strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

export function PortalBarChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle?: string;
  data: BarDatum[];
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div
      className="portal-card"
      style={{
        padding: '20px',
        borderRadius: '14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '14px',
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>{title}</h3>
        {subtitle && (
          <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div
        style={{
          height: '140px',
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(1, data.length)}, 1fr)`,
          gap: '12px',
          alignItems: 'end',
          paddingTop: '10px',
          borderBottom: '1px solid var(--portal-border)',
        }}
      >
        {data.map((item) => {
          const heightPct = item.value === 0 ? 6 : Math.max(12, Math.round((item.value / maxVal) * 100));
          return (
            <div
              key={item.label}
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '6px',
              }}
            >
              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--portal-text-main)' }}>
                {item.value}
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: '44px',
                  height: `${heightPct}%`,
                  borderRadius: '8px 8px 0 0',
                  background: item.color || 'linear-gradient(180deg, #45C4D6 0%, #0B5D6B 100%)',
                  transition: 'height 0.4s ease',
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(1, data.length)}, 1fr)`,
          gap: '12px',
          textAlign: 'center',
        }}
      >
        {data.map((item) => (
          <span key={item.label} style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
