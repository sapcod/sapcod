import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';

export const metadata: Metadata = {
  title: {
    absolute: 'Cookie Policy | SapCod Innovation Lab',
  },
  description:
    'Cookie Policy explaining strictly necessary, preference, analytics, and partner attribution cookies used on SapCod Innovation Lab.',
  alternates: { canonical: 'https://sapcod.com/cookie-policy' },
  openGraph: {
    title: 'Cookie Policy | SapCod Innovation Lab',
    description:
      'Cookie Policy explaining strictly necessary, preference, analytics, and attribution cookies on sapcod.com.',
    url: 'https://sapcod.com/cookie-policy',
    siteName: 'SapCod Innovation Lab',
    type: 'website',
  },
};

export default function CookiePolicyPage() {
  return (
    <>
      <JsonLd
        data={{
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
            { '@type': 'ListItem', position: 2, name: 'Cookie Policy', item: 'https://sapcod.com/cookie-policy' },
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
              TRANSPARENCY &amp; CONSENT • GLOBAL PRIVACY COMPLIANCE
            </div>
            <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 900, color: '#FFFFFF' }}>
              Cookie Policy
            </h1>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#CBD5E1' }}>
              Last Updated: December 2026 • Applies to all visitors across India, EU/UK, US, and global regions
            </p>
          </div>

          <div style={{ lineHeight: 1.75, fontSize: '0.98rem', display: 'grid', gap: '24px' }}>
            <section>
              <h2 className="legal-h2">1. What Are Cookies?</h2>
              <p>
                Cookies and local storage keys are small files stored by your browser to keep you securely signed in, preserve your theme preference, process checkout orders safely, and measure website performance.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">2. Categories of Cookies We Use</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', border: '1px solid #E2ECEF' }}>
                  <thead>
                    <tr style={{ background: '#F4FAFB', textAlign: 'left', color: '#0B5D6B' }}>
                      <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Cookie / Key</th>
                      <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Category</th>
                      <th style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Purpose</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}><code>sapcod_auth_token</code> / <code>sapcod_partner_token</code></td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Strictly Necessary</td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Encrypted HTTP-only session authentication for Client, Admin, Staff &amp; Partner Portals.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}><code>sapcod-fintech-theme</code> / <code>sapcod_cookie_consent</code></td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Preferences</td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Remembers Light/Dark mode and your cookie accept/reject preferences.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}><code>sapcod_partner_ref</code></td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Attribution (30 Days)</td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid #E2ECEF' }}>Attributes valid referral links to the referring SapCod Partner.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '10px 12px' }}>Google Tag Manager (<code>GTM-*</code>)</td>
                      <td style={{ padding: '10px 12px' }}>Analytics</td>
                      <td style={{ padding: '10px 12px' }}>Measures aggregate traffic and performance when analytics consent is enabled.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="legal-h2">3. Managing Your Cookie Consent</h2>
              <p>
                You can accept all cookies, reject non-essential cookies, or customize granular preferences via our Cookie Consent banner. You may also clear cookies anytime in your browser settings.
              </p>
            </section>

            <section>
              <h2 className="legal-h2">4. Questions</h2>
              <p>
                <strong>SapCod Innovation Lab</strong> • DLF Tower, Jasola Vihar, New Delhi, Delhi 110025, India<br />
                Email: <a href="mailto:info@sapcod.com" style={{ color: '#0B5D6B', fontWeight: 700 }}>info@sapcod.com</a> •{' '}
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
