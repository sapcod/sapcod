'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Edit3,
  Eye,
  FolderPlus,
  Globe,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { BLOG_CATEGORIES } from '@/lib/blog-utils';
import BlogEditorForm, { BlogFormInitial } from '@/components/admin/BlogEditorForm';

export default function AdminBlogsManager() {
  const [posts, setPosts] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([...BLOG_CATEGORIES]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [newCategory, setNewCategory] = useState('');
  const [addingCat, setAddingCat] = useState(false);
  const [optimizingImages, setOptimizingImages] = useState(false);
  const [notice, setNotice] = useState('');
  const [editorMode, setEditorMode] = useState<'list' | 'new' | 'edit'>('list');
  const [editingPost, setEditingPost] = useState<BlogFormInitial | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
  };

  const loadAll = async () => {
    setLoading(true);
    const [postsRes, catsRes] = await Promise.all([
      fetch('/api/blogs?all=true&limit=50').then((r) => r.json()).catch(() => ({})),
      fetch('/api/blogs/categories').then((r) => r.json()).catch(() => ({})),
    ]);
    if (postsRes?.posts) setPosts(postsRes.posts);
    if (catsRes?.categories) setCategories(catsRes.categories);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategory.trim();
    if (!clean) return;
    setAddingCat(true);
    const res = await fetch('/api/blogs/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: clean }),
    });
    const d = await res.json().catch(() => ({}));
    setAddingCat(false);
    if (res.ok && d?.categories) {
      setCategories(d.categories);
      setNewCategory('');
      flash(`Category "${clean}" added!`);
    } else {
      flash(d?.error || 'Could not add category.');
    }
  };

  const handleDeleteCategory = async (catName: string) => {
    const res = await fetch(`/api/blogs/categories?name=${encodeURIComponent(catName)}`, {
      method: 'DELETE',
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d?.categories) {
      setCategories(d.categories);
      if (categoryFilter === catName) setCategoryFilter('ALL');
      flash(`Removed category "${catName}".`);
    } else {
      flash(d?.error || 'Default categories cannot be deleted.');
    }
  };

  const toggleStatus = async (post: any) => {
    const nextStatus = post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const res = await fetch(`/api/blogs/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      flash(`"${post.title}" updated to ${nextStatus}.`);
      loadAll();
    }
  };

  const deletePost = async (post: any) => {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    const res = await fetch(`/api/blogs/${post.id}`, { method: 'DELETE' });
    if (res.ok) {
      flash('Blog post deleted.');
      loadAll();
    }
  };

  const handleCompressAll = async () => {
    setOptimizingImages(true);
    try {
      const res = await fetch('/api/admin/optimize-images', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        flash(
          data.convertedCount > 0
            ? `Compressed ${data.convertedCount} image(s) to WebP (saved ${data.savedKb} KB). ${data.skippedCount} already-optimized skipped.`
            : `All ${data.skippedCount} existing images are already optimized.`
        );
        loadAll();
      } else {
        flash(data.error || 'Image optimization failed.');
      }
    } finally {
      setOptimizingImages(false);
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

  const openNewEditor = () => {
    setEditingPost(null);
    setEditorMode('new');
  };

  const openEditEditor = async (postId: string) => {
    setLoadingEdit(true);
    try {
      const res = await fetch(`/api/blogs/${postId}`).then((r) => r.json()).catch(() => ({}));
      if (res?.post) {
        setEditingPost(res.post);
        setEditorMode('edit');
      } else {
        flash('Could not load blog post for editing.');
      }
    } finally {
      setLoadingEdit(false);
    }
  };

  const defaultCatSet = new Set<string>(BLOG_CATEGORIES as readonly string[]);

  if (editorMode === 'new') {
    return (
      <BlogEditorForm
        onBack={() => {
          setEditorMode('list');
          loadAll();
        }}
        onSaved={(savedPost) => {
          if (savedPost) {
            setEditingPost(savedPost);
            setEditorMode('edit');
          }
          loadAll();
        }}
      />
    );
  }

  if (editorMode === 'edit' && editingPost) {
    return (
      <BlogEditorForm
        key={editingPost.id}
        initial={editingPost}
        onBack={() => {
          setEditorMode('list');
          setEditingPost(null);
          loadAll();
        }}
        onSaved={(savedPost) => {
          if (savedPost) setEditingPost(savedPost);
          loadAll();
        }}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {notice && (
        <div style={{ padding: '11px 15px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.85rem' }}>
          {notice}
        </div>
      )}

      {/* Quick Action Bar & Category Manager */}
      <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
              Blog Categories &amp; Quick Controls
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
              Add custom blog categories anytime — they sync instantly to the Editor and public /blog filters.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={optimizingImages}
              onClick={handleCompressAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '9px',
                border: '1px solid #45C4D6',
                background: '#E6F7FA',
                color: '#0B5D6B',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <Sparkles size={14} /> {optimizingImages ? 'Compressing...' : 'Compress Existing Images (WebP)'}
            </button>
            <Link
              href="/blog"
              target="_blank"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '9px',
                border: '1px solid var(--portal-border, #CBD5E1)',
                color: 'var(--portal-text)',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              <Globe size={14} /> View /blog
            </Link>
            <button
              type="button"
              onClick={openNewEditor}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '9px',
                border: 'none',
                background: '#059669',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <Plus size={15} /> New Blog Post
            </button>
          </div>
        </div>

        {/* Add Category Form + Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between', padding: '12px', borderRadius: '12px', background: 'var(--portal-bg, #F8FAFC)', border: '1px solid var(--portal-border, #E2ECEF)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', flex: '1 1 320px' }}>
            {categories.map((cat) => {
              const isDefault = defaultCatSet.has(cat);
              return (
                <span
                  key={cat}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: '#E6F7FA',
                    color: '#0B5D6B',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  {cat}
                  {!isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      title="Delete custom category"
                      style={{ border: 'none', background: 'transparent', color: '#E11D48', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                    >
                      <X size={12} />
                    </button>
                  )}
                </span>
              );
            })}
          </div>

          <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category (e.g. FinTech)"
              style={{ padding: '7px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <button
              type="submit"
              disabled={addingCat}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 13px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
            >
              <FolderPlus size={14} /> {addingCat ? 'Adding...' : 'Add Category'}
            </button>
          </form>
        </div>
      </div>

      {/* Blog Posts Manager List (Every Post With Full Uncropped Banner) */}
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
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>Loading blog posts...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No blog posts found.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filtered.map((p) => {
              const hasSeo = Boolean(p.metaTitle && p.metaDescription);
              return (
                <div
                  key={p.id}
                  style={{
                    padding: '14px',
                    borderRadius: '14px',
                    border: '1px solid var(--portal-border, #E2ECEF)',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(200px, 240px) 1fr',
                    gap: '16px',
                    alignItems: 'center',
                  }}
                >
                  {/* Full Uncropped Banner Thumbnail */}
                  <div
                    style={{
                      aspectRatio: '16 / 9',
                      width: '100%',
                      borderRadius: '10px',
                      background: '#071015',
                      border: '1px solid var(--portal-border, #E2ECEF)',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <img
                      src={p.bannerImage || '/assets/sapcod-founder-banner.jpg'}
                      alt={p.bannerAlt || p.title}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                    />
                  </div>

                  {/* Post Info + Actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                        <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 800, background: p.status === 'PUBLISHED' ? '#ECFDF5' : '#FEF3C7', color: p.status === 'PUBLISHED' ? '#059669' : '#B45309' }}>
                          {p.status}
                        </span>
                        <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700, background: '#E6F7FA', color: '#0B5D6B' }}>
                          {p.category}
                        </span>
                        {hasSeo && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700, background: '#EFF6FF', color: '#1D4ED8' }}>
                            <CheckCircle2 size={11} /> SEO Ready
                          </span>
                        )}
                        <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                          {p.readTime} min read • {Number(p.views || 0)} views
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={loadingEdit}
                          onClick={() => openEditEditor(p.id)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        {p.status === 'PUBLISHED' && (
                          <Link
                            href={`/blog/${p.slug}`}
                            target="_blank"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '8px', border: '1px solid #CBD5E1', color: 'var(--portal-text)', textDecoration: 'none', fontWeight: 700, fontSize: '0.75rem' }}
                          >
                            <Eye size={13} /> View Live
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleStatus(p)}
                          style={{ padding: '6px 11px', borderRadius: '8px', border: 'none', background: p.status === 'PUBLISHED' ? '#D97706' : '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                        >
                          {p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePost(p)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FECDD3', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div style={{ fontSize: '1.02rem', fontWeight: 800, lineHeight: 1.3 }}>{p.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--portal-text-muted)', lineHeight: 1.45 }}>{p.excerpt}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                      /blog/{p.slug} • Updated {new Date(p.updatedAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
