'use client';

import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Code2, DollarSign, Plus, RefreshCw, Trash2, Upload, Users } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function AdminPartnersManager() {
  const [subTab, setSubTab] = useState<'partners' | 'events' | 'materials' | 'payouts'>('partners');
  const [partners, setPartners] = useState<any[]>([]);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [editingPartner, setEditingPartner] = useState<any | null>(null);

  // Material editor state
  const [matForm, setMatForm] = useState({
    id: '',
    title: '',
    description: '',
    category: 'General',
    sizeLabel: '1200x628',
    imageUrl: '/assets/sapcod_logo.png',
    targetPath: '/',
    ctaText: 'Explore SapCod',
    isActive: true,
  });

  const loadData = async () => {
    setLoading(true);
    const res = await fetchJsonSafe<any>('/api/admin/partners');
    setLoading(false);
    if (res.ok && res.data?.success) {
      setPartners(res.data.partners || []);
      setRecentEvents(res.data.recentEvents || []);
      setMaterials(res.data.materials || []);
      setPayouts(res.data.payouts || []);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updatePartner = async (partnerId: string, payload: Record<string, any>) => {
    const res = await fetchJsonSafe<any>('/api/admin/partners', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_partner', partnerId, ...payload }),
    });
    if (res.ok && res.data?.success) {
      setNotice('Partner updated successfully.');
      loadData();
    }
  };

  const updatePayout = async (payoutId: string, status: string) => {
    const res = await fetchJsonSafe<any>('/api/admin/partners', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_payout', payoutId, status }),
    });
    if (res.ok && res.data?.success) {
      setNotice(`Payout marked ${status}.`);
      loadData();
    }
  };

  const handleMaterialImage = (file?: File) => {
    if (!file) return;
    if (file.size > 600 * 1024) {
      setNotice('Banner image must be under 600KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMatForm((f) => ({ ...f, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const saveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetchJsonSafe<any>('/api/admin/partners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(matForm),
    });
    if (res.ok && res.data?.success) {
      setNotice('Promotional material saved for all partners!');
      setMatForm({
        id: '',
        title: '',
        description: '',
        category: 'General',
        sizeLabel: '1200x628',
        imageUrl: '/assets/sapcod_logo.png',
        targetPath: '/',
        ctaText: 'Explore SapCod',
        isActive: true,
      });
      loadData();
    } else {
      setNotice(res.data?.error || 'Could not save material.');
    }
  };

  const deleteMaterial = async (id: string) => {
    const res = await fetchJsonSafe<any>(`/api/admin/partners?materialId=${id}`, { method: 'DELETE' });
    if (res.ok && res.data?.success) {
      setNotice('Material deleted.');
      loadData();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header & Sub-tabs */}
      <div className="portal-card" style={{ padding: '18px 20px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Partner &amp; Affiliate Control Center</h3>
          <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>
            Manage partners, commissions, real-time click/IP/device logs, promotional banners/iframes, and payouts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'partners', label: `Partners (${partners.length})`, icon: <Users size={14} /> },
            { id: 'events', label: `Click & IP Logs (${recentEvents.length})`, icon: <Activity size={14} /> },
            { id: 'materials', label: `Promo Materials (${materials.length})`, icon: <Code2 size={14} /> },
            { id: 'payouts', label: `Payouts (${payouts.length})`, icon: <DollarSign size={14} /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 13px',
                borderRadius: '9px',
                border: subTab === t.id ? '1.5px solid #0B5D6B' : '1px solid #CBD5E1',
                background: subTab === t.id ? '#0B5D6B' : '#FFFFFF',
                color: subTab === t.id ? '#FFFFFF' : '#0F172A',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={loadData}
            style={{ padding: '8px 10px', borderRadius: '9px', border: '1px solid #CBD5E1', background: '#F8FAFC', cursor: 'pointer' }}
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontSize: '0.82rem', fontWeight: 700 }}>
          {notice}
        </div>
      )}

      {loading && partners.length === 0 ? (
        <div className="portal-card" style={{ padding: '24px', borderRadius: '14px' }}>Loading partner records...</div>
      ) : null}

      {/* SUBTAB 1: PARTNERS LIST */}
      {subTab === 'partners' && (
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
          {partners.length === 0 ? (
            <p style={{ color: '#64748B', fontSize: '0.88rem', margin: 0 }}>No partners registered yet. Partners can join via /partner-with-us.</p>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {partners.map((p) => (
                <div key={p.id} style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.96rem', color: '#0F172A' }}>{p.fullName}</strong>
                      <code style={{ padding: '2px 8px', borderRadius: '6px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 800 }}>
                        {p.partnerCode}
                      </code>
                      <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 800, background: p.status === 'ACTIVE' ? '#ECFDF5' : '#FEF2F2', color: p.status === 'ACTIVE' ? '#059669' : '#DC2626' }}>
                        {p.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px' }}>
                      {p.email} • {p.phone || 'No phone'} • {p.companyName || 'Individual'}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#0B5D6B', fontWeight: 700, marginTop: '4px' }}>
                      Impressions: {p.impressions} • Clicks: {p.clicks} • Conversions: {p.conversions} • Earnings: ₹{p.totalEarnings?.toLocaleString('en-IN')} • Pending: ₹{p.pendingPayout?.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      Comm %:
                      <input
                        type="number"
                        defaultValue={p.commissionRate}
                        min={1}
                        max={80}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val && val !== p.commissionRate) {
                            updatePartner(p.id, { commissionRate: val });
                          }
                        }}
                        style={{ width: '58px', padding: '5px 7px', borderRadius: '7px', border: '1px solid #CBD5E1' }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => updatePartner(p.id, { status: p.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: p.status === 'ACTIVE' ? '#FEF2F2' : '#ECFDF5',
                        color: p.status === 'ACTIVE' ? '#DC2626' : '#059669',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {p.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPartner({ ...p })}
                      style={{ padding: '6px 11px', borderRadius: '8px', border: '1px solid #45C4D6', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const amt = prompt(`Credit bonus/commission (₹) to ${p.fullName}:`, '1000');
                        if (amt && Number(amt) > 0) updatePartner(p.id, { addCommissionAmount: Number(amt) });
                      }}
                      style={{ padding: '6px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      + Credit ₹
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: GLOBAL CLICK & IP LOGS */}
      {subTab === 'events' && (
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: '#F4FAFB', textAlign: 'left', color: '#0B5D6B' }}>
                <th style={{ padding: '9px' }}>Partner</th>
                <th style={{ padding: '9px' }}>Event</th>
                <th style={{ padding: '9px' }}>IP Address</th>
                <th style={{ padding: '9px' }}>Device / Browser / OS</th>
                <th style={{ padding: '9px' }}>Source Referrer</th>
                <th style={{ padding: '9px' }}>Target</th>
                <th style={{ padding: '9px' }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {recentEvents.map((ev) => (
                <tr key={ev.id} style={{ borderBottom: '1px solid #E2ECEF' }}>
                  <td style={{ padding: '9px', fontWeight: 700 }}>{ev.partner?.partnerCode || '-'}</td>
                  <td style={{ padding: '9px' }}>{ev.eventType}</td>
                  <td style={{ padding: '9px', fontFamily: 'monospace' }}>{ev.ipAddress} ({ev.country})</td>
                  <td style={{ padding: '9px' }}>{ev.deviceType} • {ev.browser} • {ev.os}</td>
                  <td style={{ padding: '9px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.sourceUrl}</td>
                  <td style={{ padding: '9px' }}>{ev.landingPage}</td>
                  <td style={{ padding: '9px', color: '#64748B', whiteSpace: 'nowrap' }}>{new Date(ev.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SUBTAB 3: PROMOTIONAL MATERIALS MANAGER */}
      {subTab === 'materials' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px', alignItems: 'start' }}>
          <form onSubmit={saveMaterial} className="portal-card" style={{ padding: '20px', borderRadius: '14px', display: 'grid', gap: '10px' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} color="#0B5D6B" /> Add / Edit Partner Banner Material
            </h4>
            <input type="text" required placeholder="Banner Title *" value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            <textarea rows={2} placeholder="Short Description" value={matForm.description} onChange={(e) => setMatForm({ ...matForm, description: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="text" placeholder="Category (e.g. SEBI RA)" value={matForm.category} onChange={(e) => setMatForm({ ...matForm, category: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              <input type="text" placeholder="Size (e.g. 1200x628)" value={matForm.sizeLabel} onChange={(e) => setMatForm({ ...matForm, sizeLabel: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="text" placeholder="Target Path (/checkout)" value={matForm.targetPath} onChange={(e) => setMatForm({ ...matForm, targetPath: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              <input type="text" placeholder="CTA Button Text" value={matForm.ctaText} onChange={(e) => setMatForm({ ...matForm, ctaText: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '9px 12px', borderRadius: '8px', background: '#F4FAFB', border: '1px dashed #45C4D6', color: '#0B5D6B', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
              <Upload size={15} /> Upload Banner Image (or use default)
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleMaterialImage(e.target.files?.[0])} />
            </label>
            <button type="submit" style={{ padding: '10px', borderRadius: '9px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}>
              {matForm.id ? 'Update Material' : 'Publish Material to All Partners'}
            </button>
          </form>

          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', display: 'grid', gap: '10px' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Active Materials ({materials.length})</h4>
            {materials.map((m) => (
              <div key={m.id} style={{ padding: '12px', borderRadius: '10px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div>
                  <strong style={{ fontSize: '0.86rem' }}>{m.title}</strong>
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>{m.category} • {m.sizeLabel} • {m.targetPath}</div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="button" onClick={() => setMatForm(m)} style={{ padding: '5px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button type="button" onClick={() => deleteMaterial(m.id)} style={{ padding: '5px 8px', borderRadius: '7px', border: 'none', background: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 4: PAYOUTS */}
      {subTab === 'payouts' && (
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
          {payouts.length === 0 ? (
            <p style={{ color: '#64748B', margin: 0, fontSize: '0.88rem' }}>No partner payout requests yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {payouts.map((po) => (
                <div key={po.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <strong>{po.partner?.fullName} ({po.partner?.partnerCode}) — ₹{po.amount?.toLocaleString('en-IN')}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#475569' }}>{po.method}: {po.payoutDetails || 'N/A'} • Status: {po.status}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" onClick={() => updatePayout(po.id, 'PAID')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle2 size={13} /> Mark Paid
                    </button>
                    <button type="button" onClick={() => updatePayout(po.id, 'REJECTED')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: '#FEF2F2', color: '#DC2626', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Admin Partner Profile Edit Modal */}
      {editingPartner && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setEditingPartner(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              await updatePartner(editingPartner.id, {
                fullName: editingPartner.fullName,
                phone: editingPartner.phone || '',
                companyName: editingPartner.companyName || '',
                website: editingPartner.website || '',
                partnerCode: editingPartner.partnerCode,
                commissionRate: editingPartner.commissionRate,
                status: editingPartner.status,
                payoutMethod: editingPartner.payoutMethod,
                payoutDetails: editingPartner.payoutDetails || '',
              });
              setEditingPartner(null);
            }}
            style={{
              width: '100%',
              maxWidth: '520px',
              background: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '16px',
              padding: '22px',
              display: 'grid',
              gap: '10px',
              boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
              Edit Partner Profile — {editingPartner.fullName}
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Full Name</label>
                <input type="text" required value={editingPartner.fullName || ''} onChange={(e) => setEditingPartner({ ...editingPartner, fullName: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Phone</label>
                <input type="text" value={editingPartner.phone || ''} onChange={(e) => setEditingPartner({ ...editingPartner, phone: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Company / Channel</label>
                <input type="text" value={editingPartner.companyName || ''} onChange={(e) => setEditingPartner({ ...editingPartner, companyName: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Website</label>
                <input type="text" value={editingPartner.website || ''} onChange={(e) => setEditingPartner({ ...editingPartner, website: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Partner Code</label>
                <input type="text" required value={editingPartner.partnerCode || ''} onChange={(e) => setEditingPartner({ ...editingPartner, partnerCode: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Commission %</label>
                <input type="number" min={1} max={80} value={editingPartner.commissionRate || 15} onChange={(e) => setEditingPartner({ ...editingPartner, commissionRate: Number(e.target.value) })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Status</label>
                <select value={editingPartner.status || 'ACTIVE'} onChange={(e) => setEditingPartner({ ...editingPartner, status: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PENDING">PENDING</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Payout Method</label>
                <select value={editingPartner.payoutMethod || 'UPI'} onChange={(e) => setEditingPartner({ ...editingPartner, payoutMethod: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="PAYPAL">PayPal</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Payout Details</label>
                <input type="text" value={editingPartner.payoutDetails || ''} onChange={(e) => setEditingPartner({ ...editingPartner, payoutDetails: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" onClick={() => setEditingPartner(null)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}>
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
