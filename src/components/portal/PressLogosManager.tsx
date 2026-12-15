'use client';

import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, RefreshCw, Save, Trash2, Upload, X } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import type { PressLogoItem } from '@/lib/press-logos-data';
import { PressWordmark } from '@/components/FooterLogosStrip';

export default function PressLogosManager() {
  const [enabled, setEnabled] = useState(true);
  const [logos, setLogos] = useState<PressLogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ name: string; logoUrl: string }>({ name: '', logoUrl: '' });
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadLogos = async () => {
    setLoading(true);
    const res = await fetchJsonSafe<{ success?: boolean; enabled?: boolean; logos?: PressLogoItem[] }>(
      '/api/press-logos?all=true'
    );
    if (res.ok && res.data?.success) {
      setEnabled(Boolean(res.data.enabled));
      setLogos(res.data.logos || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLogos();
  }, []);

  const handleToggleStrip = async () => {
    const next = !enabled;
    const res = await fetchJsonSafe<{ success?: boolean; enabled?: boolean; error?: string }>('/api/press-logos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_strip', enabled: next }),
    });
    if (res.ok && res.data?.success) {
      setEnabled(Boolean(res.data.enabled));
      flash('ok', `Footer Logo Strip is now ${next ? 'ON (Visible on Homepage)' : 'OFF (Hidden)'}.`);
    } else {
      flash('err', res.data?.error || 'Could not update visibility.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 450_000) {
      flash('err', 'Please upload an image under 450 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; logos?: PressLogoItem[]; error?: string }>(
      '/api/press-logos',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), logoUrl: logoUrl.trim() }),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.success) {
      setName('');
      setLogoUrl('');
      setLogos(res.data.logos || []);
      flash('ok', 'Logo added to Footer Strip!');
    } else {
      flash('err', res.data?.error || 'Could not add logo.');
    }
  };

  const handleToggleItem = async (item: PressLogoItem) => {
    const res = await fetchJsonSafe<{ success?: boolean; logos?: PressLogoItem[] }>('/api/press-logos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
    });
    if (res.ok && res.data?.success) {
      setLogos(res.data.logos || []);
      flash('ok', `${item.name} ${!item.isActive ? 'shown' : 'hidden'}.`);
    }
  };

  const handleStartEdit = (item: PressLogoItem) => {
    setEditingId(item.id);
    setEditDraft({ name: item.name, logoUrl: item.logoUrl || '' });
  };

  const handleSaveEdit = async (id: string) => {
    if (!editDraft.name.trim()) return;
    const res = await fetchJsonSafe<{ success?: boolean; logos?: PressLogoItem[]; error?: string }>('/api/press-logos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name: editDraft.name.trim(), logoUrl: editDraft.logoUrl.trim() }),
    });
    if (res.ok && res.data?.success) {
      setLogos(res.data.logos || []);
      setEditingId(null);
      flash('ok', 'Logo updated!');
    } else {
      flash('err', res.data?.error || 'Could not update logo.');
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetchJsonSafe<{ success?: boolean; logos?: PressLogoItem[] }>(
      `/api/press-logos?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (res.ok && res.data?.success) {
      setLogos(res.data.logos || []);
      flash('ok', 'Logo removed.');
    }
  };

  const handleReset = async () => {
    const res = await fetchJsonSafe<{ success?: boolean; enabled?: boolean; logos?: PressLogoItem[] }>(
      '/api/press-logos',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      }
    );
    if (res.ok && res.data?.success) {
      setEnabled(Boolean(res.data.enabled));
      setLogos(res.data.logos || []);
      flash('ok', 'Reset to default press/editorial logos.');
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

      {/* Master ON / OFF Control */}
      <div
        className="portal-card"
        style={{
          padding: '20px',
          borderRadius: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
            Footer Logo Strip (Above Footer)
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
            Displays clean monochrome press/partner logos directly above the homepage footer (no heading or text).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleToggleStrip}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: 'none',
              background: enabled ? '#059669' : '#E11D48',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            {enabled ? <Eye size={16} /> : <EyeOff size={16} />}
            {enabled ? 'Strip Status: ON (Visible)' : 'Strip Status: OFF (Hidden)'}
          </button>

          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#0F172A',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <RefreshCw size={14} /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Add New Logo */}
      <form
        onSubmit={handleAdd}
        className="portal-card"
        style={{
          padding: '20px',
          borderRadius: '14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          alignItems: 'end',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '5px' }}>
            Publication / Brand Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. TechCrunch, Mint, Forbes..."
            style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, marginBottom: '5px' }}>
            Logo Image URL (Optional — auto-wordmark if blank)
          </label>
          <input
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://... or upload PNG/SVG"
            style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
        </div>

        <label
          style={{
            padding: '9px 12px',
            borderRadius: '8px',
            border: '1px dashed #45C4D6',
            background: '#F4FAFB',
            color: '#0B5D6B',
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <Upload size={15} />
          <span>{logoUrl ? 'Logo Image Ready ✓' : 'Upload PNG / SVG'}</span>
          <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
        </label>

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '10px 16px',
            borderRadius: '9px',
            border: 'none',
            background: '#0B5D6B',
            color: '#FFFFFF',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <Plus size={15} />
          {saving ? 'Adding...' : 'Add Logo'}
        </button>
      </form>

      {/* Existing Logos List */}
      <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
        <h4 style={{ margin: '0 0 14px', fontSize: '0.98rem', fontWeight: 800 }}>
          Managed Footer Logos ({logos.length})
        </h4>
        {loading ? (
          <p style={{ fontSize: '0.86rem', color: '#64748B' }}>Loading logos...</p>
        ) : logos.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: '#64748B' }}>No logos configured. Add one above or click Reset Defaults.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            {logos.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    border: '1px solid #E2ECEF',
                    background: item.isActive ? '#FFFFFF' : '#F8FAFC',
                    opacity: item.isActive ? 1 : 0.6,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1E293B' }}>
                    <PressWordmark item={item} />
                  </div>

                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderTop: '1px solid #F1F5F9', paddingTop: '8px' }}>
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        placeholder="Publication Name"
                        style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.78rem' }}
                      />
                      <input
                        type="text"
                        value={editDraft.logoUrl}
                        onChange={(e) => setEditDraft({ ...editDraft, logoUrl: e.target.value })}
                        placeholder="Image URL (or blank for wordmark)"
                        style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.76rem' }}
                      />
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
                          style={{ padding: '5px 10px', borderRadius: '6px', border: 'none', background: '#059669', color: '#fff', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Save size={12} /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', color: '#475569', fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F1F5F9', paddingTop: '8px' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>{item.name}</span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0B5D6B', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                          title="Edit logo"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleItem(item)}
                          style={{
                            padding: '4px 9px',
                            borderRadius: '6px',
                            border: 'none',
                            background: item.isActive ? '#ECFDF5' : '#FEF3C7',
                            color: item.isActive ? '#059669' : '#D97706',
                            fontWeight: 700,
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                          }}
                        >
                          {item.isActive ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#FFF1F2',
                            color: '#E11D48',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                          title="Delete logo"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
