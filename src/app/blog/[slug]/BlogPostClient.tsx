'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Globe,
  Layers,
  MessageCircle,
  Server,
  Share2,
  ShieldCheck,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import InlineToc from '@/components/blog/InlineToc';
import PostReadingBar from '@/components/blog/PostReadingBar';
import { useBookingModal } from '@/components/BookingModal';
import { CONVERSION_CONFIG } from '@/config/conversion';
import type { TocHeading } from '@/lib/blog-utils';

interface BlogPostDetail {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  bannerImage?: string | null;
  bannerAlt?: string | null;
  category: string;
  tags: string[];
  readTime: number;
  publishedAt?: string | null;
  createdAt: string;
  authorName: string;
  authorRole: string;
  authorBio?: string | null;
  authorImage?: string | null;
  authorLinkedIn?: string | null;
}

interface RelatedPostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  bannerImage?: string | null;
  bannerAlt?: string | null;
  category: string;
  readTime: number;
  publishedAt?: string | null;
  createdAt: string;
}

const SAPCOD_SERVICES_DIR = [
  {
    label: 'Custom Algo Trading & Bridges',
    href: '/services/auto-trading-strategy',
    icon: <TrendingUp size={15} color="#0B5D6B" />,
  },
  {
    label: 'Applied AI & Hinglish Voice Bots',
    href: '/services/ai-integration-agents',
    icon: <Bot size={15} color="#0B5D6B" />,
  },
  {
    label: 'n8n Workflow Automation (Zero Zapier Fees)',
    href: '/services/workflow-automation',
    icon: <Workflow size={15} color="#0B5D6B" />,
  },
  {
    label: 'Web & 30-Day SaaS MVP',
    href: '/services/web-saas-development',
    icon: <Globe size={15} color="#0B5D6B" />,
  },
  {
    label: 'Custom Core Software & ERP',
    href: '/services/custom-core-software',
    icon: <Server size={15} color="#0B5D6B" />,
  },
  {
    label: 'AI Growth Marketing & GEO',
    href: '/services/digital-marketing-branding',
    icon: <Layers size={15} color="#0B5D6B" />,
  },
];

export default function BlogPostClient({
  post,
  processedHtml,
  toc,
  relatedPosts,
}: {
  post: BlogPostDetail;
  processedHtml: string;
  toc: TocHeading[];
  relatedPosts: RelatedPostItem[];
}) {
  const { openBookingModal } = useBookingModal();
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const shareUrl = `https://sapcod.com/blog/${post.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(post.title);
  const pubDate = new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handleCopy = () => {
    const url = typeof window !== 'undefined' ? window.location.href : shareUrl;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const whatsappDirectUrl = `https://wa.me/${CONVERSION_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    `Hi SapCod, I just read "${post.title}" and would like to discuss a custom solution.`
  )}`;

  return (
    <>
      <PostReadingBar
        title={post.title}
        readTime={post.readTime}
        headings={toc}
        progress={progress}
      />

      <Header
        onOpenAppointment={openBookingModal}
        onOpenQuote={() => {
          window.location.href = '/#quote-form';
        }}
      />

      <main className="blog-detail-main">
        <div className="blog-post-container">
          <div className="blog-post-layout">
            {/* LEFT COLUMN: Complete Blog Post & Engagement */}
            <article style={{ minWidth: 0 }}>
              {/* Modern Editorial Hero Card */}
              <header className="blog-detail-hero-card">
                {/* Breadcrumbs & Meta Top Row */}
                <div className="blog-detail-top-row">
                  <nav aria-label="Breadcrumb" className="blog-detail-breadcrumbs">
                    <Link href="/">Home</Link>
                    <ChevronRight size={13} />
                    <Link href="/blog">Blog</Link>
                    <ChevronRight size={13} />
                    <span>{post.category}</span>
                  </nav>

                  <span className="blog-detail-read-pill">
                    <Clock size={13} /> {post.readTime} min read
                  </span>
                </div>

                {/* Category Badge */}
                <div style={{ marginBottom: '12px' }}>
                  <span className="blog-detail-category-pill">{post.category}</span>
                </div>

                {/* H1 Title */}
                <h1 className="blog-detail-h1">{post.title}</h1>

                {/* Executive Summary / Excerpt */}
                {post.excerpt && (
                  <p className="blog-detail-excerpt">{post.excerpt}</p>
                )}

                {/* Author Mini-Bar */}
                <div className="blog-detail-author-bar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                    <img
                      src={post.authorImage || '/assets/founder-sanjeev.jpg'}
                      alt={post.authorName}
                      className="blog-detail-author-avatar"
                    />
                    <div>
                      <div className="blog-detail-author-name">{post.authorName}</div>
                      <div className="blog-detail-author-meta">
                        {post.authorRole} • Published {pubDate}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="blog-detail-quick-share"
                  >
                    {copied ? <Check size={13} /> : <Share2 size={13} />}
                    {copied ? 'Link Copied' : 'Share'}
                  </button>
                </div>
              </header>

              {/* Full-Width Rounded Banner Image (Full Uncropped View) */}
              {post.bannerImage && (
                <div className="blog-detail-banner-frame">
                  <img
                    src={post.bannerImage}
                    alt={post.bannerAlt || post.title}
                    className="blog-detail-banner-img"
                  />
                </div>
              )}

              {/* Dynamic In-Post Table of Contents */}
              <InlineToc headings={toc} progress={progress} />

              {/* Post Body */}
              <div
                className="blog-prose blog-detail-prose"
                dangerouslySetInnerHTML={{ __html: processedHtml }}
              />

              {/* Inline Share & Topic Tags Bar */}
              <div
                style={{
                  marginTop: '34px',
                  padding: '18px 20px',
                  borderRadius: '16px',
                  background: 'var(--surface-muted, #F4FAFB)',
                  border: '1px solid var(--surface-border, #E2ECEF)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog?q=${encodeURIComponent(tag)}`}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: 'var(--surface-card, #FFFFFF)',
                        border: '1px solid var(--surface-border, #CBD5E1)',
                        color: '#0B5D6B',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted, #64748B)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Share2 size={13} /> Share:
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: '6px 11px', borderRadius: '8px', background: '#25D366', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 700, textDecoration: 'none' }}
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: '6px 11px', borderRadius: '8px', background: '#0A66C2', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 700, textDecoration: 'none' }}
                  >
                    LinkedIn
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: '6px 11px', borderRadius: '8px', background: '#0F172A', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 700, textDecoration: 'none' }}
                  >
                    X
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '6px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--surface-border, #CBD5E1)',
                      background: 'var(--surface-card, #FFFFFF)',
                      color: copied ? '#059669' : 'var(--text-main, #0F172A)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>

              {/* Author Box */}
              <div
                style={{
                  marginTop: '24px',
                  padding: '22px',
                  borderRadius: '18px',
                  background: 'var(--surface-card, #FFFFFF)',
                  border: '1px solid var(--surface-border, #E2ECEF)',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <img
                  src={post.authorImage || '/assets/founder-sanjeev.jpg'}
                  alt={post.authorName}
                  style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #45C4D6' }}
                />
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>{post.authorName}</div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0B5D6B' }}>{post.authorRole}</div>
                    </div>
                    {post.authorLinkedIn && (
                      <a
                        href={post.authorLinkedIn}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ padding: '6px 12px', borderRadius: '8px', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none' }}
                      >
                        Connect on LinkedIn →
                      </a>
                    )}
                  </div>
                  {post.authorBio && (
                    <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--text-muted, #475569)', lineHeight: 1.55 }}>
                      {post.authorBio}
                    </p>
                  )}
                </div>
              </div>

              {/* Related Posts */}
              {relatedPosts.length > 0 && (
                <section style={{ marginTop: '42px' }}>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0 0 18px' }}>
                    Related Engineering &amp; Growth Articles
                  </h2>
                  <div className="blog-grid-3">
                    {relatedPosts.map((rp) => (
                      <Link key={rp.id} href={`/blog/${rp.slug}`} className="blog-card">
                        <div style={{ aspectRatio: '16 / 9', width: '100%', background: '#071015', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                          <img
                            src={rp.bannerImage || '/assets/sapcod-founder-banner.jpg'}
                            alt={rp.bannerAlt || rp.title}
                            loading="lazy"
                            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                          />
                        </div>
                        <div style={{ padding: '14px 16px', display: 'grid', gap: '8px' }}>
                          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0B5D6B' }}>{rp.category} • {rp.readTime} min</span>
                          <div style={{ fontSize: '0.92rem', fontWeight: 800, lineHeight: 1.35 }}>{rp.title}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </article>

            {/* RIGHT COLUMN: Sticky SapCod Services & Products Sidebar */}
            <aside className="blog-sidebar-sticky">
              {/* Card 1: Flagship Product Spotlight */}
              <div
                style={{
                  padding: '20px',
                  borderRadius: '18px',
                  background: 'linear-gradient(145deg, #0B5D6B 0%, #093540 100%)',
                  color: '#FFFFFF',
                  boxShadow: '0 18px 36px -14px rgba(11, 93, 107, 0.45)',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: 'rgba(69, 196, 214, 0.2)',
                    color: '#45C4D6',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    marginBottom: '10px',
                  }}
                >
                  <ShieldCheck size={13} /> 0% REVENUE SHARE
                </span>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF' }}>
                  SEBI RA / IA Automation Suite
                </h3>
                <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'rgba(226, 236, 239, 0.9)', lineHeight: 1.55 }}>
                  Automate CVL KRA, Digio eSign, WhatsApp/Telegram alerts &amp; 5-year SEBI audit trails.
                </p>
                <Link
                  href="/sebi-ra-ia-automation"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    color: '#0B5D6B',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                  }}
                >
                  Explore RA/IA Software <ArrowRight size={14} />
                </Link>
              </div>

              {/* Card 2: SapCod Services Directory */}
              <div
                style={{
                  padding: '18px',
                  borderRadius: '18px',
                  background: 'var(--surface-card, #FFFFFF)',
                  border: '1px solid var(--surface-border, #E2ECEF)',
                }}
              >
                <h3 style={{ margin: '0 0 12px', fontSize: '0.96rem', fontWeight: 800 }}>
                  SapCod Engineering Services
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {SAPCOD_SERVICES_DIR.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '9px 11px',
                        borderRadius: '10px',
                        background: 'var(--surface-muted, #F4FAFB)',
                        border: '1px solid var(--surface-border, #E2ECEF)',
                        color: 'var(--text-main, #0F172A)',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        {item.icon}
                        {item.label}
                      </span>
                      <ChevronRight size={14} color="#64748B" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Card 3: Instant Consultation CTA */}
              <div
                style={{
                  padding: '20px',
                  borderRadius: '18px',
                  background: 'var(--surface-muted, #F4FAFB)',
                  border: '1px solid #C5ECF2',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Need a Custom Solution?</h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted, #475569)', lineHeight: 1.5 }}>
                  Speak directly with our lead architect for a 15-minute scope &amp; ROI blueprint.
                </p>
                <button
                  type="button"
                  onClick={openBookingModal}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0B5D6B',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <Calendar size={15} /> Book a Free 15-Min Call
                </button>
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: '#25D366',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    textDecoration: 'none',
                    boxSizing: 'border-box',
                  }}
                >
                  <MessageCircle size={15} /> Chat on WhatsApp
                </a>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
