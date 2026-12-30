'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ALL_FAQS, HOME_FEATURED_FAQS } from '@/lib/faq-data';

interface FaqProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

export default function Faq({ onOpenAppointment, onOpenQuote }: FaqProps) {
  const [activeCategory, setActiveCategory] = useState<string>('sebi-ra-ia');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openItemIds, setOpenItemIds] = useState<number[]>([HOME_FEATURED_FAQS[0]?.id ?? 6]);

  const toggleItem = (id: number) => {
    if (openItemIds.includes(id)) {
      setOpenItemIds(openItemIds.filter((item) => item !== id));
    } else {
      setOpenItemIds([...openItemIds, id]);
    }
  };

  const filteredFaqs = HOME_FEATURED_FAQS.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.homeCategory === activeCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.shortAnswer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryCount = (category: string) => {
    if (category === 'all') return HOME_FEATURED_FAQS.length;
    return HOME_FEATURED_FAQS.filter((i) => i.homeCategory === category).length;
  };

  return (
    <section className="sapcod-faq-v2" id="faq">
      <div className="container">
        {/* Header */}
        <div className="faq-v2-header">
          <div className="faq-v2-chip">
            <i className="fas fa-circle-question"></i> Frequently Asked Questions
          </div>
          <h2 className="faq-v2-title">
            Engineering &amp; Engagement <span className="t-grad">FAQ</span>
          </h2>
          <p className="faq-v2-subtitle">
            Short, clear answers on delivery cycles, SEBI RA/IA automation, broker latency, IP
            ownership, pricing, and client portal governance.
          </p>
        </div>

        {/* Search Bar */}
        <div className="faq-v2-search-wrap">
          <input
            type="text"
            className="faq-v2-search"
            placeholder="Search questions... (e.g. trading, SEBI RA/IA, pricing, AI, SLA, timeline, IP)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <i className="fas fa-search faq-v2-search-icon"></i>
        </div>

        {/* Category Pills */}
        <div className="faq-v2-categories">
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'sebi-ra-ia' ? 'active' : ''}`}
            onClick={() => setActiveCategory('sebi-ra-ia')}
          >
            <i className="fas fa-file-shield"></i> SEBI RA / IA
            <span className="cat-count">{getCategoryCount('sebi-ra-ia')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'services' ? 'active' : ''}`}
            onClick={() => setActiveCategory('services')}
          >
            <i className="fas fa-code"></i> Web, ERP &amp; GEO
            <span className="cat-count">{getCategoryCount('services')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'ai-trading' ? 'active' : ''}`}
            onClick={() => setActiveCategory('ai-trading')}
          >
            <i className="fas fa-robot"></i> AI &amp; Algo Trading
            <span className="cat-count">{getCategoryCount('ai-trading')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'pricing-process' ? 'active' : ''}`}
            onClick={() => setActiveCategory('pricing-process')}
          >
            <i className="fas fa-coins"></i> Pricing &amp; Booking
            <span className="cat-count">{getCategoryCount('pricing-process')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'security-support' ? 'active' : ''}`}
            onClick={() => setActiveCategory('security-support')}
          >
            <i className="fas fa-shield-alt"></i> Security &amp; Portal SLA
            <span className="cat-count">{getCategoryCount('security-support')}</span>
          </button>
        </div>

        {/* No Results Fallback */}
        {filteredFaqs.length === 0 && (
          <div className="faq-v2-no-results" style={{ display: 'block' }}>
            <p>
              No questions found matching &quot;{searchQuery}&quot;. Browse our{' '}
              <Link href="/faq" style={{ color: '#0B5D6B', fontWeight: 700, textDecoration: 'underline' }}>
                full {ALL_FAQS.length}-question FAQ page
              </Link>{' '}
              or{' '}
              <button
                type="button"
                onClick={onOpenAppointment}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0B5D6B',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                schedule an appointment
              </button>
              .
            </p>
          </div>
        )}

        {/* Two Column Layout */}
        <div className="faq-v2-main">
          {/* Left: Accordion List */}
          <div className="faq-v2-list">
            {filteredFaqs.map((faq) => {
              const isOpen = openItemIds.includes(faq.id);
              return (
                <div
                  key={faq.id}
                  className={`faq-v2-item revealed ${isOpen ? 'active' : ''}`}
                  data-category={faq.homeCategory}
                >
                  <div className="faq-v2-question" onClick={() => toggleItem(faq.id)}>
                    <div className="faq-v2-question-left">
                      <div className={`faq-v2-q-icon ${faq.iconClass}`}>
                        <i className={faq.icon}></i>
                      </div>
                      <h3>{faq.question}</h3>
                    </div>
                    <div className="faq-v2-toggle">
                      <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`}></i>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="faq-v2-answer" style={{ display: 'block' }}>
                      <div className="faq-v2-answer-inner">
                        <p>{faq.shortAnswer}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div style={{ marginTop: '14px' }}>
              <Link
                href="/faq"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 20px',
                  borderRadius: '10px',
                  background: '#E6F7FA',
                  border: '1px solid #45C4D6',
                  color: '#0B5D6B',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                }}
              >
                View All {ALL_FAQS.length} Short-Answer FAQs <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {/* Right: Support Card */}
          <div className="faq-v2-support-card">
            <div className="faq-v2-support-icon">
              <i className="fas fa-headset"></i>
            </div>
            <h3>Still Have Questions?</h3>
            <p>
              Can&apos;t find what you&apos;re looking for? Our solutions architecture team is ready
              to help you with personalized technical blueprints and project roadmaps.
            </p>

            <div className="faq-v2-quick-contact">
              <Link
                href="/faq"
                className="faq-v2-contact-option"
                style={{
                  width: '100%',
                  background: '#F4FAFB',
                  border: '1px solid #C5ECF2',
                  textDecoration: 'none',
                }}
              >
                <div className="co-icon ci-blue" style={{ background: '#0F172A', color: '#fff' }}>
                  <i className="fas fa-book-open"></i>
                </div>
                <div className="co-info">
                  <h4 style={{ color: '#0F172A' }}>Full FAQ Hub ({ALL_FAQS.length} Q&amp;As)</h4>
                  <span style={{ color: '#0B5D6B' }}>Short answers for every service &amp; policy</span>
                </div>
              </Link>

              <button
                type="button"
                className="faq-v2-contact-option"
                style={{
                  width: '100%',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={onOpenAppointment}
              >
                <div className="co-icon ci-green" style={{ background: '#059669', color: '#fff' }}>
                  <i className="fas fa-calendar-check"></i>
                </div>
                <div className="co-info">
                  <h4 style={{ color: '#0F172A' }}>Schedule Strategy Call</h4>
                  <span style={{ color: '#059669' }}>Pick from 5 daily slots in your timezone</span>
                </div>
              </button>

              <button
                type="button"
                className="faq-v2-contact-option"
                style={{
                  width: '100%',
                  background: '#E6F7FA',
                  border: '1px solid #45C4D6',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={onOpenQuote}
              >
                <div className="co-icon ci-blue" style={{ background: '#0B5D6B', color: '#fff' }}>
                  <i className="fas fa-file-invoice"></i>
                </div>
                <div className="co-info">
                  <h4 style={{ color: '#0F172A' }}>Request Project Quote</h4>
                  <span style={{ color: '#0B5D6B' }}>Automated AI brief &amp; sprint estimation</span>
                </div>
              </button>

              <a href="mailto:info@sapcod.com" className="faq-v2-contact-option">
                <div className="co-icon ci-email">
                  <i className="fas fa-envelope"></i>
                </div>
                <div className="co-info">
                  <h4>Email Engineering Lead</h4>
                  <span>info@sapcod.com</span>
                </div>
              </a>
            </div>

            <div className="faq-v2-support-badge">
              <i className="fas fa-bolt"></i>
              <span>Average Response Time: &lt; 2 Hours</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
