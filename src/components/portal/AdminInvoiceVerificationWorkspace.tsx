'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, EyeOff, FileCheck2, Plus, Printer, RefreshCw, ShieldCheck } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import { openPrintableInvoice } from '@/components/portal/AdminCrmWorkspace';

interface ProjectOption {
  id: string;
  projectCode: string;
  title: string;
  budget?: number | null;
  currency?: string;
  clientUser?: {
    id: string;
    fullName: string;
    email: string;
    phone?: string | null;
    clientProfile?: {
      companyName?: string | null;
      gstin?: string | null;
      panNumber?: string | null;
      billingAddress?: string | null;
      billingCity?: string | null;
      billingState?: string | null;
      billingPincode?: string | null;
      country?: string | null;
    } | null;
  };
}

interface InvoiceRow {
  id: string;
  invoiceRef: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  paymentRail?: string | null;
  transactionRef?: string | null;
  paidAt?: string | null;
  verifiedByAdmin?: boolean;
  verifiedAt?: string | null;
  createdAt: string;
  clientUser?: { id: string; fullName: string; email: string };
  project?: { projectCode: string; title: string } | null;
}

export default function AdminInvoiceVerificationWorkspace({
  onRefreshParent,
}: {
  onRefreshParent?: () => void;
}) {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  // Auto-filled fields from selected project & client profile
  const [clientUserId, setClientUserId] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number>(25000);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
  };

  const loadAll = async (syncGateway = false) => {
    const [pRes, iRes] = await Promise.all([
      fetchJsonSafe<{ projects?: ProjectOption[] }>('/api/portal/projects'),
      fetchJsonSafe<{ invoices?: InvoiceRow[] }>(
        syncGateway ? '/api/portal/invoices?syncGateway=true' : '/api/portal/invoices'
      ),
    ]);
    if (pRes.ok && Array.isArray(pRes.data?.projects)) {
      setProjects(pRes.data.projects);
    }
    if (iRes.ok && Array.isArray(iRes.data?.invoices)) {
      setInvoices(iRes.data.invoices);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSelectProject = (prjId: string) => {
    setSelectedProjectId(prjId);
    const prj = projects.find((p) => p.id === prjId);
    if (!prj || !prj.clientUser) return;

    const cp = prj.clientUser.clientProfile;
    const addressParts = [
      cp?.billingAddress,
      cp?.billingCity,
      cp?.billingState,
      cp?.billingPincode,
      cp?.country,
    ].filter(Boolean);

    setClientUserId(prj.clientUser.id);
    setClientName(prj.clientUser.fullName || '');
    setClientEmail(prj.clientUser.email || '');
    setClientPhone(prj.clientUser.phone || '');
    setCompanyName(cp?.companyName || '');
    setGstin(cp?.gstin || '');
    setPanNumber(cp?.panNumber || '');
    setBillingAddress(addressParts.join(', '));
    setDescription(`${prj.title} (${prj.projectCode}) — Milestone Billing`);
    if (prj.budget && prj.budget > 0) {
      setAmount(Math.round(prj.budget));
    }
  };

  const handleCreateDraftInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientUserId) {
      flash('Please select a project first so client billing details auto-fill.');
      return;
    }
    setBusy(true);
    const res = await fetchJsonSafe<{ success?: boolean; invoice?: InvoiceRow; error?: string }>(
      '/api/portal/invoices',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientUserId,
          projectId: selectedProjectId || null,
          description,
          amount,
          currency: 'INR',
          dueDate,
          verifiedByAdmin: false, // Hidden from Client Portal until Admin explicitly verifies!
          billingSnapshot: {
            fullName: clientName,
            email: clientEmail,
            phone: clientPhone,
            companyName,
            gstin,
            panNumber,
            billingAddress,
          },
        }),
      }
    );
    setBusy(false);
    if (res.ok && res.data?.success) {
      flash(
        `Draft Invoice ${res.data.invoice?.invoiceRef} generated! Click "Verify & Publish" below to show it in Client Portal.`
      );
      await loadAll();
      onRefreshParent?.();
    } else {
      flash(res.data?.error || 'Could not create invoice.');
    }
  };

  const handleVerifyInvoice = async (invoiceId: string, verify: boolean) => {
    setBusy(true);
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: invoiceId,
        action: verify ? 'verify' : 'unverify',
        verifiedByAdmin: verify,
      }),
    });
    setBusy(false);
    if (res.ok && res.data?.success) {
      flash(verify ? 'Invoice verified & published to Client Portal!' : 'Invoice hidden from Client Portal.');
      await loadAll();
      onRefreshParent?.();
    }
  };

  return (
    <div style={{ display: 'grid', gap: '16px', marginBottom: '20px' }}>
      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.84rem' }}>
          {notice}
        </div>
      )}

      {/* Auto-Fill Project Invoice Generator */}
      <form onSubmit={handleCreateDraftInvoice} className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <FileCheck2 size={17} color="#0B5D6B" /> Project Auto-Fill Invoice Generator (Admin Verification Gate)
          </strong>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0B5D6B' }}>
            Invoices stay hidden from Client Portal until verified by Admin
          </span>
        </div>

        <select
          value={selectedProjectId}
          onChange={(e) => handleSelectProject(e.target.value)}
          style={{ padding: '10px', borderRadius: '10px', border: '1px solid #0B5D6B', fontWeight: 700 }}
        >
          <option value="">-- Select Project to Auto-Fill Client Billing Details --</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.projectCode} — {p.title} ({p.clientUser?.fullName || 'Client'})
            </option>
          ))}
        </select>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
          <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client Name (auto-filled)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="Client Email (auto-filled)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name (auto-filled)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="GSTIN (auto-filled)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={panNumber} onChange={(e) => setPanNumber(e.target.value)} placeholder="PAN (auto-filled)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} placeholder="Billing Address (auto-filled)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px' }}>
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Invoice Description / Milestone" required style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} placeholder="Amount (INR)" required style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <button
          type="submit"
          disabled={busy}
          style={{ justifySelf: 'start', padding: '10px 18px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Plus size={15} /> {busy ? 'Generating...' : 'Generate Unverified Draft Invoice'}
        </button>
      </form>

      {/* Invoice Verification Queue */}
      <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <strong style={{ fontSize: '0.96rem' }}>All Invoices &amp; Client Portal Visibility ({invoices.length})</strong>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await loadAll(true);
              setBusy(false);
              flash('Synced Razorpay & Cashfree transaction IDs for all invoices.');
            }}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid #0B5D6B',
              background: '#E6F7FA',
              color: '#0B5D6B',
              fontWeight: 700,
              fontSize: '0.76rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <RefreshCw size={13} /> {busy ? 'Syncing...' : 'Sync Gateway Txn IDs'}
          </button>
        </div>
        <div style={{ display: 'grid', gap: '8px' }}>
          {invoices.map((inv) => {
            const isVerified = inv.verifiedByAdmin !== false;
            return (
              <div
                key={inv.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--portal-border, #E2ECEF)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong>{inv.invoiceRef}</strong>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0B5D6B' }}>
                      ₹{Number(inv.amount || 0).toLocaleString('en-IN')}
                    </span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        background: inv.status === 'PAID' ? '#ECFDF5' : inv.status === 'FAILED' ? '#FFF1F2' : '#FEF3C7',
                        color: inv.status === 'PAID' ? '#059669' : inv.status === 'FAILED' ? '#E11D48' : '#B45309',
                      }}
                    >
                      {inv.status}
                    </span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        background: isVerified ? '#ECFDF5' : '#FFF1F2',
                        color: isVerified ? '#059669' : '#E11D48',
                      }}
                    >
                      {isVerified ? 'VERIFIED • VISIBLE TO CLIENT' : 'UNVERIFIED • HIDDEN FROM CLIENT'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginTop: '3px' }}>
                    {inv.clientUser?.fullName} ({inv.clientUser?.email}) • {inv.description}
                  </div>
                  {(inv.transactionRef || inv.paymentRail) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px', fontSize: '0.74rem' }}>
                      {inv.paymentRail && (
                        <span style={{ padding: '2px 7px', borderRadius: '6px', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 800 }}>
                          {inv.paymentRail}
                        </span>
                      )}
                      {inv.transactionRef && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#059669', fontWeight: 700 }}>
                          Txn ID: <code style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '5px' }}>{inv.transactionRef}</code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(inv.transactionRef || '');
                              flash(`Copied Transaction ID: ${inv.transactionRef}`);
                            }}
                            title="Copy Transaction ID"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0B5D6B', padding: 0, display: 'inline-flex' }}
                          >
                            <Copy size={12} />
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => openPrintableInvoice(inv)}
                    style={{ padding: '7px 11px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#F4FAFB', color: '#0B5D6B', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Printer size={13} /> Print / PDF
                  </button>
                  {!isVerified ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleVerifyInvoice(inv.id, true)}
                      style={{ padding: '7px 12px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <ShieldCheck size={14} /> Verify &amp; Publish
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleVerifyInvoice(inv.id, false)}
                      style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <EyeOff size={14} /> Hide from Client
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
