'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface CustomerMemory {
  id: string;
  category: string;
  key: string;
  value: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

interface ChatSession {
  id: string;
  sessionId: string;
  createdAt: string;
  messages: ChatMessage[];
}

interface CustomerLead {
  id: string;
  fullName: string;
  mobile: string;
  normalizedMobile: string;
  email: string | null;
  companyName: string | null;
  requirements: string | null;
  interestedServices: string | null;
  customerType: string;
  leadStatus: string;
  source: string;
  consentGiven: boolean;
  consentTimestamp: string | null;
  marketingConsent: boolean;
  marketingConsentAt: string | null;
  assignedStaffId: string | null;
  assignedStaff: { id: string; fullName: string; email: string } | null;
  followUpStatus: string;
  followUpDate: string | null;
  internalNotes: string | null;
  customerPreferences: string | null;
  createdAt: string;
  lastInteractionAt: string;
  memories: CustomerMemory[];
  sessions: ChatSession[];
}

interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export default function AdminCustomersView({ embedded = false }: { embedded?: boolean }) {
  const [leads, setLeads] = useState<CustomerLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [consentFilter, setConsentFilter] = useState('ALL');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Metrics
  const [metrics, setMetrics] = useState({
    totalLeads: 0,
    qualifiedLeads: 0,
    pendingFollowUps: 0,
    convertedLeads: 0,
  });

  // Selected lead for drawer view
  const [selectedLead, setSelectedLead] = useState<CustomerLead | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form edit state inside drawer
  const [editStatus, setEditStatus] = useState('');
  const [editStaffId, setEditStaffId] = useState('');
  const [editFollowUpStatus, setEditFollowUpStatus] = useState('');
  const [editFollowUpDate, setEditFollowUpDate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Fetch leads from API
  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      if (serviceFilter !== 'ALL') params.append('service', serviceFilter);
      if (consentFilter !== 'ALL') params.append('consent', consentFilter);

      const res = await fetch(`/api/admin/customers?${params.toString()}`);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error('Access denied. Please log in with an administrative account.');
        }
        throw new Error(`Failed to load leads (${res.status})`);
      }

      const data = await res.json();
      if (data.success) {
        setLeads(data.data || []);
        if (data.metrics) setMetrics(data.metrics);
        if (data.staffList) setStaffList(data.staffList);
      } else {
        throw new Error(data.error || 'Failed to fetch customer data.');
      }
    } catch (err: any) {
      console.error('Customer leads error:', err);
      setError(err.message || 'An error occurred while loading customer data.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, serviceFilter, consentFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Open drawer and set edit state
  const handleOpenLead = (lead: CustomerLead) => {
    setSelectedLead(lead);
    setEditStatus(lead.leadStatus);
    setEditStaffId(lead.assignedStaffId || '');
    setEditFollowUpStatus(lead.followUpStatus);
    setEditFollowUpDate(lead.followUpDate ? lead.followUpDate.slice(0, 10) : '');
    setEditNotes(lead.internalNotes || '');
    setDrawerOpen(true);
  };

  // Save changes to lead
  const handleSaveLead = async () => {
    if (!selectedLead) return;
    try {
      setSavingNotes(true);
      const res = await fetch('/api/admin/customers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedLead.id,
          leadStatus: editStatus,
          assignedStaffId: editStaffId || null,
          followUpStatus: editFollowUpStatus,
          followUpDate: editFollowUpDate ? new Date(editFollowUpDate).toISOString() : null,
          internalNotes: editNotes,
        }),
      });

      if (!res.ok) throw new Error('Failed to update lead');
      const data = await res.json();

      if (data.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
        // Refresh leads list
        fetchLeads();
        // Update local selected lead
        setSelectedLead((prev) => (prev ? { ...prev, ...data.data } : null));
      }
    } catch (err) {
      console.error('Error saving lead:', err);
      alert('Failed to save changes. Please try again.');
    } finally {
      setSavingNotes(false);
    }
  };

  // Delete lead (GDPR)
  const handleDeleteLead = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this customer record and associated conversation memories? This action is irreversible.')) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/customers?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDrawerOpen(false);
        setSelectedLead(null);
        fetchLeads();
      } else {
        alert('Failed to delete customer record.');
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('Error during customer record deletion.');
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    window.location.href = '/api/admin/customers?export=csv';
  };

  return (
    <div style={{ minHeight: embedded ? 'auto' : '100vh', background: embedded ? 'transparent' : '#0a0f1d', color: '#f8fafc', padding: embedded ? '8px 0 32px' : '32px 24px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: embedded ? '100%' : '1400px', margin: '0 auto' }}>
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            {!embedded && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                <Link href="/portal/super-admin" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>
                  &larr; Super Admin Portal
                </Link>
                <span style={{ color: '#475569' }}>/</span>
                <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>CRM & Leads</span>
              </div>
            )}
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '8px', letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Customer Relationship & AI Lead Management
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.92rem', marginTop: '4px' }}>
              Real-time directory of visitors, captured leads, customer profiles, conversational memory facts, and team assignments.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={fetchLeads}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#e2e8f0',
                padding: '9px 16px',
                borderRadius: '8px',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              Refresh
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                border: 'none',
                color: '#ffffff',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '0.86rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              Export CSV
            </button>
            <Link
              href="/admin/ai-chats"
              style={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
                color: '#ffffff',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '0.86rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(147, 51, 234, 0.3)',
              }}
            >
              <i className="fas fa-comments"></i>
              AI Chat Logs (Quality)
            </Link>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '20px' }}>
            <div style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Customer Leads</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#f8fafc' }}>{metrics.totalLeads}</div>
            <div style={{ fontSize: '0.78rem', color: '#38bdf8', marginTop: '4px' }}>Aggregated across all channels</div>
          </div>
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '20px' }}>
            <div style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Qualified Leads</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#10b981' }}>{metrics.qualifiedLeads}</div>
            <div style={{ fontSize: '0.78rem', color: '#34d399', marginTop: '4px' }}>Requirements validated</div>
          </div>
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '20px' }}>
            <div style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Follow-ups Pending</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#f59e0b' }}>{metrics.pendingFollowUps}</div>
            <div style={{ fontSize: '0.78rem', color: '#fbbf24', marginTop: '4px' }}>Requires sales team touchpoint</div>
          </div>
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '20px' }}>
            <div style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Converted Clients</div>
            <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#c084fc' }}>{metrics.convertedLeads}</div>
            <div style={{ fontSize: '0.78rem', color: '#e879f9', marginTop: '4px' }}>Active partnerships established</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '16px', marginBottom: '24px', display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
          <div style={{ flex: '1 1 280px', position: 'relative' }}>
            <input
              type="text"
              placeholder="Search by name, mobile, email, requirements, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '8px',
                padding: '9px 14px',
                color: '#ffffff',
                fontSize: '0.88rem',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                background: '#0f172a',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '0.84rem',
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="QUALIFIED">Qualified</option>
              <option value="PROPOSAL_SENT">Proposal Sent</option>
              <option value="NEGOTIATING">Negotiating</option>
              <option value="CONVERTED">Converted</option>
              <option value="INACTIVE">Inactive</option>
            </select>

            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              style={{
                background: '#0f172a',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '0.84rem',
              }}
            >
              <option value="ALL">All Services</option>
              <option value="SAAS_MVP">SaaS MVP</option>
              <option value="FINTECH_ALGO_TRADING">FinTech / Algo Trading</option>
              <option value="AI_AUTOMATION">AI Automation</option>
              <option value="WEB_DEVELOPMENT">Web Development</option>
              <option value="MOBILE_DEVELOPMENT">Mobile App</option>
              <option value="CUSTOM_SOFTWARE">Custom Software</option>
              <option value="CONSULTING">Consulting</option>
            </select>

            <select
              value={consentFilter}
              onChange={(e) => setConsentFilter(e.target.value)}
              style={{
                background: '#0f172a',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '0.84rem',
              }}
            >
              <option value="ALL">All Consent</option>
              <option value="CONSENTED">Consented Only</option>
              <option value="NOT_CONSENTED">No Consent</option>
            </select>
          </div>
        </div>

        {/* Main Leads Table */}
        <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ display: 'inline-block', width: '28px', height: '28px', border: '3px solid rgba(56, 189, 248, 0.3)', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              <div style={{ marginTop: '14px', fontSize: '0.9rem' }}>Loading customer records...</div>
            </div>
          ) : error ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#ef4444' }}>
              <div style={{ fontSize: '1rem', fontWeight: 600 }}>{error}</div>
              <button
                type="button"
                onClick={fetchLeads}
                style={{ marginTop: '14px', background: '#38bdf8', color: '#080d1a', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 700, cursor: 'pointer' }}
              >
                Retry
              </button>
            </div>
          ) : leads.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#94a3b8' }}>No customer leads found</div>
              <p style={{ fontSize: '0.86rem', marginTop: '6px' }}>Try adjusting your search criteria or welcoming new visitors via the AI Assistant.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255, 255, 255, 0.04)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', color: '#94a3b8', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                    <th style={{ padding: '14px 18px' }}>Customer</th>
                    <th style={{ padding: '14px 18px' }}>Mobile & Contact</th>
                    <th style={{ padding: '14px 18px' }}>Requirements / Interest</th>
                    <th style={{ padding: '14px 18px' }}>Consent</th>
                    <th style={{ padding: '14px 18px' }}>Status</th>
                    <th style={{ padding: '14px 18px' }}>Follow-Up</th>
                    <th style={{ padding: '14px 18px' }}>Staff</th>
                    <th style={{ padding: '14px 18px' }}>Last Interaction</th>
                    <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => {
                    return (
                      <tr
                        key={lead.id}
                        style={{
                          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        {/* Customer Name & Company */}
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '0.92rem' }}>{lead.fullName}</div>
                          {lead.companyName && (
                            <div style={{ color: '#94a3b8', fontSize: '0.78rem', marginTop: '2px' }}>{lead.companyName}</div>
                          )}
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: '4px',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              background: 'rgba(56, 189, 248, 0.15)',
                              color: '#38bdf8',
                            }}
                          >
                            {lead.customerType}
                          </span>
                        </td>

                        {/* Mobile & Email */}
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontFamily: 'monospace', fontWeight: 600, color: '#38bdf8' }}>{lead.normalizedMobile}</div>
                          {lead.email ? (
                            <div style={{ color: '#cbd5e1', fontSize: '0.78rem', marginTop: '2px' }}>{lead.email}</div>
                          ) : (
                            <div style={{ color: '#64748b', fontSize: '0.75rem', fontStyle: 'italic', marginTop: '2px' }}>No email provided</div>
                          )}
                        </td>

                        {/* Requirements */}
                        <td style={{ padding: '14px 18px', maxWidth: '240px' }}>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#e2e8f0' }} title={lead.requirements || 'None'}>
                            {lead.requirements || 'Inquiry via AI Assistant'}
                          </div>
                          {lead.interestedServices && (
                            <div style={{ color: '#a78bfa', fontSize: '0.74rem', marginTop: '4px', fontWeight: 600 }}>
                              {lead.interestedServices}
                            </div>
                          )}
                        </td>

                        {/* Consent */}
                        <td style={{ padding: '14px 18px' }}>
                          {lead.consentGiven ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '3px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 600 }}>
                              ✓ Consented
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(148, 163, 184, 0.12)', color: '#94a3b8', padding: '3px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 600 }}>
                              Declined / Guest
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '14px 18px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              background:
                                lead.leadStatus === 'QUALIFIED' ? 'rgba(16, 185, 129, 0.2)' :
                                lead.leadStatus === 'NEW' ? 'rgba(56, 189, 248, 0.2)' :
                                lead.leadStatus === 'CONVERTED' ? 'rgba(192, 132, 252, 0.2)' :
                                lead.leadStatus === 'CONTACTED' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                              color:
                                lead.leadStatus === 'QUALIFIED' ? '#34d399' :
                                lead.leadStatus === 'NEW' ? '#38bdf8' :
                                lead.leadStatus === 'CONVERTED' ? '#c084fc' :
                                lead.leadStatus === 'CONTACTED' ? '#fbbf24' : '#cbd5e1',
                            }}
                          >
                            {lead.leadStatus}
                          </span>
                        </td>

                        {/* Follow Up */}
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontSize: '0.78rem', color: lead.followUpStatus === 'PENDING' ? '#fbbf24' : '#94a3b8', fontWeight: 600 }}>
                            {lead.followUpStatus}
                          </div>
                          {lead.followUpDate && (
                            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                              {new Date(lead.followUpDate).toLocaleDateString()}
                            </div>
                          )}
                        </td>

                        {/* Staff */}
                        <td style={{ padding: '14px 18px' }}>
                          {lead.assignedStaff ? (
                            <div style={{ fontSize: '0.82rem', color: '#e2e8f0', fontWeight: 600 }}>{lead.assignedStaff.fullName}</div>
                          ) : (
                            <span style={{ fontSize: '0.76rem', color: '#64748b', fontStyle: 'italic' }}>Unassigned</span>
                          )}
                        </td>

                        {/* Last Interaction */}
                        <td style={{ padding: '14px 18px', color: '#94a3b8', fontSize: '0.78rem' }}>
                          {new Date(lead.lastInteractionAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenLead(lead)}
                            style={{
                              background: 'rgba(56, 189, 248, 0.1)',
                              border: '1px solid rgba(56, 189, 248, 0.3)',
                              color: '#38bdf8',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            View & Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Customer Detail Drawer Modal */}
        {drawerOpen && selectedLead && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.75)',
              zIndex: 9999,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
            onClick={() => setDrawerOpen(false)}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '620px',
                height: '100%',
                background: '#0d1527',
                borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                overflowY: 'auto',
                boxShadow: '-8px 0 32px rgba(0, 0, 0, 0.6)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header */}
              <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>{selectedLead.fullName}</h2>
                  <div style={{ color: '#38bdf8', fontSize: '0.84rem', marginTop: '2px', fontFamily: 'monospace' }}>
                    {selectedLead.normalizedMobile}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}
                >
                  &times;
                </button>
              </div>

              {/* Drawer Content */}
              <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '22px' }}>
                {/* Status & Assignment Controls */}
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '16px' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '12px' }}>Lead Status & Pipeline</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Lead Status</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        style={{ width: '100%', background: '#0a0f1d', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#ffffff', padding: '8px', borderRadius: '6px', fontSize: '0.82rem' }}
                      >
                        <option value="NEW">New</option>
                        <option value="CONTACTED">Contacted</option>
                        <option value="QUALIFIED">Qualified</option>
                        <option value="PROPOSAL_SENT">Proposal Sent</option>
                        <option value="NEGOTIATING">Negotiating</option>
                        <option value="CONVERTED">Converted</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.74rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Assigned Staff</label>
                      <select
                        value={editStaffId}
                        onChange={(e) => setEditStaffId(e.target.value)}
                        style={{ width: '100%', background: '#0a0f1d', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#ffffff', padding: '8px', borderRadius: '6px', fontSize: '0.82rem' }}
                      >
                        <option value="">Unassigned</option>
                        {staffList.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.fullName} ({st.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Follow-up Status</label>
                      <select
                        value={editFollowUpStatus}
                        onChange={(e) => setEditFollowUpStatus(e.target.value)}
                        style={{ width: '100%', background: '#0a0f1d', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#ffffff', padding: '8px', borderRadius: '6px', fontSize: '0.82rem' }}
                      >
                        <option value="PENDING">Pending</option>
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.74rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>Follow-up Date</label>
                      <input
                        type="date"
                        value={editFollowUpDate}
                        onChange={(e) => setEditFollowUpDate(e.target.value)}
                        style={{ width: '100%', background: '#0a0f1d', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#ffffff', padding: '7px 8px', borderRadius: '6px', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Internal Notes */}
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '16px' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>Internal Notes & Strategy</div>
                  <textarea
                    rows={4}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Enter sales notes, call summaries, technical requirements..."
                    style={{
                      width: '100%',
                      background: '#0a0f1d',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      color: '#ffffff',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '0.84rem',
                      lineHeight: 1.5,
                      resize: 'vertical',
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px', alignItems: 'center', gap: '10px' }}>
                    {saveSuccess && <span style={{ color: '#34d399', fontSize: '0.8rem', fontWeight: 600 }}>✓ Changes saved!</span>}
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={handleSaveLead}
                      style={{
                        background: '#38bdf8',
                        color: '#080d1a',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      {savingNotes ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>

                {/* Customer Memories Vault */}
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '16px' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '10px' }}>
                    Customer Long-Term Memories ({selectedLead.memories.length})
                  </div>
                  {selectedLead.memories.length === 0 ? (
                    <div style={{ color: '#64748b', fontSize: '0.8rem', fontStyle: 'italic' }}>No customer facts saved yet.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selectedLead.memories.map((mem) => (
                        <div key={mem.id} style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '10px 12px', borderRadius: '6px', borderLeft: '3px solid #38bdf8' }}>
                          <div style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>
                            {mem.key} • {mem.category}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#f1f5f9', marginTop: '3px' }}>{mem.value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Conversation History Transcripts */}
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '16px' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '10px' }}>
                    Recent AI Conversation Transcripts ({selectedLead.sessions?.length || 0})
                  </div>
                  {!selectedLead.sessions || selectedLead.sessions.length === 0 ? (
                    <div style={{ color: '#64748b', fontSize: '0.8rem', fontStyle: 'italic' }}>No session logs linked.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {selectedLead.sessions.map((sess) => (
                        <div key={sess.id} style={{ background: '#0a0f1d', borderRadius: '8px', padding: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                              Session: <span style={{ fontFamily: 'monospace', color: '#cbd5e1' }}>{sess.sessionId}</span> • {new Date(sess.createdAt).toLocaleDateString()}
                            </div>
                            <Link
                              href={`/admin/ai-chats?sessionId=${encodeURIComponent(sess.sessionId)}`}
                              style={{
                                background: 'rgba(168, 85, 247, 0.2)',
                                border: '1px solid rgba(168, 85, 247, 0.4)',
                                color: '#c084fc',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <i className="fas fa-comments"></i> Open in Chat Format
                            </Link>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                            {sess.messages?.map((msg) => (
                              <div key={msg.id} style={{ fontSize: '0.78rem', lineHeight: 1.4, color: msg.role === 'user' ? '#38bdf8' : '#e2e8f0' }}>
                                <strong style={{ textTransform: 'capitalize' }}>{msg.role}: </strong>
                                {msg.content}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* GDPR Deletion Zone */}
                <div style={{ borderTop: '1px solid rgba(239, 68, 68, 0.2)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ef4444' }}>GDPR & Privacy Compliance</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Permanently remove customer record and all stored memories.</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteLead(selectedLead.id)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#ef4444',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Delete Record
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

