import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found (404) | SapCod Innovation Lab',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        color: 'var(--text-main, #0F172A)',
        textAlign: 'center',
        padding: '24px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <h1 style={{ fontSize: '4rem', fontWeight: 900, color: '#0B5D6B', marginBottom: '8px' }}>404</h1>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '12px' }}>Page Not Found</h2>
      <p style={{ color: 'var(--text-muted, #475569)', maxWidth: '460px', marginBottom: '24px', lineHeight: 1.6 }}>
        The page you are looking for doesn&apos;t exist or has been moved. Explore our services,
        FAQ answers, or latest engineering articles below.
      </p>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link
          href="/"
          style={{
            background: '#0B5D6B',
            color: '#ffffff',
            padding: '10px 22px',
            borderRadius: '10px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Return Home
        </Link>
        <Link
          href="/services"
          style={{
            background: '#E6F7FA',
            color: '#0B5D6B',
            border: '1px solid #45C4D6',
            padding: '10px 20px',
            borderRadius: '10px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Services
        </Link>
        <Link
          href="/faq"
          style={{
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #CBD5E1',
            padding: '10px 20px',
            borderRadius: '10px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          FAQ
        </Link>
        <Link
          href="/blog"
          style={{
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #CBD5E1',
            padding: '10px 20px',
            borderRadius: '10px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Blog
        </Link>
      </div>
    </main>
  );
}
