'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Check,
  Code2,
  Copy,
  DollarSign,
  Eye,
  Globe,
  Image as ImageIcon,
  Link2,
  LogOut,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import PortalPageHeader from '@/components/portal/PortalPageHeader';

type PartnerTab = 'overview' | 'analytics' | 'materials' | 'payouts' | 'profile';

const LANDING_DESTINATIONS = [
  { label: 'Homepage', path: '/' },
  { label: 'SEBI RA/IA Automation', path: '/sebi-ra-ia-automation' },
  { label: 'Web & SaaS MVP', path: '/services/web-saas-development' },
  { label: 'Custom Core Software & ERP', path: '/services/custom-core-software' },
  { label: 'Applied AI & Agents', path: '/services/ai-integration-agents' },
  { label: 'Algo Trading Bots', path: '/services/auto-trading-strategy' },
  { label: 'Workflow Automation (n8n)', path: '/services/workflow-automation' },
  { label: 'AI Growth & GEO', path: '/services/digital-marketing-branding' },
  { label: 'Direct Checkout', path: '/checkout' },
];

export default function PartnerDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<PartnerTab>('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [origin, setOrigin] = useState('https://www.sapcod.com');
  const [targetPath, setTargetPath] = useState('/');
  const [campaignTag, setCampaignTag] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('UPI');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    companyName: '',
    website: '',
    payoutMethod: 'UPI',
    payoutDetails: '',
    newPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [notice, setNotice] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    const res = await fetchJsonSafe<any>('/api/partner/dashboard');
    setLoading(false);
    if (!res.ok || !res.data?.success) {
      router.push('/partner/login');
      return;
    }
    setData(res.data);
    setPayoutMethod(res.data.partner?.payoutMethod || 'UPI');
    setPayoutDetails(res.data.partner?.payoutDetails || '');
    setProfileForm({
      fullName: res.data.partner?.fullName || '',
      phone: res.data.partner?.phone || '',
      companyName: res.data.partner?.companyName || '',
      website: res.data.partner?.website || '',
      payoutMethod: res.data.partner?.payoutMethod || 'UPI',
      payoutDetails: res.data.partner?.payoutDetails || '',
      newPassword: '',
    });
  };

  useEffect(() => {
    setOrigin(window.location.origin);
    loadDashboard();
  }, []);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      setNotice('Copy manually from the box.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/partner/auth/logout', { method: 'POST' });
    router.push('/partner/login');
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    const res = await fetchJsonSafe<any>('/api/partner/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Number(payoutAmount),
        method: payoutMethod,
        payoutDetails,
      }),
    });
    if (res.ok && res.data?.success) {
      setPayoutAmount('');
      setNotice('Payout request submitted to SapCod Finance!');
      loadDashboard();
    } else {
      setNotice(res.data?.error || 'Could not request payout.');
    }
  };

  const handleUpdatePayoutProfile = async () => {
    const res = await fetchJsonSafe<any>('/api/partner/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_profile',
        payoutMethod,
        payoutDetails,
      }),
    });
    if (res.ok && res.data?.success) {
      setNotice('Payout settings updated!');
      loadDashboard();
    }
  };

  const handleSaveFullProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice('');
    const res = await fetchJsonSafe<any>('/api/partner/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_profile',
        ...profileForm,
      }),
    });
    setSavingProfile(false);
    if (res.ok && res.data?.success) {
      setNotice('Partner profile & account details updated successfully!');
      setProfileForm((f) => ({ ...f, newPassword: '' }));
      loadDashboard();
    } else {
      setNotice(res.data?.error || 'Could not update profile.');
    }
  };

  if (loading && !data) {
    return (
      <div style={{ minHeight: '100vh', background: '#F4FAFB', display: 'grid', placeItems: 'center', fontFamily: 'sans-serif' }}>
        Loading Partner Analytics &amp; Dashboard...
      </div>
    );
  }

  if (!data?.partner) return null;

  const { partner, stats, breakdowns, recentEvents, materials, payouts } = data;
  const customReferralLink = `${origin}/r/${partner.partnerCode}${
    targetPath !== '/' || campaignTag
      ? `?to=${encodeURIComponent(targetPath)}${campaignTag ? `&sub=${encodeURIComponent(campaignTag)}` : ''}`
      : ''
  }`;

  return (
    <div style={{ minHeight: '100vh', background: '#F4FAFB', color: '#0F172A' }}>
      {/* Top Bar */}
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E2ECEF', padding: '14px 20px', position: 'sticky', top: 0, zIndex: 40 }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
              <img src="/assets/sapcod_logo.png" alt="SapCod" style={{ height: '30px', width: 'auto' }} />
            </Link>
            <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800 }}>
              PARTNER PANEL • {partner.partnerCode}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>
              {partner.fullName} ({partner.commissionRate}% Comm.)
            </span>
            <button
              type="button"
              onClick={loadDashboard}
              style={{ padding: '7px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', fontWeight: 700 }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #FECACA', background: '#FEF2F2', color: '#DC2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', fontWeight: 700 }}
            >
              <LogOut size={13} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '24px 16px 64px' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {[
            { id: 'overview', label: 'Overview & Link Builder', icon: <Link2 size={15} /> },
            { id: 'analytics', label: `Live Traffic & IP Logs (${recentEvents.length})`, icon: <Activity size={15} /> },
            { id: 'materials', label: `Promo Banners & Iframes (${materials.length})`, icon: <Code2 size={15} /> },
            { id: 'payouts', label: 'Earnings & Payouts', icon: <Wallet size={15} /> },
            { id: 'profile', label: 'My Profile', icon: <UserCircle2 size={15} /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as PartnerTab)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '10px 16px',
                borderRadius: '10px',
                border: tab === t.id ? '1.5px solid #0B5D6B' : '1px solid #CBD5E1',
                background: tab === t.id ? '#0B5D6B' : '#FFFFFF',
                color: tab === t.id ? '#FFFFFF' : '#0F172A',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {notice && (
          <div style={{ padding: '11px 14px', borderRadius: '10px', background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', fontSize: '0.84rem', fontWeight: 700, marginBottom: '18px' }}>
            {notice}
          </div>
        )}

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '22px' }}>
          {[
            { icon: <Eye size={17} />, label: 'Total Impressions', val: stats.impressions, color: '#0369A1' },
            { icon: <MousePointerClick size={17} />, label: 'Total Clicks', val: stats.clicks, color: '#0B5D6B' },
            { icon: <BarChart3 size={17} />, label: 'CTR %', val: `${stats.ctr}%`, color: '#6D28D9' },
            { icon: <Check size={17} />, label: 'Conversions', val: stats.conversions, color: '#059669' },
            { icon: <DollarSign size={17} />, label: 'Total Earnings', val: `₹${stats.totalEarnings.toLocaleString('en-IN')}`, color: '#059669' },
            { icon: <Wallet size={17} />, label: 'Pending Payout', val: `₹${stats.pendingPayout.toLocaleString('en-IN')}`, color: '#B45309' },
          ].map((k, i) => (
            <div key={i} style={{ padding: '16px', borderRadius: '14px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: k.color, fontSize: '0.74rem', fontWeight: 800, marginBottom: '6px' }}>
                {k.icon} {k.label}
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0F172A' }}>{k.val}</div>
            </div>
          ))}
        </div>

        {/* Contextual Informational Header for Sub-Tabs (identical design) */}
        {tab !== 'overview' && (() => {
          const partnerMetaMap: Record<Exclude<PartnerTab, 'overview'>, { badge: string; title: string; description: string; tips: string[] }> = {
            analytics: {
              badge: 'LIVE TELEMETRY • TRAFFIC LOGS',
              title: 'Real-Time Click, Impression & Visitor IP Analytics',
              description: 'Inspect every visitor who saw or clicked your referral links/iframes, including IP address, country, device, browser, OS, and exact source referrer.',
              tips: ['Live IP & Country tracking', 'Device, Browser & OS breakdown', 'Source / Referrer attribution'],
            },
            materials: {
              badge: 'MARKETING STUDIO • BANNERS & IFRAMES',
              title: 'Promotional Materials — Links, Images, HTML & Iframes',
              description: 'Copy ready-made HTML image banners (with automatic 1x1 impression pixel) or responsive <iframe> embeds to promote SapCod on your site, blog, or newsletter.',
              tips: ['Auto-tracks impressions & clicks', '30-day referral cookie window', 'Works on any website or blog'],
            },
            payouts: {
              badge: 'FINANCE • COMMISSIONS & WITHDRAWALS',
              title: 'Partner Earnings, Payout Settings & Withdrawal History',
              description: 'Configure your UPI, Bank Transfer, or PayPal details and request instant payouts from your pending commission balance.',
              tips: ['UPI, Bank Transfer & PayPal supported', 'Transparent payout status tracking', 'No hidden deductions'],
            },
            profile: {
              badge: 'ACCOUNT • PARTNER PROFILE',
              title: 'Partner Profile, Channel Info & Security',
              description: 'Update your personal, company/channel, website, payout details, and login password anytime.',
              tips: ['Keep payout details updated', 'Update password anytime', 'Unique Partner Code stays permanent'],
            },
          };
          const meta = partnerMetaMap[tab];
          return <PortalPageHeader {...meta} stats={[]} />;
        })()}

        {/* TAB 1: OVERVIEW & LINK BUILDER */}
        {tab === 'overview' && (
          <div style={{ display: 'grid', gap: '18px' }}>
            {/* Attractive Partner Welcome & Funnel Banner */}
            <div
              style={{
                padding: '22px 24px',
                borderRadius: '18px',
                background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
                color: '#FFFFFF',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#45C4D6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  PARTNER PERFORMANCE HUB • {partner.status}
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: '1.35rem', fontWeight: 900 }}>
                  Welcome back, {partner.fullName}!
                </h2>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#CBD5E1' }}>
                  Your active commission tier is <strong style={{ color: '#34D399' }}>{partner.commissionRate}%</strong> per conversion • Paid Out: <strong>₹{stats.paidOut.toLocaleString('en-IN')}</strong>
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setTab('materials')}
                  style={{ padding: '9px 16px', borderRadius: '10px', border: 'none', background: '#45C4D6', color: '#071015', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  Get Banners &amp; Iframes →
                </button>
                <button
                  type="button"
                  onClick={() => setTab('profile')}
                  style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.28)', background: 'transparent', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  Edit Profile
                </button>
              </div>
            </div>

            <div style={{ padding: '22px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #C5ECF2' }}>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.12rem', fontWeight: 800 }}>Your Unique Referral Link Generator</h2>
              <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: '#475569' }}>
                Select any SapCod service page and optional campaign tag to generate your tracked referral URL.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Target Landing Page</label>
                  <select value={targetPath} onChange={(e) => setTargetPath(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '9px', border: '1px solid #CBD5E1' }}>
                    {LANDING_DESTINATIONS.map((d) => (
                      <option key={d.path} value={d.path}>{d.label} ({d.path})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Campaign / Source Tag (Optional)</label>
                  <input type="text" value={campaignTag} onChange={(e) => setCampaignTag(e.target.value)} placeholder="e.g. youtube-bio, whatsapp-group" style={{ width: '100%', padding: '10px', borderRadius: '9px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', padding: '12px 14px', borderRadius: '11px', background: '#F4FAFB', border: '1px solid #C5ECF2' }}>
                <code style={{ flex: 1, fontSize: '0.86rem', color: '#0B5D6B', fontWeight: 700, wordBreak: 'break-all' }}>
                  {customReferralLink}
                </code>
                <button
                  type="button"
                  onClick={() => copyText('main-link', customReferralLink)}
                  style={{ padding: '9px 16px', borderRadius: '9px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {copiedKey === 'main-link' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'main-link' ? 'Copied!' : 'Copy Referral Link'}
                </button>
              </div>
            </div>

            {/* Breakdown Cards: Devices, Browsers, Traffic Sources */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
              <div style={{ padding: '18px', borderRadius: '14px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: '0.94rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Smartphone size={16} color="#0B5D6B" /> Clicks by Device
                </h3>
                {breakdowns.devices.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>No device traffic recorded yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {breakdowns.devices.map((d: any) => (
                      <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', padding: '7px 10px', borderRadius: '8px', background: '#F8FAFC' }}>
                        <strong>{d.name}</strong>
                        <span style={{ fontWeight: 800, color: '#0B5D6B' }}>{d.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ padding: '18px', borderRadius: '14px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: '0.94rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Monitor size={16} color="#0B5D6B" /> Clicks by Browser
                </h3>
                {breakdowns.browsers.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>No browser data yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {breakdowns.browsers.map((b: any) => (
                      <div key={b.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', padding: '7px 10px', borderRadius: '8px', background: '#F8FAFC' }}>
                        <strong>{b.name}</strong>
                        <span style={{ fontWeight: 800, color: '#0B5D6B' }}>{b.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ padding: '18px', borderRadius: '14px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: '0.94rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Globe size={16} color="#0B5D6B" /> Top Traffic Sources (Where Clicks Came From)
                </h3>
                {breakdowns.sources.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>No referrer sources recorded yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {breakdowns.sources.map((s: any) => (
                      <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '0.8rem', padding: '7px 10px', borderRadius: '8px', background: '#F8FAFC' }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
                        <strong style={{ color: '#0B5D6B' }}>{s.count}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE ANALYTICS LOGS */}
        {tab === 'analytics' && (
          <div style={{ padding: '20px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>Real-Time Click, Impression &amp; Visitor Telemetry</h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: '#475569' }}>
              Every click and impression with exact IP address, Device, Browser, OS, Source Referrer, and Landing Page.
            </p>

            {recentEvents.length === 0 ? (
              <p style={{ color: '#64748B', fontSize: '0.88rem' }}>No tracking events yet. Share your link or embed a banner to start seeing live data!</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: '#F4FAFB', textAlign: 'left', color: '#0B5D6B' }}>
                      <th style={{ padding: '10px' }}>Type</th>
                      <th style={{ padding: '10px' }}>IP Address</th>
                      <th style={{ padding: '10px' }}>Device / OS / Browser</th>
                      <th style={{ padding: '10px' }}>Source / Referrer</th>
                      <th style={{ padding: '10px' }}>Landing / Tag</th>
                      <th style={{ padding: '10px' }}>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentEvents.map((ev: any) => (
                      <tr key={ev.id} style={{ borderBottom: '1px solid #E2ECEF' }}>
                        <td style={{ padding: '10px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              background: ev.eventType === 'CONVERSION' ? '#ECFDF5' : ev.eventType === 'CLICK' ? '#E6F7FA' : '#F1F5F9',
                              color: ev.eventType === 'CONVERSION' ? '#059669' : ev.eventType === 'CLICK' ? '#0B5D6B' : '#475569',
                            }}
                          >
                            {ev.eventType}
                          </span>
                        </td>
                        <td style={{ padding: '10px', fontFamily: 'monospace' }}>{ev.ipAddress || '-'} ({ev.country || 'IN'})</td>
                        <td style={{ padding: '10px' }}>{ev.deviceType} • {ev.os} • {ev.browser}</td>
                        <td style={{ padding: '10px', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.sourceUrl || 'Direct'}</td>
                        <td style={{ padding: '10px' }}>{ev.landingPage || '/'} {ev.campaignTag ? `(${ev.campaignTag})` : ''}</td>
                        <td style={{ padding: '10px', color: '#64748B', whiteSpace: 'nowrap' }}>{new Date(ev.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROMOTIONAL BANNERS, IMAGES, LINKS & IFRAMES */}
        {tab === 'materials' && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div style={{ padding: '18px 20px', borderRadius: '14px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 800 }}>Official Promotional Materials (Image, Link, HTML &amp; Iframe)</h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569' }}>
                Copy ready-made HTML image banners or live responsive <code>&lt;iframe&gt;</code> embeds. Both automatically track impressions and clicks for your partner code!
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
              {materials.map((m: any) => {
                const trackLink = `${origin}/r/${partner.partnerCode}?to=${encodeURIComponent(m.targetPath)}&material=${m.id}`;
                const fullImgUrl = m.imageUrl.startsWith('http') || m.imageUrl.startsWith('data:') ? m.imageUrl : `${origin}${m.imageUrl}`;
                const pixelUrl = `${origin}/api/partner/track?code=${partner.partnerCode}&type=IMPRESSION&material=${m.id}`;
                const htmlEmbed = `<a href="${trackLink}" target="_blank" rel="noopener"><img src="${fullImgUrl}" alt="${m.title}" style="max-width:100%;border-radius:12px;" /></a><img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;" />`;
                const iframeSrc = `${origin}/embed/partner-banner?code=${encodeURIComponent(partner.partnerCode)}&title=${encodeURIComponent(m.title)}&desc=${encodeURIComponent(m.description || '')}&cta=${encodeURIComponent(m.ctaText || 'Explore')}&to=${encodeURIComponent(m.targetPath)}&img=${encodeURIComponent(m.imageUrl)}&material=${encodeURIComponent(m.id)}`;
                const iframeCode = `<iframe src="${iframeSrc}" width="100%" height="120" style="border:none;border-radius:14px;overflow:hidden;" loading="lazy"></iframe>`;

                return (
                  <div key={m.id} style={{ padding: '18px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.68rem', fontWeight: 800 }}>
                        {m.category} • {m.sizeLabel}
                      </span>
                    </div>

                    <div>
                      <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 800 }}>{m.title}</h3>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569' }}>{m.description}</p>
                    </div>

                    {/* Live Preview */}
                    <div style={{ padding: '12px', borderRadius: '12px', background: 'linear-gradient(135deg, #0B5D6B, #0F172A)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div style={{ background: '#FFFFFF', padding: '5px 8px', borderRadius: '8px', flexShrink: 0 }}>
                          <img src={m.imageUrl} alt={m.title} style={{ height: '24px', width: 'auto' }} />
                        </div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</div>
                      </div>
                      <span style={{ padding: '5px 10px', borderRadius: '7px', background: '#45C4D6', color: '#071015', fontSize: '0.7rem', fontWeight: 800, flexShrink: 0 }}>
                        {m.ctaText}
                      </span>
                    </div>

                    {/* Format 1: Direct Tracked Link */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F172A' }}>1. Tracked Referral Link</span>
                        <button type="button" onClick={() => copyText(`link-${m.id}`, trackLink)} style={{ background: 'none', border: 'none', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer' }}>
                          {copiedKey === `link-${m.id}` ? 'Copied ✓' : 'Copy Link'}
                        </button>
                      </div>
                      <input readOnly value={trackLink} style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.72rem', fontFamily: 'monospace', background: '#F8FAFC', boxSizing: 'border-box' }} />
                    </div>

                    {/* Format 2: Image + HTML Banner Code */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <ImageIcon size={12} /> 2. Image &amp; HTML Banner Code (with Impression Pixel)
                        </span>
                        <button type="button" onClick={() => copyText(`html-${m.id}`, htmlEmbed)} style={{ background: 'none', border: 'none', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer' }}>
                          {copiedKey === `html-${m.id}` ? 'Copied ✓' : 'Copy HTML'}
                        </button>
                      </div>
                      <textarea readOnly rows={2} value={htmlEmbed} style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.7rem', fontFamily: 'monospace', background: '#F8FAFC', boxSizing: 'border-box' }} />
                    </div>

                    {/* Format 3: Responsive Iframe Embed Code */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Code2 size={12} /> 3. Live Responsive &lt;iframe&gt; Embed Code
                        </span>
                        <button type="button" onClick={() => copyText(`iframe-${m.id}`, iframeCode)} style={{ background: 'none', border: 'none', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer' }}>
                          {copiedKey === `iframe-${m.id}` ? 'Copied ✓' : 'Copy Iframe'}
                        </button>
                      </div>
                      <textarea readOnly rows={2} value={iframeCode} style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.7rem', fontFamily: 'monospace', background: '#F8FAFC', boxSizing: 'border-box' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: EARNINGS & PAYOUTS */}
        {tab === 'payouts' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
            <div style={{ padding: '22px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>Request Payout &amp; Settings</h3>
              <form onSubmit={handleRequestPayout} style={{ display: 'grid', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Payout Method</label>
                  <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer (IMPS/NEFT)</option>
                    <option value="PAYPAL">PayPal</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>UPI ID / Bank / PayPal Email</label>
                  <input type="text" value={payoutDetails} onChange={(e) => setPayoutDetails(e.target.value)} placeholder="e.g. name@okaxis" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
                <button type="button" onClick={handleUpdatePayoutProfile} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                  Save Payout Settings
                </button>
                <hr style={{ border: 'none', borderTop: '1px solid #E2ECEF', margin: '4px 0' }} />
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>
                    Withdraw Amount (Available: ₹{stats.pendingPayout.toLocaleString('en-IN')})
                  </label>
                  <input type="number" min="1" max={stats.pendingPayout} value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} placeholder="Enter ₹ amount" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
                <button type="submit" disabled={stats.pendingPayout <= 0} style={{ padding: '10px', borderRadius: '9px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}>
                  Request Payout
                </button>
              </form>
            </div>

            <div style={{ padding: '22px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>Payout History ({payouts.length})</h3>
              {payouts.length === 0 ? (
                <p style={{ color: '#64748B', fontSize: '0.84rem' }}>No payout requests yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {payouts.map((p: any) => (
                    <div key={p.id} style={{ padding: '12px', borderRadius: '10px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ fontSize: '0.92rem' }}>₹{p.amount.toLocaleString('en-IN')}</strong>
                        <div style={{ fontSize: '0.74rem', color: '#475569' }}>{p.method} • {new Date(p.createdAt).toLocaleDateString()}</div>
                      </div>
                      <span style={{ padding: '3px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800, background: p.status === 'PAID' ? '#ECFDF5' : '#FEF3C7', color: p.status === 'PAID' ? '#059669' : '#B45309' }}>
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: DETAILED PARTNER PROFILE */}
        {tab === 'profile' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px', alignItems: 'start' }}>
            <form onSubmit={handleSaveFullProfile} style={{ padding: '24px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF', display: 'grid', gap: '12px' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem', fontWeight: 800 }}>Partner Profile &amp; Account Details</h2>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569' }}>
                  Keep your contact, business, and payout details up to date.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Full Name *</label>
                  <input type="text" required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Phone / WhatsApp</label>
                  <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="+91 98765 43210" style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Company / Channel Name</label>
                  <input type="text" value={profileForm.companyName} onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })} placeholder="Agency / Blog / YouTube" style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Website / Social URL</label>
                  <input type="text" value={profileForm.website} onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })} placeholder="https://..." style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Payout Method</label>
                  <select value={profileForm.payoutMethod} onChange={(e) => setProfileForm({ ...profileForm, payoutMethod: e.target.value })} style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer (IMPS/NEFT)</option>
                    <option value="PAYPAL">PayPal</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>UPI ID / Bank / PayPal</label>
                  <input type="text" value={profileForm.payoutDetails} onChange={(e) => setProfileForm({ ...profileForm, payoutDetails: e.target.value })} placeholder="name@okaxis / Acc & IFSC" style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Change Password (Optional, min 6 chars)</label>
                <input type="password" minLength={6} value={profileForm.newPassword} onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })} placeholder="Leave blank to keep current password" style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>

              <button type="submit" disabled={savingProfile} style={{ padding: '11px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}>
                {savingProfile ? 'Saving Profile...' : 'Save Partner Profile'}
              </button>
            </form>

            <div style={{ padding: '24px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF', display: 'grid', gap: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Account Summary</h3>
              <div style={{ display: 'grid', gap: '8px', fontSize: '0.84rem' }}>
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Registered Email</span>
                  <strong>{partner.email}</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Unique Partner Code</span>
                  <code style={{ color: '#0B5D6B', fontWeight: 800 }}>{partner.partnerCode}</code>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Account Status</span>
                  <strong style={{ color: '#059669' }}>{partner.status}</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Commission Rate</span>
                  <strong style={{ color: '#0B5D6B' }}>{partner.commissionRate}%</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Joined On</span>
                  <strong>{new Date(partner.createdAt).toLocaleDateString()}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
