'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ExternalLink,
  Globe,
  Search,
  Sparkles,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import type { WebsiteCmsConfig } from '@/lib/website-cms-store';

export default function WebsiteCmsManager() {
  const [cfg, setCfg] = useState<WebsiteCmsConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [selectedSeoPath, setSelectedSeoPath] = useState('/');

  useEffect(() => {
    fetchJsonSafe<{ config?: WebsiteCmsConfig }>('/api/website-cms').then((res) => {
      if (res.ok && res.data?.config) setCfg(res.data.config);
    });
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg) return;
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; config?: WebsiteCmsConfig }>('/api/website-cms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg),
    });
    setSaving(false);
    if (res.ok && res.data?.success) {
      if (res.data.config) setCfg(res.data.config);
      flash('Website & SEO CMS settings saved!');
    }
  };

  if (!cfg) {
    return (
      <div className="portal-card" style={{ padding: '24px', borderRadius: '14px' }}>
        Loading Website &amp; SEO Command Center...
      </div>
    );
  }

  const activeSeo = cfg.seoPages.find((p) => p.path === selectedSeoPath) || cfg.seoPages[0];

  const updateActiveSeo = (patch: Partial<typeof activeSeo>) => {
    setCfg({
      ...cfg,
      seoPages: cfg.seoPages.map((p) => (p.path === activeSeo.path ? { ...p, ...patch } : p)),
    });
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CheckCircle2 size={15} /> {notice}
        </div>
      )}

      {/* Live Infrastructure & Quick Links Strip */}
      <div className="portal-card" style={{ padding: '16px 18px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Activity size={18} color="#0B5D6B" />
          <div>
            <strong style={{ fontSize: '0.94rem' }}>Live Website &amp; Quick Links</strong>
            <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>
              Main Site: <strong style={{ color: '#059669' }}>Online</strong> • SEBI Demo:{' '}
              <a
                href="https://raiademo.sapcod.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#0B5D6B', fontWeight: 700, textDecoration: 'none' }}
              >
                raiademo.sapcod.com
              </a>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { label: 'Homepage', href: '/' },
            { label: 'SEBI RA/IA', href: '/sebi-ra-ia-automation' },
            { label: 'Services', href: '/services' },
            { label: 'FAQ Hub', href: '/faq' },
            { label: 'Blog', href: '/blog' },
            { label: 'Sitemap XML', href: '/sitemap.xml' },
            { label: 'Robots.txt', href: '/robots.txt' },
            { label: 'llms.txt', href: '/llms.txt' },
            { label: 'llms-full.txt', href: '/llms-full.txt' },
          ].map((lnk) => (
            <a
              key={lnk.href}
              href={lnk.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#0B5D6B',
                fontWeight: 700,
                fontSize: '0.74rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {lnk.label} <ExternalLink size={12} />
            </a>
          ))}
        </div>
      </div>

      {/* Global Brand, Contact & Visibility Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '10px' }}>
          <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Globe size={16} color="#0B5D6B" /> Global Brand &amp; Official Contact
          </strong>
          <input
            type="text"
            value={cfg.siteName}
            onChange={(e) => setCfg({ ...cfg, siteName: e.target.value })}
            placeholder="Company / Brand Name"
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <input
            type="text"
            value={cfg.tagline}
            onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })}
            placeholder="Brand Tagline"
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <input
              type="email"
              value={cfg.officialEmail}
              onChange={(e) => setCfg({ ...cfg, officialEmail: e.target.value })}
              placeholder="Official Email"
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
            <input
              type="text"
              value={cfg.officialPhone}
              onChange={(e) => setCfg({ ...cfg, officialPhone: e.target.value })}
              placeholder="Official Phone / WhatsApp"
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
          </div>
          <input
            type="text"
            value={cfg.officeAddress}
            onChange={(e) => setCfg({ ...cfg, officeAddress: e.target.value })}
            placeholder="Official Office Address"
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
        </div>

        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '10px', alignContent: 'start' }}>
          <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Sparkles size={16} color="#0B5D6B" /> Homepage Sections &amp; Announcement Strip
          </strong>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.showClientLogos}
              onChange={(e) => setCfg({ ...cfg, showClientLogos: e.target.checked })}
            />
            Show &quot;Our Clients • Delivered Projects&quot; Logo Strip
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.showFooterLogos}
              onChange={(e) => setCfg({ ...cfg, showFooterLogos: e.target.checked })}
            />
            Show Footer Partner / Press Logos Strip
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.showWhatsAppWidget}
              onChange={(e) => setCfg({ ...cfg, showWhatsAppWidget: e.target.checked })}
            />
            Show Floating Context-Aware WhatsApp Widget
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer', marginTop: '4px' }}>
            <input
              type="checkbox"
              checked={cfg.announcementEnabled}
              onChange={(e) => setCfg({ ...cfg, announcementEnabled: e.target.checked })}
            />
            Enable Top Website Announcement Bar
          </label>
          <input
            type="text"
            value={cfg.announcementText}
            onChange={(e) => setCfg({ ...cfg, announcementText: e.target.value })}
            placeholder="Announcement bar message..."
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
        </div>
      </div>

      {/* AEO / Search Console Readiness Summary */}
      <div className="portal-card" style={{ padding: '16px 18px', borderRadius: '14px', display: 'grid', gap: '10px', background: '#F4FAFB', border: '1px solid #C5ECF2' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <strong style={{ fontSize: '0.94rem', color: '#0B5D6B' }}>
            SEO, AEO &amp; Webmaster Tools Readiness
          </strong>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '6px 10px', borderRadius: '8px', background: '#FFFFFF', border: '1px solid #0B5D6B', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Google Search Console <ExternalLink size={12} />
            </a>
            <a
              href="https://www.bing.com/webmasters"
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '6px 10px', borderRadius: '8px', background: '#FFFFFF', border: '1px solid #0B5D6B', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Bing Webmaster Tools <ExternalLink size={12} />
            </a>
          </div>
        </div>
        <div style={{ fontSize: '0.78rem', color: '#334155', lineHeight: 1.55 }}>
          <strong>Active Signals:</strong> Schema.org JSON-LD (Organization, LocalBusiness, WebSite, Service, SoftwareApplication, FAQPage, BlogPosting, BreadcrumbList, Speakable) • Dedicated 58-Q&amp;A <code>/faq</code> hub • AI crawler directory <code>/llms.txt</code> &amp; <code>/llms-full.txt</code> • Clean <code>robots.txt</code> (Googlebot, Bingbot, GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot) • Private panels set to <code>noindex</code>. Set <code>GOOGLE_SITE_VERIFICATION</code> &amp; <code>BING_SITE_VERIFICATION</code> in <code>.env</code> for permanent meta verification.
        </div>
      </div>

      {/* Per-Page SEO & Google SERP Editor */}
      <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Search size={16} color="#0B5D6B" /> Per-Page SEO, Meta Tags &amp; Google SERP Preview
          </strong>
          <select
            value={activeSeo.path}
            onChange={(e) => setSelectedSeoPath(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', fontWeight: 700, fontSize: '0.82rem' }}
          >
            {cfg.seoPages.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label} ({p.path})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
          <div style={{ display: 'grid', gap: '10px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>
                <span>Meta Title</span>
                <span style={{ color: activeSeo.title.length <= 65 ? '#059669' : '#D97706' }}>
                  {activeSeo.title.length}/65 chars
                </span>
              </div>
              <input
                type="text"
                value={activeSeo.title}
                onChange={(e) => updateActiveSeo({ title: e.target.value })}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>
                <span>Meta Description</span>
                <span style={{ color: activeSeo.description.length <= 165 ? '#059669' : '#D97706' }}>
                  {activeSeo.description.length}/165 chars
                </span>
              </div>
              <textarea
                rows={3}
                value={activeSeo.description}
                onChange={(e) => updateActiveSeo({ description: e.target.value })}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
            </div>

            <input
              type="text"
              value={activeSeo.keywords}
              onChange={(e) => updateActiveSeo({ keywords: e.target.value })}
              placeholder="Target Keywords (comma separated)"
              style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
          </div>

          {/* Live Google SERP Preview */}
          <div style={{ padding: '16px', borderRadius: '12px', background: '#FFFFFF', border: '1px solid #E2ECEF', alignSelf: 'start' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginBottom: '8px' }}>
              Live Google Search Preview
            </div>
            <div style={{ fontSize: '0.76rem', color: '#0F172A' }}>
              https://sapcod.com{activeSeo.path === '/' ? '' : activeSeo.path}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1A0DAB', margin: '3px 0' }}>
              {activeSeo.title || 'Page Title'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#4D5156', lineHeight: 1.45 }}>
              {activeSeo.description || 'Meta description preview...'}
            </div>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        style={{ alignSelf: 'flex-start', padding: '11px 22px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
      >
        {saving ? 'Saving Website & SEO Settings...' : 'Save Website & SEO Settings'}
      </button>
    </form>
  );
}
