'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, Search } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import { BLOG_CATEGORIES } from '@/lib/blog-utils';

export interface BlogListItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  bannerImage?: string | null;
  bannerAlt?: string | null;
  category: string;
  tags: string[];
  readTime: number;
  publishedAt?: string | Date | null;
  createdAt: string | Date;
  authorName: string;
}

const POSTS_PER_PAGE = 6;

export default function BlogHubClient({
  initialPosts,
  categories,
}: {
  initialPosts: BlogListItem[];
  categories?: string[];
}) {
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [page, setPage] = useState(1);
  const categoryList = categories && categories.length > 0 ? categories : [...BLOG_CATEGORIES];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialPosts.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [initialPosts, search, activeCategory]);

  const showFeatured = activeCategory === 'All' && !search.trim() && page === 1 && filtered.length > 0;
  const featured = showFeatured ? filtered[0] : null;
  const gridPool = showFeatured ? filtered.slice(1) : filtered;
  const totalPages = Math.max(1, Math.ceil(gridPool.length / POSTS_PER_PAGE));
  const paginatedPosts = gridPool.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);

  const formatDate = (d?: string | Date | null) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  return (
    <>
      <Header
        onOpenAppointment={() => setAppointmentOpen(true)}
        onOpenQuote={() => {
          window.location.href = '/#quote-form';
        }}
      />

      <main style={{ minHeight: '85vh' }}>
        {/* Editorial Hero */}
        <section className="blog-hub-hero">
          <div className="blog-hub-container" style={{ textAlign: 'center' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '6px 14px',
                borderRadius: '999px',
                background: '#E6F7FA',
                border: '1px solid #C5ECF2',
                color: '#0B5D6B',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '12px',
              }}
            >
              SAPCOD KNOWLEDGE HUB
            </span>
            <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 900, margin: '0 auto 12px', maxWidth: '780px', lineHeight: 1.15, letterSpacing: '-0.03em' }}>
              SapCod Engineering &amp; Growth Insights
            </h1>
            <p style={{ fontSize: '1.02rem', color: 'var(--text-muted, #475569)', maxWidth: '640px', margin: '0 auto 24px', lineHeight: 1.6 }}>
              Deep technical playbooks on SEBI RA/IA automation, sub-80ms algo trading systems, self-hosted n8n pipelines, and AI growth engineering.
            </p>

            {/* Search Bar */}
            <div style={{ maxWidth: '520px', margin: '0 auto 22px', position: 'relative' }}>
              <Search size={17} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles, topics, SEBI, n8n, algo trading..."
                style={{
                  width: '100%',
                  padding: '12px 16px 12px 42px',
                  borderRadius: '999px',
                  border: '1px solid var(--surface-border, #CBD5E1)',
                  background: 'var(--surface-card, #FFFFFF)',
                  color: 'var(--text-main, #0F172A)',
                  fontSize: '0.92rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>

            {/* Category Filter Pills */}
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px' }}>
              {['All', ...categoryList].map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      setPage(1);
                    }}
                    style={{
                      padding: '7px 15px',
                      borderRadius: '999px',
                      border: active ? '1.5px solid #0B5D6B' : '1px solid var(--surface-border, #CBD5E1)',
                      background: active ? '#0B5D6B' : 'var(--surface-card, #FFFFFF)',
                      color: active ? '#FFFFFF' : 'var(--text-main, #0F172A)',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Featured + Grid */}
        <section style={{ padding: '44px 0 72px' }}>
          <div className="blog-hub-container" style={{ display: 'flex', flexDirection: 'column', gap: '34px' }}>
            {featured && (
              <Link href={`/blog/${featured.slug}`} className="blog-featured-card">
                <div style={{ background: '#071015', display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: '16 / 9', width: '100%' }}>
                  <img
                    src={featured.bannerImage || '/assets/sapcod-founder-banner.jpg'}
                    alt={featured.bannerAlt || featured.title}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                </div>
                <div style={{ padding: '28px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800 }}>
                      FEATURED • {featured.category}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748B)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={13} /> {featured.readTime} min read
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 'clamp(1.4rem, 2.3vw, 1.9rem)', fontWeight: 900, lineHeight: 1.25 }}>
                    {featured.title}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--text-muted, #475569)', lineHeight: 1.6 }}>
                    {featured.excerpt}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748B)' }}>
                      By <strong>{featured.authorName}</strong> • {formatDate(featured.publishedAt || featured.createdAt)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#0B5D6B', fontWeight: 800, fontSize: '0.86rem' }}>
                      Read Article <ArrowRight size={15} />
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {paginatedPosts.length === 0 && !featured ? (
              <div style={{ textAlign: 'center', padding: '50px 20px' }}>
                <h3>No matching articles found</h3>
                <p style={{ color: 'var(--text-muted, #64748B)' }}>Try clearing your search or selecting another category.</p>
              </div>
            ) : (
              <div className="blog-grid-3">
                {paginatedPosts.map((post) => (
                  <Link key={post.id} href={`/blog/${post.slug}`} className="blog-card">
                    <div style={{ aspectRatio: '16 / 9', width: '100%', background: '#071015', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      <img
                        src={post.bannerImage || '/assets/sapcod-founder-banner.jpg'}
                        alt={post.bannerAlt || post.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                      />
                    </div>
                    <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.7rem', fontWeight: 800 }}>
                          {post.category}
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted, #64748B)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} /> {post.readTime} min
                        </span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, lineHeight: 1.35 }}>
                        {post.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted, #475569)', lineHeight: 1.55, flex: 1 }}>
                        {post.excerpt}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--surface-border, #E2ECEF)', fontSize: '0.76rem', color: 'var(--text-muted, #64748B)' }}>
                        <span>{formatDate(post.publishedAt || post.createdAt)}</span>
                        <span style={{ color: '#0B5D6B', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Read <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '8px' }}>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => {
                      setPage(pNum);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '9px',
                      border: page === pNum ? 'none' : '1px solid var(--surface-border, #CBD5E1)',
                      background: page === pNum ? '#0B5D6B' : 'var(--surface-card, #FFFFFF)',
                      color: page === pNum ? '#FFFFFF' : 'var(--text-main, #0F172A)',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {pNum}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
      <AppointmentModal isOpen={appointmentOpen} onClose={() => setAppointmentOpen(false)} />
    </>
  );
}
