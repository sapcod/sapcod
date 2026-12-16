'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, Globe, Save, Sparkles, X } from 'lucide-react';
import BlogRichEditor from './BlogRichEditor';
import { BLOG_CATEGORIES, calculateReadTime, DEFAULT_BLOG_AUTHOR, slugifyTitle } from '@/lib/blog-utils';
import { optimizeImageFileToWebp } from '@/lib/image-optimizer';

export interface BlogFormInitial {
  id?: string;
  title?: string;
  slug?: string;
  excerpt?: string;
  bannerImage?: string | null;
  bannerAlt?: string | null;
  content?: string;
  category?: string;
  tags?: string[];
  status?: string;
  authorName?: string;
  authorRole?: string;
  authorBio?: string | null;
  authorImage?: string | null;
  authorLinkedIn?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  keywords?: string | null;
  canonicalUrl?: string | null;
  ogImage?: string | null;
  noIndex?: boolean;
}

export default function BlogEditorForm({
  initial,
  onBack,
  onSaved,
}: {
  initial?: BlogFormInitial;
  onBack?: () => void;
  onSaved?: (post: any) => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [title, setTitle] = useState(initial?.title || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [excerpt, setExcerpt] = useState(initial?.excerpt || '');
  const [bannerImage, setBannerImage] = useState(initial?.bannerImage || '/assets/sapcod-founder-banner.jpg');
  const [bannerAlt, setBannerAlt] = useState(initial?.bannerAlt || '');
  const [content, setContent] = useState(
    initial?.content ||
      '<h2>Introduction</h2><p>Write your high-converting technical insights here...</p><h2>Key Architecture &amp; Takeaways</h2><ul><li>Point 1</li><li>Point 2</li></ul>'
  );
  const [category, setCategory] = useState(initial?.category || BLOG_CATEGORIES[0]);
  const [categories, setCategories] = useState<string[]>([...BLOG_CATEGORIES]);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [tags, setTags] = useState<string[]>(initial?.tags || ['SapCod', 'Engineering']);

  useEffect(() => {
    fetch('/api/blogs/categories')
      .then((r) => r.json())
      .then((d) => {
        if (d?.categories?.length) setCategories(d.categories);
      })
      .catch(() => {});
  }, []);

  const handleAddCategory = async () => {
    const clean = newCategoryInput.trim();
    if (!clean) return;
    const res = await fetch('/api/blogs/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: clean }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d?.categories) {
      setCategories(d.categories);
      setCategory(clean);
      setNewCategoryInput('');
    }
  };
  const [tagInput, setTagInput] = useState('');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>(
    initial?.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT'
  );

  // Author
  const [authorName, setAuthorName] = useState(initial?.authorName || DEFAULT_BLOG_AUTHOR.authorName);
  const [authorRole, setAuthorRole] = useState(initial?.authorRole || DEFAULT_BLOG_AUTHOR.authorRole);
  const [authorBio, setAuthorBio] = useState(initial?.authorBio || DEFAULT_BLOG_AUTHOR.authorBio);
  const [authorImage, setAuthorImage] = useState(initial?.authorImage || DEFAULT_BLOG_AUTHOR.authorImage);
  const [authorLinkedIn, setAuthorLinkedIn] = useState(
    initial?.authorLinkedIn || DEFAULT_BLOG_AUTHOR.authorLinkedIn
  );

  // SEO
  const [metaTitle, setMetaTitle] = useState(initial?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(initial?.metaDescription || '');
  const [keywords, setKeywords] = useState(initial?.keywords || '');
  const [canonicalUrl, setCanonicalUrl] = useState(initial?.canonicalUrl || '');
  const [ogImage, setOgImage] = useState(initial?.ogImage || '');
  const [noIndex, setNoIndex] = useState(Boolean(initial?.noIndex));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyTitle(val));
    }
  };

  const addTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const optimized = await optimizeImageFileToWebp(file);
    if (optimized) setBannerImage(optimized);
  };

  const submitPost = async (targetStatus?: 'DRAFT' | 'PUBLISHED') => {
    setError('');
    setNotice('');
    if (!title.trim() || !content.trim()) {
      setError('Post Title (H1) and Content are required.');
      return;
    }

    const finalStatus = targetStatus || status;
    setSaving(true);
    try {
      const endpoint = isEdit ? `/api/blogs/${initial?.id}` : '/api/blogs';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug: slug || slugifyTitle(title),
          excerpt: excerpt || title,
          bannerImage,
          bannerAlt: bannerAlt || title,
          content,
          category,
          tags,
          status: finalStatus,
          authorName,
          authorRole,
          authorBio,
          authorImage,
          authorLinkedIn,
          metaTitle: metaTitle || title.slice(0, 60),
          metaDescription: metaDescription || (excerpt || title).slice(0, 160),
          keywords,
          canonicalUrl,
          ogImage: ogImage || bannerImage,
          noIndex,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not save blog post.');
        setSaving(false);
        return;
      }

      setStatus(finalStatus);
      setNotice(finalStatus === 'PUBLISHED' ? 'Post published live!' : 'Draft saved!');
      if (onSaved) {
        onSaved(data.post);
      } else if (!isEdit && data.post?.id) {
        router.push(`/admin/blogs/edit/${data.post.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setError('Network error while saving post.');
    } finally {
      setSaving(false);
    }
  };

  const effectiveMetaTitle = metaTitle || title || 'Article Title | SapCod Innovation Lab';
  const effectiveMetaDesc =
    metaDescription || excerpt || 'Read SapCod engineering and AI growth insights.';
  const metaTitleLen = effectiveMetaTitle.length;
  const metaDescLen = effectiveMetaDesc.length;
  const readTime = calculateReadTime(content);

  return (
    <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '24px 20px 60px' }}>
      {/* Top Action Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
          padding: '14px 18px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg, #0B5D6B 0%, #093540 100%)',
          color: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '8px',
                border: 'none',
                background: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={14} /> All Blogs
            </button>
          ) : (
            <Link
              href="/admin/blogs"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <ArrowLeft size={14} /> All Blogs
            </Link>
          )}
          <div>
            <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
              {isEdit ? 'Edit Blog Article' : 'Create New SEO Blog Article'}
            </h1>
            <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>
              Est. Read Time: {readTime} min • Status: <strong>{status}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {slug && status === 'PUBLISHED' && (
            <Link
              href={`/blog/${slug}`}
              target="_blank"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '8px 14px',
                borderRadius: '9px',
                background: 'rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              <Eye size={14} /> View Live
            </Link>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPost('DRAFT')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 15px',
              borderRadius: '9px',
              border: '1px solid rgba(255,255,255,0.3)',
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Save size={14} /> Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitPost('PUBLISHED')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '9px',
              border: 'none',
              background: '#059669',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <Globe size={14} /> {saving ? 'Saving...' : 'Publish Live'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, marginBottom: '16px' }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, marginBottom: '16px' }}>
          {notice}
        </div>
      )}

      {/* 2-Column Editor Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
        {/* Left: Core Article Content */}
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', display: 'grid', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '5px' }}>
                ARTICLE TITLE (H1) *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. How SEBI RAs Can Automate Compliance With 0% Revenue Share"
                style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '1.08rem', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '5px' }}>
                SHORT EXCERPT / SUMMARY *
              </label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Compelling 1–2 line summary displayed on /blog cards..."
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '0.88rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '6px' }}>
                RICH CONTENT (H2 / H3 HEADINGS AUTO-BUILD FLOATING TOC) *
              </label>
              <BlogRichEditor value={content} onChange={setContent} />
            </div>
          </div>
        </div>

        {/* Right: Banner, Taxonomy, SEO SERP Preview & Author */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          {/* Banner & Taxonomy */}
          <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800 }}>Banner &amp; Taxonomy</h3>

            {bannerImage && (
              <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#071015', borderRadius: '10px', border: '1px solid #E2ECEF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img
                  src={bannerImage}
                  alt={bannerAlt || 'Banner preview'}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                BANNER IMAGE URL OR UPLOAD
              </label>
              <input
                type="text"
                value={bannerImage}
                onChange={(e) => setBannerImage(e.target.value)}
                placeholder="/assets/sapcod-founder-banner.jpg"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box', marginBottom: '6px' }}
              />
              <input type="file" accept="image/*" onChange={handleBannerUpload} style={{ fontSize: '0.74rem' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                BANNER ALT TEXT (SEO)
              </label>
              <input
                type="text"
                value={bannerAlt}
                onChange={(e) => setBannerAlt(e.target.value)}
                placeholder="Descriptive alt text for Google Images"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                CATEGORY
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem', fontWeight: 600, marginBottom: '6px' }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  placeholder="New category name..."
                  style={{ flex: 1, padding: '6px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.78rem' }}
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  style={{ padding: '6px 11px', borderRadius: '7px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}
                >
                  + Category
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                TAGS
              </label>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Add tag & press Enter"
                  style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                />
                <button type="button" onClick={addTag} style={{ padding: '7px 12px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                  Add
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {tags.map((t) => (
                  <span
                    key={t}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 700 }}
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => setTags(tags.filter((x) => x !== t))}
                      style={{ border: 'none', background: 'transparent', color: '#0B5D6B', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Dedicated SEO Panel + Live Google SERP Preview */}
          <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={16} color="#0B5D6B" />
              <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800 }}>SEO &amp; Google SERP Preview</h3>
            </div>

            {/* Live SERP Preview */}
            <div style={{ padding: '12px', borderRadius: '10px', background: '#FFFFFF', border: '1px solid #E2ECEF' }}>
              <div style={{ fontSize: '0.7rem', color: '#475569', marginBottom: '2px' }}>
                https://sapcod.com/blog/{slug || 'your-post-slug'}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1a0dab', lineHeight: 1.3, marginBottom: '4px' }}>
                {effectiveMetaTitle}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#4d5156', lineHeight: 1.45 }}>
                {effectiveMetaDesc}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 800, marginBottom: '4px' }}>
                <span style={{ color: '#0B5D6B' }}>META TITLE</span>
                <span style={{ color: metaTitleLen >= 45 && metaTitleLen <= 60 ? '#059669' : '#D97706' }}>
                  {metaTitleLen} / 60 chars
                </span>
              </div>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="50–60 characters recommended"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 800, marginBottom: '4px' }}>
                <span style={{ color: '#0B5D6B' }}>META DESCRIPTION</span>
                <span style={{ color: metaDescLen >= 130 && metaDescLen <= 160 ? '#059669' : '#D97706' }}>
                  {metaDescLen} / 160 chars
                </span>
              </div>
              <textarea
                rows={3}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="140–160 characters recommended"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                URL SLUG
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugifyTitle(e.target.value));
                }}
                placeholder="auto-generated-from-title"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                FOCUS KEYWORDS (COMMA-SEPARATED)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="SEBI RA software, algo trading, n8n"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                CANONICAL URL (OPTIONAL)
              </label>
              <input
                type="url"
                value={canonicalUrl}
                onChange={(e) => setCanonicalUrl(e.target.value)}
                placeholder="https://sapcod.com/blog/..."
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
              <input type="checkbox" checked={noIndex} onChange={(e) => setNoIndex(e.target.checked)} />
              Set No-Index (hide from search engines)
            </label>
          </div>

          {/* Author Info */}
          <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800 }}>Author Details</h3>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Author Name"
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
            />
            <input
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Author Role"
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', boxSizing: 'border-box' }}
            />
            <textarea
              rows={2}
              value={authorBio}
              onChange={(e) => setAuthorBio(e.target.value)}
              placeholder="Short Author Bio"
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
            <input
              type="text"
              value={authorImage}
              onChange={(e) => setAuthorImage(e.target.value)}
              placeholder="Author Avatar URL"
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
            <input
              type="url"
              value={authorLinkedIn}
              onChange={(e) => setAuthorLinkedIn(e.target.value)}
              placeholder="Author LinkedIn URL"
              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
