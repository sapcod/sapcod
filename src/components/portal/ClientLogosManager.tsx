'use client';

import React, { useEffect, useState } from 'react';
import { ClientLogoItem } from '@/lib/clients-data';
import ClientBrandLogo from '@/components/ClientBrandLogo';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function ClientLogosManager() {
  const [clients, setClients] = useState<ClientLogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add new form
  const [newName, setNewName] = useState('');
  const [newLogoUrl, setNewLogoUrl] = useState('');
  const [newColor, setNewColor] = useState('#0B5D6B');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [editColor, setEditColor] = useState('#0B5D6B');

  const loadClients = async () => {
    setLoading(true);
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[] }>(
      '/api/clients?all=true'
    );
    if (res.ok && res.data?.clients) {
      setClients(res.data.clients);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadClients();
  }, []);

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleFileUpload = (
    file: File | undefined,
    onResult: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (file.size > 450 * 1024) {
      notify('err', 'Please choose a logo image under 450KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onResult(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      notify('err', 'Company name is required.');
      return;
    }
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[]; error?: string }>(
      '/api/clients',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: newName.trim(),
          logoUrl: newLogoUrl.trim(),
          accentColor: newColor,
          isActive: true,
        }),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.success && res.data.clients) {
      setClients(res.data.clients);
      setNewName('');
      setNewLogoUrl('');
      setNewColor('#0B5D6B');
      notify('ok', 'Client logo added & published to homepage.');
    } else {
      notify('err', res.data?.error || res.error || 'Failed to add client logo.');
    }
  };

  const startEdit = (item: ClientLogoItem) => {
    setEditingId(item.id);
    setEditName(item.companyName);
    setEditLogoUrl(item.logoUrl || '');
    setEditColor(item.accentColor || '#0B5D6B');
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) {
      notify('err', 'Company name cannot be empty.');
      return;
    }
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[]; error?: string }>(
      '/api/clients',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          companyName: editName.trim(),
          logoUrl: editLogoUrl.trim(),
          accentColor: editColor,
        }),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.success && res.data.clients) {
      setClients(res.data.clients);
      setEditingId(null);
      notify('ok', 'Client logo & name updated.');
    } else {
      notify('err', res.data?.error || res.error || 'Failed to update client.');
    }
  };

  const toggleActive = async (item: ClientLogoItem) => {
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[]; error?: string }>(
      '/api/clients',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      }
    );
    if (res.ok && res.data?.success && res.data.clients) {
      setClients(res.data.clients);
      notify('ok', `${item.companyName} is now ${!item.isActive ? 'visible' : 'hidden'}.`);
    } else {
      notify('err', res.data?.error || 'Failed to toggle visibility.');
    }
  };

  const moveOrder = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= clients.length) return;
    const current = clients[index];
    const swapWith = clients[targetIdx];

    await fetchJsonSafe('/api/clients', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: current.id, sortOrder: swapWith.sortOrder }),
    });
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[] }>('/api/clients', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: swapWith.id, sortOrder: current.sortOrder }),
    });
    if (res.ok && res.data?.clients) {
      setClients(res.data.clients);
    }
  };

  const deleteClient = async (item: ClientLogoItem) => {
    if (!window.confirm(`Delete "${item.companyName}" from Client Showcase?`)) return;
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[]; error?: string }>(
      `/api/clients?id=${encodeURIComponent(item.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok && res.data?.success && res.data.clients) {
      setClients(res.data.clients);
      notify('ok', `Removed ${item.companyName}.`);
    } else {
      notify('err', res.data?.error || 'Failed to delete client.');
    }
  };

  const resetDefaults = async () => {
    if (!window.confirm('Restore all 10 demo client logos? This will replace custom entries.')) return;
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; clients?: ClientLogoItem[] }>('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset-defaults' }),
    });
    setSaving(false);
    if (res.ok && res.data?.clients) {
      setClients(res.data.clients);
      notify('ok', 'Demo client logos restored.');
    }
  };

  return (
    <div className="portal-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
            Client Logos &amp; Brands Showcase
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', opacity: 0.78 }}>
            Add, edit, upload logos, reorder, or hide any company shown in the homepage Client Showcase marquee.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          disabled={saving}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            border: '1px solid #E2ECEF',
            background: '#F4FAFB',
            color: '#0B5D6B',
            fontWeight: 600,
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          Restore Demo Logos
        </button>
      </div>

      {statusMsg && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: statusMsg.type === 'ok' ? '#ECFDF5' : '#FFF1F2',
            color: statusMsg.type === 'ok' ? '#059669' : '#E11D48',
            fontWeight: 600,
            fontSize: '0.85rem',
          }}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Add New Client Form */}
      <form
        onSubmit={handleAddClient}
        style={{
          padding: '18px',
          borderRadius: '12px',
          background: '#F4FAFB',
          border: '1px solid #E2ECEF',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
          alignItems: 'end',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px', color: '#0F172A' }}>
            Company Name *
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. RazorpayX"
            required
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#0F172A',
              fontSize: '0.88rem',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px', color: '#0F172A' }}>
            Logo URL (optional)
          </label>
          <input
            type="text"
            value={newLogoUrl}
            onChange={(e) => setNewLogoUrl(e.target.value)}
            placeholder="https://... or upload image →"
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#0F172A',
              fontSize: '0.88rem',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px', color: '#0F172A' }}>
            Upload Logo File (PNG/SVG/JPG)
          </label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => handleFileUpload(e.target.files?.[0], setNewLogoUrl)}
            style={{ fontSize: '0.8rem', color: '#475569' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px', color: '#0F172A' }}>
              Accent
            </label>
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              style={{ width: '40px', height: '36px', border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            style={{
              flex: 1,
              padding: '10px 16px',
              borderRadius: '8px',
              border: 'none',
              background: '#0B5D6B',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
            }}
          >
            {saving ? 'Saving...' : '+ Add Client'}
          </button>
        </div>
      </form>

      {/* Existing Client Logos Table / Cards */}
      {loading ? (
        <p style={{ fontSize: '0.9rem', opacity: 0.7 }}>Loading client logos...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {clients.map((item, idx) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #E2ECEF',
                  background: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  flexWrap: 'wrap',
                  color: '#0F172A',
                }}
              >
                {isEditing ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'auto 1fr 1fr auto auto',
                      gap: '10px',
                      alignItems: 'center',
                      width: '100%',
                    }}
                  >
                    <ClientBrandLogo
                      item={{ ...item, companyName: editName, logoUrl: editLogoUrl, accentColor: editColor }}
                      size={40}
                    />
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Company Name"
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.86rem',
                        color: '#0F172A',
                      }}
                    />
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={editLogoUrl}
                        onChange={(e) => setEditLogoUrl(e.target.value)}
                        placeholder="Logo URL or upload"
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.82rem',
                          color: '#0F172A',
                        }}
                      />
                      <label
                        style={{
                          padding: '7px 10px',
                          borderRadius: '8px',
                          background: '#E6F7FA',
                          color: '#0B5D6B',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Upload
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          style={{ display: 'none' }}
                          onChange={(e) => handleFileUpload(e.target.files?.[0], setEditLogoUrl)}
                        />
                      </label>
                    </div>
                    <input
                      type="color"
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                      style={{ width: '34px', height: '34px', border: 'none', cursor: 'pointer' }}
                    />
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        disabled={saving}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#059669',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: '1px solid #E2ECEF',
                          background: '#FFFFFF',
                          color: '#475569',
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '10px',
                          background: '#F4FAFB',
                          border: '1px solid #E2ECEF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <ClientBrandLogo item={item} size={36} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0F172A' }}>
                          {item.companyName}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                          {item.logoUrl ? 'Custom Logo Image' : 'Built-in Vector Logo'} • Order #{idx + 1}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, -1)}
                        disabled={idx === 0}
                        title="Move Up"
                        style={{
                          padding: '6px 9px',
                          borderRadius: '7px',
                          border: '1px solid #E2ECEF',
                          background: '#F4FAFB',
                          color: '#0F172A',
                          cursor: idx === 0 ? 'not-allowed' : 'pointer',
                          opacity: idx === 0 ? 0.45 : 1,
                        }}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, 1)}
                        disabled={idx === clients.length - 1}
                        title="Move Down"
                        style={{
                          padding: '6px 9px',
                          borderRadius: '7px',
                          border: '1px solid #E2ECEF',
                          background: '#F4FAFB',
                          color: '#0F172A',
                          cursor: idx === clients.length - 1 ? 'not-allowed' : 'pointer',
                          opacity: idx === clients.length - 1 ? 0.45 : 1,
                        }}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '999px',
                          border: 'none',
                          background: item.isActive ? '#ECFDF5' : '#FFF1F2',
                          color: item.isActive ? '#059669' : '#E11D48',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          cursor: 'pointer',
                        }}
                      >
                        {item.isActive ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #45C4D6',
                          background: '#E6F7FA',
                          color: '#0B5D6B',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Edit Logo / Name
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteClient(item)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '8px',
                          border: '1px solid #FECDD3',
                          background: '#FFF1F2',
                          color: '#E11D48',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
