'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Lock,
  MessageSquare,
  PhoneCall,
  Send,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Zap,
} from 'lucide-react';

export type CoreServiceId =
  | 'web-saas-development'
  | 'custom-core-software'
  | 'ai-integration-agents'
  | 'auto-trading-strategy'
  | 'sebi-ra-ia-automation'
  | 'workflow-automation'
  | 'digital-marketing-branding';

export default function TopicMotionGraphic({ serviceId }: { serviceId: CoreServiceId }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setTick(0);
    const timer = setInterval(() => {
      setTick((prev) => (prev + 1) % 12);
    }, 1500);
    return () => clearInterval(timer);
  }, [serviceId]);

  const step = tick % 4;

  switch (serviceId) {
    /* 1. WEB & MICRO-SAAS MVP: Multi-step Request Pipeline + Live Webhook Stream + Uptime Bars */
    case 'web-saas-development': {
      const stages = [
        { k: 'EDGE UI', name: 'Next.js 15 SSR', ms: '18ms' },
        { k: 'AUTH', name: 'JWT + RBAC', ms: '11ms' },
        { k: 'BILLING', name: 'Razorpay / Stripe', ms: '24ms' },
        { k: 'TENANT DB', name: 'Postgres Pool', ms: '9ms' },
      ];
      const events = [
        { evt: 'checkout.session.completed', meta: 'Pro Plan • ₹99,000', tag: '200 OK', ok: true },
        { evt: 'tenant.workspace.provisioned', meta: 'org_fintech_94 • TLS Ready', tag: '38ms', ok: true },
        { evt: 'webhook.invoice.paid', meta: 'PDF Receipt Dispatched', tag: 'Verified', ok: true },
        { evt: 'edge.cache.revalidated', meta: 'Global CDN 42 Regions', tag: '99.98%', ok: true },
      ];
      const barHeights = [54, 72, 61, 88, 76, 94, 82, 91];

      return (
        <div className="mg-adv-wrap">
          {/* Top Pipeline with SVG Animated Packet */}
          <div className="mg-adv-pipeline-box">
            <svg className="mg-adv-pipe-svg" viewBox="0 0 600 44" fill="none" aria-hidden="true">
              <path id="saasPipe" d="M 45 22 L 555 22" stroke="#D5E8EC" strokeWidth="2.5" />
              <path d="M 45 22 L 555 22" stroke="#45C4D6" strokeWidth="2.5" className="tryit-flow-dash" />
              <circle r="4.5" fill="#0B5D6B">
                <animateMotion dur="2.4s" repeatCount="indefinite">
                  <mpath href="#saasPipe" />
                </animateMotion>
              </circle>
            </svg>
            <div className="mg-adv-4col">
              {stages.map((st, idx) => (
                <div key={st.k} className={`mg-adv-node ${step === idx ? 'is-live' : ''}`}>
                  <div className="mg-adv-node-top">
                    <span>{st.k}</span>
                    <span className="mg-adv-latency">{st.ms}</span>
                  </div>
                  <strong>{st.name}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom 2-Col Practical Telemetry */}
          <div className="mg-adv-2col">
            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>LIVE WEBHOOK &amp; CHECKOUT STREAM</span>
                <span className="mg-pill-green">ACTIVE</span>
              </div>
              <div className="mg-adv-feed">
                {events.map((ev, idx) => (
                  <div key={ev.evt} className={`mg-adv-feed-row ${step === idx ? 'is-active' : ''}`}>
                    <div className="mg-adv-feed-left">
                      <span className="mg-dot-pulse" />
                      <div>
                        <div className="mg-mono-title">{ev.evt}</div>
                        <div className="mg-sub-text">{ev.meta}</div>
                      </div>
                    </div>
                    <span className="mg-mini-badge">{ev.tag}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>EDGE LATENCY &amp; TENANTS</span>
                <span className="mg-mono-val">{1244 + tick} Live</span>
              </div>
              <div className="mg-bars-chart">
                {barHeights.map((h, i) => {
                  const activeBar = (tick + i) % barHeights.length === 0;
                  return (
                    <div key={i} className="mg-bar-col">
                      <div
                        className={`mg-bar-fill ${activeBar ? 'is-peak' : ''}`}
                        style={{ height: `${Math.min(96, h + ((tick + i) % 3) * 4)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mg-adv-kpi-strip">
                <div>
                  <span>AVG TTFB</span>
                  <strong>{36 + (tick % 4)}ms</strong>
                </div>
                <div>
                  <span>UPTIME SLA</span>
                  <strong style={{ color: '#059669' }}>99.98%</strong>
                </div>
                <div>
                  <span>PCI-DSS</span>
                  <strong>TLS 1.3</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    /* 2. CUSTOM CORE SOFTWARE & ERP: Multi-Source Ingestion -> AES-256 Hub -> Live Ledger */
    case 'custom-core-software': {
      const ledgerRows = [
        { id: 'INV-8842', src: 'Tally Prime XML', amt: '₹2,45,000', state: 'Synced' },
        { id: 'NEFT-9104', src: 'ICICI Corporate API', amt: '₹4,82,500', state: 'Reconciled' },
        { id: 'SAP-3301', src: 'SAP OData Bridge', amt: '142 SKUs', state: 'Updated' },
        { id: 'RBAC-009', src: 'Vault Audit Log', amt: 'AES-256', state: 'Sealed' },
      ];

      return (
        <div className="mg-adv-wrap">
          <div className="mg-adv-2col">
            {/* Left: Multi-Source Convergence Diagram */}
            <div className="mg-adv-card mg-adv-erp-stage">
              <div className="mg-adv-card-head">
                <span>ZERO-DOWNTIME DATA BRIDGE</span>
                <span className="mg-pill-green">{1410 + tick * 7} tx/m</span>
              </div>
              <div className="mg-erp-flow">
                <svg className="mg-erp-svg" viewBox="0 0 300 150" fill="none" aria-hidden="true">
                  <path id="erp1" d="M 86 24 C 130 24, 130 75, 168 75" stroke="#45C4D6" strokeWidth="2" className="tryit-flow-dash" />
                  <path id="erp2" d="M 86 75 L 168 75" stroke="#0B5D6B" strokeWidth="2" className="tryit-flow-dash" />
                  <path id="erp3" d="M 86 126 C 130 126, 130 75, 168 75" stroke="#059669" strokeWidth="2" className="tryit-flow-dash" />
                  <circle r="3.5" fill="#0B5D6B">
                    <animateMotion dur="1.8s" repeatCount="indefinite">
                      <mpath href="#erp1" />
                    </animateMotion>
                  </circle>
                  <circle r="3.5" fill="#059669">
                    <animateMotion dur="2.1s" repeatCount="indefinite">
                      <mpath href="#erp3" />
                    </animateMotion>
                  </circle>
                </svg>

                <div className="mg-erp-sources">
                  <div className={`mg-erp-src ${step === 0 ? 'is-live' : ''}`}>Tally Prime</div>
                  <div className={`mg-erp-src ${step === 1 ? 'is-live' : ''}`}>SAP / Legacy</div>
                  <div className={`mg-erp-src ${step === 2 ? 'is-live' : ''}`}>Bank Portals</div>
                </div>

                <div className="mg-erp-hub">
                  <div className="mg-hub-ring" />
                  <Lock size={16} />
                  <strong>AES-256</strong>
                  <span>Core Hub</span>
                </div>
              </div>
            </div>

            {/* Right: Live Ledger Reconciliation */}
            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>LIVE ERP LEDGER SYNC</span>
                <span className="mg-mono-val">0ms Downtime</span>
              </div>
              <div className="mg-adv-feed">
                {ledgerRows.map((row, idx) => (
                  <div key={row.id} className={`mg-adv-feed-row ${step === idx ? 'is-active' : ''}`}>
                    <div className="mg-adv-feed-left">
                      <Database size={13} style={{ color: '#0B5D6B', flexShrink: 0 }} />
                      <div>
                        <div className="mg-mono-title">{row.id} • {row.src}</div>
                        <div className="mg-sub-text">{row.amt}</div>
                      </div>
                    </div>
                    <span className="mg-pill-green">{row.state}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    /* 3. APPLIED AI & MULTI-AGENTS: Reasoning Graph + Live Trace + Guardrail Score */
    case 'ai-integration-agents': {
      const traceSteps = [
        { agent: 'RAG Retriever', msg: 'Matched 4 verified SOP chunks (0.94 sim)', badge: '14ms' },
        { agent: 'Research Agent', msg: 'Synthesized compliance & pricing brief', badge: 'Grounded' },
        { agent: 'Voice AI Bot', msg: 'Confirmed client slot • Tue 4:00 PM', badge: 'Booked ✓' },
        { agent: 'Policy Guardrail', msg: 'Factuality check passed • 0% hallucination', badge: 'Verified' },
      ];

      return (
        <div className="mg-adv-wrap">
          <div className="mg-adv-2col">
            {/* Left: Multi-Agent Topology */}
            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>AUTONOMOUS AGENT TOPOLOGY</span>
                <span className="mg-pill-green">GUARDED</span>
              </div>
              <div className="mg-agent-graph">
                <div className={`mg-agent-box ${step === 0 ? 'is-live' : ''}`}>
                  <span>1. INPUT</span>
                  <strong>Private Docs / Call</strong>
                </div>
                <div className="mg-agent-arrow">↓ Vector Index</div>
                <div className={`mg-agent-box is-core ${step === 1 ? 'is-live' : ''}`}>
                  <span>2. SUPERVISOR</span>
                  <strong>RAG + Guardrail Engine</strong>
                </div>
                <div className="mg-agent-split">
                  <div className={`mg-agent-mini ${step === 2 ? 'is-live' : ''}`}>
                    <PhoneCall size={13} />
                    <span>Voice Bot</span>
                  </div>
                  <div className={`mg-agent-mini ${step === 3 ? 'is-live' : ''}`}>
                    <Zap size={13} />
                    <span>CRM Agent</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Execution Trace */}
            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>LIVE AGENT EXECUTION TRACE</span>
                <span className="mg-mono-val">Step {step + 1}/4</span>
              </div>
              <div className="mg-adv-feed">
                {traceSteps.map((tr, idx) => (
                  <div key={tr.agent} className={`mg-adv-feed-row ${step === idx ? 'is-active' : ''}`}>
                    <div className="mg-adv-feed-left">
                      <CheckCircle2
                        size={14}
                        style={{ color: idx <= step ? '#059669' : '#94A3B8', flexShrink: 0 }}
                      />
                      <div>
                        <div className="mg-mono-title">{tr.agent}</div>
                        <div className="mg-sub-text">{tr.msg}</div>
                      </div>
                    </div>
                    <span className="mg-mini-badge">{tr.badge}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    /* 4. ALGO TRADING & FINTECH: Dual Curve Chart + Multi-Broker Fills + Drawdown Kill-Switch */
    case 'auto-trading-strategy': {
      const brokers = [
        { name: 'Zerodha Kite API', fill: '100% Filled', lat: '34ms', pct: 100 },
        { name: 'AngelOne SmartAPI', fill: '100% Filled', lat: '39ms', pct: 100 },
        { name: 'IBKR Global Bridge', fill: 'Synced', lat: '41ms', pct: 96 },
      ];
      const pnlValues = ['+₹18,450', '+₹21,120', '+₹19,840', '+₹24,690'];
      const drawdownPct = [18, 22, 16, 20][step];

      return (
        <div className="mg-adv-wrap">
          {/* Streaming Chart */}
          <div className="mg-adv-card" style={{ marginBottom: 10 }}>
            <div className="mg-adv-card-head">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Activity size={13} style={{ color: '#0B5D6B' }} />
                NIFTY50 ALGO ENGINE • EMA CROSSOVER
              </span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="mg-pill-green">{pnlValues[step]} (+2.4%)</span>
                <span className="mg-pill-red">KILL-SWITCH: ARMED</span>
              </div>
            </div>
            <svg viewBox="0 0 560 76" fill="none" className="mg-algo-svg" aria-hidden="true">
              <defs>
                <linearGradient id="advAlgoArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#45C4D6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#45C4D6" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M8 62 L62 52 L116 56 L172 34 L228 42 L286 20 L344 28 L402 14 L468 22 L552 10 L552 74 L8 74 Z"
                fill="url(#advAlgoArea)"
              />
              {/* Baseline EMA */}
              <path
                d="M8 64 Q 140 52, 280 38 T 552 20"
                stroke="#94A3B8"
                strokeWidth="1.4"
                strokeDasharray="4 4"
              />
              {/* Price Curve */}
              <path
                id="algoLine"
                d="M8 62 L62 52 L116 56 L172 34 L228 42 L286 20 L344 28 L402 14 L468 22 L552 10"
                stroke="#0B5D6B"
                strokeWidth="2.4"
              />
              <path
                d="M8 62 L62 52 L116 56 L172 34 L228 42 L286 20 L344 28 L402 14 L468 22 L552 10"
                stroke="#45C4D6"
                strokeWidth="2.4"
                className="tryit-flow-dash"
              />
              <circle r="4.5" fill="#059669">
                <animateMotion dur="3s" repeatCount="indefinite">
                  <mpath href="#algoLine" />
                </animateMotion>
              </circle>
              <g transform="translate(162, 18)">
                <rect width="46" height="16" rx="4" fill="#ECFDF5" stroke="#059669" strokeWidth="1" />
                <text x="23" y="11" textAnchor="middle" fill="#059669" fontSize="8" fontWeight="700">
                  BUY CE
                </text>
              </g>
            </svg>
          </div>

          <div className="mg-adv-2col">
            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>MULTI-BROKER COPY FILLS</span>
                <span className="mg-mono-val">&lt; 42ms</span>
              </div>
              <div className="mg-adv-feed">
                {brokers.map((b, idx) => (
                  <div key={b.name} className={`mg-adv-feed-row ${step === idx ? 'is-active' : ''}`}>
                    <div className="mg-adv-feed-left">
                      <TrendingUp size={13} style={{ color: '#059669', flexShrink: 0 }} />
                      <div>
                        <div className="mg-mono-title">{b.name}</div>
                        <div className="mg-sub-text">{b.fill}</div>
                      </div>
                    </div>
                    <span className="mg-mini-badge">{b.lat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>AUTOMATED RISK GUARDIAN</span>
                <span className="mg-pill-green">SAFE</span>
              </div>
              <div className="mg-risk-meter">
                <div className="mg-risk-labels">
                  <span>Daily Drawdown Used</span>
                  <strong>0.{drawdownPct * 2}% / 2.00% Cap</strong>
                </div>
                <div className="mg-risk-track">
                  <div className="mg-risk-fill" style={{ width: `${drawdownPct}%` }} />
                </div>
              </div>
              <div className="mg-adv-kpi-strip" style={{ marginTop: 10 }}>
                <div>
                  <span>SL GUARD</span>
                  <strong>Trailing</strong>
                </div>
                <div>
                  <span>VPS HEARTBEAT</span>
                  <strong style={{ color: '#059669' }}>Online</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    /* 5. SEBI RA & IA AUTOMATION: Live Call Dispatch + Channel Status + Reg 25(3) Audit Vault */
    case 'sebi-ra-ia-automation': {
      const channels = [
        { name: 'Mobile App Push', icon: Smartphone, doneAt: 0 },
        { name: 'Telegram Channel', icon: Send, doneAt: 1 },
        { name: 'WhatsApp API', icon: MessageSquare, doneAt: 2 },
      ];

      return (
        <div className="mg-adv-wrap">
          <div className="mg-adv-2col">
            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>RESEARCH CALL BROADCAST</span>
                <span className="mg-pill-green">LIVE</span>
              </div>
              <div className="mg-call-box">
                <div className="mg-call-title">
                  <strong>BUY NIFTY 24,850 CE</strong>
                  <span>Intraday Alpha</span>
                </div>
                <div className="mg-call-nums">
                  <div><span>ENTRY</span><strong>₹142.50</strong></div>
                  <div><span>TARGET</span><strong style={{ color: '#059669' }}>₹168.00</strong></div>
                  <div><span>STOP LOSS</span><strong style={{ color: '#E11D48' }}>₹128.00</strong></div>
                </div>
              </div>
              <div className="mg-adv-feed" style={{ marginTop: 8 }}>
                {channels.map((ch) => {
                  const Icon = ch.icon;
                  const delivered = step >= ch.doneAt;
                  return (
                    <div key={ch.name} className={`mg-adv-feed-row ${step === ch.doneAt ? 'is-active' : ''}`}>
                      <div className="mg-adv-feed-left">
                        <Icon size={13} style={{ color: '#0B5D6B', flexShrink: 0 }} />
                        <span className="mg-mono-title">{ch.name}</span>
                      </div>
                      <span className={delivered ? 'mg-pill-green' : 'mg-mini-badge'}>
                        {delivered ? 'Delivered' : 'Sending...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>SEBI COMPLIANCE &amp; AUDIT VAULT</span>
                <span className="mg-mono-val">Reg 25(3)</span>
              </div>
              <div className="mg-adv-feed">
                <div className="mg-adv-feed-row is-active">
                  <div className="mg-adv-feed-left">
                    <ShieldCheck size={14} style={{ color: '#059669' }} />
                    <div>
                      <div className="mg-mono-title">PAN + Aadhaar eSign Gate</div>
                      <div className="mg-sub-text">842 Active • 14 Blocked (Pending)</div>
                    </div>
                  </div>
                  <span className="mg-pill-green">Enforced</span>
                </div>
                <div className="mg-adv-feed-row">
                  <div className="mg-adv-feed-left">
                    <Lock size={14} style={{ color: '#0B5D6B' }} />
                    <div>
                      <div className="mg-mono-title">IA ₹1.51L Fee Cap Guard</div>
                      <div className="mg-sub-text">Auto-checks annual billing ceiling</div>
                    </div>
                  </div>
                  <span className="mg-pill-green">Compliant</span>
                </div>
                <div className="mg-adv-feed-row">
                  <div className="mg-adv-feed-left">
                    <Zap size={14} style={{ color: '#0B5D6B' }} />
                    <div>
                      <div className="mg-mono-title">Immutable Rationale Hash</div>
                      <div className="mg-sub-text">SHA-256: 0x94a7...f31c • Archived</div>
                    </div>
                  </div>
                  <span className="mg-mini-badge">Sealed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    /* 6. WORKFLOW & PROCESS AUTOMATION: Self-Hosted DAG Canvas + Live Node Execution */
    case 'workflow-automation': {
      const nodes = [
        { title: '1. Webhook Trigger', sub: 'New Lead / Razorpay Event' },
        { title: '2. Self-Hosted Engine', sub: 'Enrich + Deduplicate (₹0 Fee)' },
        { title: '3. Parallel Actions', sub: 'WhatsApp + CRM + Tally Sync' },
      ];
      const logs = [
        { k: 'WhatsApp Cloud API', v: 'Template Sent in 1.1s', s: 'Delivered' },
        { k: 'Zoho / HubSpot CRM', v: 'Deal #4091 Stage Updated', s: 'Synced' },
        { k: 'Tally / Accounting', v: 'GST Invoice #8821 Generated', s: 'Posted' },
      ];

      return (
        <div className="mg-adv-wrap">
          <div className="mg-adv-pipeline-box">
            <svg className="mg-adv-pipe-svg" viewBox="0 0 600 44" fill="none" aria-hidden="true">
              <path id="wfPipe" d="M 60 22 L 540 22" stroke="#D5E8EC" strokeWidth="2.5" />
              <path d="M 60 22 L 540 22" stroke="#059669" strokeWidth="2.5" className="tryit-flow-dash" />
              <circle r="4.5" fill="#059669">
                <animateMotion dur="2s" repeatCount="indefinite">
                  <mpath href="#wfPipe" />
                </animateMotion>
              </circle>
            </svg>
            <div className="mg-adv-3col">
              {nodes.map((n, idx) => (
                <div key={n.title} className={`mg-adv-node ${step % 3 === idx ? 'is-live' : ''}`}>
                  <div className="mg-adv-node-top">
                    <span>NODE {idx + 1}</span>
                    <span className="mg-adv-latency">{idx <= step ? '✓ Done' : 'Queue'}</span>
                  </div>
                  <strong>{n.title}</strong>
                  <span className="mg-sub-text">{n.sub}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mg-adv-card" style={{ marginTop: 10 }}>
            <div className="mg-adv-card-head">
              <span>SELF-HOSTED EXECUTION LOG (ZERO TASK FEES)</span>
              <span className="mg-pill-green">1.4s Total Run</span>
            </div>
            <div className="mg-adv-feed">
              {logs.map((l, idx) => (
                <div key={l.k} className={`mg-adv-feed-row ${step % 3 === idx ? 'is-active' : ''}`}>
                  <div className="mg-adv-feed-left">
                    <CheckCircle2 size={13} style={{ color: '#059669' }} />
                    <div>
                      <div className="mg-mono-title">{l.k}</div>
                      <div className="mg-sub-text">{l.v}</div>
                    </div>
                  </div>
                  <span className="mg-pill-green">{l.s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    /* 7. AI GROWTH, GEO & BRANDING: Radar + AI Citation Probes + Conversion Attribution */
    case 'digital-marketing-branding': {
      const engines = [
        { name: 'ChatGPT Search', query: '"Top FinTech SaaS India"', rank: 'Cited #1' },
        { name: 'Perplexity AI', query: '"SEBI RA Automation"', rank: 'Source #1' },
        { name: 'Google AI Overview', query: '"Algo Trading Dev"', rank: 'Featured' },
      ];

      return (
        <div className="mg-adv-wrap">
          <div className="mg-adv-2col">
            <div className="mg-adv-card mg-geo-radar-card">
              <div className="mg-adv-card-head">
                <span>AI CITATION RADAR</span>
                <span className="mg-pill-green">+184% Share</span>
              </div>
              <div className="mg-geo-layout">
                <div className="tryit-mg-radar-box">
                  <div className="tryit-mg-radar-ring r1" />
                  <div className="tryit-mg-radar-ring r2" />
                  <div className="tryit-mg-radar-core">
                    <span>GEO</span>
                    <strong>#1</strong>
                  </div>
                </div>
                <div className="mg-adv-feed" style={{ flex: 1 }}>
                  {engines.map((eng, idx) => (
                    <div key={eng.name} className={`mg-adv-feed-row ${step % 3 === idx ? 'is-active' : ''}`}>
                      <div>
                        <div className="mg-mono-title">{eng.name}</div>
                        <div className="mg-sub-text">{eng.query}</div>
                      </div>
                      <span className="mg-pill-green">{eng.rank}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mg-adv-card">
              <div className="mg-adv-card-head">
                <span>SEO &amp; SERVER-SIDE CAPI FUNNEL</span>
                <span className="mg-mono-val">98/100 CWV</span>
              </div>
              <div className="mg-risk-meter" style={{ marginBottom: 8 }}>
                <div className="mg-risk-labels">
                  <span>Organic AI + Search Traffic</span>
                  <strong>+184% YoY</strong>
                </div>
                <div className="mg-risk-track">
                  <div className="mg-risk-fill is-teal" style={{ width: `${74 + (step * 4)}%` }} />
                </div>
              </div>
              <div className="mg-risk-meter">
                <div className="mg-risk-labels">
                  <span>Server CAPI Event Match</span>
                  <strong>99.4% Accuracy</strong>
                </div>
                <div className="mg-risk-track">
                  <div className="mg-risk-fill is-green" style={{ width: '96%' }} />
                </div>
              </div>
              <div className="mg-adv-kpi-strip" style={{ marginTop: 10 }}>
                <div>
                  <span>SCHEMA</span>
                  <strong>JSON-LD</strong>
                </div>
                <div>
                  <span>CONVERSION</span>
                  <strong style={{ color: '#059669' }}>3.8x ROAS</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }
}
