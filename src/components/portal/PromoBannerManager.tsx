'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles, Tag, Upload, Zap } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import { optimizeImageFileToWebp } from '@/lib/image-optimizer';

interface PromoTemplate {
  key: string;
  kind: 'service' | 'coupon';
  label: string;
  badgeText: string;
  title: string;
  subtitle: string;
  bulletList: string;
  ctaText: string;
  ctaLink: string;
  accent: string;
}

const READYMADE_PROMO_TEMPLATES: PromoTemplate[] = [
  {
    key: 'web-saas',
    kind: 'service',
    label: 'Web & Micro-SaaS MVP',
    badgeText: '30-DAY SAAS LAUNCH',
    title: 'Launch Your Revenue-Ready SaaS MVP in 30 Days',
    subtitle: 'Full Next.js 15 + Auth + Razorpay/Stripe GST Billing + 100% Source Code Ownership.',
    bulletList: 'Multi-Tenant Architecture & Admin Panel\nAuto GST Invoicing & Subscription Webhooks\n100% GitHub IP Handover on Day 1',
    ctaText: 'Launch My SaaS MVP',
    ctaLink: '/checkout?service=web-saas-development',
    accent: '#0B5D6B',
  },
  {
    key: 'custom-erp',
    kind: 'service',
    label: 'Custom Core Software & ERP',
    badgeText: 'ZERO PER-SEAT TAX',
    title: 'Own Your Custom ERP & CRM — Unlimited Users Forever',
    subtitle: 'Replace costly per-user SaaS subscriptions with bespoke ops software + Tally & WhatsApp sync.',
    bulletList: 'Built-in AI Ops Copilot & Audit Trails\nTally Prime & GST E-Invoicing Native Sync\nZero-Downtime Legacy Data Migration',
    ctaText: 'Book Systems Audit',
    ctaLink: '/checkout?service=custom-core-software',
    accent: '#0369A1',
  },
  {
    key: 'ai-agents',
    kind: 'service',
    label: 'Applied AI & Autonomous Agents',
    badgeText: 'PRODUCTION AI AGENTS',
    title: 'Deploy 24/7 AI Voice, WhatsApp & Document Agents',
    subtitle: 'Sub-500ms Hindi/English Voice Bots, Zero-Hallucination RAG & 99%+ Invoice Scanners.',
    bulletList: 'Up to 60% Lower LLM Token Costs\nPrivate VPC & Zero Data Retention\nDirect CRM, Tally & Calendar Actions',
    ctaText: 'Deploy AI Agents',
    ctaLink: '/checkout?service=ai-integration-agents',
    accent: '#6D28D9',
  },
  {
    key: 'algo-trading',
    kind: 'service',
    label: 'FinTech & Algorithmic Trading',
    badgeText: 'SUB-80MS EXECUTION',
    title: 'Automate Your Trading Strategy With Institutional RMS',
    subtitle: 'Custom Python/C++ Bots, TradingView Bridges, Auto-Login & 1-Click MTM Kill-Switch.',
    bulletList: 'Zerodha, Dhan, Angel One, Fyers & Shoonya\nSelf-Healing Order & Partial-Fill Engine\nStrict NDA & 100% Private VPS Ownership',
    ctaText: 'Automate My Strategy',
    ctaLink: '/checkout?service=auto-trading-strategy',
    accent: '#059669',
  },
  {
    key: 'sebi-ra',
    kind: 'service',
    label: 'SEBI RA & IA Automation',
    badgeText: 'SEBI COMPLIANT SUITE',
    title: 'SEBI RA/IA Autopilot — 48 Hours Go-Live + 15-Day Trial',
    subtitle: 'CVL KRA + Digio Aadhaar eSign + Direct WhatsApp/Telegram Broadcast & 5-Year Audit Vault.',
    bulletList: '0% Revenue Share • Unlimited Scale\nAuto-Remove Expired Telegram Members\nTamper-Proof Reg 25(3) Compliance Logs',
    ctaText: 'Start SEBI Autopilot',
    ctaLink: '/checkout?service=sebi-starter&months=3',
    accent: '#0B5D6B',
  },
  {
    key: 'workflow-n8n',
    kind: 'service',
    label: 'Workflow Automation (n8n)',
    badgeText: 'ZERO ZAPIER FEES',
    title: 'Put Business Ops on Autopilot — Self-Hosted n8n + AI',
    subtitle: 'Eliminate 80% manual busywork across Leads, WhatsApp, CRM, Razorpay & Tally.',
    bulletList: 'Unlimited Executions on Your Cloud\nSelf-Healing Retry & Error Alerting\n5–7 Day Quick-Win Delivery Sprint',
    ctaText: 'Automate Workflows',
    ctaLink: '/checkout?service=workflow-automation',
    accent: '#0F766E',
  },
  {
    key: 'digital-marketing',
    kind: 'service',
    label: 'AI Growth Marketing & GEO',
    badgeText: 'PERFORMANCE + AI SEARCH',
    title: 'Get Recommended on ChatGPT, Gemini & High-ROAS Ads',
    subtitle: 'Full-funnel Meta/Google Ads + Generative Engine Optimization + 24/7 Live ROI Dashboard.',
    bulletList: '30-Second AI WhatsApp Lead Qualification\n100% Ad Account & Data Ownership\nZero Lock-In Monthly Retainers',
    ctaText: 'Claim Growth Audit',
    ctaLink: '/checkout?service=digital-marketing-branding',
    accent: '#B45309',
  },
  {
    key: 'coupon-sapcod10',
    kind: 'coupon',
    label: 'Coupon: SAPCOD10 (10% OFF)',
    badgeText: 'COUPON CODE: SAPCOD10',
    title: 'Flat 10% Instant Off Across All SapCod Services',
    subtitle: 'Apply coupon code SAPCOD10 at checkout to unlock instant 10% savings + celebration bonus.',
    bulletList: 'Valid on SaaS MVP, SEBI Suite & AI Agents\nInstant Invoice & Client Portal Provisioning\nLimited Period Launch Offer',
    ctaText: 'Apply SAPCOD10 Now',
    ctaLink: '/checkout?coupon=SAPCOD10',
    accent: '#059669',
  },
  {
    key: 'coupon-welcome20',
    kind: 'coupon',
    label: 'Coupon: WELCOME20 (20% VIP OFF)',
    badgeText: 'VIP OFFER: WELCOME20',
    title: 'Unlock 20% Off Your First Engineering Sprint',
    subtitle: 'Use code WELCOME20 at checkout for priority onboarding and dedicated Senior Architect support.',
    bulletList: '20% Instant Checkout Discount\nPriority Fast-Track Delivery Slot\nIncludes 30 Days Free Post-Launch Support',
    ctaText: 'Claim WELCOME20 Offer',
    ctaLink: '/checkout?coupon=WELCOME20',
    accent: '#E11D48',
  },
];

export default function PromoBannerManager() {
  const [form, setForm] = useState({
    id: '',
    title: 'Launch Offer: 10% Off Custom SaaS & AI Systems',
    subtitle: 'Use code SAPCOD10 at checkout or book a free strategy call today.',
    badgeText: 'LIMITED TIME OFFER',
    bulletList: 'Instant Client Portal Access\nDirect Senior Architect Support\nTransparent Milestone Billing',
    ctaText: 'Claim Offer & Buy Now',
    ctaLink: '/checkout',
    bannerImage: '/assets/promo-launch-offer.webp',
    isActive: true,
  });
  const [allPopups, setAllPopups] = useState<any[]>([]);
  const [templateFilter, setTemplateFilter] = useState<'all' | 'service' | 'coupon'>('all');
  const [saving, setSaving] = useState(false);
  const [quickPublishingKey, setQuickPublishingKey] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const loadPopups = async () => {
    const res = await fetchJsonSafe<{ popup?: any; allPopups?: any[] }>('/api/popups?admin=true');
    const list = res.data?.allPopups || [];
    setAllPopups(list);
    const existing = res.data?.popup || list[0];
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
  };

  useEffect(() => {
    loadPopups();
  }, []);

  const handleImageUpload = async (file?: File) => {
    if (!file) return;
    try {
      const optimized = await optimizeImageFileToWebp(file, { maxWidth: 1200, quality: 0.8 });
      if (optimized) {
        setForm((f) => ({ ...f, bannerImage: optimized }));
        setNotice('Image loaded & optimized! Click "Save & Publish Banner" to apply.');
        setTimeout(() => setNotice(''), 4000);
      }
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setForm((f) => ({ ...f, bannerImage: reader.result as string }));
          setNotice('Image loaded! Click "Save & Publish Banner" to apply.');
        }
      };
      reader.readAsDataURL(file);
    }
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
      setNotice('Promotional Banner saved & updated! Opens 5s after page load & auto-closes after 5s.');
      loadPopups();
    } else {
      setNotice(res.data?.error || 'Could not save promotional banner.');
    }
  };

  const loadTemplateIntoEditor = (tpl: PromoTemplate) => {
    setForm((prev) => ({
      ...prev,
      badgeText: tpl.badgeText,
      title: tpl.title,
      subtitle: tpl.subtitle,
      bulletList: tpl.bulletList,
      ctaText: tpl.ctaText,
      ctaLink: tpl.ctaLink,
      isActive: true,
    }));
    setNotice(`Loaded "${tpl.label}" into editor. Customize anything or click Save & Publish Banner.`);
  };

  const quickGoLiveTemplate = async (tpl: PromoTemplate) => {
    setQuickPublishingKey(tpl.key);
    const payload = {
      id: form.id || undefined,
      badgeText: tpl.badgeText,
      title: tpl.title,
      subtitle: tpl.subtitle,
      bulletList: tpl.bulletList,
      ctaText: tpl.ctaText,
      ctaLink: tpl.ctaLink,
      bannerImage: form.bannerImage || '',
      isActive: true,
    };
    const res = await fetchJsonSafe<{ success?: boolean; popup?: any; error?: string }>('/api/popups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setQuickPublishingKey(null);
    if (res.ok && res.data?.success) {
      setForm({
        id: res.data.popup?.id || form.id,
        badgeText: tpl.badgeText,
        title: tpl.title,
        subtitle: tpl.subtitle,
        bulletList: tpl.bulletList,
        ctaText: tpl.ctaText,
        ctaLink: tpl.ctaLink,
        bannerImage: form.bannerImage || '',
        isActive: true,
      });
      setNotice(`"${tpl.label}" is now LIVE on the website!`);
      loadPopups();
    } else {
      setNotice(res.data?.error || 'Failed to publish template.');
    }
  };

  const filteredTemplates = READYMADE_PROMO_TEMPLATES.filter((t) =>
    templateFilter === 'all' ? true : t.kind === templateFilter
  );

  const bullets = form.bulletList
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(260px, 290px) minmax(0, 1fr)',
        gap: '18px',
        alignItems: 'start',
      }}
      className="promo-manager-grid"
    >
      <style>{`
        @media (max-width: 1024px) {
          .promo-manager-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      {/* LEFT COLUMN: 1-Click Ready-Made Promotional Offers (Compact 290px Sidebar) + Saved Banners */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%', minWidth: 0 }}>
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px' }}>
          <div style={{ marginBottom: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={17} color="#0B5D6B" />
              1-Click Ready-Made Offers
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>
              All 7 Services + 2 Coupons — single click me live karein ya edit karein.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All (9)' },
              { id: 'service', label: 'Services (7)' },
              { id: 'coupon', label: 'Coupons (2)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTemplateFilter(tab.id as 'all' | 'service' | 'coupon')}
                style={{
                  padding: '5px 11px',
                  borderRadius: '8px',
                  border: templateFilter === tab.id ? '1.5px solid #0B5D6B' : '1px solid #CBD5E1',
                  background: templateFilter === tab.id ? '#E6F7FA' : '#FFFFFF',
                  color: templateFilter === tab.id ? '#0B5D6B' : '#475569',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '640px', overflowY: 'auto', paddingRight: '4px' }}>
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.key}
                style={{
                  padding: '12px',
                  borderRadius: '11px',
                  border: '1px solid #E2ECEF',
                  background: '#F9FCFD',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 7px',
                      borderRadius: '999px',
                      background: tpl.kind === 'coupon' ? '#FEF2F2' : '#E6F7FA',
                      color: tpl.kind === 'coupon' ? '#E11D48' : '#0B5D6B',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                    }}
                  >
                    {tpl.kind === 'coupon' ? <Tag size={10} /> : <Zap size={10} />}
                    {tpl.kind === 'coupon' ? 'COUPON' : 'SERVICE'}
                  </span>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748B' }}>{tpl.label}</span>
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                  {tpl.title}
                </div>
                <div style={{ fontSize: '0.73rem', color: '#475569', lineHeight: 1.38 }}>
                  {tpl.subtitle}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => loadTemplateIntoEditor(tpl)}
                    style={{
                      flex: 1,
                      padding: '6px 9px',
                      borderRadius: '7px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Load &amp; Edit
                  </button>
                  <button
                    type="button"
                    disabled={quickPublishingKey === tpl.key}
                    onClick={() => quickGoLiveTemplate(tpl)}
                    style={{
                      flex: 1,
                      padding: '6px 9px',
                      borderRadius: '7px',
                      border: 'none',
                      background: tpl.accent,
                      color: '#FFFFFF',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {quickPublishingKey === tpl.key ? 'Publishing...' : '1-Click Go Live'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Banners Quick Switcher */}
        {allPopups.length > 0 && (
          <div className="portal-card" style={{ padding: '16px', borderRadius: '14px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
              Saved Promotional Banners ({allPopups.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {allPopups.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      id: p.id,
                      title: p.title || '',
                      subtitle: p.subtitle || '',
                      badgeText: p.badgeText || '',
                      bulletList: p.bulletList || '',
                      ctaText: p.ctaText || 'Claim Offer',
                      ctaLink: p.ctaLink || '/checkout',
                      bannerImage: p.bannerImage || '',
                      isActive: Boolean(p.isActive),
                    })
                  }
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: form.id === p.id ? '1.5px solid #0B5D6B' : '1px solid #CBD5E1',
                    background: form.id === p.id ? '#E6F7FA' : '#FFFFFF',
                    color: '#0F172A',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    textAlign: 'left',
                  }}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      flexShrink: 0,
                      background: p.isActive ? '#059669' : '#94A3B8',
                    }}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.title || 'Banner'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Edit Form + Live Popup Preview (Wide Space) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px', alignItems: 'start', minWidth: 0, width: '100%' }}>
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
              <div style={{ marginTop: '10px', display: 'grid', gap: '6px' }}>
                <div style={{ width: '100%', background: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2ECEF', padding: '4px', boxSizing: 'border-box' }}>
                  <img
                    src={form.bannerImage}
                    alt="Uploaded promo preview"
                    style={{ width: '100%', height: 'auto', maxHeight: '180px', objectFit: 'contain', display: 'block', borderRadius: '6px' }}
                  />
                </div>
                <button type="button" onClick={() => setForm({ ...form, bannerImage: '' })} style={{ justifySelf: 'start', background: 'none', border: 'none', color: '#E11D48', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}>
                  Remove Image
                </button>
              </div>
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
              <div style={{ width: '100%', background: '#F4FAFB', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img
                  src={form.bannerImage}
                  alt="Preview"
                  style={{ width: '100%', height: 'auto', maxHeight: '360px', objectFit: 'contain', display: 'block' }}
                />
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
    </div>
  );
}
