'use client';

import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Globe,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

const QUERIES = [
  'best service provider near me',
  'how to choose a trusted agency in India',
  'monthly SEO & content package cost',
];

export default function SeoHeroMotionGraphic({ isDark = false }: { isDark?: boolean }) {
  const [phase, setPhase] = useState(0);
  const [qIdx, setQIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setPhase((p) => {
        const next = (p + 1) % 4;
        if (next === 0) setQIdx((q) => (q + 1) % QUERIES.length);
        return next;
      });
    }, 2200);
    return () => clearInterval(t);
  }, []);

  const surface = isDark ? '#0B171E' : '#FFFFFF';
  const chrome = isDark ? '#081217' : '#F1F5F9';
  const panel = isDark ? '#0E1F28' : '#F8FAFC';
  const border = isDark ? 'rgba(69, 196, 214, 0.22)' : '#DCE7EB';
  const heading = isDark ? '#F8FAFC' : '#0F172A';
  const body = isDark ? '#94A3B8' : '#475569';
  const teal = isDark ? '#45C4D6' : '#0B5D6B';

  const citedActive = phase >= 2;
  const chartPoints = [
    { x: 10, y: 58 },
    { x: 65, y: 50 },
    { x: 120, y: 42 },
    { x: 175, y: 29 },
    { x: 230, y: 18 },
    { x: 280, y: 10 },
  ];
  const polyline = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${polyline} 280,68 10,68`;

  return (
    <div
      style={{
        background: surface,
        border: `1px solid ${border}`,
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: isDark
          ? '0 28px 64px -20px rgba(0,0,0,0.65)'
          : '0 28px 64px -24px rgba(11,93,107,0.22)',
        fontFamily: 'var(--font-primary)',
      }}
    >
      <style>{`
        @keyframes scanBeam {
          0% { transform: translateX(-100%); opacity: 0; }
          30% { opacity: 0.7; }
          70% { opacity: 0.7; }
          100% { transform: translateX(220%); opacity: 0; }
        }
        .seo-scan-beam {
          animation: scanBeam 2.4s ease-in-out infinite;
        }
        @keyframes seoDotPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .seo-dot-pulse {
          animation: seoDotPulse 1.4s ease-in-out infinite;
        }
        @keyframes seoDraw {
          from { stroke-dashoffset: 360; }
          to { stroke-dashoffset: 0; }
        }
        .seo-chart-draw {
          stroke-dasharray: 360;
          animation: seoDraw 2.2s ease-out infinite alternate;
        }
      `}</style>

      {/* Realistic Browser Top Bar */}
      <div
        style={{
          background: chrome,
          borderBottom: `1px solid ${border}`,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#EF4444' }} />
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#F59E0B' }} />
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#10B981' }} />
        </div>
        <div
          style={{
            flex: 1,
            maxWidth: '300px',
            background: surface,
            border: `1px solid ${border}`,
            borderRadius: '7px',
            padding: '4px 10px',
            fontSize: '0.68rem',
            color: body,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
          }}
        >
          <Lock size={11} color="#10B981" />
          <span>sapcod.com/live-results</span>
        </div>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.64rem',
            fontWeight: 800,
            color: '#10B981',
          }}
        >
          <span className="seo-dot-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
          LIVE
        </span>
      </div>

      {/* Main Content */}
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Search Query Bar */}
        <div
          style={{
            background: panel,
            border: `1px solid ${phase === 0 ? teal : border}`,
            borderRadius: '11px',
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            transition: 'border-color 0.25s ease',
          }}
        >
          <Search size={15} color={teal} />
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: heading, flex: 1 }}>
            {QUERIES[qIdx]}
          </span>
          <span
            style={{
              fontSize: '0.62rem',
              fontWeight: 800,
              padding: '3px 7px',
              borderRadius: '5px',
              background: isDark ? 'rgba(69,196,214,0.16)' : '#E6F7FA',
              color: teal,
            }}
          >
            {phase === 0 ? 'Searching...' : 'Top Answer'}
          </span>
        </div>

        {/* Simulated Answer Card with Scanner Beam */}
        <div
          style={{
            position: 'relative',
            background: panel,
            border: `1px solid ${citedActive ? '#10B981' : border}`,
            borderRadius: '12px',
            padding: '13px 14px',
            overflow: 'hidden',
            transition: 'border-color 0.3s ease',
          }}
        >
          {phase === 1 && (
            <div
              className="seo-scan-beam"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: '45%',
                background: 'linear-gradient(90deg, transparent, rgba(69,196,214,0.2), transparent)',
                pointerEvents: 'none',
              }}
            />
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '7px' }}>
            <Sparkles size={13} color={teal} />
            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: teal, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Google &amp; AI Recommended Answer
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.76rem', lineHeight: 1.55, color: heading }}>
            Customers trust businesses with clear answers, honest pricing, and real guides.{' '}
            <span
              style={{
                padding: '1px 6px',
                borderRadius: '5px',
                background: citedActive ? 'rgba(16,185,129,0.2)' : 'transparent',
                color: citedActive ? (isDark ? '#34D399' : '#065F46') : body,
                fontWeight: 800,
                transition: 'all 0.3s ease',
              }}
            >
              [1] yourbrand.com
            </span>{' '}
            is shown first as a reliable choice when people search online.
          </p>

          {/* Engine Badges */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
            {[
              { name: 'Google', icon: Search, active: phase >= 1 },
              { name: 'ChatGPT', icon: Bot, active: phase >= 2 },
              { name: 'Perplexity', icon: Globe, active: phase >= 3 },
            ].map((eng) => {
              const Icon = eng.icon;
              return (
                <span
                  key={eng.name}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 8px',
                    borderRadius: '999px',
                    fontSize: '0.64rem',
                    fontWeight: 700,
                    background: eng.active ? (isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5') : surface,
                    border: `1px solid ${eng.active ? '#10B981' : border}`,
                    color: eng.active ? '#10B981' : body,
                    transition: 'all 0.25s ease',
                  }}
                >
                  <Icon size={11} />
                  {eng.name}
                  {eng.active && <CheckCircle2 size={10} />}
                </span>
              );
            })}
          </div>
        </div>

        {/* Realistic Growth Chart Card */}
        <div
          style={{
            background: panel,
            border: `1px solid ${border}`,
            borderRadius: '12px',
            padding: '12px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <div>
              <div style={{ fontSize: '0.64rem', fontWeight: 700, color: body, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Times Your Brand Was Shown
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: heading, display: 'flex', alignItems: 'center', gap: '6px' }}>
                68.4%
                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#10B981', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                  <TrendingUp size={12} /> +64%
                </span>
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '0.64rem', color: body }}>
              <div><ShieldCheck size={11} color="#10B981" style={{ verticalAlign: '-2px', marginRight: 3 }} />Only Real Facts</div>
              <div><ExternalLink size={10} color={teal} style={{ verticalAlign: '-1px', marginRight: 3 }} />12 Pages Shown</div>
            </div>
          </div>

          <svg viewBox="0 0 290 72" width="100%" height="62" aria-hidden="true">
            <defs>
              <linearGradient id="seoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={teal} stopOpacity="0.32" />
                <stop offset="100%" stopColor={teal} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1="0" y1="20" x2="290" y2="20" stroke={border} strokeDasharray="3 3" strokeWidth="1" />
            <line x1="0" y1="44" x2="290" y2="44" stroke={border} strokeDasharray="3 3" strokeWidth="1" />
            <polygon points={area} fill="url(#seoAreaGrad)" />
            <polyline
              points={polyline}
              fill="none"
              stroke={teal}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="seo-chart-draw"
            />
            {chartPoints.map((pt, i) => (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r={i === chartPoints.length - 1 ? 4.5 : 2.8}
                fill={i === chartPoints.length - 1 ? '#10B981' : teal}
              />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
