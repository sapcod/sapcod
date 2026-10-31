import React from 'react';
import Link from 'next/link';
import { PortfolioProject } from '@/lib/portfolio-data';

interface PortfolioCardProps {
  project: PortfolioProject;
}

export default function PortfolioCard({ project }: PortfolioCardProps) {
  const { slug, title, tagline, category, categoryLabel, categoryBadgeClass, shortDescription, techStack, imagePlaceholder, packages, highlightStat } = project;

  const lowestPrice = packages.length > 0 ? packages[0].priceInr : 'Contact';

  return (
    <div className="portfolio-card">
      {/* Visual Mockup Header */}
      <div className="portfolio-card-preview" style={{ background: imagePlaceholder.gradient }}>
        <div className="card-preview-top">
          <span className={`category-badge ${categoryBadgeClass}`}>
            {categoryLabel}
          </span>
          <i className={`${imagePlaceholder.icon} card-preview-icon`}></i>
        </div>

        <div className="card-preview-body">
          <div className="card-preview-headline">{imagePlaceholder.previewHeadline}</div>
          <div className="card-preview-subtext">{imagePlaceholder.previewSubtext}</div>
        </div>
      </div>

      {/* Content Area */}
      <div className="portfolio-card-content">
        <h3 className="portfolio-card-title">{title}</h3>
        <p className="portfolio-card-tagline">{tagline}</p>
        <p className="portfolio-card-desc">{shortDescription}</p>

        {/* Tech Stack Pills */}
        <div className="portfolio-card-tech">
          {techStack.slice(0, 4).map((tech) => (
            <span key={tech} className="tech-pill">
              {tech}
            </span>
          ))}
          {techStack.length > 4 && (
            <span className="tech-pill" title={techStack.slice(4).join(', ')}>
              +{techStack.length - 4} more
            </span>
          )}
        </div>

        {/* Card Footer */}
        <div className="portfolio-card-footer">
          <div className="card-pricing-glance">
            <span className="pricing-from">Turnkey From</span>
            <span className="pricing-amount">{lowestPrice}</span>
          </div>

          <Link
            href={`/portfolio/${category}/${slug}`}
            className="card-action-btn"
            title={`View ${title} specifications & live tour`}
          >
            <span>Explore Specs</span>
            <i className="fas fa-arrow-right"></i>
          </Link>
        </div>
      </div>
    </div>
  );
}

