'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import '@/styles/acquisition.css';

interface Campaign {
  id: string;
  title: string;
  industry: string;
  location: string;
  serviceOffered: string;
  status: string;
  totalFound: number;
  totalContacted: number;
  totalReplies: number;
  lastRunAt: string | null;
  createdAt: string;
}

interface RecentLead {
  id: string;
  leadCustomId: string;
  name: string;
  companyOrChannel: string;
  email: string;
  phone: string;
  status: string;
  serviceInterest: string;
  estimatedBudget: number | null;
  createdAt: string;
}

export default function AcquisitionAutopilotPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [recentLeads, setRecentLeads] = useState<RecentLead[]>([]);
  const [stats, setStats] = useState({ totalCampaigns: 0, totalAutopilotLeads: 0, activeRunning: 0 });
  const [loading, setLoading] = useState(true);

  // Form inputs
  const [industry, setIndustry] = useState('Real Estate');
  const [location, setLocation] = useState('Dubai, UAE');
  const [serviceOffered, setServiceOffered] = useState('Full-Stack Web Engineering & AI Automation');
  const [companyTier, setCompanyTier] = useState('🚀 High-ROI Growth Businesses (Flexible Milestones & Value Pricing)');
  const [limit, setLimit] = useState(5);
  const [sendLiveEmail, setSendLiveEmail] = useState(false);

  // Execution state
  const [running, setRunning] = useState(false);
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [lastResult, setLastResult] = useState<any>(null);

  const fetchAutopilotData = async () => {
    try {
      const res = await fetch('/api/acquisition/autopilot');
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setCampaigns(json.campaigns || []);
          setRecentLeads(json.recentLeads || []);
          setStats(json.stats || { totalCampaigns: 0, totalAutopilotLeads: 0, activeRunning: 0 });
        }
      }
    } catch (err) {
      console.error('Error loading autopilot data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAutopilotData();
  }, []);

  const handleStartHunt = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setLiveLogs([
      `[${new Date().toLocaleTimeString()}] 🚀 Initiating Deep AI Hunter Engine (Sellbird Core)...`,
      `[${new Date().toLocaleTimeString()}] 🎯 Target: ${industry} in ${location} (${companyTier})`,
      `[${new Date().toLocaleTimeString()}] 📦 Batch Size: ${limit} prospects | Live Mail Dispatch: ${sendLiveEmail ? 'ENABLED' : 'SAFE DRAFT'}`,
      `[${new Date().toLocaleTimeString()}] 🔍 Scanning Global B2B Registries, Websites & Domain Records...`,
    ]);
    setLastResult(null);

    try {
      const res = await fetch('/api/acquisition/autopilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          industry,
          location,
          serviceOffered,
          limit,
          sendLiveEmail,
          title: `${industry} in ${location} - ${companyTier}`,
        }),
      });

      const data = await res.json();
      if (data.success && data.results) {
        setLiveLogs(data.results.logs || []);
        setLastResult(data.results);
        fetchAutopilotData();
      } else {
        setLiveLogs((prev) => [...prev, `❌ Error: ${data.error || 'Failed to complete hunt'}`]);
      }
    } catch (err: any) {
      setLiveLogs((prev) => [...prev, `❌ Network Error: ${err.message}`]);
    } finally {
      setRunning(false);
    }
  };

  const popularCities = ['Dubai, UAE', 'New York, USA', 'London, UK', 'Mumbai, India', 'Bangalore, India', 'Singapore'];
  const popularIndustries = ['Real Estate', 'Healthcare & Clinics', 'FinTech & Trading', 'SaaS Startups', 'E-commerce', 'Hotels & Tourism'];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '60px' }}>
      {/* Top Header Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2) 0%, rgba(168, 85, 247, 0.15) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          borderRadius: '16px',
          padding: '24px 28px',
          marginBottom: '28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', borderRadius: '20px', background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.3)', color: '#38bdf8', fontSize: '0.8rem', fontWeight: 700, marginBottom: '10px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
            Dual Mode Active: Autonomous AI Lead Hunter + Inbound Closer
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
            🚀 AI Lead Hunter &amp; Auto-Outreach Engine
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.92rem', marginTop: '6px', maxWidth: '680px', lineHeight: 1.5 }}>
            Autonomously discovers verified enterprises, extracts genuine business emails &amp; phone numbers, analyzes website tech stacks, and creates deep intelligence dossiers directly in your <strong>SapCod Sales Pipeline</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link href="/acquisition/leads" className="acq-btn-secondary" style={{ padding: '10px 16px', fontSize: '0.88rem' }}>
            <i className="fas fa-users-viewfinder"></i> All Leads List
          </Link>
          <Link href="/acquisition/pipeline" className="acq-btn-primary" style={{ padding: '10px 16px', fontSize: '0.88rem' }}>
            <i className="fas fa-table-columns"></i> View Deals Board
          </Link>
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="acq-grid-4" style={{ marginBottom: '28px' }}>
        <div className="acq-card" style={{ borderLeft: '4px solid #38bdf8' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            Total Auto-Hunted Leads
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#38bdf8', marginTop: '6px' }}>
            {stats.totalAutopilotLeads}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10b981', marginTop: '4px' }}>
            <i className="fas fa-check-circle"></i> Loaded in SapCod CRM Pipeline
          </div>
        </div>

        <div className="acq-card" style={{ borderLeft: '4px solid #a855f7' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            Campaign Batches Run
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#a855f7', marginTop: '6px' }}>
            {stats.totalCampaigns}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '4px' }}>
            Targeted Regional Slices
          </div>
        </div>

        <div className="acq-card" style={{ borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            Lead Discovery Engine
          </div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981', marginTop: '8px' }}>
            OpenStreetMap + Live Scraper
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
            Genuine Web &amp; DNS MX Verification
          </div>
        </div>

        <div className="acq-card" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            Intelligence Architecture
          </div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f59e0b', marginTop: '8px' }}>
            Financial &amp; Tech Stack Audit
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
            Dossiers ready for Deal Closing
          </div>
        </div>
      </div>

      {/* Main Execution Split Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px', alignItems: 'start' }}>
        {/* Left Side: Advanced 1-Click Launch Box */}
        <div
          className="acq-card"
          style={{
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#0284c7', display: 'grid', placeItems: 'center', color: '#fff', fontSize: '1.1rem' }}>
              <i className="fas fa-wand-magic-sparkles"></i>
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', margin: 0 }}>
                1-Click Autonomous Lead Hunt
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
                Select location &amp; industry. AI extracts verified contacts and builds deep dossiers.
              </p>
            </div>
          </div>

          <form onSubmit={handleStartHunt}>
            {/* Step 1: Location */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
                📍 1. Target Geography (City / Country)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Dubai, UAE or New York, USA"
                className="acq-input"
                style={{ width: '100%', marginBottom: '8px' }}
                required
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {popularCities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setLocation(city)}
                    style={{
                      background: location === city ? 'rgba(56, 189, 248, 0.25)' : 'rgba(30, 41, 59, 0.6)',
                      border: location === city ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
                      color: location === city ? '#38bdf8' : '#94a3b8',
                      fontSize: '0.72rem',
                      padding: '4px 10px',
                      borderRadius: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Industry */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
                🏢 2. Target Industry &amp; Niche
              </label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Real Estate, Doctors, Software"
                className="acq-input"
                style={{ width: '100%', marginBottom: '8px' }}
                required
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {popularIndustries.map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => setIndustry(ind)}
                    style={{
                      background: industry === ind ? 'rgba(168, 85, 247, 0.25)' : 'rgba(30, 41, 59, 0.6)',
                      border: industry === ind ? '1px solid #a855f7' : '1px solid rgba(148, 163, 184, 0.2)',
                      color: industry === ind ? '#c084fc' : '#94a3b8',
                      fontSize: '0.72rem',
                      padding: '4px 10px',
                      borderRadius: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    {ind}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Company Tier & Quality Filter */}
            <div style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', margin: 0 }}>
                  💎 3. Target Enterprise Quality Tier
                </label>
                <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '10px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                  ✓ Transparent Stage Milestones
                </span>
              </div>
              <select
                value={companyTier}
                onChange={(e) => setCompanyTier(e.target.value)}
                className="acq-input"
                style={{ width: '100%' }}
              >
                <option value="🚀 High-ROI Growth Businesses (Flexible Milestones & Value Pricing)">🚀 High-ROI Growth Businesses (Flexible Milestones &amp; Value Pricing)</option>
                <option value="⭐ Verified Local Market Leaders (Affordable Retainers & Custom SOW)">⭐ Verified Local Market Leaders (Affordable Retainers &amp; Custom SOW)</option>
                <option value="💡 Modern Ambitious Businesses & Founders (Smart Budget, Maximum Velocity)">💡 Modern Ambitious Businesses &amp; Founders (Smart Budget, Maximum Velocity)</option>
                <option value="🎯 Premium Growth Tier (Enterprise Quality at Transparent Stage Pricing)">🎯 Premium Growth Tier (Enterprise Quality at Transparent Stage Pricing)</option>
                <option value="⚡ Fast-Track SMBs & Local Practices (High-Speed Delivery & Budget-Friendly)">⚡ Fast-Track SMBs &amp; Local Practices (High-Speed Delivery &amp; Budget-Friendly)</option>
              </select>
              <div style={{ marginTop: '6px', fontSize: '0.74rem', color: '#94a3b8', lineHeight: 1.4 }}>
                <i className="fas fa-shield-halved" style={{ color: '#38bdf8', marginRight: '5px' }}></i>
                <strong>Desirable Value Pricing:</strong> No heavy lump-sums. Proposals feature flexible pay-as-you-go milestones with 100% code ownership.
              </div>
            </div>

            {/* Step 4: SapCod Core Offering */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
                💼 4. Primary SapCod Offering to Pitch
              </label>
              <select
                value={serviceOffered}
                onChange={(e) => setServiceOffered(e.target.value)}
                className="acq-input"
                style={{ width: '100%' }}
              >
                <option value="Full-Stack Web Engineering & AI Automation">Full-Stack Web Engineering &amp; AI Automation</option>
                <option value="Mobile App Development (iOS & Android)">Mobile App Development (iOS &amp; Android)</option>
                <option value="Pine Script & TradingView Custom Indicators">Pine Script &amp; TradingView Custom Indicators</option>
                <option value="Custom CRM & Enterprise ERP Systems">Custom CRM &amp; Enterprise ERP Systems</option>
                <option value="SaaS MVP Engineering for Startups">SaaS MVP Engineering for Startups</option>
              </select>
            </div>

            {/* Step 5: Batch Size & Dispatch Mode */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '22px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '6px' }}>
                  📦 Batch Quantity
                </label>
                <select
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="acq-input"
                  style={{ width: '100%' }}
                >
                  <option value={3}>3 Verified Accounts (Fast)</option>
                  <option value={5}>5 Verified Accounts (Recommended)</option>
                  <option value={10}>10 Verified Accounts (Standard)</option>
                  <option value={15}>15 Verified Accounts (Deep Batch)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '6px' }}>
                  🛡️ Email Dispatch Policy
                </label>
                <select
                  value={sendLiveEmail ? 'live' : 'draft'}
                  onChange={(e) => setSendLiveEmail(e.target.value === 'live')}
                  className="acq-input"
                  style={{ width: '100%' }}
                >
                  <option value="draft">Safe Proposal Draft (Review in CRM)</option>
                  <option value="live">Live Dispatch (Send Real Email)</option>
                </select>
              </div>
            </div>

            {/* Big Green 1-Click Launch Button */}
            <button
              type="submit"
              disabled={running}
              style={{
                width: '100%',
                padding: '16px',
                fontSize: '1.05rem',
                fontWeight: 800,
                color: '#fff',
                background: running
                  ? '#475569'
                  : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none',
                borderRadius: '12px',
                cursor: running ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.3)',
                transition: 'all 0.2s ease',
              }}
            >
              {running ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  <span>AI Hunting &amp; Deep Dossier Synthesis in Progress...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-rocket"></i>
                  <span>🚀 Launch 1-Click Autonomous Lead Hunt</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Live Terminal Console & Results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Terminal Card */}
          <div
            style={{
              background: '#090d16',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              borderRadius: '16px',
              padding: '20px',
              fontFamily: 'monospace',
              minHeight: '290px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #1e293b', paddingBottom: '10px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }}></span>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }}></span>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></span>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: '6px' }}>Live Engine Console</span>
              </div>
              {running && (
                <span style={{ fontSize: '0.74rem', color: '#38bdf8', animation: 'pulse 1.5s infinite' }}>
                  ● Worker Active
                </span>
              )}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', maxHeight: '240px', fontSize: '0.78rem', lineHeight: '1.6', color: '#e2e8f0' }}>
              {liveLogs.length === 0 ? (
                <div style={{ color: '#64748b', textAlign: 'center', marginTop: '60px' }}>
                  <i className="fas fa-terminal fa-2x" style={{ marginBottom: '10px', display: 'block', opacity: 0.5 }}></i>
                  Click <strong>&quot;Launch 1-Click Autonomous Lead Hunt&quot;</strong> to watch live discovery and scraping here.
                </div>
              ) : (
                liveLogs.map((log, idx) => (
                  <div key={idx} style={{ marginBottom: '4px' }}>
                    {log}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Result Alert Card */}
          {lastResult && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#10b981' }}>
                  🎉 {lastResult.totalContacted} High-Intent Leads Added to CRM!
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '2px' }}>
                  Verified emails and deep intelligence dossiers are saved and ready for follow-up.
                </div>
              </div>
              <Link href="/acquisition/leads" className="acq-btn-primary" style={{ fontSize: '0.82rem', padding: '8px 14px' }}>
                Open Leads List ➔
              </Link>
            </div>
          )}

          {/* How It Works Explainer in Clean English */}
          <div
            style={{
              background: 'rgba(30, 41, 59, 0.5)',
              border: '1px solid rgba(148, 163, 184, 0.15)',
              borderRadius: '12px',
              padding: '16px 18px',
            }}
          >
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
              💡 Autonomous Lead Hunter &amp; Pitch Engine (3 Steps)
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.6 }}>
              <strong>1. Google Maps &amp; Web Discovery:</strong> Live crawler queries Google Maps to extract verified business names, real phone numbers, and physical coordinates.<br/>
              <strong>2. Automated Company Profile &amp; Services:</strong> Every pitch auto-includes SapCod&apos;s full company profile, core capabilities (Next-Gen Web, Mobile Apps, AI Agents, CRM/ERP), and portfolio link.<br/>
              <strong>3. Desirable Value-Pricing Proposal:</strong> Eliminates high upfront friction by structuring offers into milestone-based stages with 100% code ownership.
            </div>
          </div>
        </div>
      </div>

      {/* Freshly Hunted Leads Table */}
      <div style={{ marginTop: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', margin: 0 }}>
              📋 Recently Discovered High-Intent Leads
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
              Fresh accounts discovered with real coordinates, website intelligence, and clean unassigned defaults.
            </p>
          </div>
          <Link href="/acquisition/leads?source=AUTOPILOT_AI_HUNT" className="acq-btn-secondary" style={{ fontSize: '0.8rem' }}>
            View All in Directory ➔
          </Link>
        </div>

        {recentLeads.length === 0 ? (
          <div className="acq-card" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <i className="fas fa-robot fa-2x" style={{ marginBottom: '10px', display: 'block', opacity: 0.5 }}></i>
            No Auto-Pilot leads found yet. Click <strong>&quot;Launch 1-Click Autonomous Lead Hunt&quot;</strong> above to generate your first batch!
          </div>
        ) : (
          <div className="acq-table-wrap">
            <table className="acq-table">
              <thead>
                <tr>
                  <th>Lead ID</th>
                  <th>Company &amp; Account</th>
                  <th>Verified Email</th>
                  <th>Phone / Mobile</th>
                  <th>Service Focus</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }}>
                        {lead.leadCustomId}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{lead.companyOrChannel || lead.name}</div>
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{lead.name}</div>
                    </td>
                    <td>
                      <a href={`mailto:${lead.email}`} style={{ color: '#38bdf8', textDecoration: 'none' }}>
                        {lead.email || 'N/A'}
                      </a>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>{lead.phone || 'N/A'}</td>
                    <td>
                      <span className="acq-badge-service">{lead.serviceInterest}</span>
                    </td>
                    <td>
                      <span className="acq-badge-status status-new">
                        {lead.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <Link
                        href={`/acquisition/leads/${lead.id}`}
                        className="acq-btn-secondary"
                        style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                      >
                        View Dossier &amp; Proposal ➔
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
