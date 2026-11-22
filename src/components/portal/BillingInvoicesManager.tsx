'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import ClientAccountPicker, { ClientCandidateOption, PortalClientOption } from './ClientAccountPicker';

type ClientOption = PortalClientOption;

interface ProjectOption {
  id: string;
  projectCode: string;
  title: string;
  clientUserId: string;
  currency?: string;
  budget?: number | null;
  quotation?: { currency?: string; budgetRange?: string } | null;
}

interface InvoiceRecord {
  id: string;
  invoiceRef: string;
  clientUserId: string;
  clientUser?: { id: string; fullName: string; email: string } | null;
  projectId?: string | null;
  project?: { id: string; projectCode: string; title: string; currency?: string } | null;
  description: string;
  amount: number;
  currency: string;
  status: string;
  dueDate?: string | null;
  paidAt?: string | null;
  paymentRail?: string | null;
  transactionRef?: string | null;
  notes?: string | null;
  createdAt: string;
}

interface BillingInvoicesManagerProps {
  currentUserRole?: string;
  currentUserDepartment?: string | null;
  onDataChanged?: () => void;
}

function formatMoney(amount: number | string | null | undefined, currency: string = 'INR'): string {
  const val = Number(amount || 0);
  const cur = String(currency || 'INR').trim().toUpperCase();
  const sym = cur === 'INR' ? '₹' : cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : `${cur} `;
  const locale = cur === 'INR' ? 'en-IN' : 'en-US';
  return `${sym}${val.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function BillingInvoicesManager({
  currentUserRole = 'ADMIN',
  currentUserDepartment,
  onDataChanged,
}: BillingInvoicesManagerProps) {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [clientCandidates, setClientCandidates] = useState<ClientCandidateOption[]>([]);
  const [clientsError, setClientsError] = useState<string | null>(null);
  const [refreshingClients, setRefreshingClients] = useState(false);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    clientUserId: '',
    projectId: '',
    description: '',
    amount: '',
    currency: 'INR',
    status: 'UNPAID',
    dueDate: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Edit Invoice state
  const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(null);
  const [editForm, setEditForm] = useState({
    description: '',
    amount: '',
    currency: 'INR',
    status: 'UNPAID',
    dueDate: '',
    notes: '',
    projectId: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const canManageBilling =
    currentUserRole === 'SUPER_ADMIN' ||
    currentUserRole === 'MANAGER' ||
    (currentUserRole === 'STAFF' && ['ACCOUNTS', 'SALES', 'MANAGEMENT'].includes(currentUserDepartment || ''));

  const refreshClients = async () => {
    setRefreshingClients(true);
    try {
      const userRes = await fetchJsonSafe<{
        success?: boolean;
        users?: ClientOption[];
        candidates?: ClientCandidateOption[];
        error?: string;
      }>('/api/portal/users?role=CLIENT&includeCandidates=true');
      if (userRes.ok && userRes.data?.success) {
        setClients((userRes.data.users || []).filter((u) => !u.role || u.role === 'CLIENT'));
        setClientCandidates(userRes.data.candidates || []);
        setClientsError(null);
      } else {
        setClientsError(userRes.error || 'Could not load client accounts.');
      }
    } finally {
      setRefreshingClients(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [invRes, userRes, projRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; invoices?: InvoiceRecord[]; error?: string }>('/api/portal/invoices'),
        fetchJsonSafe<{
          success?: boolean;
          users?: ClientOption[];
          candidates?: ClientCandidateOption[];
          error?: string;
        }>('/api/portal/users?role=CLIENT&includeCandidates=true'),
        fetchJsonSafe<{ success?: boolean; projects?: ProjectOption[]; error?: string }>('/api/portal/projects'),
      ]);

      const errors: string[] = [];
      if (invRes.ok && invRes.data?.success) {
        setInvoices(invRes.data.invoices || []);
      } else {
        errors.push(invRes.error || 'Failed to load invoices.');
      }

      if (userRes.ok && userRes.data?.success) {
        setClients((userRes.data.users || []).filter((u) => !u.role || u.role === 'CLIENT'));
        setClientCandidates(userRes.data.candidates || []);
        setClientsError(null);
      } else {
        const msg = userRes.error || 'Could not load client accounts.';
        setClientsError(msg);
        errors.push(msg);
      }

      if (projRes.ok && projRes.data?.success) {
        setProjects(projRes.data.projects || []);
      } else {
        errors.push(projRes.error || 'Failed to load client projects.');
      }

      if (errors.length > 0) {
        setNotice((prev) => prev || { type: 'error', text: errors[0] });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const clientProjects = useMemo(() => {
    if (!form.clientUserId) return projects;
    return projects.filter((p) => p.clientUserId === form.clientUserId);
  }, [projects, form.clientUserId]);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientUserId || !form.description.trim() || !form.amount) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch('/api/portal/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          projectId: form.projectId || null,
          dueDate: form.dueDate || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCreateOpen(false);
        setForm({
          clientUserId: '',
          projectId: '',
          description: '',
          amount: '',
          currency: 'INR',
          status: 'UNPAID',
          dueDate: '',
          notes: '',
        });
        setNotice({ type: 'success', text: `Invoice ${data.invoice.invoiceRef} issued and live on Client Billing!` });
        loadData();
        onDataChanged?.();
      } else {
        setNotice({ type: 'error', text: data.error || 'Could not create invoice.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (inv: InvoiceRecord) => {
    setEditingInvoice(inv);
    setEditForm({
      description: inv.description || '',
      amount: String(inv.amount || ''),
      currency: inv.currency || 'INR',
      status: inv.status || 'UNPAID',
      dueDate: inv.dueDate ? inv.dueDate.slice(0, 10) : '',
      notes: inv.notes || '',
      projectId: inv.projectId || '',
    });
  };

  const handleSaveEditInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInvoice) return;
    setSavingEdit(true);
    setNotice(null);
    try {
      const res = await fetch('/api/portal/invoices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: editingInvoice.id,
          description: editForm.description,
          amount: Number(editForm.amount),
          currency: editForm.currency,
          status: editForm.status,
          dueDate: editForm.dueDate || null,
          notes: editForm.notes || null,
          projectId: editForm.projectId || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice({
          type: 'success',
          text: `Invoice ${editingInvoice.invoiceRef} successfully updated to ${editForm.currency} (${formatMoney(editForm.amount, editForm.currency)})!`,
        });
        setEditingInvoice(null);
        loadData();
        onDataChanged?.();
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to update invoice.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error updating invoice.' });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleUpdateStatus = async (inv: InvoiceRecord, nextStatus: string) => {
    setNotice(null);
    const res = await fetch('/api/portal/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId: inv.id, status: nextStatus }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setNotice({ type: 'success', text: `Invoice ${inv.invoiceRef} marked as ${nextStatus}.` });
      loadData();
      onDataChanged?.();
    } else {
      setNotice({ type: 'error', text: data.error || 'Failed to update invoice.' });
    }
  };

  const handleDeleteInvoice = async (inv: InvoiceRecord) => {
    const res = await fetch(`/api/portal/invoices?id=${inv.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok && data.success) {
      setNotice({ type: 'success', text: `Removed invoice ${inv.invoiceRef}.` });
      loadData();
      onDataChanged?.();
    } else {
      setNotice({ type: 'error', text: data.error || 'Failed to delete invoice.' });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {notice && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: notice.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
            border: `1px solid ${notice.type === 'success' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
            color: notice.type === 'success' ? '#10b981' : '#ef4444',
            fontWeight: 600,
            fontSize: '0.86rem',
          }}
        >
          {notice.text}
        </div>
      )}

      <div className="portal-card">
        <div className="portal-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 className="portal-card-title">
              <i className="fas fa-file-invoice-dollar" style={{ color: '#10b981' }}></i>
              Client Billing &amp; Milestone Invoices ({invoices.length})
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>
              Client accounts show $0 and zero invoices until Accounts, Sales, Manager, or Super Admin creates and issues an invoice here.
            </p>
          </div>
          {canManageBilling ? (
            <button
              type="button"
              className="btn-portal-primary"
              onClick={() => {
                refreshClients();
                setCreateOpen(true);
              }}
            >
              <i className="fas fa-plus"></i> Issue Client Invoice
            </button>
          ) : (
            <span className="pbadge pb-amber">Read-Only (Accounts / Sales / Admin manage invoices)</span>
          )}
        </div>

        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Invoice Ref</th>
                <th>Client &amp; Project</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Currency</th>
                <th>Status</th>
                <th>Payment Proof</th>
                {canManageBilling && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: 'var(--portal-text-muted)' }}>
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: 'var(--portal-text-muted)' }}>
                    No invoices issued yet.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ fontFamily: 'var(--font-code)', color: '#0066ff', fontWeight: 700 }}>{inv.invoiceRef}</td>
                    <td>
                      <div style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{inv.clientUser?.fullName || 'Client'}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                        {inv.project ? `${inv.project.projectCode} • ` : ''}
                        {inv.clientUser?.email}
                      </div>
                    </td>
                    <td style={{ color: 'var(--portal-text-main)' }}>{inv.description}</td>
                    <td style={{ fontWeight: 700, color: inv.status === 'PAID' ? '#10b981' : '#fbbf24' }}>
                      {formatMoney(inv.amount, inv.currency)}
                    </td>
                    <td>
                      <span className={`pbadge ${inv.currency === 'INR' ? 'pb-green' : 'pb-blue'}`} style={{ fontWeight: 700 }}>
                        {inv.currency === 'INR' ? 'INR (₹)' : inv.currency === 'USD' ? 'USD ($)' : inv.currency}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`pbadge ${
                          inv.status === 'PAID'
                            ? 'pb-green'
                            : inv.status === 'UNPAID'
                              ? 'pb-amber'
                              : inv.status === 'PAYMENT_SUBMITTED'
                                ? 'pb-purple'
                                : 'pb-blue'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', fontFamily: 'var(--font-code)' }}>
                      {inv.transactionRef ? `${inv.paymentRail || ''} • ${inv.transactionRef}` : '-'}
                    </td>
                    {canManageBilling && (
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn-portal-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.73rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            onClick={() => handleOpenEdit(inv)}
                            title="Edit invoice currency, amount, or description"
                          >
                            <i className="fas fa-edit"></i> Edit
                          </button>
                          {inv.status !== 'PAID' && (
                            <button
                              type="button"
                              className="btn-portal-primary"
                              style={{ padding: '5px 10px', fontSize: '0.73rem' }}
                              onClick={() => handleUpdateStatus(inv, 'PAID')}
                            >
                              <i className="fas fa-check"></i> Mark Paid
                            </button>
                          )}
                          {inv.status === 'SCHEDULED' && (
                            <button
                              type="button"
                              className="btn-portal-secondary"
                              style={{ padding: '5px 10px', fontSize: '0.73rem' }}
                              onClick={() => handleUpdateStatus(inv, 'UNPAID')}
                            >
                              Request Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteInvoice(inv)}
                            style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#ef4444', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '0.73rem' }}
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="portal-modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="portal-modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className="portal-modal-header">
              <h3 style={{ margin: 0, color: 'var(--portal-text-main)' }}>Issue New Client Invoice</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <ClientAccountPicker
                label="Client Account *"
                value={form.clientUserId}
                onChange={(clientUserId) => {
                  const clientProj = projects.find((p) => p.clientUserId === clientUserId);
                  const clientCur = clientProj?.currency || clientProj?.quotation?.currency || 'INR';
                  setForm({ ...form, clientUserId, projectId: '', currency: clientCur });
                }}
                clients={clients}
                candidates={clientCandidates}
                errorMessage={clientsError}
                refreshing={refreshingClients}
                onRefresh={refreshClients}
                onClientCreated={(client, tempPassword) => {
                  setClients((prev) => (prev.some((c) => c.id === client.id) ? prev : [...prev, client]));
                  setClientCandidates((prev) => prev.filter((cand) => cand.email !== client.email));
                  if (tempPassword) {
                    setNotice({
                      type: 'success',
                      text: `Client account created for ${client.email} (Temporary password: ${tempPassword}).`,
                    });
                  }
                }}
              />
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Link Project (Optional)</label>
                <select
                  value={form.projectId}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const p = projects.find((proj) => proj.id === selectedId);
                    const projCur = p?.currency || p?.quotation?.currency || form.currency || 'INR';
                    setForm({ ...form, projectId: selectedId, currency: projCur });
                  }}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                >
                  <option value="">-- No Specific Project --</option>
                  {clientProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.projectCode} — {p.title} ({p.currency || 'INR'})</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Milestone / Invoice Description *</label>
                <input
                  type="text"
                  placeholder="e.g. Phase 1: Discovery & Architecture Advance"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="25000"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontWeight: 700 }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Billing Currency *</label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontWeight: 700 }}
                  >
                    <option value="INR">INR (₹) — Indian Rupee</option>
                    <option value="USD">USD ($) — US Dollar</option>
                    <option value="EUR">EUR (€) — Euro</option>
                    <option value="GBP">GBP (£) — British Pound</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Initial Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  >
                    <option value="UNPAID">UNPAID (Pay Now Active)</option>
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="PAID">PAID</option>
                  </select>
                </div>
              </div>

              {/* Real-time currency preview banner */}
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: form.currency === 'INR' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(56, 189, 248, 0.12)',
                  border: `1px solid ${form.currency === 'INR' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(56, 189, 248, 0.35)'}`,
                  fontSize: '0.84rem',
                  color: form.currency === 'INR' ? '#10b981' : '#38bdf8',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <span>
                  <i className="fas fa-coins" style={{ marginRight: '6px' }}></i>
                  Billing Currency: <strong>{form.currency} ({form.currency === 'INR' ? '₹ Indian Rupee' : form.currency === 'USD' ? '$ US Dollar' : form.currency})</strong>
                </span>
                <span>
                  Total to Bill: <strong style={{ fontSize: '1.05rem' }}>{formatMoney(form.amount || 0, form.currency)}</strong>
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Due Date (Optional)</label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-portal-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                <button type="submit" className="btn-portal-primary" disabled={submitting}>
                  {submitting ? 'Issuing...' : 'Issue Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT INVOICE MODAL */}
      {editingInvoice && (
        <div className="portal-modal-backdrop" onClick={() => setEditingInvoice(null)}>
          <div className="portal-modal-card" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="portal-modal-header">
              <div>
                <span className="pbadge pb-blue">{editingInvoice.invoiceRef}</span>
                <h3 style={{ margin: '4px 0 0', color: 'var(--portal-text-main)' }}>Edit Invoice Details &amp; Currency</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingInvoice(null)}
                style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleSaveEditInvoice} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Milestone / Description *</label>
                <input
                  type="text"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={editForm.amount}
                    onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontWeight: 700 }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Currency *</label>
                  <select
                    value={editForm.currency}
                    onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontWeight: 700 }}
                  >
                    <option value="INR">INR (₹) — Indian Rupee</option>
                    <option value="USD">USD ($) — US Dollar</option>
                    <option value="EUR">EUR (€) — Euro</option>
                    <option value="GBP">GBP (£) — British Pound</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  >
                    <option value="UNPAID">UNPAID</option>
                    <option value="PAYMENT_SUBMITTED">PAYMENT_SUBMITTED</option>
                    <option value="PAID">PAID</option>
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              {/* Real-time currency preview */}
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: editForm.currency === 'INR' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(56, 189, 248, 0.12)',
                  border: `1px solid ${editForm.currency === 'INR' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(56, 189, 248, 0.35)'}`,
                  fontSize: '0.84rem',
                  color: editForm.currency === 'INR' ? '#10b981' : '#38bdf8',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  <i className="fas fa-coins" style={{ marginRight: '6px' }}></i>
                  Selected: <strong>{editForm.currency} ({editForm.currency === 'INR' ? '₹ Rupee' : editForm.currency === 'USD' ? '$ Dollar' : editForm.currency})</strong>
                </span>
                <span>
                  Formatted Amount: <strong style={{ fontSize: '1.05rem' }}>{formatMoney(editForm.amount || 0, editForm.currency)}</strong>
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Due Date</label>
                <input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Notes</label>
                <textarea
                  rows={2}
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-portal-secondary" onClick={() => setEditingInvoice(null)}>Cancel</button>
                <button type="submit" className="btn-portal-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

