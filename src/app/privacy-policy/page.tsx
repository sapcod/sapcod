import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';

export const metadata: Metadata = {
  title: {
    absolute: 'Privacy Policy | SapCod Innovation Lab',
  },
  description:
    'Privacy Policy for SapCod Innovation Lab covering India DPDP Act 2023, GDPR, CCPA, Zero Data Retention AI, Client Portal, and FinTech security.',
  alternates: { canonical: 'https://sapcod.com/privacy-policy' },
  openGraph: {
    title: 'Privacy Policy | SapCod Innovation Lab',
    description:
      'International Privacy Policy covering India DPDP Act 2023, GDPR, CCPA, and Zero Data Retention AI.',
    url: 'https://sapcod.com/privacy-policy',
    siteName: 'SapCod Innovation Lab',
    type: 'website',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <JsonLd
        data={{
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
            { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: 'https://sapcod.com/privacy-policy' },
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
              GLOBAL LEGAL &amp; DATA PROTECTION • GDPR • CCPA • INDIA DPDP ACT 2023
            </div>
            <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 900, color: '#FFFFFF' }}>
              Privacy Policy
            </h1>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#CBD5E1' }}>
              Last Updated: December 2026 • SapCod Innovation Lab • DLF Tower, Jasola Vihar, New Delhi, Delhi 110025, India
            </p>
          </div>

          <div style={{ lineHeight: 1.75, fontSize: '0.98rem', display: 'grid', gap: '24px' }}>
            <section>
              <h2 className="legal-h2">1. Scope &amp; Global Applicability</h2>
              <p>
                SapCod Innovation Lab (&quot;SapCod&quot;, &quot;we&quot;, &quot;our&quot;, &quot;us&quot;) provides custom software engineering, Web &amp; Micro-SaaS MVP development, Custom ERP/CRM systems, Applied AI &amp; Autonomous Agents, Algorithmic Trading automation infrastructure, SEBI RA/IA Automation SaaS, n8n Workflow Automation, and AI Growth/GEO services to clients in India and worldwide (including the US, UK, EU, UAE, and Singapore).
              </p>
              <p>
                This Privacy Policy explains how we collect, process, store, and safeguard personal and enterprise data across <strong>sapcod.com</strong>, our Client/Staff/Partner Portals, and our checkout flows in alignment with the <strong>India Digital Personal Data Protection (DPDP) Act 2023</strong>, the <strong>EU/UK GDPR</strong>, and <strong>CCPA/CPRA</strong>.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">2. Information We Collect</h2>
              <ul className="legal-text-muted" style={{ paddingLeft: '20px', display: 'grid', gap: '6px' }}>
                <li><strong>Account &amp; Contact Information:</strong> Full name, corporate/personal email, phone/WhatsApp number, company name, designation, and country submitted via quote requests, checkout, contact forms, or partner signups.</li>
                <li><strong>Project &amp; Technical Briefs:</strong> Architecture requirements, workflows, strategy rules (under strict NDA), and deliverables shared in your Client Portal.</li>
                <li><strong>Billing &amp; Transaction Records:</strong> Invoice numbers, GST/tax identifiers, payment method type, and gateway transaction references from <strong>Razorpay</strong> or <strong>Cashfree Payments</strong>. We never store raw credit/debit card numbers or CVVs on SapCod servers.</li>
                <li><strong>Security &amp; Attribution Telemetry:</strong> IP address, device type, browser/OS, referrer source, and session logs used for fraud prevention, audit trails, and Partner referral attribution.</li>
              </ul>
            </section>

            <section>
              <h2 className="legal-h2">3. Zero Data Retention AI &amp; Trading IP Confidentiality</h2>
              <p>
                All custom source code, private business documents uploaded to Enterprise RAG knowledge bases, and proprietary algorithmic trading rules remain strictly isolated in private VPC/cloud environments. We enforce <strong>Zero Data Retention</strong> configurations with enterprise LLM providers so your proprietary data is never used to train third-party AI models.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">4. Cross-Border Data Transfers &amp; Third-Party Processors</h2>
              <p>
                For international clients, data may be processed on encrypted cloud infrastructure (AWS, Vercel, DigitalOcean) and via vetted sub-processors strictly necessary to deliver our services, including Razorpay, Cashfree, Meta WhatsApp Cloud API, Digio (for Indian eSign), and SMTP transactional email relays.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">5. Your Rights (Global &amp; India)</h2>
              <p>
                Regardless of your jurisdiction, you have the right to access, correct, export, or request deletion of your personal data, withdraw cookie consent at any time, or opt out of Stay Ahead newsletter communications.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">6. Data Protection Officer &amp; Grievance Contact</h2>
              <p>
                <strong>SapCod Innovation Lab</strong><br />
                DLF Tower, Jasola Vihar, New Delhi, Delhi 110025, India<br />
                Email: <a href="mailto:info@sapcod.com" style={{ color: '#0B5D6B', fontWeight: 700 }}>info@sapcod.com</a> • Support:{' '}
                <Link href="/portal/login" style={{ color: '#0B5D6B', fontWeight: 700 }}>Client Portal</Link>
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
