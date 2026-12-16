'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PortalPageHeader from '@/components/portal/PortalPageHeader';
import AdminBlogsManager from '@/components/portal/AdminBlogsManager';

export default function AdminBlogsDashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d?.user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(d.user.role)) {
          router.replace('/portal/login');
          return;
        }
        setAuthChecked(true);
      })
      .catch(() => router.replace('/portal/login'));
  }, [router]);

  if (!authChecked) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
        Verifying Admin Access...
      </div>
    );
  }

  return (
    <>
      <Header />
      <main style={{ minHeight: '100vh', background: 'var(--portal-bg, #F4FAFB)', padding: '94px 20px 60px' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <PortalPageHeader
            badge="EDITORIAL • BLOG & SEO ENGINE"
            title="Blog Manager & Category Studio"
            description="Create, edit, and publish SEO-optimized articles with full uncropped banners, custom categories, and automatic Google SERP & BlogPosting schema."
            tips={['Full uncropped 16:9 banners', 'Auto WebP image compression', 'Custom categories & live SERP preview']}
            stats={[
              { label: 'Public Hub', value: '/blog', subtext: 'Live editorial index', accent: '#0B5D6B' },
              { label: 'SEO Schema', value: 'BlogPosting', subtext: 'Auto JSON-LD & Sitemap', accent: '#059669' },
              { label: 'Editor', value: 'Rich + SERP', subtext: 'Live Google preview', accent: '#0369A1' },
            ]}
            actions={
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Link
                  href="/portal/super-admin"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '9px',
                    border: '1px solid rgba(255,255,255,0.28)',
                    color: '#FFFFFF',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                  }}
                >
                  <ArrowLeft size={14} /> Super Admin
                </Link>
                <Link
                  href="/admin/blogs/new"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 15px',
                    borderRadius: '9px',
                    background: '#059669',
                    color: '#FFFFFF',
                    textDecoration: 'none',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                  }}
                >
                  <Plus size={14} /> New Blog Post
                </Link>
              </div>
            }
          />
          <AdminBlogsManager />
        </div>
      </main>
      <Footer />
    </>
  );
}
