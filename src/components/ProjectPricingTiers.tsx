'use client';

import React from 'react';
import { PackageTier } from '@/lib/portfolio-data';

interface ProjectPricingTiersProps {
  packages: PackageTier[];
  projectTitle: string;
  onSelectTier?: (tier: PackageTier) => void;
}

export default function ProjectPricingTiers({ packages, projectTitle, onSelectTier }: ProjectPricingTiersProps) {
  const handleTierClick = (tier: PackageTier) => {
    if (onSelectTier) {
      onSelectTier(tier);
    } else {
      // Auto-populate quote / appointment trigger
      const quoteSection = document.getElementById('contact') || document.getElementById('quote');
      if (quoteSection) {
        quoteSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.location.href = `/#contact?subject=${encodeURIComponent(`Inquiry for ${projectTitle} (${tier.name})`)}`;
      }
    }
  };

  if (!packages || packages.length === 0) {
    return (
      <div className="pricing-tier-card">
        <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>Custom Architecture Deployment</h4>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          This solution is delivered as a bespoke architecture tailored to your company’s unique security infrastructure and ERP requirements.
        </p>
        <button
          type="button"
          onClick={() => handleTierClick({ id: 'custom', name: 'Custom Scope', priceInr: 'On Request', priceUsd: 'On Request', deliveryTime: 'Scope Dependent', description: '', features: [] })}
          className="btn-primary-tier"
        >
          <i className="fas fa-handshake"></i> Request Architecture Estimate
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {packages.map((tier) => (
        <div key={tier.id} className={`pricing-tier-card ${tier.isPopular ? 'popular' : ''}`}>
          {tier.badge && <span className="tier-badge">{tier.badge}</span>}

          <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>{tier.name}</h4>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '4px' }}>{tier.description}</p>

          <div className="tier-price-row">
            <span className="tier-price-primary">{tier.priceInr}</span>
            <span className="tier-price-sec">/ {tier.priceUsd}</span>
          </div>

          <div className="tier-delivery">
            <i className="fas fa-clock"></i>
            <span>Estimated Delivery: {tier.deliveryTime}</span>
          </div>

          <ul className="tier-features-list">
            {tier.features.map((feat, idx) => (
              <li key={idx} className="tier-feature-item">
                <i className="fas fa-check-circle"></i>
                <span>{feat}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="btn-primary-tier"
            onClick={() => handleTierClick(tier)}
          >
            <span>Select {tier.name}</span>
            <i className="fas fa-arrow-right"></i>
          </button>
        </div>
      ))}
    </div>
  );
}

