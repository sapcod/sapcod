'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Code2,
  DollarSign,
  Globe,
  Layers,
  Link2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';

export default function PartnerWithUsPage() {
  const [appointmentOpen, setAppointmentOpen] = useState(false);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-body, #FFFFFF)', color: 'var(--text-main, #0F172A)' }}>
      <Header onOpenAppointment={() => setAppointmentOpen(true)} />

      <main style={{ paddingTop: '110px', paddingBottom: '80px' }}>
        {/* Hero */}
        <section style={{ maxWidth: '1160px', margin: '0 auto', padding: '24px 20px 56px', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '999px',
              background: '#E6F7FA',
              border: '1px solid #C5ECF2',
              color: '#0B5D6B',
              fontSize: '0.78rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              marginBottom: '18px',
            }}
          >
            <Sparkles size={14} /> SAPCOD PARTNER &amp; AFFILIATE PROGRAM • EARN 15%+ COMMISSION
          </div>

          <h1 style={{ fontSize: 'clamp(2rem, 4.5vw, 3.25rem)', fontWeight: 900, lineHeight: 1.12, margin: '0 auto 18px', maxWidth: '860px', letterSpacing: '-0.02em' }}>
            Partner With SapCod &amp; Earn High-Ticket Commissions on Every Client Referral
          </h1>

          <p style={{ fontSize: '1.05rem', color: '#475569', maxWidth: '720px', margin: '0 auto 28px', lineHeight: 1.65 }}>
            Refer SaaS founders, SEBI RAs/IAs, trading desks, or growing businesses to SapCod Innovation Lab. Get your unique tracking link, real-time click/impression/IP/device analytics, ready-made banners &amp; iframe embeds, and fast UPI/Bank payouts.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Link
              href="/partner/register"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '13px 26px',
                borderRadius: '11px',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.94rem',
                textDecoration: 'none',
                boxShadow: '0 12px 26px -10px rgba(11, 93, 107, 0.45)',
              }}
            >
              Become a Partner (Free) <ArrowRight size={17} />
            </Link>
            <Link
              href="/partner/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '13px 24px',
                borderRadius: '11px',
                background: '#FFFFFF',
                border: '1.5px solid #CBD5E1',
                color: '#0F172A',
                fontWeight: 700,
                fontSize: '0.94rem',
                textDecoration: 'none',
              }}
            >
              Partner Login
            </Link>
          </div>

          {/* Key Stats Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginTop: '42px', textAlign: 'left' }}>
            {[
              { icon: <DollarSign size={18} />, val: '15% – 25%', label: 'Transparent Revenue Commission' },
              { icon: <BarChart3 size={18} />, val: 'Real-Time', label: 'IP, Device, Browser & Source Logs' },
              { icon: <Code2 size={18} />, val: 'Link / Img / Iframe', label: 'Ready-Made Promotional Assets' },
              { icon: <ShieldCheck size={18} />, val: '30-Day Cookie', label: 'Guaranteed Attribution Window' },
            ].map((s, idx) => (
              <div key={idx} style={{ padding: '18px', borderRadius: '14px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                <div style={{ color: '#0B5D6B', marginBottom: '6px' }}>{s.icon}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A' }}>{s.val}</div>
                <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section style={{ background: '#F8FAFC', borderTop: '1px solid #E2ECEF', borderBottom: '1px solid #E2ECEF', padding: '56px 20px' }}>
          <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '36px' }}>
              <h2 style={{ fontSize: '1.9rem', fontWeight: 900, margin: '0 0 8px' }}>How the SapCod Partner Program Works</h2>
              <p style={{ color: '#475569', margin: 0 }}>Start earning in under 60 seconds with full live tracking.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
              {[
                {
                  step: '01',
                  icon: <Users size={20} />,
                  title: 'Register & Get Unique Code',
                  desc: 'Create your partner account in seconds and receive your unique referral link (/r/SAP-XXXX) immediately.',
                },
                {
                  step: '02',
                  icon: <Layers size={20} />,
                  title: 'Share Links, Banners or Iframes',
                  desc: 'Use admin-curated banners, HTML snippets, or responsive iframes on your website, YouTube, newsletter, or WhatsApp.',
                },
                {
                  step: '03',
                  icon: <Globe size={20} />,
                  title: 'Track Every Impression & Click',
                  desc: 'See exact referrer source, visitor IP address, device type (Mobile/Desktop), browser, OS, and conversion status live.',
                },
                {
                  step: '04',
                  icon: <TrendingUp size={20} />,
                  title: 'Earn & Withdraw Payouts',
                  desc: 'Earn 15%+ commission on converted projects & SaaS plans. Request payouts anytime via UPI, Bank Transfer, or PayPal.',
                },
              ].map((item) => (
                <div key={item.step} style={{ padding: '22px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#E6F7FA', color: '#0B5D6B', display: 'grid', placeItems: 'center' }}>
                      {item.icon}
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8' }}>STEP {item.step}</span>
                  </div>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 800, margin: '0 0 6px' }}>{item.title}</h3>
                  <p style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What's Inside Partner Panel */}
        <section style={{ maxWidth: '1160px', margin: '0 auto', padding: '56px 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                ADVANCED PARTNER DASHBOARD
              </span>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 900, margin: '8px 0 14px' }}>
                Complete Transparency Down to Every Click &amp; Impression
              </h2>
              <p style={{ color: '#475569', lineHeight: 1.65, marginBottom: '18px' }}>
                Unlike basic affiliate spreadsheets, SapCod gives every partner an enterprise-grade analytics and marketing studio:
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
                {[
                  'Unique referral links with custom landing page & ?sub= campaign tags',
                  'Live tracking of Impressions, Clicks, CTR %, and Conversions',
                  'Visitor telemetry: Referrer Source, IP Address, Device, Browser & OS',
                  'Promotional Materials in Image, Direct Link, HTML & Live Iframe formats',
                  'One-click payout requests with UPI, Bank Transfer & PayPal support',
                ].map((pt, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', fontWeight: 600 }}>
                    <CheckCircle2 size={17} color="#059669" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ padding: '24px', borderRadius: '18px', background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)', color: '#FFFFFF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', fontWeight: 800, color: '#45C4D6', marginBottom: '12px' }}>
                <Link2 size={16} /> SAMPLE PARTNER TRACKING LINK
              </div>
              <div style={{ padding: '12px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.08)', fontFamily: 'monospace', fontSize: '0.84rem', marginBottom: '18px', border: '1px solid rgba(255,255,255,0.14)' }}>
                https://www.sapcod.com/r/SAP-YOURCODE
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#CBD5E1' }}>SEBI RA/IA Suite</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#45C4D6' }}>15%+ Commission</div>
                </div>
                <div style={{ padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#CBD5E1' }}>SaaS / AI / ERP</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#34D399' }}>₹15,000 – ₹75,000+</div>
                </div>
              </div>
              <div style={{ marginTop: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Link
                  href="/partner/register"
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '11px 16px',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    color: '#0B5D6B',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    textDecoration: 'none',
                  }}
                >
                  Create Partner Account
                </Link>
                <Link
                  href="/partner/login"
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '11px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.3)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    textDecoration: 'none',
                  }}
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <AppointmentModal isOpen={appointmentOpen} onClose={() => setAppointmentOpen(false)} />
    </div>
  );
}
