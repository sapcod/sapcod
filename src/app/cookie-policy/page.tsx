import React from 'react';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Cookie Policy | SapCod Technologies',
  description: 'SapCod Cookie Policy - Transparent cookie usage, security tokens, and privacy preferences.',
};

export default function CookiePolicyPage() {
  return (
    <>
      <Header />
      <main className="legal-page-main">
        <div className="container" style={{ maxWidth: '900px', padding: '40px 20px 80px' }}>
          <span style={{ color: '#0066ff', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Legal &amp; Compliance
          </span>
          <h1 className="legal-title">
            Cookie Policy
          </h1>
          <p className="legal-text-muted" style={{ fontSize: '0.9rem' }}>
            Last Updated: August 2026 • GDPR &amp; DPDP Compliant
          </p>

          <div style={{ marginTop: '30px', lineHeight: 1.7, fontSize: '1rem', display: 'grid', gap: '24px' }}>
            <section>
              <h2 className="legal-h2">1. What Are Cookies</h2>
              <p>
                Cookies are small encrypted data strings stored on your device that enable session authentication, client portal security, and preference preservation (such as dark/light theme).
              </p>
            </section>

            <section>
              <h2 className="legal-h2">2. How We Use Cookies</h2>
              <p>
                We use strictly necessary cookies for secure JWT portal authentication (<code>sapcod_auth_token</code>), theme selection (<code>sapcod-theme</code>), and promotional popup state (<code>sapcod_promo_dismissed</code>). We do not sell or monetize personal cookie data.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">3. Contact</h2>
              <p>
                For questions regarding cookie management, email <a href="mailto:info@sapcod.com" style={{ color: '#0066ff' }}>info@sapcod.com</a>.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
