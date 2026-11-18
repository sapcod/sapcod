'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import '@/styles/acquisition.css';

export default function AcquisitionLeadsPage() {
  const searchParams = useSearchParams();
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [servicesList, setServicesList] = useState<Array<{ id: string; name: string; badge?: string }>>([]);

  // Modal State for New Lead
  const [showNewModal, setShowNewModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    companyOrChannel: '',
    country: 'India',
    prospectType: 'Startup Founder',
    serviceInterest: 'Web & SaaS MVP',
    source: 'LinkedIn',
    status: 'NEW_LEAD',
    profileUrl: '',
    email: '',
    phone: '',
    estimatedBudget: '',
    currency: 'INR',
    nextFollowUp: '',
    notes: '',
    painPoint: '',
  });

  // Load dynamic services list
  useEffect(() => {
    fetch('/api/acquisition/services?active=true')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.services) {
          setServicesList(d.services);
          if (d.services.length > 0 && !formData.serviceInterest) {
            setFormData((prev) => ({ ...prev, serviceInterest: d.services[0].name }));
          }
        }
      })
      .catch(() => {});
  }, []);

  // Open modal if URL has ?action=new
  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setShowNewModal(true);
    }
  }, [searchParams]);

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = new URLSearchParams({
        page: String(page),
        limit: '25',
        search,
        status: statusFilter,
        service: serviceFilter,
        source: sourceFilter,
      });

      const res = await fetch(`/api/acquisition/leads?${query.toString()}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to fetch leads');
      }

      setLeads(data.leads || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, serviceFilter, sourceFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch('/api/acquisition/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create lead');
      }

      setShowNewModal(false);
      setFormData({
        name: '',
        companyOrChannel: '',
        country: 'India',
        prospectType: 'Trading Educator',
        serviceInterest: 'Pine Script / TradingView',
        source: 'LinkedIn',
        status: 'NEW_LEAD',
        profileUrl: '',
        email: '',
        phone: '',
        estimatedBudget: '',
        currency: 'INR',
        nextFollowUp: '',
        notes: '',
        painPoint: '',
      });
      fetchLeads();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    window.location.href = '/api/acquisition/leads?export=csv';
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW_LEAD':
        return <span className="acq-badge acq-badge-blue">New Lead</span>;
      case 'RESEARCHED':
        return <span className="acq-badge acq-badge-blue">Researched</span>;
      case 'CONTACTED':
        return <span className="acq-badge acq-badge-purple">Contacted</span>;
      case 'FOLLOW_UP':
        return <span className="acq-badge acq-badge-amber">Follow-up</span>;
      case 'INTERESTED':
        return <span className="acq-badge acq-badge-amber">Interested</span>;
      case 'QUALIFIED':
        return <span className="acq-badge acq-badge-purple">Qualified</span>;
      case 'MEETING_SCHEDULED':
        return <span className="acq-badge acq-badge-blue">Meeting Set</span>;
      case 'PROPOSAL_SENT':
        return <span className="acq-badge acq-badge-purple">Proposal Sent</span>;
      case 'NEGOTIATION':
        return <span className="acq-badge acq-badge-amber">Negotiation</span>;
      case 'WON':
        return <span className="acq-badge acq-badge-green">Won 🏆</span>;
      case 'LOST':
        return <span className="acq-badge acq-badge-red">Lost</span>;
      default:
        return <span className="acq-badge">{status}</span>;
    }
  };

  return (
    <div>
      {/* Top Header Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Prospect &amp; Lead Directory</h2>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: '4px 0 0' }}>
            Showing {leads.length} of {pagination.total} total client opportunities
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" onClick={handleExportCsv} className="acq-btn-secondary">
            <i className="fas fa-file-csv"></i> Export CSV
          </button>
          <button type="button" onClick={() => setShowNewModal(true)} className="acq-btn-primary">
            <i className="fas fa-plus"></i> + Add Prospect
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          background: 'rgba(14, 23, 46, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '10px',
          padding: '16px',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
          <i className="fas fa-search" style={{ position: 'absolute', left: '12px', top: '12px', color: '#64748b' }}></i>
          <input
            type="text"
            placeholder="Search prospect name, company, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              background: '#070c18',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '8px',
              padding: '9px 12px 9px 36px',
              color: '#fff',
              fontSize: '0.86rem',
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ background: '#070c18', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.84rem' }}
        >
          <option value="ALL">All Statuses</option>
          <option value="NEW_LEAD">New Lead</option>
          <option value="RESEARCHED">Researched</option>
          <option value="CONTACTED">Contacted</option>
          <option value="FOLLOW_UP">Follow-up</option>
          <option value="INTERESTED">Interested</option>
          <option value="QUALIFIED">Qualified</option>
          <option value="MEETING_SCHEDULED">Meeting Scheduled</option>
          <option value="PROPOSAL_SENT">Proposal Sent</option>
          <option value="NEGOTIATION">Negotiation</option>
          <option value="WON">Won (Paid)</option>
          <option value="LOST">Lost</option>
        </select>

        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          style={{ background: '#070c18', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.84rem' }}
        >
          <option value="ALL">All Services</option>
          {servicesList.length > 0 ? (
            servicesList.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name} {s.badge ? `(${s.badge})` : ''}
              </option>
            ))
          ) : (
            <>
              <option value="Web & SaaS MVP">Web &amp; SaaS MVP</option>
              <option value="Custom Core Software">Custom Core Software</option>
              <option value="Applied AI & Agents">Applied AI &amp; Agents</option>
              <option value="FinTech & Auto Trading">FinTech &amp; Auto Trading</option>
              <option value="Workflow Automation">Workflow Automation</option>
              <option value="AI Marketing & GEO">AI Marketing &amp; GEO</option>
            </>
          )}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          style={{ background: '#070c18', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.84rem' }}
        >
          <option value="ALL">All Sources</option>
          <option value="LinkedIn">LinkedIn</option>
          <option value="YouTube">YouTube</option>
          <option value="Upwork">Upwork</option>
          <option value="Website AI">Website AI</option>
          <option value="Cold Outreach">Cold Outreach</option>
        </select>

        <button type="button" onClick={fetchLeads} className="acq-btn-secondary" style={{ padding: '8px 14px' }}>
          <i className="fas fa-rotate"></i> Refresh
        </button>
      </div>

      {/* Main Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#38bdf8' }}>
          <i className="fas fa-spinner fa-spin fa-2x"></i>
          <p style={{ marginTop: '12px', fontSize: '0.86rem', color: '#94a3b8' }}>Loading prospects...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '20px', background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', borderRadius: '8px' }}>
          {error}
        </div>
      ) : leads.length === 0 ? (
        <div className="acq-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'inline-grid', placeItems: 'center', color: '#64748b', fontSize: '1.2rem', marginBottom: '12px' }}>
            <i className="fas fa-users-slash"></i>
          </div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>No prospects found</h3>
          <p style={{ fontSize: '0.84rem', color: '#94a3b8', maxWidth: '420px', margin: '6px auto 16px' }}>
            No leads match your filter criteria. Try clearing search or add a new prospect from LinkedIn, YouTube, or Upwork.
          </p>
          <button type="button" onClick={() => setShowNewModal(true)} className="acq-btn-primary">
            + Add First Prospect
          </button>
        </div>
      ) : (
        <div className="acq-table-wrap">
          <table className="acq-table">
            <thead>
              <tr>
                <th>Lead ID</th>
                <th>Prospect &amp; Company</th>
                <th>Service Interest</th>
                <th>Source</th>
                <th>Status</th>
                <th>Est. Budget</th>
                <th>Next Follow-up</th>
                <th>Assigned</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }}>
                    <Link href={`/acquisition/leads/${l.id}`} style={{ color: '#38bdf8', textDecoration: 'none' }}>
                      {l.leadCustomId}
                    </Link>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: '#f8fafc' }}>
                      <Link href={`/acquisition/leads/${l.id}`} style={{ color: '#fff', textDecoration: 'none' }}>
                        {l.name}
                      </Link>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                      {l.companyOrChannel || l.country || 'Individual Prospect'}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{l.serviceInterest}</span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{l.source}</span>
                  </td>
                  <td>{renderStatusBadge(l.status)}</td>
                  <td style={{ fontWeight: 700, color: '#34d399' }}>
                    {l.estimatedBudget ? `${l.currency === 'USD' ? '$' : '₹'}${l.estimatedBudget.toLocaleString()}` : '—'}
                  </td>
                  <td style={{ fontSize: '0.78rem', color: l.nextFollowUp && new Date(l.nextFollowUp) < new Date() ? '#f87171' : '#94a3b8' }}>
                    {l.nextFollowUp ? new Date(l.nextFollowUp).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ fontSize: '0.78rem' }}>
                    {l.assignedUser?.fullName || 'Unassigned'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <Link
                      href={`/acquisition/leads/${l.id}`}
                      style={{
                        background: 'rgba(2, 132, 199, 0.15)',
                        border: '1px solid rgba(2, 132, 199, 0.3)',
                        color: '#38bdf8',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      View 360° &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* New Lead Modal */}
      {showNewModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(3, 7, 18, 0.85)',
            backdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#0b1329',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '28px',
              color: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>Create New Prospect Opportunity</h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                  Enter verified business information. Do not enter unverified claims.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            {formError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', padding: '10px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.82rem' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateLead} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aditya Deshmukh"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Company / YouTube Channel / Community
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AlphaScalp Trading"
                    value={formData.companyOrChannel}
                    onChange={(e) => setFormData({ ...formData, companyOrChannel: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Country
                  </label>
                  <input
                    type="text"
                    placeholder="India / USA / UK"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Prospect Type
                  </label>
                  <select
                    value={formData.prospectType}
                    onChange={(e) => setFormData({ ...formData, prospectType: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  >
                    <option value="Trading Educator">Trading Educator</option>
                    <option value="Technical Analyst">Technical Analyst</option>
                    <option value="Trader">Independent Trader</option>
                    <option value="FinTech Founder">FinTech Founder</option>
                    <option value="Agency">Digital Agency</option>
                    <option value="Startup Founder">Startup Founder</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Service Interest *
                  </label>
                  <select
                    value={formData.serviceInterest}
                    onChange={(e) => setFormData({ ...formData, serviceInterest: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  >
                    {servicesList.length > 0 ? (
                      servicesList.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} {s.badge ? `(${s.badge})` : ''}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Web & SaaS MVP">Web &amp; SaaS MVP (Next.js 15)</option>
                        <option value="Custom Core Software">Custom Core Software (ERP / CRM)</option>
                        <option value="Applied AI & Agents">Applied AI &amp; Agents (AI / RAG)</option>
                        <option value="FinTech & Auto Trading">FinTech &amp; Auto Trading (SUB-80MS)</option>
                        <option value="Workflow Automation">Workflow Automation (N8N)</option>
                        <option value="AI Marketing & GEO">AI Marketing &amp; GEO (GEO SEARCH)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Lead Source
                  </label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  >
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="YouTube">YouTube</option>
                    <option value="Upwork">Upwork</option>
                    <option value="Website AI">Website AI Lead</option>
                    <option value="Cold Outreach">Cold Outreach</option>
                    <option value="Referral">Referral / Partnership</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Estimated Budget (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 35000"
                    value={formData.estimatedBudget}
                    onChange={(e) => setFormData({ ...formData, estimatedBudget: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="client@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="+91..."
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                  Profile / Website / Channel URL
                </label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/... or https://youtube.com/@..."
                  value={formData.profileUrl}
                  onChange={(e) => setFormData({ ...formData, profileUrl: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Pipeline Stage
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  >
                    <option value="NEW_LEAD">New Lead</option>
                    <option value="RESEARCHED">Researched</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="FOLLOW_UP">Follow-up</option>
                    <option value="INTERESTED">Interested</option>
                    <option value="QUALIFIED">Qualified</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                    Next Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={formData.nextFollowUp}
                    onChange={(e) => setFormData({ ...formData, nextFollowUp: e.target.value })}
                    style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>
                  Notes &amp; Specific Pain Points
                </label>
                <textarea
                  rows={3}
                  placeholder="Document specific workflow pain point or indicator requirement..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', color: '#cbd5e1', padding: '9px 16px', borderRadius: '8px', fontSize: '0.84rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="acq-btn-primary"
                >
                  {submitting && <i className="fas fa-spinner fa-spin"></i>}
                  Save Prospect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

