import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';

export const metadata: Metadata = {
  title: 'Terms of Service | SapCod Innovation Lab',
  description:
    'International Terms of Service for SapCod Innovation Lab covering global software engineering, SaaS MVPs, AI agents, FinTech/Algo automation, IP ownership, and payments.',
  alternates: { canonical: 'https://sapcod.com/terms-of-service' },
  openGraph: {
    title: 'Terms of Service | SapCod Innovation Lab',
    description:
      'Master service terms covering global software engineering, IP ownership, payments, and FinTech disclaimers.',
    url: 'https://sapcod.com/terms-of-service',
    siteName: 'SapCod Innovation Lab',
    type: 'website',
  },
};

export default function TermsOfServicePage() {
  return (
    <>
      <JsonLd
        data={{
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
            { '@type': 'ListItem', position: 2, name: 'Terms of Service', item: 'https://sapcod.com/terms-of-service' },
          ],
        }}
      />
      <Header />
      <main className="legal-page-main" style={{ paddingTop: '96px' }}>
        <div className="container" style={{ maxWidth: '960px', padding: '28px 20px 80px' }}>
          <div
            style={{
              padding: '26px 28px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
              color: '#FFFFFF',
              marginBottom: '28px',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#45C4D6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              MASTER SERVICE TERMS • GLOBAL &amp; INDIA ENGAGEMENTS
            </div>
            <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 900, color: '#FFFFFF' }}>
              Terms of Service
            </h1>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#CBD5E1' }}>
              Last Updated: December 2026 • Jurisdiction: New Delhi, India &amp; International Arbitration
            </p>
          </div>

          <div style={{ lineHeight: 1.75, fontSize: '0.98rem', display: 'grid', gap: '24px' }}>
            <section>
              <h2 className="legal-h2">1. Covered Services &amp; Global Delivery</h2>
              <p>
                These Terms govern your use of <strong>sapcod.com</strong>, our checkout platform, Client &amp; Partner Portals, and all engineering engagements across Web &amp; Micro-SaaS MVPs, Custom Core Software &amp; ERPs, Applied AI &amp; Autonomous Agents, Workflow Automation (n8n), AI Growth Marketing &amp; GEO, SEBI RA/IA Automation SaaS, and Algorithmic Trading software. We serve clients globally across India, North America, Europe, the Middle East, and APAC.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">2. 100% Source Code &amp; Intellectual Property Ownership</h2>
              <p>
                For custom engineering projects (Web/SaaS, Custom ERP/CRM, AI Agents, n8n Pipelines, and Algo Bots), upon settlement of agreed milestone invoices, 100% of bespoke source code, schemas, and custom designs become the exclusive intellectual property of the client, delivered to the client&apos;s own GitHub and cloud infrastructure. Pre-existing SapCod SaaS platforms (such as SEBI RA/IA Autopilot) are licensed on a subscription basis.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">3. Multi-Currency Payments, Coupons &amp; Refunds</h2>
              <p>
                Payments are accepted in <strong>INR (₹)</strong> and <strong>USD ($)</strong> (plus international cards/wire transfers) via Razorpay, Cashfree Payments, or approved bank wire. Milestone payments cover dedicated engineering sprints and are non-refundable once sprint work has commenced; unused advance retainers or duplicate gateway charges are refunded within 5–7 business days after verification.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">4. FinTech, SEBI RA/IA &amp; Algorithmic Trading Disclaimer</h2>
              <p>
                SapCod Innovation Lab is strictly a software engineering and automation technology provider. We do <strong>not</strong> provide investment advice, stock tips, portfolio management, or guaranteed financial returns. All algorithmic trading bots and SEBI RA/IA compliance workflows execute solely based on client-defined rules and regulatory obligations.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">5. Partner &amp; Affiliate Program Terms</h2>
              <p>
                Registered partners receive a unique referral code and earn commissions on verified, paid client conversions attributed within our 30-day tracking window. Self-referrals, fraudulent traffic, or spam are strictly prohibited and may result in account suspension.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">6. Governing Law &amp; Registered Office</h2>
              <p>
                These Terms are governed by the laws of India with courts at New Delhi having jurisdiction, or international commercial arbitration for cross-border enterprise MSAs.<br />
                <strong>SapCod Innovation Lab</strong> • DLF Tower, Jasola Vihar, New Delhi, Delhi 110025, India<br />
                Contact: <a href="mailto:info@sapcod.com" style={{ color: '#0B5D6B', fontWeight: 700 }}>info@sapcod.com</a> •{' '}
                <Link href="/privacy-policy" style={{ color: '#0B5D6B', fontWeight: 700 }}>Privacy Policy</Link>
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
