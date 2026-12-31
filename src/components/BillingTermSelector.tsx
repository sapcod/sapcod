'use client';

import React from 'react';
import { BILLING_CYCLES, BillingCycle } from '@/lib/seo-pricing';

interface BillingTermSelectorProps {
  value: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
  className?: string;
}

export default function BillingTermSelector({
  value,
  onChange,
  className = '',
}: BillingTermSelectorProps) {
  return (
    <div className={className}>
      <div role="radiogroup" aria-label="Billing term" className="seo-term-grid">
        {BILLING_CYCLES.map((cycle) => {
          const active = value === cycle.id;
          return (
            <button
              key={cycle.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(cycle.id)}
              className={`seo-term-btn ${active ? 'active' : ''}`}
            >
              <span>{cycle.label}</span>
              <span
                className={`seo-term-sub ${
                  !active && cycle.id === '12_months' ? 'best' : ''
                }`}
              >
                {cycle.badge || 'Standard Rate'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
