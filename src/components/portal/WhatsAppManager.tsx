'use client';

import React, { useEffect, useState } from 'react';
import { WhatsAppAgent } from '@/lib/whatsapp-data';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function WhatsAppManager() {
  const [agents, setAgents] = useState<WhatsAppAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newForm, setNewForm] = useState({
    name: '',
    roleLabel: '',
    phoneNumber: '',
    welcomeMessage: 'Hi SapCod Innovation Lab! I would like to connect.',
    avatarUrl: '',
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    roleLabel: '',
    phoneNumber: '',
    welcomeMessage: '',
    avatarUrl: '',
  });

  const notify = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadAgents = async () => {
    setLoading(true);
    const res = await fetchJsonSafe<{ success?: boolean; agents?: WhatsAppAgent[] }>(
      '/api/whatsapp?all=true'
    );
    if (res.ok && res.data?.agents) setAgents(res.data.agents);
    setLoading(false);
  };

  useEffect(() => {
    loadAgents();
  }, []);

  const handleAvatarUpload = (file: File | undefined, cb: (url: string) => void) => {
    if (!file) return;
    if (file.size > 450 * 1024) {
      notify('err', 'Please choose a profile picture under 450KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; agents?: WhatsAppAgent[]; error?: string }>(
      '/api/whatsapp',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.agents) {
      setAgents(res.data.agents);
      setNewForm({
        name: '',
        roleLabel: '',
        phoneNumber: '',
        welcomeMessage: 'Hi SapCod Innovation Lab! I would like to connect.',
        avatarUrl: '',
      });
      notify('ok', 'WhatsApp contact added to website!');
    } else {
      notify('err', res.data?.error || 'Could not add WhatsApp contact.');
    }
  };

  const startEdit = (a: WhatsAppAgent) => {
    setEditingId(a.id);
    setEditForm({
      name: a.name,
      roleLabel: a.roleLabel,
      phoneNumber: a.phoneNumber,
      welcomeMessage: a.welcomeMessage,
      avatarUrl: a.avatarUrl || '',
    });
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; agents?: WhatsAppAgent[]; error?: string }>(
      '/api/whatsapp',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...editForm }),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.agents) {
      setAgents(res.data.agents);
      setEditingId(null);
      notify('ok', 'WhatsApp contact & profile picture updated.');
    } else {
      notify('err', res.data?.error || 'Update failed.');
    }
  };

  const toggleFlag = async (a: WhatsAppAgent, field: 'isOnline' | 'isActive') => {
    const res = await fetchJsonSafe<{ success?: boolean; agents?: WhatsAppAgent[] }>('/api/whatsapp', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: a.id, [field]: !a[field] }),
    });
    if (res.ok && res.data?.agents) setAgents(res.data.agents);
  };

  const deleteAgent = async (a: WhatsAppAgent) => {
    if (!window.confirm(`Remove "${a.name}" from website WhatsApp widget?`)) return;
    const res = await fetchJsonSafe<{ success?: boolean; agents?: WhatsAppAgent[] }>(
      `/api/whatsapp?id=${encodeURIComponent(a.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok && res.data?.agents) {
      setAgents(res.data.agents);
      notify('ok', 'WhatsApp contact removed.');
    }
  };

  return (
    <div className="portal-card" style={{ padding: '24px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
          Multi-WhatsApp Chat Button Manager
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--portal-text-muted)' }}>
          Add multiple WhatsApp numbers with custom profile pictures, roles, and welcome messages. Changes appear live on your website.
        </p>
      </div>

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

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        style={{
          padding: '16px',
          borderRadius: '12px',
          background: '#F4FAFB',
          border: '1px solid #E2ECEF',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '12px',
          alignItems: 'end',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px', color: '#0F172A' }}>
            Contact / Desk Name *
          </label>
          <input
            type="text"
            value={newForm.name}
            onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
            placeholder="e.g. Sanjeev Kumar"
            required
            style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', background: '#FFFFFF' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px', color: '#0F172A' }}>
            Department / Role
          </label>
          <input
            type="text"
            value={newForm.roleLabel}
            onChange={(e) => setNewForm({ ...newForm, roleLabel: e.target.value })}
            placeholder="e.g. Sales & Quote Desk"
            style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', background: '#FFFFFF' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px', color: '#0F172A' }}>
            WhatsApp Number (with country code) *
          </label>
          <input
            type="text"
            value={newForm.phoneNumber}
            onChange={(e) => setNewForm({ ...newForm, phoneNumber: e.target.value })}
            placeholder="919876543210"
            required
            style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', background: '#FFFFFF' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px', color: '#0F172A' }}>
            Profile Picture (Upload)
          </label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleAvatarUpload(e.target.files?.[0], (url) => setNewForm({ ...newForm, avatarUrl: url }))}
            style={{ fontSize: '0.78rem', color: '#475569' }}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            border: 'none',
            background: '#059669',
            color: '#FFFFFF',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {saving ? 'Adding...' : '+ Add WhatsApp'}
        </button>
      </form>

      {/* Agents List */}
      {loading ? (
        <p style={{ fontSize: '0.88rem', opacity: 0.7 }}>Loading WhatsApp numbers...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {agents.map((a) => {
            const isEd = editingId === a.id;
            return (
              <div
                key={a.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #E2ECEF',
                  background: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                  color: '#0F172A',
                }}
              >
                {isEd ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', width: '100%', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      placeholder="Name"
                      style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    />
                    <input
                      type="text"
                      value={editForm.roleLabel}
                      onChange={(e) => setEditForm({ ...editForm, roleLabel: e.target.value })}
                      placeholder="Role"
                      style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    />
                    <input
                      type="text"
                      value={editForm.phoneNumber}
                      onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                      placeholder="Phone"
                      style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    />
                    <label style={{ padding: '8px 10px', borderRadius: '8px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', textAlign: 'center' }}>
                      Change Profile Pic
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => handleAvatarUpload(e.target.files?.[0], (url) => setEditForm({ ...editForm, avatarUrl: url }))}
                      />
                    </label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button type="button" onClick={() => saveEdit(a.id)} style={{ padding: '8px 12px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                        Save
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #E2ECEF', background: '#FFFFFF', cursor: 'pointer' }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {a.avatarUrl ? (
                        <img
                          src={a.avatarUrl}
                          alt={a.name}
                          style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #45C4D6' }}
                        />
                      ) : (
                        <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {a.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{a.name}</div>
                        <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                          {a.roleLabel} • +{a.phoneNumber}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => toggleFlag(a, 'isOnline')}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '999px',
                          border: 'none',
                          background: a.isOnline ? '#ECFDF5' : '#F1F5F9',
                          color: a.isOnline ? '#059669' : '#64748B',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                        }}
                      >
                        {a.isOnline ? '● Online' : '○ Offline'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFlag(a, 'isActive')}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '999px',
                          border: 'none',
                          background: a.isActive ? '#E6F7FA' : '#FFF1F2',
                          color: a.isActive ? '#0B5D6B' : '#E11D48',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                        }}
                      >
                        {a.isActive ? 'Visible' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #45C4D6', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                      >
                        Edit / Pic
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAgent(a)}
                        style={{ padding: '6px 11px', borderRadius: '8px', border: '1px solid #FECDD3', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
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
