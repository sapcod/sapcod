'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BlogEditorForm from '@/components/admin/BlogEditorForm';

export default function NewBlogPostPage() {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d?.user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(d.user.role)) {
          router.replace('/portal/login');
          return;
        }
        setOk(true);
      })
      .catch(() => router.replace('/portal/login'));
  }, [router]);

  if (!ok) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
        Loading Blog Editor...
      </div>
    );
  }

  return (
    <>
      <Header />
      <main style={{ minHeight: '100vh', background: 'var(--canvas-primary, #F4FAFB)', paddingTop: '76px' }}>
        <BlogEditorForm />
      </main>
      <Footer />
    </>
  );
}
