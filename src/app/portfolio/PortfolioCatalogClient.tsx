'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  PortfolioCategory,
  PORTFOLIO_PROJECTS,
} from '@/lib/portfolio-data';
import PortfolioCard from '@/components/PortfolioCard';
import PortfolioFilter from '@/components/PortfolioFilter';
import '@/styles/portfolio-premium.css';

export default function PortfolioCatalogClient() {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Project counts per category
  const projectCounts = useMemo(() => {
    const counts: Record<PortfolioCategory | 'all', number> = {
      all: PORTFOLIO_PROJECTS.length,
      saas: 0,
      fintech: 0,
      web: 0,
      mobile: 0,
      ai: 0,
    };

    PORTFOLIO_PROJECTS.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });

    return counts;
  }, []);

  // Filtered list
  const filteredProjects = useMemo(() => {
    return PORTFOLIO_PROJECTS.filter((p) => {
      const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchDesc = p.shortDescription.toLowerCase().includes(q);
      const matchTech = p.techStack.some((t) => t.toLowerCase().includes(q));
      const matchProblem = p.problem.toLowerCase().includes(q);
      const matchTagline = p.tagline.toLowerCase().includes(q);

      return matchTitle || matchDesc || matchTech || matchProblem || matchTagline;
    });
  }, [activeCategory, searchQuery]);

  return (
    <>
      <Header />
      <main className="portfolio-page-wrapper">
        {/* Hero Section */}
      <section className="portfolio-hero">
        <div className="portfolio-hero-badge">
          <i className="fas fa-layer-group"></i>
          <span>Interactive Software Marketplace</span>
        </div>

        <h1 className="portfolio-hero-title">
          Engineered for Performance. <br />
          <span className="gradient-text">Ready for Production.</span>
        </h1>

        <p className="portfolio-hero-sub">
          Explore our production-grade SaaS architectures, algorithmic trading infrastructure, mobile apps, and applied AI agents. Review technical specifications, transparent turnaround packages, or request custom bespoke engineering.
        </p>

        {/* Highlight Stats Row */}
        <div className="portfolio-hero-stats">
          <div className="portfolio-hero-stat-card">
            <span className="stat-val">18+</span>
            <span className="stat-lbl">Enterprise Architectures</span>
          </div>
          <div className="portfolio-hero-stat-card">
            <span className="stat-val">5</span>
            <span className="stat-lbl">Core Disciplines</span>
          </div>
          <div className="portfolio-hero-stat-card">
            <span className="stat-val">99.9%</span>
            <span className="stat-lbl">Production SLA Target</span>
          </div>
          <div className="portfolio-hero-stat-card">
            <span className="stat-val">100%</span>
            <span className="stat-lbl">Source Code Ownership</span>
          </div>
        </div>
      </section>

      {/* Search and Filters */}
      <PortfolioFilter
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        projectCounts={projectCounts}
      />

      {/* Grid Display */}
      <section className="portfolio-grid-section">
        {filteredProjects.length > 0 ? (
          <div className="portfolio-grid">
            {filteredProjects.map((project) => (
              <PortfolioCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <div className="portfolio-empty-state">
            <i className="fas fa-magnifying-glass"></i>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '8px' }}>
              No software solutions match your query
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
              We didn&apos;t find any architectures matching &ldquo;{searchQuery}&rdquo;. Try another keyword or browse all categories.
            </p>
            <button
              type="button"
              className="card-action-btn"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Bottom Conversion CTA */}
      <section
        style={{
          maxWidth: '1200px',
          margin: '80px auto 0',
          padding: '48px 32px',
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(37, 99, 235, 0.15) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          borderRadius: '24px',
          textAlign: 'center',
        }}
      >
        <span
          style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#38bdf8',
            display: 'block',
            marginBottom: '10px',
          }}
        >
          Have a Unique Technical Challenge?
        </span>
        <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', fontWeight: 800, marginBottom: '14px' }}>
          We Engineer Bespoke Software Platforms from Scratch
        </h2>
        <p
          style={{
            color: 'var(--text-secondary)',
            maxWidth: '650px',
            margin: '0 auto 28px',
            lineHeight: 1.6,
          }}
        >
          Need specialized proprietary integrations, colocated algorithmic setups, or mission-critical enterprise ERP systems? Our senior software architects build custom systems with guaranteed milestone delivery.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <Link
            href="/#contact"
            style={{
              padding: '14px 28px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.95rem',
              background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
              color: '#ffffff',
              textDecoration: 'none',
              boxShadow: '0 4px 20px rgba(37, 99, 235, 0.4)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <i className="fas fa-comments"></i> Book Technical Architecture Call
          </Link>
          <Link
            href="/#quote"
            style={{
              padding: '14px 28px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.95rem',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: 'var(--text-primary)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <i className="fas fa-file-invoice"></i> Request Formal Proposal
          </Link>
        </div>
      </section>
    </main>
    <Footer />
  </>
  );
}

