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
  estimatedBudget: number;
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
      `[${new Date().toLocaleTimeString()}] 🚀 Initiating AI Hunter Engine (Sellbird Core)...`,
      `[${new Date().toLocaleTimeString()}] 🎯 Target: ${industry} in ${location}`,
      `[${new Date().toLocaleTimeString()}] 📦 Batch Size: ${limit} prospects | Live Mail: ${sendLiveEmail ? 'ENABLED' : 'SIMULATION SAFE DRAFT'}`,
      `[${new Date().toLocaleTimeString()}] 🔍 Scanning OpenStreetMap & Verified B2B Registries...`,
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
            Dual Mode Active: AI Auto-Pilot + Manual Copilot
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
            🚀 AI Lead Hunter &amp; Auto-Outreach Engine
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.92rem', marginTop: '6px', maxWidth: '680px', lineHeight: 1.5 }}>
            यह सिस्टम इंटरनेट से आपके लिए ऑटोमैटिकली नई कंपनियाँ ढूँढता है, उनके बिज़नेस ईमेल निकालता है, और AI से पर्सनलाइज़्ड प्रपोज़ल ईमेल भेजकर उन्हें सीधे आपकी <strong>SapCod Sales Pipeline</strong> में जोड़ देता है।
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

      {/* 4 Summary Stats */}
      <div className="acq-grid-4" style={{ marginBottom: '28px' }}>
        <div className="acq-card" style={{ borderLeft: '4px solid #38bdf8' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            Total Auto-Hunted Leads
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#38bdf8', marginTop: '6px' }}>
            {stats.totalAutopilotLeads}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10b981', marginTop: '4px' }}>
            <i className="fas fa-check-circle"></i> In SapCod CRM Pipeline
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
            Targeted City Hunts
          </div>
        </div>

        <div className="acq-card" style={{ borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            Lead Discovery Engine
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#10b981', marginTop: '8px' }}>
            OpenStreetMap + B2B
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
            Global Business Discovery
          </div>
        </div>

        <div className="acq-card" style={{ borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>
            AI Outreach Generator
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f59e0b', marginTop: '8px' }}>
            SapCod Enterprise Pitch
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
            Auto-Personalized for each client
          </div>
        </div>
      </div>

      {/* Main Execution Split Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px', alignItems: 'start' }}>
        {/* Left Side: Kid-Simple 1-Click Launch Box */}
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
                1-Click Lead Hunt (नया हंट शुरू करें)
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
                शहर और बिज़नेस चुनिए, AI बाकी सारा काम खुद करेगा।
              </p>
            </div>
          </div>

          <form onSubmit={handleStartHunt}>
            {/* Step 1: Location */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
                📍 1. कहाँ के क्लाइंट चाहिए? (Target City / Country)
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
                🏢 2. किस तरह की कंपनियाँ चाहिए? (Target Industry)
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

            {/* Step 3: SapCod Service */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
                💼 3. क्या सर्विस बेचनी है? (SapCod Offering to Pitch)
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

            {/* Step 4: Batch Size & Mode */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '22px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '6px' }}>
                  📦 कितनी लीड्स चाहिए?
                </label>
                <select
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="acq-input"
                  style={{ width: '100%' }}
                >
                  <option value={3}>3 Leads (Super Fast)</option>
                  <option value={5}>5 Leads (Recommended)</option>
                  <option value={10}>10 Leads (Standard)</option>
                  <option value={15}>15 Leads (Deep Batch)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '6px' }}>
                  🛡️ ईमेल भेजने का तरीका
                </label>
                <select
                  value={sendLiveEmail ? 'live' : 'draft'}
                  onChange={(e) => setSendLiveEmail(e.target.value === 'live')}
                  className="acq-input"
                  style={{ width: '100%' }}
                >
                  <option value="draft">Safe Preview (Draft &amp; Log)</option>
                  <option value="live">Live Send (Real Email Dispatch)</option>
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
                  <span>AI Hunting in Progress... (खोज जारी है)</span>
                </>
              ) : (
                <>
                  <i className="fas fa-rocket"></i>
                  <span>🚀 Start Auto-Pilot Lead Hunt (अभी शुरू करें)</span>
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
                  Click <strong>&quot;Start Auto-Pilot Lead Hunt&quot;</strong> to watch the live discovery process here.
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
                  🎉 {lastResult.totalContacted} New Leads Added To CRM!
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '2px' }}>
                  Verified emails were discovered and linked to your Deals Pipeline.
                </div>
              </div>
              <Link href="/acquisition/leads" className="acq-btn-primary" style={{ fontSize: '0.82rem', padding: '8px 14px' }}>
                Open Leads List ➔
              </Link>
            </div>
          )}

          {/* How It Works Explainer for anyone */}
          <div
            style={{
              background: 'rgba(30, 41, 59, 0.5)',
              border: '1px solid rgba(148, 163, 184, 0.15)',
              borderRadius: '12px',
              padding: '16px 18px',
            }}
          >
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
              💡 यह सिस्टम कैसे काम करता है? (3 Simple Steps)
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.6 }}>
              <strong>1. खोज (Hunting):</strong> Sellbird कोर इंजन ओपन मैप्स और ऑनलाइन डायरेक्ट्रीज से कंपनियों की लिस्ट बनाता है。<br/>
              <strong>2. ईमेल जांच (Verification):</strong> उनका ऑफिशियल बिज़नेस ईमेल ढूँढकर DNS MX रिकॉर्ड से चेक करता है。<br/>
              <strong>3. ऑटो सिंक (SapCod CRM):</strong> तैयार प्रपोज़ल ईमेल के साथ लीड को तुरंत आपके CRM बोर्ड पर ला देता है।
            </div>
          </div>
        </div>
      </div>

      {/* Freshly Hunted Leads Table */}
      <div style={{ marginTop: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', margin: 0 }}>
              📋 Recently Discovered Auto-Pilot Leads
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
              These leads were automatically discovered and imported by the AI Hunter engine.
            </p>
          </div>
          <Link href="/acquisition/leads?source=AUTOPILOT_AI_HUNT" className="acq-btn-secondary" style={{ fontSize: '0.8rem' }}>
            View All in Directory ➔
          </Link>
        </div>

        {recentLeads.length === 0 ? (
          <div className="acq-card" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <i className="fas fa-robot fa-2x" style={{ marginBottom: '10px', display: 'block', opacity: 0.5 }}></i>
            No Auto-Pilot leads found yet. Click <strong>&quot;Start Auto-Pilot Lead Hunt&quot;</strong> above to generate your first batch!
          </div>
        ) : (
          <div className="acq-table-wrap">
            <table className="acq-table">
              <thead>
                <tr>
                  <th>Lead ID</th>
                  <th>Company &amp; Name</th>
                  <th>Verified Email</th>
                  <th>Phone / Contact</th>
                  <th>Interested Service</th>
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
                      <span className="acq-badge-status status-contacted">
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      <Link
                        href={`/acquisition/leads/${lead.id}`}
                        className="acq-btn-secondary"
                        style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                      >
                        View Profile ➔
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
