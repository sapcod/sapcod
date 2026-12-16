'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Edit3,
  Eye,
  Globe,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { BLOG_CATEGORIES } from '@/lib/blog-utils';

export default function AdminBlogsDashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [notice, setNotice] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    const res = await fetch('/api/blogs?all=true&limit=50').then((r) => r.json()).catch(() => ({}));
    if (res?.posts) setPosts(res.posts);
    setLoading(false);
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d?.user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(d.user.role)) {
          router.replace('/portal/login');
          return;
        }
        setAuthChecked(true);
        loadPosts();
      })
      .catch(() => router.replace('/portal/login'));
  }, [router]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const toggleStatus = async (post: any) => {
    const nextStatus = post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const res = await fetch(`/api/blogs/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      flash(`Post "${post.title}" is now ${nextStatus}.`);
      loadPosts();
    }
  };

  const deletePost = async (post: any) => {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    const res = await fetch(`/api/blogs/${post.id}`, { method: 'DELETE' });
    if (res.ok) {
      flash('Blog post deleted.');
      loadPosts();
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.slug || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
      );
    });
  }, [posts, search, statusFilter, categoryFilter]);

  if (!authChecked) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
        Verifying Admin Access...
      </div>
    );
  }

  const publishedCount = posts.filter((p) => p.status === 'PUBLISHED').length;
  const draftCount = posts.filter((p) => p.status === 'DRAFT').length;
  const totalViews = posts.reduce((sum, p) => sum + Number(p.views || 0), 0);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--canvas-primary, #F4FAFB)', padding: '24px 20px 60px' }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0B5D6B 0%, #093540 100%)',
            padding: '22px 24px',
            borderRadius: '18px',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#45C4D6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              SAPCOD EDITORIAL &amp; SEO ENGINE
            </div>
            <h1 style={{ margin: '4px 0 4px', fontSize: '1.55rem', fontWeight: 900 }}>Blog Manager</h1>
            <p style={{ margin: 0, fontSize: '0.84rem', opacity: 0.85 }}>
              Publish SEO-optimized articles with automatic Table of Contents, Google SERP preview &amp; BlogPosting Schema.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link
              href="/portal/super-admin"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.82rem',
              }}
            >
              <ArrowLeft size={14} /> Super Admin
            </Link>
            <Link
              href="/blog"
              target="_blank"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.82rem',
              }}
            >
              <Globe size={14} /> View /blog
            </Link>
            <Link
              href="/admin/blogs/new"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 18px',
                borderRadius: '10px',
                background: '#059669',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '0.84rem',
              }}
            >
              <Plus size={15} /> New Blog Post
            </Link>
          </div>
        </div>

        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Total Posts</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0B5D6B', marginTop: '4px' }}>{posts.length}</div>
          </div>
          <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Published</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>{publishedCount}</div>
          </div>
          <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Drafts</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#D97706', marginTop: '4px' }}>{draftCount}</div>
          </div>
          <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Total Reads</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1D4ED8', marginTop: '4px' }}>{totalViews.toLocaleString('en-IN')}</div>
          </div>
        </div>

        {notice && (
          <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.85rem' }}>
            {notice}
          </div>
        )}

        {/* Filter Bar & Posts List */}
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', marginBottom: '16px' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, slug, category..."
                style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600 }}
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600 }}
            >
              <option value="ALL">All Categories</option>
              {BLOG_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>Loading blog posts...</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No blog posts found.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filtered.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--portal-border, #E2ECEF)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div style={{ flex: '1 1 360px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 800, background: p.status === 'PUBLISHED' ? '#ECFDF5' : '#FEF3C7', color: p.status === 'PUBLISHED' ? '#059669' : '#B45309' }}>
                        {p.status}
                      </span>
                      <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700, background: '#E6F7FA', color: '#0B5D6B' }}>
                        {p.category}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                        {p.readTime} min read • {Number(p.views || 0)} views
                      </span>
                    </div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 800 }}>{p.title}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)', marginTop: '2px' }}>
                      /blog/{p.slug} • Updated {new Date(p.updatedAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Link
                      href={`/admin/blogs/edit/${p.id}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', textDecoration: 'none', fontWeight: 700, fontSize: '0.76rem' }}
                    >
                      <Edit3 size={13} /> Edit
                    </Link>
                    {p.status === 'PUBLISHED' && (
                      <Link
                        href={`/blog/${p.slug}`}
                        target="_blank"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: 'var(--portal-text)', textDecoration: 'none', fontWeight: 700, fontSize: '0.76rem' }}
                      >
                        <Eye size={13} /> View Live
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleStatus(p)}
                      style={{ padding: '7px 12px', borderRadius: '8px', border: 'none', background: p.status === 'PUBLISHED' ? '#D97706' : '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                    >
                      {p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePost(p)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #FECDD3', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
