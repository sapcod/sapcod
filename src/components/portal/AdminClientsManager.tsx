'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FolderKanban,
  KeyRound,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  Search,
  Send,
  UserCheck,
  UserX,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import { openPrintableInvoice } from '@/components/portal/AdminCrmWorkspace';

interface ClientUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  isActive: boolean;
  createdAt: string;
  clientProfile?: {
    companyName?: string | null;
    designation?: string | null;
    industry?: string | null;
    websiteUrl?: string | null;
    billingAddress?: string | null;
  } | null;
  _count?: { clientProjects?: number };
}

export default function AdminClientsManager({ onRefreshParent }: { onRefreshParent?: () => void }) {
  const [clients, setClients] = useState<ClientUser[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    companyName: '',
    industry: '',
    websiteUrl: '',
    billingAddress: '',
    newPassword: '',
  });

  const [payLinkForm, setPayLinkForm] = useState({
    description: '',
    amount: '',
    currency: 'INR',
    sendEmail: true,
  });
  const [generatedLink, setGeneratedLink] = useState('');

  const [projectDrafts, setProjectDrafts] = useState<Record<string, any>>({});

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const loadAll = async () => {
    setLoading(true);
    const [uRes, pRes, iRes, qRes] = await Promise.all([
      fetchJsonSafe<{ users?: ClientUser[] }>('/api/portal/users?role=CLIENT'),
      fetchJsonSafe<{ projects?: any[] }>('/api/portal/projects'),
      fetchJsonSafe<{ invoices?: any[] }>('/api/portal/invoices'),
      fetchJsonSafe<{ quotations?: any[] }>('/api/quote'),
    ]);
    if (uRes.ok && uRes.data?.users) {
      const list = uRes.data.users;
      setClients(list);
      if (!selectedId && list.length > 0) {
        selectClient(list[0]);
      }
    }
    if (pRes.ok && pRes.data?.projects) setProjects(pRes.data.projects);
    if (iRes.ok && iRes.data?.invoices) setInvoices(iRes.data.invoices);
    if (qRes.ok && qRes.data?.quotations) setQuotes(qRes.data.quotations);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectClient = (c: ClientUser) => {
    setSelectedId(c.id);
    setGeneratedLink('');
    setProfileForm({
      fullName: c.fullName || '',
      phone: c.phone || '',
      companyName: c.clientProfile?.companyName || '',
      industry: c.clientProfile?.industry || '',
      websiteUrl: c.clientProfile?.websiteUrl || '',
      billingAddress: c.clientProfile?.billingAddress || '',
      newPassword: '',
    });
  };

  const selectedClient = clients.find((c) => c.id === selectedId) || null;
  const clientProjects = projects.filter((p) => p.clientUser?.id === selectedId || p.clientUserId === selectedId);
  const clientInvoices = invoices.filter((i) => i.clientUser?.id === selectedId || i.clientUserId === selectedId);
  const clientQuotes = quotes.filter(
    (q) =>
      q.clientUserId === selectedId ||
      (selectedClient && q.email?.toLowerCase() === selectedClient.email.toLowerCase())
  );

  const filteredClients = clients.filter((c) => {
    if (statusFilter === 'ACTIVE' && !c.isActive) return false;
    if (statusFilter === 'SUSPENDED' && c.isActive) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.clientProfile?.companyName || '').toLowerCase().includes(q)
    );
  });

  const clientTotalBilled = clientInvoices.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const clientPaidAmt = clientInvoices.filter((i) => i.status === 'PAID').reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const clientPendingAmt = clientInvoices.filter((i) => i.status !== 'PAID').reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const clientAvgProgress =
    clientProjects.length > 0
      ? Math.round(clientProjects.reduce((s, p) => s + (Number(p.progressPct) || 0), 0) / clientProjects.length)
      : 0;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: selectedClient.id,
        fullName: profileForm.fullName,
        phone: profileForm.phone,
        companyName: profileForm.companyName,
        industry: profileForm.industry,
        websiteUrl: profileForm.websiteUrl,
        billingAddress: profileForm.billingAddress,
        ...(profileForm.newPassword.trim().length >= 6 ? { password: profileForm.newPassword.trim() } : {}),
      }),
    });
    if (res.ok && res.data?.success) {
      setProfileForm((prev) => ({ ...prev, newPassword: '' }));
      flash('ok', `Updated ${profileForm.fullName} — synced to Client Panel!`);
      await loadAll();
      onRefreshParent?.();
    } else {
      flash('err', res.data?.error || res.error || 'Could not update client.');
    }
  };

  const handleToggleActive = async (c: ClientUser) => {
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    if (res.ok && res.data?.success) {
      flash('ok', `${c.fullName} is now ${!c.isActive ? 'Active' : 'Suspended'}.`);
      loadAll();
    } else {
      flash('err', res.data?.error || 'Could not update status.');
    }
  };

  const handleUpdateProject = async (proj: any) => {
    const draft = projectDrafts[proj.id] || {};
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: proj.id,
        status: draft.status ?? proj.status,
        progressPct: Number(draft.progressPct ?? proj.progressPct ?? 0),
        sprintLabel: draft.sprintLabel ?? proj.sprintLabel ?? '',
        stagingUrl: draft.stagingUrl ?? proj.stagingUrl ?? '',
        productionUrl: draft.productionUrl ?? proj.productionUrl ?? '',
        clientUpdateNote: draft.clientUpdateNote ?? proj.clientUpdateNote ?? '',
      }),
    });
    if (res.ok && res.data?.success) {
      flash('ok', `Project ${proj.projectCode} updated — visible in Client Panel!`);
      loadAll();
      onRefreshParent?.();
    } else {
      flash('err', res.data?.error || 'Failed to update project.');
    }
  };

  const handleInvoiceStatus = async (invoiceId: string, status: string) => {
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId, status }),
    });
    if (res.ok && res.data?.success) {
      flash('ok', `Invoice marked ${status} — synced to Client Panel!`);
      loadAll();
      onRefreshParent?.();
    } else {
      flash('err', res.data?.error || 'Failed to update invoice.');
    }
  };

  const handleGeneratePaymentLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !payLinkForm.description.trim() || !payLinkForm.amount) return;
    const res = await fetchJsonSafe<{ success?: boolean; paymentUrl?: string; error?: string }>(
      '/api/portal/payment-links',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientEmail: selectedClient.email,
          clientName: selectedClient.fullName,
          clientPhone: selectedClient.phone || '',
          description: payLinkForm.description,
          amount: Number(payLinkForm.amount),
          currency: payLinkForm.currency,
          sendEmail: payLinkForm.sendEmail,
        }),
      }
    );
    if (res.ok && res.data?.success && res.data.paymentUrl) {
      setGeneratedLink(res.data.paymentUrl);
      setPayLinkForm({ description: '', amount: '', currency: 'INR', sendEmail: true });
      flash('ok', `Payment link created${payLinkForm.sendEmail ? ' & emailed to client' : ''}!`);
      loadAll();
      onRefreshParent?.();
    } else {
      flash('err', res.data?.error || 'Could not generate payment link.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: notice.type === 'ok' ? '#ECFDF5' : '#FFF1F2',
            color: notice.type === 'ok' ? '#059669' : '#E11D48',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        >
          {notice.text}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 320px) 1fr', gap: '18px', alignItems: 'start' }}>
        {/* Left: Client Directory List */}
        <div className="portal-card" style={{ padding: '16px', borderRadius: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Search size={15} color="#64748B" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client name, email, company..."
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
            {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: statusFilter === st ? 'none' : '1px solid #CBD5E1',
                  background: statusFilter === st ? '#0B5D6B' : '#FFFFFF',
                  color: statusFilter === st ? '#FFFFFF' : '#475569',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {st === 'ALL' ? `All (${clients.length})` : st === 'ACTIVE' ? `Active (${clients.filter((c) => c.isActive).length})` : `Suspended (${clients.filter((c) => !c.isActive).length})`}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ fontSize: '0.84rem', color: '#64748B', padding: '12px' }}>Loading clients...</div>
          ) : filteredClients.length === 0 ? (
            <div style={{ fontSize: '0.84rem', color: '#64748B', padding: '12px' }}>No clients found.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '640px', overflowY: 'auto' }}>
              {filteredClients.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectClient(c)}
                    style={{
                      textAlign: 'left',
                      padding: '11px 12px',
                      borderRadius: '11px',
                      border: active ? '2px solid #0B5D6B' : '1px solid #E2ECEF',
                      background: active ? '#E6F7FA' : '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>{c.fullName}</strong>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          padding: '2px 7px',
                          borderRadius: '999px',
                          background: c.isActive ? '#ECFDF5' : '#FFF1F2',
                          color: c.isActive ? '#059669' : '#E11D48',
                        }}
                      >
                        {c.isActive ? 'ACTIVE' : 'SUSPENDED'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '2px' }}>{c.email}</div>
                    {c.clientProfile?.companyName && (
                      <div style={{ fontSize: '0.72rem', color: '#0B5D6B', fontWeight: 700, marginTop: '2px' }}>
                        {c.clientProfile.companyName}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Client 360 Management */}
        {!selectedClient ? (
          <div className="portal-card" style={{ padding: '32px', borderRadius: '16px', textAlign: 'center', color: '#64748B' }}>
            Select a client from the left to manage their profile, projects, invoices, and payment links.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Client 360 KPI Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '14px', borderTop: '3px solid #0B5D6B', marginBottom: 0 }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--portal-text-muted)' }}>TOTAL BILLED</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0B5D6B', marginTop: '3px' }}>₹{clientTotalBilled.toLocaleString('en-IN')}</div>
              </div>
              <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '14px', borderTop: '3px solid #059669', marginBottom: 0 }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--portal-text-muted)' }}>COLLECTED</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#059669', marginTop: '3px' }}>₹{clientPaidAmt.toLocaleString('en-IN')}</div>
              </div>
              <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '14px', borderTop: `3px solid ${clientPendingAmt > 0 ? '#E11D48' : '#059669'}`, marginBottom: 0 }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--portal-text-muted)' }}>PENDING DUES</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: clientPendingAmt > 0 ? '#E11D48' : '#059669', marginTop: '3px' }}>₹{clientPendingAmt.toLocaleString('en-IN')}</div>
              </div>
              <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '14px', borderTop: '3px solid #45C4D6', marginBottom: 0 }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--portal-text-muted)' }}>PROJECTS &amp; AVG</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, marginTop: '3px' }}>{clientProjects.length} <span style={{ fontSize: '0.82rem', color: '#0B5D6B' }}>({clientAvgProgress}%)</span></div>
              </div>
            </div>

            {/* 1. Profile & Access */}
            <form onSubmit={handleSaveProfile} className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>{selectedClient.fullName}</h3>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    {selectedClient.email} • Changes sync live to Client Panel
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {selectedClient.phone && String(selectedClient.phone).replace(/\D/g, '').length >= 10 && (
                    <a
                      href={`https://wa.me/${String(selectedClient.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${selectedClient.fullName}, reaching out from SapCod Innovation Lab.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ padding: '7px 11px', borderRadius: '8px', border: '1px solid #BBF7D0', background: '#F0FDF4', color: '#15803D', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                  )}
                  <a
                    href={`mailto:${selectedClient.email}`}
                    style={{ padding: '7px 11px', borderRadius: '8px', border: '1px solid #BAE6FD', background: '#F0F9FF', color: '#0369A1', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Mail size={13} /> Email
                  </a>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(selectedClient)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: selectedClient.isActive ? '#FFF1F2' : '#ECFDF5',
                      color: selectedClient.isActive ? '#E11D48' : '#059669',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    {selectedClient.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                    {selectedClient.isActive ? 'Suspend Account' : 'Activate Account'}
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Full Name</label>
                  <input type="text" value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Phone / WhatsApp</label>
                  <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Company Name</label>
                  <input type="text" value={profileForm.companyName} onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Industry</label>
                  <input type="text" value={profileForm.industry} onChange={(e) => setProfileForm({ ...profileForm, industry: e.target.value })} placeholder="FinTech, SaaS..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Website URL</label>
                  <input type="text" value={profileForm.websiteUrl} onChange={(e) => setProfileForm({ ...profileForm, websiteUrl: e.target.value })} placeholder="https://..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Reset Password (min 6 chars)</label>
                  <input type="password" value={profileForm.newPassword} onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })} placeholder="Leave blank to keep" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                </div>
              </div>
              <div style={{ marginTop: '10px' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>Billing Address</label>
                <input type="text" value={profileForm.billingAddress} onChange={(e) => setProfileForm({ ...profileForm, billingAddress: e.target.value })} placeholder="Full billing address / GSTIN" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              </div>

              <button type="submit" style={{ marginTop: '12px', padding: '9px 16px', borderRadius: '9px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                Save &amp; Sync Client Profile
              </button>
            </form>

            {/* 2. Send Direct Payment Link to Client */}
            <form onSubmit={handleGeneratePaymentLink} className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.96rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <CreditCard size={16} color="#0B5D6B" /> Send Instant Payment Link to {selectedClient.fullName}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 90px auto', gap: '8px', alignItems: 'center' }}>
                <input type="text" required value={payLinkForm.description} onChange={(e) => setPayLinkForm({ ...payLinkForm, description: e.target.value })} placeholder="Service / Milestone description" style={{ padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                <input type="number" required min={1} value={payLinkForm.amount} onChange={(e) => setPayLinkForm({ ...payLinkForm, amount: e.target.value })} placeholder="Amount" style={{ padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                <select value={payLinkForm.currency} onChange={(e) => setPayLinkForm({ ...payLinkForm, currency: e.target.value })} style={{ padding: '9px 8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
                <button type="submit" style={{ padding: '9px 14px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Send size={14} /> Create Link
                </button>
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', marginTop: '8px', color: '#475569' }}>
                <input type="checkbox" checked={payLinkForm.sendEmail} onChange={(e) => setPayLinkForm({ ...payLinkForm, sendEmail: e.target.checked })} />
                Automatically email payment link to {selectedClient.email}
              </label>

              {generatedLink && (
                <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '10px', background: '#E6F7FA', border: '1px solid #45C4D6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0B5D6B', wordBreak: 'break-all' }}>{generatedLink}</span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedLink);
                        flash('ok', 'Payment link copied!');
                      }}
                      style={{ padding: '6px 10px', borderRadius: '7px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Copy size={12} /> Copy
                    </button>
                    {selectedClient.phone && (
                      <a
                        href={`https://wa.me/${selectedClient.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${selectedClient.fullName}, here is your SapCod payment link: ${generatedLink}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ padding: '6px 10px', borderRadius: '7px', background: '#059669', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 700, textDecoration: 'none' }}
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              )}
            </form>

            {/* 3. Client Projects & Delivery Sync */}
            <div className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
              <h4 style={{ margin: '0 0 12px', fontSize: '0.96rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <FolderKanban size={16} color="#0B5D6B" /> Projects &amp; Delivery ({clientProjects.length})
              </h4>
              {clientProjects.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: '#64748B' }}>No projects assigned to this client yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {clientProjects.map((p) => {
                    const draft = projectDrafts[p.id] || {};
                    return (
                      <div key={p.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid #E2ECEF', background: '#F8FAFC' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '0.9rem' }}>{p.title}</strong>
                            <div style={{ fontSize: '0.74rem', color: '#0B5D6B', fontWeight: 700 }}>{p.projectCode} • {p.serviceCategory}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUpdateProject(p)}
                            style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                          >
                            Update &amp; Sync
                          </button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                          <select
                            value={draft.status ?? p.status}
                            onChange={(e) => setProjectDrafts({ ...projectDrafts, [p.id]: { ...draft, status: e.target.value } })}
                            style={{ padding: '7px 8px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          >
                            {['ONBOARDING', 'IN_PROGRESS', 'QA_REVIEW', 'MANAGER_REVIEW', 'DELIVERED', 'MAINTENANCE', 'ON_HOLD'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={draft.progressPct ?? p.progressPct ?? 0}
                            onChange={(e) => setProjectDrafts({ ...projectDrafts, [p.id]: { ...draft, progressPct: e.target.value } })}
                            placeholder="Progress %"
                            style={{ padding: '7px 8px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          />
                          <input
                            type="text"
                            value={draft.sprintLabel ?? p.sprintLabel ?? ''}
                            onChange={(e) => setProjectDrafts({ ...projectDrafts, [p.id]: { ...draft, sprintLabel: e.target.value } })}
                            placeholder="Sprint Label"
                            style={{ padding: '7px 8px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          />
                          <input
                            type="text"
                            value={draft.stagingUrl ?? p.stagingUrl ?? ''}
                            onChange={(e) => setProjectDrafts({ ...projectDrafts, [p.id]: { ...draft, stagingUrl: e.target.value } })}
                            placeholder="Staging URL"
                            style={{ padding: '7px 8px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                          />
                        </div>
                        <input
                          type="text"
                          value={draft.clientUpdateNote ?? p.clientUpdateNote ?? ''}
                          onChange={(e) => setProjectDrafts({ ...projectDrafts, [p.id]: { ...draft, clientUpdateNote: e.target.value } })}
                          placeholder="Client-facing update note..."
                          style={{ width: '100%', marginTop: '8px', padding: '7px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Client Invoices */}
            <div className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
              <h4 style={{ margin: '0 0 12px', fontSize: '0.96rem', fontWeight: 800 }}>
                Invoices &amp; Payment Status ({clientInvoices.length})
              </h4>
              {clientInvoices.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: '#64748B' }}>No invoices for this client yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {clientInvoices.map((inv) => (
                    <div key={inv.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <strong style={{ fontSize: '0.86rem' }}>#{inv.invoiceRef}</strong> — {inv.description}
                        <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                          {inv.currency} {Number(inv.amount).toLocaleString('en-IN')} • Status:{' '}
                          <strong style={{ color: inv.status === 'PAID' ? '#059669' : inv.status === 'FAILED' ? '#E11D48' : '#D97706' }}>
                            {inv.status}
                          </strong>
                          {inv.paymentRail ? ` • ${inv.paymentRail}` : ''}
                          {inv.transactionRef ? ` • Txn: ${inv.transactionRef}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => openPrintableInvoice(inv)}
                          style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid #0B5D6B', background: '#F4FAFB', color: '#0B5D6B', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Printer size={12} /> Print / PDF
                        </button>
                        {inv.status !== 'PAID' && (
                          <button type="button" onClick={() => handleInvoiceStatus(inv.id, 'PAID')} style={{ padding: '5px 10px', borderRadius: '7px', border: 'none', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                            Mark PAID
                          </button>
                        )}
                        {inv.status !== 'FAILED' && inv.status !== 'PAID' && (
                          <button type="button" onClick={() => handleInvoiceStatus(inv.id, 'FAILED')} style={{ padding: '5px 10px', borderRadius: '7px', border: 'none', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                            Mark FAILED
                          </button>
                        )}
                        <a href={`/checkout?invoiceRef=${encodeURIComponent(inv.invoiceRef)}`} target="_blank" rel="noopener noreferrer" style={{ padding: '5px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', color: '#0B5D6B', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none' }}>
                          Pay Link
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Client Service Requests / Quotes */}
            {clientQuotes.length > 0 && (
              <div className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.96rem', fontWeight: 800 }}>Service Requests &amp; Quotes ({clientQuotes.length})</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {clientQuotes.map((q) => (
                    <div key={q.id} style={{ padding: '10px 12px', borderRadius: '10px', background: '#F8FAFC', border: '1px solid #E2ECEF', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>{q.quoteRef}</strong> • {q.serviceCategory}
                      </div>
                      <span style={{ fontWeight: 800, color: '#0B5D6B' }}>{q.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
