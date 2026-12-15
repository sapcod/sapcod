'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, FolderPlus, Printer, Users } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

interface QuoteItem {
  id: string;
  quoteRef: string;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  serviceCategory: string;
  budgetRange: string;
  currency: string;
  status: string;
  clientUserId?: string | null;
  createdAt: string;
}

interface ProjectItem {
  id: string;
  projectCode: string;
  title: string;
  serviceCategory: string;
  status: string;
  progressPct: number;
  sprintLabel?: string | null;
  clientUpdateNote?: string | null;
  clientUser?: { id: string; fullName: string; email: string };
}

interface InvoiceItem {
  id: string;
  invoiceRef: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  paymentRail?: string | null;
  transactionRef?: string | null;
  paidAt?: string | null;
  createdAt: string;
  clientUser?: { id: string; fullName: string; email: string };
  project?: { title: string; projectCode: string } | null;
}

export function openPrintableInvoice(inv: InvoiceItem) {
  const symbol = inv.currency === 'USD' ? '$' : inv.currency === 'EUR' ? '€' : inv.currency === 'GBP' ? '£' : '₹';
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Invoice ${inv.invoiceRef} — SapCod Innovation Lab</title>
        <style>
          body { font-family: Inter, system-ui, sans-serif; padding: 40px; color: #0F172A; background: #FFFFFF; }
          .top { display: flex; justify-content: space-between; align-items: start; border-bottom: 2px solid #0B5D6B; padding-bottom: 20px; margin-bottom: 28px; }
          .brand { font-size: 22px; font-weight: 800; color: #0B5D6B; }
          .pill { display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background: ${inv.status === 'PAID' ? '#ECFDF5' : '#FFF1F2'}; color: ${inv.status === 'PAID' ? '#059669' : '#E11D48'}; }
          table { width: 100%; border-collapse: collapse; margin: 24px 0; }
          th, td { padding: 12px; border-bottom: 1px solid #E2ECEF; text-align: left; }
          th { background: #F4FAFB; color: #0B5D6B; font-size: 12px; text-transform: uppercase; }
          .total { text-align: right; font-size: 22px; font-weight: 800; color: #0B5D6B; margin-top: 20px; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="top">
          <div>
            <div class="brand">SapCod Innovation Lab</div>
            <div style="font-size:13px;color:#475569;margin-top:4px;">New Delhi, India • sapcod.com@gmail.com</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:20px;font-weight:800;">INVOICE #${inv.invoiceRef}</div>
            <div style="font-size:12px;color:#475569;margin:4px 0;">Date: ${new Date(inv.createdAt).toLocaleDateString()}</div>
            <span class="pill">${inv.status}</span>
          </div>
        </div>
        <div style="margin-bottom:20px;">
          <div style="font-size:12px;color:#475569;font-weight:700;">BILLED TO</div>
          <div style="font-size:16px;font-weight:700;">${inv.clientUser?.fullName || 'Valued Client'}</div>
          <div style="font-size:13px;color:#475569;">${inv.clientUser?.email || ''}</div>
        </div>
        <table>
          <thead>
            <tr><th>Description</th><th>Project</th><th>Payment Ref</th><th style="text-align:right;">Amount</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>${inv.description}</td>
              <td>${inv.project?.title || 'Engineering Services'}</td>
              <td>${inv.transactionRef || inv.paymentRail || '—'}</td>
              <td style="text-align:right;font-weight:700;">${symbol}${Number(inv.amount).toLocaleString('en-IN')} ${inv.currency}</td>
            </tr>
          </tbody>
        </table>
        <div class="total">Total: ${symbol}${Number(inv.amount).toLocaleString('en-IN')} (${inv.currency})</div>
        <button onclick="window.print()" style="margin-top:24px;padding:10px 20px;background:#0B5D6B;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
      </body>
    </html>
  `);
  win.document.close();
}

export default function AdminCrmWorkspace({
  initialSection = 'crm',
}: {
  initialSection?: 'crm' | 'work' | 'payments';
}) {
  const [section, setSection] = useState<'crm' | 'work' | 'payments'>(initialSection);
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [staffList, setStaffList] = useState<Array<{ id: string; fullName: string; department?: string }>>([]);
  const [notice, setNotice] = useState('');

  // Quick work sync edit state
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projProgress, setProjProgress] = useState(0);
  const [projStatus, setProjStatus] = useState('IN_PROGRESS');
  const [projNote, setProjNote] = useState('');

  // Quick assign task form
  const [taskForm, setTaskForm] = useState({ projectId: '', assignedStaffId: '', title: '', priority: 'MEDIUM' });

  // Quick new invoice form
  const [invForm, setInvForm] = useState({ clientUserId: '', projectId: '', description: '', amount: '', currency: 'INR' });

  const loadAll = async () => {
    const [qRes, pRes, iRes, uRes] = await Promise.all([
      fetchJsonSafe<{ quotations?: QuoteItem[] }>('/api/quote'),
      fetchJsonSafe<{ projects?: ProjectItem[] }>('/api/portal/projects'),
      fetchJsonSafe<{ invoices?: InvoiceItem[] }>('/api/portal/invoices'),
      fetchJsonSafe<{ users?: Array<{ id: string; fullName: string; role: string; department?: string }> }>('/api/portal/users'),
    ]);
    if (qRes.ok && qRes.data?.quotations) setQuotes(qRes.data.quotations);
    if (pRes.ok && pRes.data?.projects) setProjects(pRes.data.projects);
    if (iRes.ok && iRes.data?.invoices) setInvoices(iRes.data.invoices);
    if (uRes.ok && uRes.data?.users) {
      setStaffList(uRes.data.users.filter((u) => u.role === 'STAFF' || u.role === 'MANAGER'));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const updateQuoteStage = async (quoteId: string, status: string) => {
    const res = await fetchJsonSafe('/api/quote', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quoteId, status }),
    });
    if (res.ok) {
      flash(`Quote updated to ${status}`);
      loadAll();
    }
  };

  const convertQuoteToProject = async (q: QuoteItem) => {
    if (!q.clientUserId) {
      flash('This quote does not have a linked client account.');
      return;
    }
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `${q.serviceCategory} — ${q.companyName || q.fullName}`,
        serviceCategory: q.serviceCategory,
        clientUserId: q.clientUserId,
        quotationId: q.id,
        currency: q.currency || 'INR',
        description: `Project initiated from Quote #${q.quoteRef}`,
      }),
    });
    if (res.ok && res.data?.success) {
      await updateQuoteStage(q.id, 'APPROVED');
      flash(`Project created from #${q.quoteRef} and synced to Client Dashboard!`);
      setSection('work');
    } else {
      flash(res.data?.error || 'Could not create project.');
    }
  };

  const saveProjectSync = async (projectId: string) => {
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        progressPct: Number(projProgress),
        status: projStatus,
        clientUpdateNote: projNote,
      }),
    });
    if (res.ok && res.data?.success) {
      setEditingProjId(null);
      flash('Project progress synced directly to Client Dashboard!');
      loadAll();
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.projectId || !taskForm.title.trim()) return;
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...taskForm,
        description: `Assigned via Admin Work Distribution`,
      }),
    });
    if (res.ok && res.data?.success) {
      setTaskForm({ projectId: '', assignedStaffId: '', title: '', priority: 'MEDIUM' });
      flash('Work task assigned to team member!');
    }
  };

  const approvePayment = async (inv: InvoiceItem) => {
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId: inv.id, status: 'PAID' }),
    });
    if (res.ok && res.data?.success) {
      flash(`Payment approved for #${inv.invoiceRef} & receipt emailed to client + sapcod.com@gmail.com!`);
      loadAll();
    }
  };

  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invForm.clientUserId || !invForm.description.trim() || !invForm.amount) return;
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...invForm,
        amount: Number(invForm.amount),
      }),
    });
    if (res.ok && res.data?.success) {
      setInvForm({ clientUserId: '', projectId: '', description: '', amount: '', currency: 'INR' });
      flash('Invoice generated & emailed to Client + sapcod.com@gmail.com!');
      loadAll();
    } else {
      flash(res.data?.error || 'Could not generate invoice.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Simple Navigation Pills */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSection('crm')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: section === 'crm' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
            background: section === 'crm' ? '#E6F7FA' : '#FFFFFF',
            color: section === 'crm' ? '#0B5D6B' : '#475569',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <Users size={15} /> CRM &amp; Leads ({quotes.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('work')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: section === 'work' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
            background: section === 'work' ? '#E6F7FA' : '#FFFFFF',
            color: section === 'work' ? '#0B5D6B' : '#475569',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <FolderPlus size={15} /> Work Distribution &amp; Client Sync ({projects.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('payments')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: section === 'payments' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
            background: section === 'payments' ? '#E6F7FA' : '#FFFFFF',
            color: section === 'payments' ? '#0B5D6B' : '#475569',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <FileText size={15} /> Payment History &amp; Invoices ({invoices.length})
        </button>
      </div>

      {notice && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: '#ECFDF5',
            color: '#059669',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        >
          {notice}
        </div>
      )}

      {/* 1. MINI CRM */}
      {section === 'crm' && (
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
            Client Inquiries &amp; CRM Pipeline
          </h3>
          {quotes.length === 0 ? (
            <p style={{ color: '#475569', fontSize: '0.9rem' }}>No quote inquiries received yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {quotes.map((q) => (
                <div
                  key={q.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid #E2ECEF',
                    background: '#FFFFFF',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 800, color: '#0B5D6B', fontSize: '0.85rem' }}>
                        #{q.quoteRef}
                      </span>
                      <strong style={{ color: '#0F172A' }}>{q.fullName}</strong>
                      {q.companyName && <span style={{ color: '#475569', fontSize: '0.82rem' }}>({q.companyName})</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '3px' }}>
                      {q.serviceCategory} • {q.budgetRange} • {q.email} • {q.phone}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <select
                      value={q.status}
                      onChange={(e) => updateQuoteStage(q.id, e.target.value)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#0F172A',
                      }}
                    >
                      <option value="SUBMITTED">New Inquiry</option>
                      <option value="UNDER_REVIEW">In Review</option>
                      <option value="PROPOSAL_SENT">Proposal Sent</option>
                      <option value="APPROVED">Converted / Approved</option>
                    </select>

                    {q.status !== 'APPROVED' && q.clientUserId && (
                      <button
                        type="button"
                        onClick={() => convertQuoteToProject(q)}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#0B5D6B',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.76rem',
                          cursor: 'pointer',
                        }}
                      >
                        Start Client Project →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. WORK DISTRIBUTION & LIVE CLIENT SYNC */}
      {section === 'work' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Quick Assign Work Form */}
          <form
            onSubmit={handleAssignTask}
            className="portal-card"
            style={{
              padding: '18px',
              borderRadius: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Select Project
              </label>
              <select
                value={taskForm.projectId}
                onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="">Choose project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Assign Team Member
              </label>
              <select
                value={taskForm.assignedStaffId}
                onChange={(e) => setTaskForm({ ...taskForm, assignedStaffId: e.target.value })}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="">Auto-assign / Unassigned</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.department || 'Team'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Task Name
              </label>
              <input
                type="text"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="e.g. Build Payment API"
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              />
            </div>
            <button
              type="submit"
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Assign Work
            </button>
          </form>

          {/* Live Project Progress Sync Cards */}
          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 800 }}>
              Active Projects (Updates Sync Live to Client Dashboard)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {projects.map((p) => {
                const isEd = editingProjId === p.id;
                return (
                  <div
                    key={p.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: '1px solid #E2ECEF',
                      background: '#FFFFFF',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <strong style={{ color: '#0F172A' }}>{p.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                          Client: {p.clientUser?.fullName || 'Unassigned'} • Progress: <strong>{p.progressPct}%</strong> • Status: {p.status}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjId(isEd ? null : p.id);
                          setProjProgress(p.progressPct || 0);
                          setProjStatus(p.status || 'IN_PROGRESS');
                          setProjNote(p.clientUpdateNote || '');
                        }}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '8px',
                          border: '1px solid #45C4D6',
                          background: '#E6F7FA',
                          color: '#0B5D6B',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        {isEd ? 'Close' : 'Update Progress for Client'}
                      </button>
                    </div>

                    {isEd && (
                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '12px',
                          borderTop: '1px solid #E2ECEF',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                          gap: '10px',
                          alignItems: 'end',
                        }}
                      >
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>
                            Progress ({projProgress}%)
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={projProgress}
                            onChange={(e) => setProjProgress(Number(e.target.value))}
                            style={{ width: '100%' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>
                            Project Status
                          </label>
                          <select
                            value={projStatus}
                            onChange={(e) => setProjStatus(e.target.value)}
                            style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                          >
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="TESTING">Testing / QA</option>
                            <option value="COMPLETED">Completed</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>
                            Live Update Note for Client
                          </label>
                          <input
                            type="text"
                            value={projNote}
                            onChange={(e) => setProjNote(e.target.value)}
                            placeholder="e.g. API integration done, testing live..."
                            style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => saveProjectSync(p.id)}
                          style={{
                            padding: '9px 14px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#059669',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Sync to Client
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. PAYMENT HISTORY, APPROVAL & INVOICE GENERATION */}
      {section === 'payments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <form
            onSubmit={handleIssueInvoice}
            className="portal-card"
            style={{
              padding: '18px',
              borderRadius: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Select Project / Client
              </label>
              <select
                value={invForm.projectId}
                onChange={(e) => {
                  const p = projects.find((x) => x.id === e.target.value);
                  setInvForm({
                    ...invForm,
                    projectId: e.target.value,
                    clientUserId: p?.clientUser?.id || invForm.clientUserId,
                  });
                }}
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="">Choose project...</option>
                {projects
                  .filter((p) => p.clientUser?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.clientUser?.fullName} — {p.title}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Invoice Description
              </label>
              <input
                type="text"
                value={invForm.description}
                onChange={(e) => setInvForm({ ...invForm, description: e.target.value })}
                placeholder="e.g. Milestone 1 Payment"
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Amount (INR)
              </label>
              <input
                type="number"
                value={invForm.amount}
                onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                placeholder="50000"
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              />
            </div>
            <button
              type="submit"
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Generate &amp; Email Invoice
            </button>
          </form>

          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 800 }}>
              Payment History &amp; Approvals
            </h3>
            {invoices.length === 0 ? (
              <p style={{ color: '#475569', fontSize: '0.9rem' }}>No invoices or payments recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {invoices.map((inv) => {
                  const isPaid = inv.status === 'PAID';
                  return (
                    <div
                      key={inv.id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        border: '1px solid #E2ECEF',
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ color: '#0B5D6B' }}>#{inv.invoiceRef}</strong>
                          <strong style={{ color: '#0F172A' }}>{inv.description}</strong>
                          <span
                            style={{
                              padding: '2px 9px',
                              borderRadius: '999px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: isPaid ? '#ECFDF5' : '#FFF1F2',
                              color: isPaid ? '#059669' : '#E11D48',
                            }}
                          >
                            {inv.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                          Client: {inv.clientUser?.fullName || 'Client'} • Amount:{' '}
                          <strong>
                            {inv.currency} {Number(inv.amount).toLocaleString('en-IN')}
                          </strong>
                          {inv.transactionRef ? ` • Ref: ${inv.transactionRef}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => approvePayment(inv)}
                            style={{
                              padding: '7px 12px',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#059669',
                              color: '#FFFFFF',
                              fontWeight: 700,
                              fontSize: '0.76rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              cursor: 'pointer',
                            }}
                          >
                            <CheckCircle2 size={14} /> Approve Payment
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openPrintableInvoice(inv)}
                          style={{
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: '1px solid #E2ECEF',
                            background: '#F4FAFB',
                            color: '#0B5D6B',
                            fontWeight: 700,
                            fontSize: '0.76rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            cursor: 'pointer',
                          }}
                        >
                          <Printer size={14} /> Invoice PDF
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
