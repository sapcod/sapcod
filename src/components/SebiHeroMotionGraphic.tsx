'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  Smartphone,
  Unlock,
  Zap,
} from 'lucide-react';

export default function SebiHeroMotionGraphic({ isDark = false }: { isDark?: boolean }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => (t + 1) % 4);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const stages = [
    { k: '01', label: 'Pay + GST', desc: 'Invoice & Cap OK' },
    { k: '02', label: 'KRA + eSign', desc: 'Hard-Lock Gate' },
    { k: '03', label: 'Tip + AI PDF', desc: 'WhatsApp & TG' },
    { k: '04', label: '5-Yr Vault', desc: 'SHA-256 Sealed' },
  ];

  const liveEvents = [
    { step: 0, text: 'Client paid ₹5,999 → GST Invoice #INV-204 & Fee Cap OK', tag: 'PAID' },
    { step: 1, text: 'CVL KRA + Digio Aadhaar eSign (MITC) Verified', tag: 'UNLOCKED' },
    { step: 2, text: 'AI Rationale PDF (4.2s) → WhatsApp & Telegram Sent', tag: 'DELIVERED' },
    { step: 3, text: 'Log SHA-256 Sealed (5-Yr) • Auto-Expiry Guard Active', tag: 'SEALED' },
  ];

  const channels = [
    { name: 'Meta WhatsApp API', icon: MessageCircle, doneAt: 2 },
    { name: 'Telegram (1-Time Link)', icon: Send, doneAt: 2 },
    { name: 'Branded Client Portal', icon: Smartphone, doneAt: 1 },
  ];

  const cardBg = isDark ? '#0E1F28' : '#FFFFFF';
  const stageBg = isDark ? '#09151C' : '#F4FAFB';
  const borderCol = isDark ? 'rgba(69, 196, 214, 0.22)' : '#E2ECEF';
  const headingCol = isDark ? '#F8FAFC' : '#0F172A';
  const bodyCol = isDark ? '#94A3B8' : '#475569';
  const tealCol = isDark ? '#45C4D6' : '#0B5D6B';

  const gateUnlocked = tick >= 1;

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: stageBg,
        backgroundImage: isDark
          ? 'linear-gradient(to right, rgba(69,196,214,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(69,196,214,0.07) 1px, transparent 1px)'
          : 'linear-gradient(to right, rgba(11,93,107,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,93,107,0.055) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
        border: `1px solid ${borderCol}`,
        borderRadius: '20px',
        padding: '20px',
        boxShadow: isDark
          ? '0 24px 54px -16px rgba(0, 0, 0, 0.45)'
          : '0 24px 54px -18px rgba(11, 93, 107, 0.16)',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes sebiDash {
          from { stroke-dashoffset: 24; }
          to { stroke-dashoffset: 0; }
        }
        .sebi-dash-line {
          stroke-dasharray: 6 6;
          animation: sebiDash 1.2s linear infinite;
        }
      `}</style>

      {/* Top Live Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.07em', color: tealCol, textTransform: 'uppercase' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#059669', boxShadow: '0 0 0 3px rgba(5,150,105,0.2)' }} />
          <span>LIVE AUTOPILOT EXECUTION • STEP {tick + 1}/4</span>
        </div>
        <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontSize: '0.7rem', fontWeight: 800 }}>
          0% Revenue Share
        </span>
      </div>

      {/* 4-Step Animated Pipeline */}
      <div style={{ position: 'relative', marginBottom: '12px' }}>
        <svg viewBox="0 0 560 36" fill="none" aria-hidden="true" style={{ position: 'absolute', top: '50%', left: 0, right: 0, transform: 'translateY(-50%)', width: '100%', height: '36px', pointerEvents: 'none', zIndex: 0 }}>
          <path id="sebiFlowLive" d="M 40 18 L 520 18" stroke="#CBE3E8" strokeWidth="2.5" />
          <path d="M 40 18 L 520 18" stroke="#45C4D6" strokeWidth="2.5" className="sebi-dash-line" />
          <circle r="5" fill="#0B5D6B">
            <animateMotion dur="2.2s" repeatCount="indefinite">
              <mpath href="#sebiFlowLive" />
            </animateMotion>
          </circle>
        </svg>

        <div style={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
          {stages.map((st, idx) => {
            const isActive = tick === idx;
            const isDone = tick > idx;
            return (
              <div
                key={st.k}
                style={{
                  background: isActive ? (isDark ? 'rgba(69,196,214,0.2)' : '#E6F7FA') : cardBg,
                  border: isActive ? '1.5px solid #45C4D6' : `1px solid ${isDone ? '#A7F3D0' : borderCol}`,
                  borderRadius: '10px',
                  padding: '8px 6px',
                  textAlign: 'center',
                  transition: 'all 0.25s ease',
                  boxShadow: isActive ? '0 8px 18px -8px rgba(69,196,214,0.55)' : 'none',
                }}
              >
                <div style={{ fontSize: '0.62rem', fontWeight: 800, color: isDone ? '#059669' : tealCol }}>
                  {isDone ? '✓ DONE' : st.k}
                </div>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: headingCol, marginTop: '2px' }}>{st.label}</div>
                <div style={{ fontSize: '0.63rem', color: bodyCol }}>{st.desc}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Step-by-Step Process Execution Feed */}
      <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '12px', padding: '10px 12px', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {liveEvents.map((ev) => {
          const isCurrent = tick === ev.step;
          const isCompleted = tick > ev.step;
          return (
            <div
              key={ev.step}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '5px 8px',
                borderRadius: '8px',
                background: isCurrent ? (isDark ? 'rgba(69,196,214,0.14)' : '#E6F7FA') : 'transparent',
                opacity: isCurrent || isCompleted ? 1 : 0.45,
                transition: 'all 0.25s ease',
                fontSize: '0.73rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: headingCol, fontWeight: isCurrent ? 700 : 500 }}>
                <CheckCircle2 size={13} style={{ color: isCompleted || isCurrent ? '#059669' : '#94A3B8', flexShrink: 0 }} />
                {ev.text}
              </span>
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: '999px',
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  background: isCurrent ? '#0B5D6B' : '#ECFDF5',
                  color: isCurrent ? '#FFFFFF' : '#059669',
                  flexShrink: 0,
                }}
              >
                {ev.tag}
              </span>
            </div>
          );
        })}
      </div>

      {/* Split Live Tip + Compliance Gate */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
        <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '14px', padding: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.66rem', fontWeight: 800, color: tealCol }}>1-CLICK TIP &amp; AI PDF</span>
            <span style={{ padding: '2px 7px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontSize: '0.62rem', fontWeight: 700 }}>
              <Zap size={10} style={{ verticalAlign: 'middle' }} /> 4.2s AI PDF
            </span>
          </div>
          <div style={{ padding: '9px 11px', borderRadius: '10px', background: stageBg, border: `1px solid ${borderCol}` }}>
            <div style={{ fontWeight: 800, fontSize: '0.86rem', color: headingCol }}>BUY NIFTY 24,850 CE</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '6px', fontSize: '0.71rem' }}>
              <div><span style={{ color: bodyCol, display: 'block', fontSize: '0.6rem' }}>ENTRY</span><strong style={{ color: headingCol }}>₹142.50</strong></div>
              <div><span style={{ color: bodyCol, display: 'block', fontSize: '0.6rem' }}>TARGET</span><strong style={{ color: '#059669' }}>₹168.00</strong></div>
              <div><span style={{ color: bodyCol, display: 'block', fontSize: '0.6rem' }}>SL</span><strong style={{ color: '#E11D48' }}>₹128.00</strong></div>
            </div>
          </div>
          <div style={{ fontSize: '0.7rem', color: bodyCol, display: 'flex', justifyContent: 'space-between' }}>
            <span><FileCheck2 size={12} style={{ verticalAlign: 'middle', color: tealCol }} /> Disclosures Attached</span>
            <strong style={{ color: '#059669' }}>SEBI Reg. 25</strong>
          </div>
        </div>

        <div style={{ background: cardBg, border: `1px solid ${borderCol}`, borderRadius: '14px', padding: '13px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '7px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.66rem', fontWeight: 800, color: tealCol }}>HARD-LOCK GATE</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.64rem',
                fontWeight: 800,
                background: gateUnlocked ? '#ECFDF5' : '#FFF1F2',
                color: gateUnlocked ? '#059669' : '#E11D48',
              }}
            >
              {gateUnlocked ? <Unlock size={11} /> : <Lock size={11} />}
              {gateUnlocked ? 'UNLOCKED' : 'LOCKED'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {channels.map((ch) => {
              const Icon = ch.icon;
              const delivered = tick >= ch.doneAt;
              return (
                <div
                  key={ch.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    borderRadius: '8px',
                    background: stageBg,
                    border: `1px solid ${delivered ? '#A7F3D0' : borderCol}`,
                    fontSize: '0.72rem',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600, color: headingCol }}>
                    <Icon size={12} style={{ color: tealCol }} />
                    {ch.name}
                  </span>
                  <span style={{ fontSize: '0.64rem', fontWeight: 700, color: delivered ? '#059669' : bodyCol }}>
                    {delivered ? 'Sent ✓' : 'Waiting KRA'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Vault Strip */}
      <div style={{ marginTop: '10px', padding: '8px 12px', borderRadius: '10px', background: cardBg, border: `1px solid ${borderCol}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '0.71rem', color: bodyCol }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
          <ShieldCheck size={14} style={{ color: '#059669' }} />
          5-Year SHA-256 Audit Vault • Indian Servers
        </span>
        <span style={{ color: tealCol, fontWeight: 700 }}>Auto-Removal on Expiry</span>
      </div>
    </div>
  );
}
