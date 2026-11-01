'use client';

import React, { useState, useMemo } from 'react';
import {
  ApexCrmState,
  CrmLead,
  CrmContact,
  CrmCompany,
  CrmActivity,
} from '@/lib/demo-runtime/apex-crm-fixtures';
import '@/styles/apex-crm.css';

interface ApexCrmAppProps {
  initialCrmState: ApexCrmState;
  onSimulateOutboxUpdate: () => void;
}

const KANBAN_STAGES: Array<{ id: CrmLead['stage']; label: string; color: string }> = [
  { id: 'new', label: 'New Inquiries', color: '#60a5fa' },
  { id: 'contacted', label: 'Contacted', color: '#38bdf8' },
  { id: 'qualified', label: 'Qualified', color: '#a78bfa' },
  { id: 'proposal', label: 'Proposal Sent', color: '#f472b6' },
  { id: 'negotiation', label: 'Negotiation', color: '#fbbf24' },
  { id: 'won', label: 'Won / Closed', color: '#34d399' },
  { id: 'lost', label: 'Lost', color: '#f87171' },
];

export default function ApexCrmApp({ initialCrmState, onSimulateOutboxUpdate }: ApexCrmAppProps) {
  const [crm, setCrm] = useState<ApexCrmState>(initialCrmState);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'pipeline' | 'leads' | 'contacts' | 'companies' | 'email'>('dashboard');

  // Lead Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Modals & Drawers
  const [isNewLeadDrawerOpen, setIsNewLeadDrawerOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<CrmLead | null>(null);

  // New Lead Form State
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadCompany, setNewLeadCompany] = useState('');
  const [newLeadDealValue, setNewLeadDealValue] = useState('25000');
  const [newLeadPriority, setNewLeadPriority] = useState<CrmLead['priority']>('HIGH');
  const [newLeadSource, setNewLeadSource] = useState<CrmLead['source']>('Organic Web');

  // Simulated Email Compose State
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);

  // 1. Calculations & Dashboard Metrics
  const metrics = useMemo(() => {
    const totalLeads = crm.leads.length;
    const qualifiedLeads = crm.leads.filter((l) => l.status === 'QUALIFIED').length;
    const activeDeals = crm.leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost').length;
    const wonDeals = crm.leads.filter((l) => l.stage === 'won').length;
    const totalPipelineValue = crm.leads
      .filter((l) => l.stage !== 'lost')
      .reduce((sum, l) => sum + l.dealValue, 0);
    const wonValue = crm.leads
      .filter((l) => l.stage === 'won')
      .reduce((sum, l) => sum + l.dealValue, 0);
    const winRate = totalLeads > 0 ? Math.round((wonDeals / totalLeads) * 100) : 0;

    return { totalLeads, qualifiedLeads, activeDeals, wonDeals, totalPipelineValue, wonValue, winRate };
  }, [crm.leads]);

  // 2. Filtered Leads
  const filteredLeads = useMemo(() => {
    return crm.leads.filter((lead) => {
      const matchesSearch =
        searchQuery === '' ||
        lead.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.company.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesPriority = filterPriority === 'ALL' || lead.priority === filterPriority;
      const matchesStatus = filterStatus === 'ALL' || lead.status === filterStatus;

      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [crm.leads, searchQuery, filterPriority, filterStatus]);

  // 3. API Actions (In-Memory Session Mutations)
  const mutateServer = async (action: string, payload: any) => {
    try {
      const res = await fetch('/api/demo/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.crm) setCrm(data.crm);
        if (action === 'SEND_SIMULATED_EMAIL') onSimulateOutboxUpdate();
      }
    } catch {
      // Local optimistic fallback
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadCompany.trim()) return;

    const payload = {
      fullName: newLeadName,
      company: newLeadCompany,
      dealValue: Number(newLeadDealValue) || 15000,
      priority: newLeadPriority,
      source: newLeadSource,
    };

    await mutateServer('CREATE_LEAD', payload);

    setNewLeadName('');
    setNewLeadCompany('');
    setIsNewLeadDrawerOpen(false);
  };

  const handleMoveStage = async (leadId: string, newStage: CrmLead['stage']) => {
    // Optimistic UI update
    setCrm((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: newStage } : l)),
    }));
    await mutateServer('UPDATE_STAGE', { leadId, newStage });
  };

  const handleDeleteLead = async (leadId: string) => {
    if (confirm('Are you sure you want to delete this simulated lead from your session?')) {
      setCrm((prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== leadId),
      }));
      setSelectedLead(null);
      await mutateServer('DELETE_LEAD', { leadId });
    }
  };

  const handleSendSimulatedEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailRecipient.trim() || !emailSubject.trim()) return;

    await mutateServer('SEND_SIMULATED_EMAIL', {
      recipient: emailRecipient,
      subject: emailSubject,
      messageBody: emailBody,
    });

    setEmailFeedback(`✓ Email recorded in Simulated Outbox! Real networks were air-gapped.`);
    setEmailSubject('');
    setEmailBody('');
    setTimeout(() => setEmailFeedback(null), 5000);
  };

  return (
    <div className="crm-container">
      {/* Simulation Disclaimer Ribbon */}
      <div
        style={{
          background: 'rgba(56, 189, 248, 0.1)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          padding: '10px 16px',
          borderRadius: '8px',
          fontSize: '0.82rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: '#38bdf8',
        }}
      >
        <span>
          <i className="fas fa-info-circle" style={{ marginRight: '8px' }}></i>
          <strong>ApexFlow CRM Live Sandbox:</strong> All leads, deals, and emails are isolated in your 60-minute in-memory session.
        </span>
        <span style={{ fontSize: '0.74rem', opacity: 0.8 }}>No Real DB Mutations</span>
      </div>

      {/* CRM Subnavigation */}
      <nav className="crm-subnav" aria-label="CRM Modules">
        <button
          type="button"
          className={`crm-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <i className="fas fa-chart-line"></i> Dashboard
        </button>
        <button
          type="button"
          className={`crm-tab-btn ${activeTab === 'pipeline' ? 'active' : ''}`}
          onClick={() => setActiveTab('pipeline')}
        >
          <i className="fas fa-columns"></i> Kanban Pipeline ({metrics.activeDeals})
        </button>
        <button
          type="button"
          className={`crm-tab-btn ${activeTab === 'leads' ? 'active' : ''}`}
          onClick={() => setActiveTab('leads')}
        >
          <i className="fas fa-address-book"></i> Leads ({metrics.totalLeads})
        </button>
        <button
          type="button"
          className={`crm-tab-btn ${activeTab === 'contacts' ? 'active' : ''}`}
          onClick={() => setActiveTab('contacts')}
        >
          <i className="fas fa-users"></i> Contacts ({crm.contacts.length})
        </button>
        <button
          type="button"
          className={`crm-tab-btn ${activeTab === 'companies' ? 'active' : ''}`}
          onClick={() => setActiveTab('companies')}
        >
          <i className="fas fa-building"></i> Accounts ({crm.companies.length})
        </button>
        <button
          type="button"
          className={`crm-tab-btn ${activeTab === 'email' ? 'active' : ''}`}
          onClick={() => setActiveTab('email')}
        >
          <i className="fas fa-paper-plane"></i> Email Composer
        </button>
      </nav>

      {/* ======================================================== */}
      {/* MODULE 1: DASHBOARD                                      */}
      {/* ======================================================== */}
      {activeTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Key Revenue Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div className="demo-kpi-card">
              <div className="demo-kpi-card-header">
                <span>Total Pipeline Value</span>
                <i className="fas fa-sack-dollar" style={{ color: '#38bdf8' }}></i>
              </div>
              <div className="demo-kpi-val">${metrics.totalPipelineValue.toLocaleString()}</div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                {metrics.activeDeals} active in-flight deals
              </div>
            </div>

            <div className="demo-kpi-card">
              <div className="demo-kpi-card-header">
                <span>Closed Revenue Won</span>
                <i className="fas fa-trophy" style={{ color: '#34d399' }}></i>
              </div>
              <div className="demo-kpi-val" style={{ color: '#34d399' }}>
                ${metrics.wonValue.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                {metrics.wonDeals} deals closed this quarter
              </div>
            </div>

            <div className="demo-kpi-card">
              <div className="demo-kpi-card-header">
                <span>Opportunity Win Rate</span>
                <i className="fas fa-chart-pie" style={{ color: '#c084fc' }}></i>
              </div>
              <div className="demo-kpi-val" style={{ color: '#c084fc' }}>{metrics.winRate}%</div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                +8.4% above SaaS benchmark
              </div>
            </div>

            <div className="demo-kpi-card">
              <div className="demo-kpi-card-header">
                <span>Qualified Opportunities</span>
                <i className="fas fa-filter" style={{ color: '#facc15' }}></i>
              </div>
              <div className="demo-kpi-val" style={{ color: '#facc15' }}>{metrics.qualifiedLeads}</div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                Out of {metrics.totalLeads} total inquiries
              </div>
            </div>
          </div>

          {/* Activity Stream & Quick Action Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            {/* Recent Activity Timeline */}
            <div
              style={{
                background: 'var(--demo-card-bg)',
                border: '1px solid var(--demo-border)',
                borderRadius: '12px',
                padding: '20px',
              }}
            >
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-clock-rotate-left" style={{ color: '#38bdf8' }}></i>
                Sales Activity Stream
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {crm.activities.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '10px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      borderRadius: '8px',
                    }}
                  >
                    <i
                      className={`fas ${
                        act.type === 'meeting'
                          ? 'fa-calendar-check'
                          : act.type === 'call'
                          ? 'fa-phone'
                          : 'fa-envelope'
                      }`}
                      style={{ color: '#38bdf8', marginTop: '4px' }}
                    ></i>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#f1f5f9' }}>{act.title}</div>
                      <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                        Lead: {act.leadName} &bull; {act.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions Card */}
            <div
              style={{
                background: 'var(--demo-card-bg)',
                border: '1px solid var(--demo-border)',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>
                  Quick Pipeline Actions
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.5, marginBottom: '20px' }}>
                  Test real CRM workflows. Create leads, trigger Kanban moves, or compose emails. All operations are isolated to your guest session.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsNewLeadDrawerOpen(true)}
                  className="btn-demo-buy"
                  style={{ width: '100%', padding: '10px', justifyContent: 'center' }}
                >
                  <i className="fas fa-plus"></i> Add New Sales Lead
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pipeline')}
                  className="btn-demo-quote"
                  style={{ width: '100%', padding: '10px', justifyContent: 'center' }}
                >
                  <i className="fas fa-columns"></i> View Interactive Kanban Board
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODULE 2: KANBAN PIPELINE                                */}
      {/* ======================================================== */}
      {activeTab === 'pipeline' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800 }}>Deal Pipeline Stages</h2>
            <button
              type="button"
              onClick={() => setIsNewLeadDrawerOpen(true)}
              className="btn-demo-buy"
            >
              <i className="fas fa-plus"></i> New Deal
            </button>
          </div>

          <div className="kanban-board-container">
            {KANBAN_STAGES.map((col) => {
              const stageLeads = crm.leads.filter((l) => l.stage === col.id);
              const colValue = stageLeads.reduce((sum, l) => sum + l.dealValue, 0);

              return (
                <div key={col.id} className="kanban-column">
                  <div className="kanban-column-header">
                    <span className="kanban-col-title" style={{ color: col.color }}>
                      <i className="fas fa-circle" style={{ fontSize: '0.55rem' }}></i>
                      {col.label}
                    </span>
                    <span className="kanban-col-count">{stageLeads.length}</span>
                  </div>

                  <div style={{ padding: '8px 16px', fontSize: '0.78rem', color: '#64748b', borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                    Total: ${colValue.toLocaleString()}
                  </div>

                  <div className="kanban-cards-list">
                    {stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="kanban-deal-card"
                        onClick={() => setSelectedLead(lead)}
                      >
                        <div className="deal-card-name">{lead.fullName}</div>
                        <div className="deal-card-company">{lead.company}</div>

                        <div className="deal-card-meta">
                          <span className="deal-card-value">${lead.dealValue.toLocaleString()}</span>
                          <span className={`badge-priority-${lead.priority.toLowerCase().substring(0, 3)}`}>
                            {lead.priority}
                          </span>
                        </div>

                        {/* Stage Transition Buttons */}
                        <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
                          {col.id !== 'won' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const currentIndex = KANBAN_STAGES.findIndex((s) => s.id === col.id);
                                if (currentIndex < KANBAN_STAGES.length - 1) {
                                  handleMoveStage(lead.id, KANBAN_STAGES[currentIndex + 1].id);
                                }
                              }}
                              style={{
                                flex: 1,
                                padding: '4px',
                                fontSize: '0.7rem',
                                background: 'rgba(255, 255, 255, 0.06)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                borderRadius: '4px',
                                color: '#38bdf8',
                                cursor: 'pointer',
                              }}
                              title="Advance to next stage"
                            >
                              Advance &rarr;
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODULE 3: LEADS LISTING                                   */}
      {/* ======================================================== */}
      {activeTab === 'leads' && (
        <div className="crm-table-container">
          <div className="crm-table-toolbar">
            <div className="crm-table-search">
              <i className="fas fa-search"></i>
              <input
                type="text"
                placeholder="Search leads by name or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <select
                className="crm-form-select"
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                style={{ padding: '8px 12px', fontSize: '0.85rem' }}
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>

              <button
                type="button"
                onClick={() => setIsNewLeadDrawerOpen(true)}
                className="btn-demo-buy"
              >
                <i className="fas fa-plus"></i> New Lead
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="crm-data-table">
              <thead>
                <tr>
                  <th>Lead Name</th>
                  <th>Company</th>
                  <th>Deal Value</th>
                  <th>Priority</th>
                  <th>Stage</th>
                  <th>Acquisition Source</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td style={{ fontWeight: 600 }}>{lead.fullName}</td>
                    <td>{lead.company}</td>
                    <td style={{ fontWeight: 700, color: '#38bdf8' }}>${lead.dealValue.toLocaleString()}</td>
                    <td>
                      <span className={`badge-priority-${lead.priority.toLowerCase().substring(0, 3)}`}>
                        {lead.priority}
                      </span>
                    </td>
                    <td>
                      <span style={{ textTransform: 'uppercase', fontSize: '0.74rem', fontWeight: 700, color: '#94a3b8' }}>
                        {lead.stage}
                      </span>
                    </td>
                    <td>{lead.source}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedLead(lead)}
                          style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer' }}
                          title="View Details"
                        >
                          <i className="fas fa-eye"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEmailRecipient(lead.email);
                            setEmailSubject(`Proposal Follow-up for ${lead.company}`);
                            setActiveTab('email');
                          }}
                          style={{ background: 'none', border: 'none', color: '#34d399', cursor: 'pointer' }}
                          title="Simulate Email"
                        >
                          <i className="fas fa-envelope"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLead(lead.id)}
                          style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}
                          title="Delete Lead"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODULE 4: CONTACTS DIRECTORY                             */}
      {/* ======================================================== */}
      {activeTab === 'contacts' && (
        <div className="crm-table-container">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--demo-border)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Key Stakeholder Directory</h3>
          </div>
          <table className="crm-data-table">
            <thead>
              <tr>
                <th>Contact</th>
                <th>Role</th>
                <th>Company</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Pipeline Association</th>
              </tr>
            </thead>
            <tbody>
              {crm.contacts.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.fullName}</td>
                  <td>{c.role}</td>
                  <td>{c.company}</td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td style={{ color: '#38bdf8', fontWeight: 700 }}>${c.linkedDealValue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODULE 5: COMPANIES DIRECTORY                            */}
      {/* ======================================================== */}
      {activeTab === 'companies' && (
        <div className="crm-table-container">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--demo-border)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Enterprise Accounts &amp; Clients</h3>
          </div>
          <table className="crm-data-table">
            <thead>
              <tr>
                <th>Account Name</th>
                <th>Industry</th>
                <th>Headcount</th>
                <th>Annual Revenue</th>
                <th>Active Deals</th>
              </tr>
            </thead>
            <tbody>
              {crm.companies.map((comp) => (
                <tr key={comp.id}>
                  <td style={{ fontWeight: 600 }}>{comp.name}</td>
                  <td>{comp.industry}</td>
                  <td>{comp.employeeCount}</td>
                  <td style={{ color: '#34d399', fontWeight: 700 }}>{comp.annualRevenue}</td>
                  <td>{comp.activeDeals} Active Deal</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODULE 6: SIMULATED EMAIL COMPOSER                       */}
      {/* ======================================================== */}
      {activeTab === 'email' && (
        <div
          style={{
            background: 'var(--demo-card-bg)',
            border: '1px solid var(--demo-border)',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '650px',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>
            Simulated B2B Email Dispatcher
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '20px' }}>
            Compose follow-up proposals. Dispatched emails are air-gapped from production Hostinger SMTP and logged inside your in-memory Simulated Outbox.
          </p>

          {emailFeedback && (
            <div style={{ background: 'rgba(52, 211, 153, 0.15)', border: '1px solid rgba(52, 211, 153, 0.4)', color: '#34d399', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.85rem' }}>
              {emailFeedback}
            </div>
          )}

          <form onSubmit={handleSendSimulatedEmail} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="crm-form-group">
              <label className="crm-form-label">Recipient Email</label>
              <input
                type="email"
                required
                className="crm-form-input"
                placeholder="e.g. lead@enterprise.com"
                value={emailRecipient}
                onChange={(e) => setEmailRecipient(e.target.value)}
              />
            </div>

            <div className="crm-form-group">
              <label className="crm-form-label">Subject Line</label>
              <input
                type="text"
                required
                className="crm-form-input"
                placeholder="e.g. ApexFlow CRM Proposal & Enterprise SLA"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
              />
            </div>

            <div className="crm-form-group">
              <label className="crm-form-label">Message Body</label>
              <textarea
                rows={5}
                required
                className="crm-form-textarea"
                placeholder="Type your message..."
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-demo-buy" style={{ padding: '12px', justifyContent: 'center' }}>
              <i className="fas fa-paper-plane"></i> Dispatch Simulated Email
            </button>
          </form>
        </div>
      )}

      {/* ======================================================== */}
      {/* DRAWER: NEW LEAD FORM                                    */}
      {/* ======================================================== */}
      {isNewLeadDrawerOpen && (
        <div className="crm-drawer-backdrop" onClick={() => setIsNewLeadDrawerOpen(false)}>
          <div className="crm-drawer-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Create New Sales Lead</h3>
              <button
                type="button"
                onClick={() => setIsNewLeadDrawerOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.4rem', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateLead} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="crm-form-group">
                <label className="crm-form-label">Full Name *</label>
                <input
                  type="text"
                  required
                  className="crm-form-input"
                  placeholder="e.g. Siddharth Rao"
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                />
              </div>

              <div className="crm-form-group">
                <label className="crm-form-label">Company Name *</label>
                <input
                  type="text"
                  required
                  className="crm-form-input"
                  placeholder="e.g. Matrix AI Corp"
                  value={newLeadCompany}
                  onChange={(e) => setNewLeadCompany(e.target.value)}
                />
              </div>

              <div className="crm-form-group">
                <label className="crm-form-label">Estimated Deal Value ($ USD)</label>
                <input
                  type="number"
                  className="crm-form-input"
                  value={newLeadDealValue}
                  onChange={(e) => setNewLeadDealValue(e.target.value)}
                />
              </div>

              <div className="crm-form-group">
                <label className="crm-form-label">Priority</label>
                <select
                  className="crm-form-select"
                  value={newLeadPriority}
                  onChange={(e) => setNewLeadPriority(e.target.value as CrmLead['priority'])}
                >
                  <option value="HIGH">High Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="LOW">Low Priority</option>
                </select>
              </div>

              <div className="crm-form-group">
                <label className="crm-form-label">Acquisition Channel</label>
                <select
                  className="crm-form-select"
                  value={newLeadSource}
                  onChange={(e) => setNewLeadSource(e.target.value as CrmLead['source'])}
                >
                  <option value="Organic Web">Organic Web</option>
                  <option value="LinkedIn Outbound">LinkedIn Outbound</option>
                  <option value="Referral">Client Referral</option>
                  <option value="Google Ads">Google Ads</option>
                  <option value="Webinar">Product Webinar</option>
                </select>
              </div>

              <button type="submit" className="btn-demo-buy" style={{ padding: '12px', justifyContent: 'center', marginTop: '10px' }}>
                <i className="fas fa-plus"></i> Save Lead to Sandbox
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: LEAD DETAIL VIEW                                   */}
      {/* ======================================================== */}
      {selectedLead && (
        <div className="demo-modal-backdrop" onClick={() => setSelectedLead(null)}>
          <div className="demo-modal-card" style={{ maxWidth: '540px', textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{selectedLead.fullName}</h3>
                <span style={{ fontSize: '0.85rem', color: '#38bdf8' }}>{selectedLead.company}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.4rem', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: '#64748b', display: 'block' }}>Email</span>
                <span style={{ color: '#cbd5e1' }}>{selectedLead.email}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', display: 'block' }}>Phone</span>
                <span style={{ color: '#cbd5e1' }}>{selectedLead.phone}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', display: 'block' }}>Deal Value</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>${selectedLead.dealValue.toLocaleString()}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', display: 'block' }}>Current Stage</span>
                <span style={{ textTransform: 'uppercase', fontWeight: 700 }}>{selectedLead.stage}</span>
              </div>
            </div>

            <div style={{ marginBottom: '20px', background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '0.78rem', textTransform: 'uppercase' }}>Discovery Notes</span>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                {selectedLead.notes}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => handleDeleteLead(selectedLead.id)}
                className="btn-demo-exit"
              >
                <i className="fas fa-trash"></i> Delete
              </button>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="btn-demo-quote"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

