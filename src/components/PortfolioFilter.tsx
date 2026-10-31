'use client';

import React from 'react';
import { PortfolioCategory, PORTFOLIO_CATEGORIES } from '@/lib/portfolio-data';

interface PortfolioFilterProps {
  activeCategory: PortfolioCategory | 'all';
  onSelectCategory: (category: PortfolioCategory | 'all') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  projectCounts: Record<PortfolioCategory | 'all', number>;
}

export default function PortfolioFilter({
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  projectCounts,
}: PortfolioFilterProps) {
  return (
    <div className="portfolio-controls-bar">
      {/* Search Bar */}
      <div className="portfolio-search-box">
        <i className="fas fa-search"></i>
        <input
          type="text"
          className="portfolio-search-input"
          placeholder="Search by product name, tech stack (Next.js, Pine Script, Python, Flutter), or feature..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search portfolio projects"
        />
      </div>

      {/* Category Tabs */}
      <div className="portfolio-category-tabs" role="tablist">
        {PORTFOLIO_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          const count = projectCounts[cat.id] || 0;

          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`category-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCategory(cat.id)}
            >
              <i className={cat.icon}></i>
              <span>{cat.label}</span>
              <span
                style={{
                  fontSize: '0.74rem',
                  opacity: isActive ? 0.9 : 0.6,
                  background: isActive ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                  padding: '2px 7px',
                  borderRadius: '10px',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

