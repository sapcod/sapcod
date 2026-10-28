import React from 'react';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Privacy Policy | SapCod Technologies',
  description: 'SapCod Privacy Policy - Enterprise data protection, ISO 27001 standards, and zero data leakage policies.',
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <Header />
      <main className="legal-page-main">
        <div className="container" style={{ maxWidth: '900px', padding: '40px 20px 80px' }}>
          <span style={{ color: '#0066ff', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Legal &amp; Compliance
          </span>
          <h1 className="legal-title">
            Privacy Policy
          </h1>
          <p className="legal-text-muted" style={{ fontSize: '0.9rem' }}>
            Last Updated: August 2026 • Effective Date: Immediate
          </p>

          <div style={{ marginTop: '30px', lineHeight: 1.7, fontSize: '1rem', display: 'grid', gap: '24px' }}>
            <section>
              <h2 className="legal-h2">1. Overview &amp; Commitment</h2>
              <p>
                SapCod Technologies (&quot;SapCod&quot;, &quot;we&quot;, &quot;us&quot;) is committed to safeguarding the privacy and intellectual property of all clients, visitors, and partners. This policy outlines our standards for collecting, processing, and securing enterprise information across our web applications, algorithmic trading bridges, and client portal platforms.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">2. Enterprise Information We Collect</h2>
              <p>
                We collect information provided directly through project quote submissions, consultation bookings, and authenticated client portal workspaces, including:
              </p>
              <ul className="legal-text-muted" style={{ paddingLeft: '20px' }}>
                <li>Full Name, Designation, and Organization Name</li>
                <li>Official Contact Email and Verification Phone Number</li>
                <li>Technical project specifications and architecture requirements</li>
                <li>Session authentication logs, IP addresses, and security audit telemetry</li>
              </ul>
            </section>

            <section>
              <h2 className="legal-h2">3. Zero Data Retention &amp; AI Security</h2>
              <p>
                Our AI systems and autonomous agent workflows are strictly isolated. We enforce zero data retention agreements with LLM infrastructure providers ensuring client code, financial data, and proprietary algorithms are never utilized for model training.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">4. Contact &amp; Data Rights</h2>
              <p>
                For data protection inquiries or to request removal of records, contact our Data Protection Officer exclusively at <a href="mailto:info@sapcod.com" style={{ color: '#0066ff' }}>info@sapcod.com</a>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
