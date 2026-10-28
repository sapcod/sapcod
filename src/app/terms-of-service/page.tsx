import React from 'react';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Terms of Service | SapCod Technologies',
  description: 'SapCod Terms of Service - Enterprise IT agreements, mutual NDA, and SLA terms.',
};

export default function TermsOfServicePage() {
  return (
    <>
      <Header />
      <main className="legal-page-main">
        <div className="container" style={{ maxWidth: '900px', padding: '40px 20px 80px' }}>
          <span style={{ color: '#0066ff', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Legal &amp; Compliance
          </span>
          <h1 className="legal-title">
            Terms of Service
          </h1>
          <p className="legal-text-muted" style={{ fontSize: '0.9rem' }}>
            Last Updated: August 2026 • Governing Law: India / Global Arbitration
          </p>

          <div style={{ marginTop: '30px', lineHeight: 1.7, fontSize: '1rem', display: 'grid', gap: '24px' }}>
            <section>
              <h2 className="legal-h2">1. Engagement Scope</h2>
              <p>
                All development contracts, algorithmic trading software architectures, and AI automation deliverables are governed by individual Master Services Agreements (MSAs) and statement of work milestones signed between SapCod Technologies and the client.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">2. Intellectual Property Rights</h2>
              <p>
                Upon final payment for agreed project milestones, all bespoke source code, proprietary algorithms, and custom designs created for the client become the exclusive property of the client.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">3. Service Level Agreement (SLA)</h2>
              <p>
                Enterprise projects under active AMC maintenance benefit from our guaranteed 99.9% uptime SLA and 2-hour critical response window via our Support Portal.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">4. Inquiries</h2>
              <p>
                For legal notices or contractual inquiries, email us at <a href="mailto:info@sapcod.com" style={{ color: '#0066ff' }}>info@sapcod.com</a>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
