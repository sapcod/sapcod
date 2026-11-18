'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import '@/styles/acquisition.css';

export default function AcquisitionDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = () => {
    setLoading(true);
    fetch('/api/acquisition/dashboard')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load dashboard telemetry');
        return res.json();
      })
      .then((json) => {
        if (json.success) {
          setData(json);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0', color: '#38bdf8' }}>
        <i className="fas fa-spinner fa-spin fa-2x"></i>
        <p style={{ marginTop: '14px', fontSize: '0.88rem', color: '#94a3b8' }}>Aggregating acquisition telemetry &amp; sales funnel...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '24px', borderRadius: '12px', color: '#f87171' }}>
        <h3>Error loading dashboard</h3>
        <p>{error || 'Unable to connect to telemetry service'}</p>
        <button onClick={fetchDashboardData} className="acq-btn-secondary" style={{ marginTop: '12px' }}>
          Try Again
        </button>
      </div>
    );
  }

  const { metrics, stageCounts, recentActivities } = data;

  return (
    <div>
      {/* Top Banner Notice: Dual Mode Control */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2) 0%, rgba(16, 185, 129, 0.15) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '16px',
          padding: '20px 24px',
          marginBottom: '28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #0284c7 0%, #10b981 100%)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: '1.2rem', boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)' }}>
            <i className="fas fa-bolt"></i>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>
                SapCod Client Acquisition Master System
              </span>
              <span style={{ padding: '2px 8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.2)', border: '1px solid #10b981', color: '#34d399', fontSize: '0.72rem', fontWeight: 700 }}>
                ● Dual Mode Active (Auto + Manual)
              </span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
              Launch <strong>AI Auto-Pilot</strong> to automatically discover target accounts, or manage inbound prospects and close deals manually.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href="/acquisition/autopilot"
            className="acq-btn-primary"
            style={{
              fontSize: '0.86rem',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              padding: '10px 18px',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
            }}
          >
            <i className="fas fa-rocket"></i> 🚀 Launch AI Lead Hunter
          </Link>
          <Link href="/acquisition/leads?action=new" className="acq-btn-secondary" style={{ fontSize: '0.86rem', padding: '10px 16px' }}>
            <i className="fas fa-user-plus"></i> + Add Lead Manually
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid from Excel Master */}
      <div className="acq-grid-4">
        {/* Total Leads */}
        <div className="acq-card">
          <div className="acq-card-header">
            <span className="acq-stat-lbl">Total Prospects</span>
            <span className="acq-badge acq-badge-blue">Goal: {metrics.targets.prospectsResearched}</span>
          </div>
          <div className="acq-stat-val" style={{ color: '#38bdf8' }}>
            {metrics.totalLeads}
          </div>
          <div className="acq-stat-sub" style={{ color: '#94a3b8' }}>
            <span>Target: 300 Researched Prospects</span>
          </div>
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '2px', marginTop: '10px' }}>
            <div style={{ width: `${Math.min(100, Math.round((metrics.totalLeads / 300) * 100))}%`, height: '100%', background: '#38bdf8', borderRadius: '2px' }}></div>
          </div>
        </div>

        {/* Contacted */}
        <div className="acq-card">
          <div className="acq-card-header">
            <span className="acq-stat-lbl">Contacted (Outreach)</span>
            <span className="acq-badge acq-badge-purple">Goal: {metrics.targets.personalizedMessages}</span>
          </div>
          <div className="acq-stat-val" style={{ color: '#c084fc' }}>
            {metrics.contacted}
          </div>
          <div className="acq-stat-sub" style={{ color: '#94a3b8' }}>
            <span>Target: 100 Tailored Messages</span>
          </div>
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '2px', marginTop: '10px' }}>
            <div style={{ width: `${Math.min(100, Math.round((metrics.contacted / 100) * 100))}%`, height: '100%', background: '#c084fc', borderRadius: '2px' }}></div>
          </div>
        </div>

        {/* Qualified Replies */}
        <div className="acq-card">
          <div className="acq-card-header">
            <span className="acq-stat-lbl">Qualified Replies</span>
            <span className="acq-badge acq-badge-amber">Goal: {metrics.targets.qualifiedConversations}</span>
          </div>
          <div className="acq-stat-val" style={{ color: '#fbbf24' }}>
            {metrics.qualified}
          </div>
          <div className="acq-stat-sub" style={{ color: '#94a3b8' }}>
            <span>Target: 10 High-Intent Conversations</span>
          </div>
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '2px', marginTop: '10px' }}>
            <div style={{ width: `${Math.min(100, Math.round((metrics.qualified / 10) * 100))}%`, height: '100%', background: '#fbbf24', borderRadius: '2px' }}></div>
          </div>
        </div>

        {/* Won Clients */}
        <div className="acq-card">
          <div className="acq-card-header">
            <span className="acq-stat-lbl">Paid Clients (Won)</span>
            <span className="acq-badge acq-badge-green">Goal: {metrics.targets.paidClients}</span>
          </div>
          <div className="acq-stat-val" style={{ color: '#34d399' }}>
            {metrics.wonClients}
          </div>
          <div className="acq-stat-sub" style={{ color: '#94a3b8' }}>
            <span>Target: 2 Paid Project Closings</span>
          </div>
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '2px', marginTop: '10px' }}>
            <div style={{ width: `${Math.min(100, Math.round((metrics.wonClients / 2) * 100))}%`, height: '100%', background: '#34d399', borderRadius: '2px' }}></div>
          </div>
        </div>
      </div>

      {/* Financials & Secondary Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '28px' }}>
        {/* Active Pipeline Value */}
        <div className="acq-card" style={{ background: 'linear-gradient(135deg, rgba(14, 23, 46, 0.8) 0%, rgba(18, 28, 52, 0.6) 100%)' }}>
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-indian-rupee-sign" style={{ color: '#38bdf8' }}></i>
              Active Deal Pipeline
            </h3>
            <Link href="/acquisition/pipeline" style={{ color: '#38bdf8', fontSize: '0.8rem', textDecoration: 'none' }}>
              View Kanban &rarr;
            </Link>
          </div>
          <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#f8fafc', letterSpacing: '-0.02em' }}>
            ₹{metrics.activePipelineValue.toLocaleString('en-IN')}
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '6px' }}>
            Weighted sum of non-closed opportunities currently undergoing research, calls, or proposal negotiations.
          </p>
          <div style={{ display: 'flex', gap: '16px', marginTop: '14px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Closed Revenue</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#34d399' }}>₹{metrics.wonValue.toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Proposals Sent</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#c084fc' }}>{metrics.proposalsSent} Quotes</div>
            </div>
          </div>
        </div>

        {/* 30-Day Execution Tracker */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-calendar-days" style={{ color: '#f43f5e' }}></i>
              30-Day Execution Plan
            </h3>
            <Link href="/acquisition/plan" style={{ color: '#f43f5e', fontSize: '0.8rem', textDecoration: 'none' }}>
              Execution List &rarr;
            </Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#f8fafc' }}>
              {metrics.plan.completedDays} <span style={{ fontSize: '1.1rem', color: '#94a3b8' }}>/ {metrics.plan.totalDays} Days</span>
            </div>
            <span className="acq-badge acq-badge-red">{metrics.plan.progressPct}% Done</span>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '6px' }}>
            Founder execution sprint: 4–6 focused hours/day across positioning, demos, outreach, and discovery.
          </p>
          <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', marginTop: '16px', overflow: 'hidden' }}>
            <div style={{ width: `${metrics.plan.progressPct}%`, height: '100%', background: 'linear-gradient(90deg, #f43f5e, #fb7185)' }}></div>
          </div>
        </div>

        {/* Cash Spend Cap */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-wallet" style={{ color: '#10b981' }}></i>
              Monthly Budget Guard (₹5,000 Cap)
            </h3>
            <Link href="/acquisition/budget" style={{ color: '#10b981', fontSize: '0.8rem', textDecoration: 'none' }}>
              Audit Spend &rarr;
            </Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#f8fafc' }}>
              ₹{metrics.budget.actual.toLocaleString('en-IN')} <span style={{ fontSize: '1.1rem', color: '#94a3b8' }}>spent</span>
            </div>
            <span className="acq-badge acq-badge-green">₹{metrics.budget.remaining.toLocaleString('en-IN')} Left</span>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '6px' }}>
            Strict lean capital discipline: Upwork Connects, domain, demo hosting &amp; reserve balance.
          </p>
          <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', marginTop: '16px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, Math.round((metrics.budget.actual / metrics.budget.spendCap) * 100))}%`, height: '100%', background: '#10b981' }}></div>
          </div>
        </div>
      </div>

      {/* Funnel Stage Breakdown */}
      <div className="acq-card" style={{ marginBottom: '28px' }}>
        <div className="acq-card-header">
          <h3 className="acq-card-title">
            <i className="fas fa-filter" style={{ color: '#a855f7' }}></i>
            Complete Sales Stage Distribution (11 Stages)
          </h3>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Auto-synced with Kanban Pipeline</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: '10px' }}>
          {Object.entries(stageCounts).map(([stage, count]: any) => (
            <div
              key={stage}
              style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '8px',
                padding: '12px 8px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: count > 0 ? '#38bdf8' : '#64748b' }}>
                {count}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'capitalize', marginTop: '4px', lineHeight: 1.2 }}>
                {stage.replace(/_/g, ' ').toLowerCase()}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Activity Timeline & Quick Tools */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Recent Activities */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-clock-rotate-left" style={{ color: '#06b6d4' }}></i>
              Live Sales Activity Timeline
            </h3>
            <Link href="/acquisition/activities" style={{ color: '#06b6d4', fontSize: '0.8rem', textDecoration: 'none' }}>
              View Daily Logs &rarr;
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentActivities.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: '0.84rem', padding: '16px 0', textAlign: 'center' }}>
                No recent activities recorded.
              </div>
            ) : (
              recentActivities.map((act: any) => (
                <div
                  key={act.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '10px 12px',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.04)',
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      background: 'rgba(2, 132, 199, 0.15)',
                      color: '#38bdf8',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.8rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fas fa-comment-dots"></i>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>
                        {act.lead?.name || 'Prospect'} ({act.lead?.leadCustomId})
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                        {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '2px' }}>{act.title}</div>
                    {act.description && (
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {act.description}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Operating Principles from Excel Sheet */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-shield-halved" style={{ color: '#10b981' }}></i>
              Master Operating Principles
            </h3>
            <span className="acq-badge acq-badge-green">Strict NDA</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem', color: '#cbd5e1' }}>
            <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
              <strong>1. Verified Contacts Only:</strong> Add every prospect in Leads. Do not enter guessed contact details or unverified claims.
            </div>
            <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
              <strong>2. Next Action Rule:</strong> Always set one next action and follow-up date for every active lead.
            </div>
            <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
              <strong>3. Lean Budget:</strong> Track real cash spend in Budget. Do not exceed ₹5,000 without a deliberate board decision.
            </div>
            <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
              <strong>4. Pine Script Priority:</strong> Focus first 15 days on Pine Script / TradingView. Use AI Automation and Web Development as secondary offers.
            </div>
            <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '6px', color: '#fca5a5' }}>
              <strong>5. Zero Profit Promises:</strong> Do not promise trading profits or guaranteed strategy performance. Clearly state backtest assumptions and risk boundaries.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

