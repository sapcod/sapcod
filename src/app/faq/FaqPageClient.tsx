'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import {
  ALL_FAQS,
  FAQ_CATEGORIES,
  FaqCategoryId,
} from '@/lib/faq-data';

export default function FaqPageClient() {
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [appointmentOpen, setAppointmentOpen] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return FAQ_CATEGORIES.filter((cat) => activeCategory === 'all' || cat.id === activeCategory)
      .map((cat) => {
        const items = ALL_FAQS.filter((item) => {
          if (item.category !== cat.id) return false;
          if (!normalizedQuery) return true;
          return (
            item.question.toLowerCase().includes(normalizedQuery) ||
            item.shortAnswer.toLowerCase().includes(normalizedQuery) ||
            cat.label.toLowerCase().includes(normalizedQuery)
          );
        });
        return { ...cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [activeCategory, normalizedQuery]);

  const totalVisible = filteredCategories.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <>
      <Header
        onOpenAppointment={() => setAppointmentOpen(true)}
        onOpenQuote={() => {
          window.location.href = '/#quote-form';
        }}
      />

      <main className="faq-page-main">
        {/* Hero */}
        <section className="faq-page-hero">
          <div className="container">
            <nav aria-label="Breadcrumb" className="faq-breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">FAQ</span>
            </nav>

            <div className="faq-v2-chip">
              <i className="fas fa-circle-question"></i> Complete Knowledge Base • {ALL_FAQS.length} Short Answers
            </div>

            <h1 className="faq-page-h1">
              Frequently Asked <span className="t-grad">Questions</span>
            </h1>

            <p className="faq-page-lead">
              Clear, short answers for every SapCod service, feature, policy, and workflow — covering
              SEBI RA/IA software, AI agents, algo trading, n8n automation, SaaS MVPs, pricing, security,
              and our partner program.
            </p>

            {/* Quick Summary / TL;DR for AEO */}
            <div className="faq-tldr-box" role="note" aria-label="Quick Summary">
              <strong>Quick Summary:</strong> SapCod Innovation Lab (New Delhi, India) builds 0%-commission
              SEBI RA/IA automation, sub-80ms algo trading bridges, Hinglish AI voice bots, self-hosted
              n8n workflows, custom ERPs, and 30-day Next.js SaaS MVPs with 100% client IP ownership.
            </div>

            {/* Search */}
            <div className="faq-v2-search-wrap" style={{ marginTop: '24px', marginBottom: '18px' }}>
              <input
                type="search"
                className="faq-v2-search"
                aria-label="Search all FAQs"
                placeholder="Search any topic... (e.g. SEBI, commission, KYC, algo, n8n, pricing, NDA, GEO)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <i className="fas fa-search faq-v2-search-icon"></i>
            </div>

            {/* Category Filter Pills */}
            <div className="faq-v2-categories" role="tablist" aria-label="FAQ categories">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                className={`faq-v2-cat-pill ${activeCategory === 'all' ? 'active' : ''}`}
                onClick={() => setActiveCategory('all')}
              >
                <i className="fas fa-layer-group"></i> All Topics
                <span className="cat-count">{ALL_FAQS.length}</span>
              </button>
              {FAQ_CATEGORIES.map((cat) => {
                const count = ALL_FAQS.filter((f) => f.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat.id}
                    className={`faq-v2-cat-pill ${activeCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    <i className={cat.icon}></i> {cat.shortLabel}
                    <span className="cat-count">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="faq-result-meta">
              Showing <strong>{totalVisible}</strong> of {ALL_FAQS.length} verified answers • Last updated December 2026
            </div>
          </div>
        </section>

        {/* Quick Jump Index */}
        {activeCategory === 'all' && !normalizedQuery && (
          <section className="container" aria-label="Jump to category" style={{ marginBottom: '32px' }}>
            <div className="faq-toc-grid">
              {FAQ_CATEGORIES.map((cat, idx) => {
                const count = ALL_FAQS.filter((f) => f.category === cat.id).length;
                return (
                  <a key={cat.id} href={`#${cat.id}`} className="faq-toc-card">
                    <span className="faq-toc-num">{String(idx + 1).padStart(2, '0')}</span>
                    <div>
                      <div className="faq-toc-title">{cat.label}</div>
                      <div className="faq-toc-sub">{count} quick answers</div>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Categorized Visible Q&A Sections (SSR-friendly for Google & AI engines) */}
        <section className="container faq-groups-wrap">
          {filteredCategories.length === 0 ? (
            <div className="faq-v2-no-results" style={{ display: 'block' }}>
              <p>
                No answers matched &ldquo;{searchQuery}&rdquo;.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0B5D6B',
                    textDecoration: 'underline',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Reset filters
                </button>{' '}
                or{' '}
                <button
                  type="button"
                  onClick={() => setAppointmentOpen(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0B5D6B',
                    textDecoration: 'underline',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  book a quick call
                </button>
                .
              </p>
            </div>
          ) : (
            filteredCategories.map((group) => (
              <div key={group.id} id={group.id} className="faq-group-section">
                <div className="faq-group-header">
                  <div className="faq-group-icon">
                    <i className={group.icon}></i>
                  </div>
                  <div>
                    <h2>{group.label}</h2>
                    <p>{group.description}</p>
                  </div>
                </div>

                <div className="faq-qa-grid">
                  {group.items.map((faq) => (
                    <article key={faq.id} id={faq.slug} className="faq-qa-card">
                      <div className="faq-qa-card-head">
                        <span className={`faq-v2-q-icon ${faq.iconClass}`} aria-hidden="true">
                          <i className={faq.icon}></i>
                        </span>
                        <h3>
                          <a href={`#${faq.slug}`}>{faq.question}</a>
                        </h3>
                      </div>
                      <p className="faq-qa-answer">{faq.shortAnswer}</p>
                    </article>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>

        {/* Bottom CTA */}
        <section className="container" style={{ paddingBottom: '72px' }}>
          <div className="faq-bottom-cta">
            <div>
              <h2>Need a direct answer for your exact project?</h2>
              <p>
                Book a 15-minute strategy call in your timezone or request a custom quote — we respond
                within 2 business hours.
              </p>
            </div>
            <div className="faq-bottom-cta-actions">
              <button
                type="button"
                className="faq-cta-primary"
                onClick={() => setAppointmentOpen(true)}
              >
                <i className="fas fa-calendar-check"></i> Book Strategy Call
              </button>
              <Link href="/#quote-form" className="faq-cta-secondary">
                <i className="fas fa-file-invoice"></i> Request Quote
              </Link>
              <Link href="/services" className="faq-cta-secondary">
                <i className="fas fa-cubes"></i> Explore Services
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <AppointmentModal isOpen={appointmentOpen} onClose={() => setAppointmentOpen(false)} />

      <style jsx>{`
        .faq-page-main {
          padding-top: 96px;
          min-height: 85vh;
        }
        .faq-page-hero {
          padding: 24px 0 28px;
          text-align: center;
        }
        .faq-breadcrumb {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--text-muted, #64748b);
          margin-bottom: 14px;
        }
        .faq-breadcrumb a {
          color: #0b5d6b;
          text-decoration: none;
        }
        .faq-page-h1 {
          font-size: clamp(2rem, 4.4vw, 3.2rem);
          font-weight: 900;
          line-height: 1.12;
          margin: 10px 0 12px;
          letter-spacing: -0.025em;
          color: var(--text-main, #0f172a);
        }
        .faq-page-lead {
          max-width: 720px;
          margin: 0 auto 18px;
          font-size: 1rem;
          line-height: 1.65;
          color: var(--text-muted, #475569);
        }
        .faq-tldr-box {
          max-width: 820px;
          margin: 0 auto;
          padding: 13px 18px;
          border-radius: 12px;
          background: rgba(11, 93, 107, 0.08);
          border: 1px solid rgba(11, 93, 107, 0.22);
          color: var(--text-main, #0f172a);
          font-size: 0.9rem;
          line-height: 1.55;
          text-align: left;
        }
        .faq-result-meta {
          margin-top: 12px;
          font-size: 0.82rem;
          color: var(--text-muted, #64748b);
        }
        .faq-toc-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
          gap: 10px;
        }
        .faq-toc-card {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 14px;
          border-radius: 12px;
          background: var(--bg-card, #ffffff);
          border: 1px solid rgba(11, 93, 107, 0.16);
          text-decoration: none;
          color: var(--text-main, #0f172a);
          transition: transform 0.18s ease, border-color 0.18s ease;
        }
        .faq-toc-card:hover {
          transform: translateY(-2px);
          border-color: #0b5d6b;
        }
        .faq-toc-num {
          font-size: 0.72rem;
          font-weight: 800;
          color: #0b5d6b;
          background: rgba(11, 93, 107, 0.1);
          padding: 4px 7px;
          border-radius: 8px;
        }
        .faq-toc-title {
          font-size: 0.84rem;
          font-weight: 700;
          line-height: 1.25;
        }
        .faq-toc-sub {
          font-size: 0.72rem;
          color: var(--text-muted, #64748b);
        }
        .faq-groups-wrap {
          display: flex;
          flex-direction: column;
          gap: 36px;
          padding-bottom: 48px;
        }
        .faq-group-section {
          scroll-margin-top: 96px;
        }
        .faq-group-header {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(11, 93, 107, 0.16);
        }
        .faq-group-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: linear-gradient(135deg, #0b5d6b, #0e7485);
          color: #ffffff;
          display: grid;
          place-items: center;
          font-size: 1rem;
          flex-shrink: 0;
        }
        .faq-group-header h2 {
          margin: 0;
          font-size: 1.35rem;
          font-weight: 800;
          color: var(--text-main, #0f172a);
        }
        .faq-group-header p {
          margin: 2px 0 0;
          font-size: 0.86rem;
          color: var(--text-muted, #64748b);
        }
        .faq-qa-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
          gap: 14px;
        }
        .faq-qa-card {
          scroll-margin-top: 96px;
          padding: 18px 20px;
          border-radius: 14px;
          background: var(--bg-card, #ffffff);
          border: 1px solid rgba(11, 93, 107, 0.14);
          box-shadow: 0 8px 24px -18px rgba(15, 23, 42, 0.16);
        }
        .faq-qa-card-head {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 10px;
        }
        .faq-qa-card-head h3 {
          margin: 0;
          font-size: 0.98rem;
          font-weight: 700;
          line-height: 1.35;
          color: var(--text-main, #0f172a);
        }
        .faq-qa-card-head h3 a {
          color: inherit;
          text-decoration: none;
        }
        .faq-qa-card-head h3 a:hover {
          color: #0b5d6b;
        }
        .faq-qa-answer {
          margin: 0;
          padding-left: 44px;
          font-size: 0.9rem;
          line-height: 1.6;
          color: var(--text-muted, #475569);
        }
        .faq-bottom-cta {
          padding: 28px 30px;
          border-radius: 20px;
          background: linear-gradient(135deg, #0b5d6b 0%, #0f172a 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 18px;
        }
        .faq-bottom-cta h2 {
          margin: 0 0 6px;
          font-size: 1.4rem;
          font-weight: 800;
          color: #ffffff;
        }
        .faq-bottom-cta p {
          margin: 0;
          font-size: 0.9rem;
          color: #cbd5e1;
          max-width: 520px;
        }
        .faq-bottom-cta-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
        .faq-cta-primary,
        .faq-cta-secondary {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 11px 18px;
          border-radius: 10px;
          font-size: 0.86rem;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          border: none;
        }
        .faq-cta-primary {
          background: #45c4d6;
          color: #0f172a;
        }
        .faq-cta-secondary {
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.25);
        }
        @media (max-width: 640px) {
          .faq-qa-answer {
            padding-left: 0;
          }
          .faq-bottom-cta {
            padding: 22px 20px;
          }
        }
      `}</style>
    </>
  );
}
