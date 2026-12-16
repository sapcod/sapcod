'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import BlogEditorForm, { BlogFormInitial } from '@/components/admin/BlogEditorForm';

export default function EditBlogPostPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [post, setPost] = useState<BlogFormInitial | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d?.user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(d.user.role)) {
          router.replace('/portal/login');
          return;
        }
        const res = await fetch(`/api/blogs/${params.id}`).then((r) => r.json()).catch(() => ({}));
        if (res?.post) {
          setPost(res.post);
        } else {
          setError('Blog post not found.');
        }
      })
      .catch(() => router.replace('/portal/login'));
  }, [params.id, router]);

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#E11D48', fontWeight: 700 }}>
        {error}
      </div>
    );
  }

  if (!post) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
        Loading Post...
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--canvas-primary, #F4FAFB)' }}>
      <BlogEditorForm initial={post} />
    </div>
  );
}
