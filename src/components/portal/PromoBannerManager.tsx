'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Upload } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function PromoBannerManager() {
  const [form, setForm] = useState({
    id: '',
    title: 'Launch Offer: 10% Off Custom SaaS & AI Systems',
    subtitle: 'Use code SAPCOD10 at checkout or book a free strategy call today.',
    badgeText: 'LIMITED TIME OFFER',
    bulletList: 'Instant Client Portal Access\nDirect Senior Architect Support\nTransparent Milestone Billing',
    ctaText: 'Claim Offer & Buy Now',
    ctaLink: '/checkout',
    bannerImage: '',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetchJsonSafe<{ popup?: any; allPopups?: any[] }>('/api/popups?admin=true').then((res) => {
      const existing = res.data?.popup || res.data?.allPopups?.[0];
      if (existing) {
        setForm({
          id: existing.id || '',
          title: existing.title || '',
          subtitle: existing.subtitle || '',
          badgeText: existing.badgeText || '',
          bulletList: existing.bulletList || '',
          ctaText: existing.ctaText || 'Get Started',
          ctaLink: existing.ctaLink || '/checkout',
          bannerImage: existing.bannerImage || '',
          isActive: Boolean(existing.isActive),
        });
      }
    });
  }, []);

  const handleImageUpload = (file?: File) => {
    if (!file) return;
    if (file.size > 500 * 1024) {
      setNotice('Please upload an image under 500KB (Recommended: 1200 x 628 px).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((f) => ({ ...f, bannerImage: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; popup?: any; error?: string }>('/api/popups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok && res.data?.success) {
      const savedId = res.data.popup?.id;
      if (savedId) setForm((f) => ({ ...f, id: savedId }));
      setNotice('Promotional Banner saved! Opens 5s after page load & auto-closes after 5s.');
    } else {
      setNotice(res.data?.error || 'Could not save promotional banner.');
    }
  };

  const bullets = form.bulletList
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
      {/* Left: Banner Fields */}
      <form onSubmit={handleSave} className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Promotional Banner Settings</h3>
          <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
            Recommended Banner Image Size: <strong>1200 × 628 px</strong> (or <strong>800 × 450 px</strong>, 16:9 Landscape, max 500KB).
          </p>
        </div>

        {notice && (
          <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#ECFDF5', color: '#059669', fontSize: '0.82rem', fontWeight: 700 }}>
            {notice}
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Badge Text</label>
          <input type="text" value={form.badgeText} onChange={(e) => setForm({ ...form, badgeText: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Banner Headline *</label>
          <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Subtitle</label>
          <textarea rows={2} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Highlights (1 per line)</label>
          <textarea rows={3} value={form.bulletList} onChange={(e) => setForm({ ...form, bulletList: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Button Text</label>
            <input type="text" value={form.ctaText} onChange={(e) => setForm({ ...form, ctaText: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Button Link</label>
            <input type="text" value={form.ctaLink} onChange={(e) => setForm({ ...form, ctaLink: e.target.value })} placeholder="/checkout or #quote" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          </div>
        </div>

        <div style={{ padding: '12px', borderRadius: '10px', background: '#F4FAFB', border: '1px dashed #45C4D6' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#0B5D6B', cursor: 'pointer' }}>
            <Upload size={16} />
            <span>Upload Banner Image (1200 × 628 px or 16:9)</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'none' }} onChange={(e) => handleImageUpload(e.target.files?.[0])} />
          </label>
          {form.bannerImage && (
            <button type="button" onClick={() => setForm({ ...form, bannerImage: '' })} style={{ marginTop: '6px', background: 'none', border: 'none', color: '#E11D48', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}>
              Remove Image
            </button>
          )}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer' }}>
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          <span>Active on Website (Popup after 5s, Auto-close after 5s)</span>
        </label>

        <button type="submit" disabled={saving} style={{ padding: '11px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
          {saving ? 'Saving Banner...' : 'Save & Publish Banner'}
        </button>
      </form>

      {/* Right: Live Popup Banner Preview */}
      <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', background: '#F4FAFB' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '12px' }}>
          LIVE POPUP PREVIEW (UPDATES AS YOU TYPE)
        </div>

        <div style={{ background: '#FFFFFF', border: '1.5px solid #45C4D6', borderRadius: '18px', overflow: 'hidden', boxShadow: '0 20px 44px -16px rgba(11, 93, 107, 0.25)' }}>
          {form.bannerImage ? (
            <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#F4FAFB', overflow: 'hidden' }}>
              <img src={form.bannerImage} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          ) : (
            <div style={{ width: '100%', height: '120px', background: 'linear-gradient(135deg, #E6F7FA 0%, #F4FAFB 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0B5D6B', fontSize: '0.78rem', fontWeight: 700 }}>
              1200 × 628 px Banner Image Area
            </div>
          )}

          <div style={{ padding: '20px 22px' }}>
            {form.badgeText && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.68rem', fontWeight: 800, marginBottom: '8px' }}>
                <CheckCircle2 size={11} /> {form.badgeText}
              </span>
            )}
            <h4 style={{ margin: '0 0 6px', fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
              {form.title || 'Banner Headline'}
            </h4>
            {form.subtitle && <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: '#475569' }}>{form.subtitle}</p>}
            {bullets.length > 0 && (
              <ul style={{ margin: '0 0 14px', paddingLeft: '18px', fontSize: '0.8rem', color: '#0F172A', lineHeight: 1.6 }}>
                {bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            )}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '9px', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem' }}>
              {form.ctaText || 'Claim Offer'} <ArrowRight size={14} />
            </span>
          </div>
          <div style={{ height: '4px', width: '70%', background: 'linear-gradient(90deg, #0B5D6B, #45C4D6)' }} />
        </div>
      </div>
    </div>
  );
}
