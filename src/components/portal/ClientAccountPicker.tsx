'use client';

import React, { useState } from 'react';

export interface PortalClientOption {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role?: string;
  clientProfile?: { companyName?: string | null } | null;
}

export interface ClientCandidateOption {
  key: string;
  fullName: string;
  email: string;
  phone?: string | null;
  companyName?: string | null;
  source: string;
}

interface ClientAccountPickerProps {
  label?: string;
  value: string;
  onChange: (clientUserId: string) => void;
  clients: PortalClientOption[];
  candidates?: ClientCandidateOption[];
  errorMessage?: string | null;
  refreshing?: boolean;
  onRefresh: () => void | Promise<void>;
  onClientCreated: (client: PortalClientOption, tempPassword?: string) => void;
}

export default function ClientAccountPicker({
  label = 'Select Client Account *',
  value,
  onChange,
  clients,
  candidates = [],
  errorMessage,
  refreshing = false,
  onRefresh,
  onClientCreated,
}: ClientAccountPickerProps) {
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);
  const [newClient, setNewClient] = useState({
    fullName: '',
    email: '',
    companyName: '',
    phone: '',
    password: '',
  });

  const provisionClientAccount = async (payload: {
    fullName: string;
    email: string;
    companyName?: string | null;
    phone?: string | null;
    password?: string;
    returnExistingIfClient?: boolean;
  }) => {
    setCreating(true);
    setCreateError(null);
    setCreatedNotice(null);
    try {
      const res = await fetch('/api/portal/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: payload.fullName.trim(),
          email: payload.email.trim().toLowerCase(),
          companyName: payload.companyName?.trim() || 'Private Client',
          phone: payload.phone?.trim() || undefined,
          password: payload.password?.trim() || undefined,
          role: 'CLIENT',
          returnExistingIfClient: payload.returnExistingIfClient ?? true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        throw new Error(data.error || 'Could not create client account.');
      }
      onClientCreated(data.user, data.temporaryPassword);
      onChange(data.user.id);
      setShowQuickCreate(false);
      setNewClient({ fullName: '', email: '', companyName: '', phone: '', password: '' });
      setCreatedNotice(
        data.temporaryPassword
          ? `Client account ready (${data.user.email}). Temp password: ${data.temporaryPassword}`
          : `Client account selected: ${data.user.fullName} (${data.user.email})`
      );
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create client account.');
    } finally {
      setCreating(false);
    }
  };

  const handleSelectChange = async (selectedValue: string) => {
    setCreateError(null);
    if (selectedValue.startsWith('candidate::')) {
      const candidateEmail = selectedValue.replace('candidate::', '');
      const candidate = candidates.find((c) => c.email === candidateEmail);
      if (candidate) {
        await provisionClientAccount({
          fullName: candidate.fullName,
          email: candidate.email,
          companyName: candidate.companyName,
          phone: candidate.phone,
          returnExistingIfClient: true,
        });
      }
      return;
    }
    onChange(selectedValue);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <label style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted)', margin: 0 }}>{label}</label>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => onRefresh()}
            disabled={refreshing || creating}
            title="Reload clients from database"
            style={{
              background: 'transparent',
              border: '1px solid var(--portal-border)',
              color: 'var(--portal-text-muted)',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '0.72rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <i className={`fas fa-rotate ${refreshing ? 'fa-spin' : ''}`}></i> Refresh ({clients.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setShowQuickCreate((prev) => !prev);
            }}
            style={{
              background: showQuickCreate ? 'rgba(239, 68, 68, 0.12)' : 'rgba(0, 102, 255, 0.14)',
              border: showQuickCreate ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(56, 189, 248, 0.35)',
              color: showQuickCreate ? '#f87171' : '#38bdf8',
              padding: '3px 9px',
              borderRadius: '6px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <i className={`fas ${showQuickCreate ? 'fa-times' : 'fa-user-plus'}`}></i>
            {showQuickCreate ? 'Close' : '+ New Client'}
          </button>
        </div>
      </div>

      <select
        value={value}
        onChange={(e) => handleSelectChange(e.target.value)}
        disabled={creating}
        style={{
          width: '100%',
          padding: '10px',
          borderRadius: '8px',
          background: 'var(--portal-surface-hover)',
          border: '1px solid var(--portal-border)',
          color: 'var(--portal-text-main)',
        }}
        required
      >
        <option value="">
          {creating
            ? 'Provisioning client account...'
            : clients.length === 0 && candidates.length === 0
            ? '-- No Clients Found (Click "+ New Client" above) --'
            : '-- Choose Client --'}
        </option>
        {clients.length > 0 && (
          <optgroup label={`Registered Client Accounts (${clients.length})`}>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} ({c.email}){c.clientProfile?.companyName ? ` — ${c.clientProfile.companyName}` : ''}
              </option>
            ))}
          </optgroup>
        )}
        {candidates.length > 0 && (
          <optgroup label={`Leads / Quotes / Inquiries (${candidates.length}) — Auto-Onboards Client`}>
            {candidates.map((cand) => (
              <option key={cand.key} value={`candidate::${cand.email}`}>
                + {cand.fullName} ({cand.email}) [{cand.source}]
              </option>
            ))}
          </optgroup>
        )}
      </select>

      {errorMessage && (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#f87171',
            fontSize: '0.76rem',
          }}
        >
          <i className="fas fa-triangle-exclamation" style={{ marginRight: '6px' }}></i>
          {errorMessage}
        </div>
      )}

      {!errorMessage && clients.length === 0 && candidates.length === 0 && !showQuickCreate && (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            color: '#fbbf24',
            fontSize: '0.76rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <span>No registered client accounts exist yet. Click &ldquo;+ New Client&rdquo; to create one right here.</span>
          <button
            type="button"
            onClick={() => setShowQuickCreate(true)}
            style={{
              background: '#f59e0b',
              color: '#0f172a',
              border: 'none',
              borderRadius: '6px',
              padding: '4px 10px',
              fontSize: '0.72rem',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Create Client
          </button>
        </div>
      )}

      {createdNotice && (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            color: '#34d399',
            fontSize: '0.76rem',
          }}
        >
          <i className="fas fa-check-circle" style={{ marginRight: '6px' }}></i>
          {createdNotice}
        </div>
      )}

      {showQuickCreate && (
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            background: 'var(--portal-surface-hover)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
            Quick Onboard New Client Account
          </div>
          {createError && (
            <div style={{ color: '#f87171', fontSize: '0.75rem' }}>
              <i className="fas fa-circle-exclamation" style={{ marginRight: '5px' }}></i>
              {createError}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <input
              type="text"
              placeholder="Client Full Name *"
              value={newClient.fullName}
              onChange={(e) => setNewClient({ ...newClient, fullName: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                background: 'var(--portal-surface)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.8rem',
              }}
            />
            <input
              type="email"
              placeholder="Client Email *"
              value={newClient.email}
              onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                background: 'var(--portal-surface)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.8rem',
              }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <input
              type="text"
              placeholder="Company Name"
              value={newClient.companyName}
              onChange={(e) => setNewClient({ ...newClient, companyName: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                background: 'var(--portal-surface)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.8rem',
              }}
            />
            <input
              type="text"
              placeholder="Phone (Optional)"
              value={newClient.phone}
              onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                background: 'var(--portal-surface)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.8rem',
              }}
            />
            <input
              type="text"
              placeholder="Password (auto if blank)"
              value={newClient.password}
              onChange={(e) => setNewClient({ ...newClient, password: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                background: 'var(--portal-surface)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.8rem',
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              disabled={creating || !newClient.fullName.trim() || !newClient.email.trim()}
              onClick={() => provisionClientAccount(newClient)}
              style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                border: 'none',
                color: '#fff',
                padding: '7px 14px',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: creating ? 'wait' : 'pointer',
              }}
            >
              {creating ? 'Creating...' : 'Save & Select Client'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
