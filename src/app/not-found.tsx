import Link from 'next/link';

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        color: '#f8fafc',
        textAlign: 'center',
        padding: '24px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <h1 style={{ fontSize: '4rem', fontWeight: 900, color: '#38bdf8', marginBottom: '8px' }}>404</h1>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '16px' }}>Page Not Found</h2>
      <p style={{ color: '#94a3b8', maxWidth: '420px', marginBottom: '24px', lineHeight: 1.6 }}>
        The page you are looking for doesn&apos;t exist or has been moved to another location.
      </p>
      <Link
        href="/"
        style={{
          background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
          color: '#ffffff',
          padding: '10px 24px',
          borderRadius: '8px',
          fontWeight: 700,
          textDecoration: 'none',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
        }}
      >
        Return to Home
      </Link>
    </div>
  );
}

