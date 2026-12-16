'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ListTree } from 'lucide-react';
import type { TocHeading } from '@/lib/blog-utils';

export default function InlineToc({
  headings,
  progress,
}: {
  headings: TocHeading[];
  progress: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || '');

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-105px 0px -65% 0px', threshold: 0.05 }
    );

    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
    el.classList.remove('blog-heading-flash');
    void el.offsetWidth;
    el.classList.add('blog-heading-flash');
    setTimeout(() => el.classList.remove('blog-heading-flash'), 1600);
  };

  let h2Counter = 0;
  const roundedProgress = Math.round(progress);
  const ringRadius = 13;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (roundedProgress / 100) * ringCircumference;

  return (
    <section className="blog-inline-toc" aria-label="Table of Contents">
      <div className="blog-inline-toc-header">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="blog-inline-toc-toggle"
          aria-expanded={expanded}
        >
          <span className="blog-inline-toc-badge">
            <ListTree size={15} />
          </span>
          <span className="blog-inline-toc-title-wrap">
            <span className="blog-inline-toc-eyebrow">Interactive Roadmap</span>
            <span className="blog-inline-toc-title">
              Table of Contents
              <span className="blog-inline-toc-count">{headings.length} sections</span>
            </span>
          </span>
        </button>

        <div className="blog-inline-toc-right">
          <div className="blog-inline-toc-ring-wrap" title={`${roundedProgress}% read`}>
            <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
              <circle
                cx="17"
                cy="17"
                r={ringRadius}
                fill="none"
                stroke="rgba(69, 196, 214, 0.22)"
                strokeWidth="3"
              />
              <circle
                cx="17"
                cy="17"
                r={ringRadius}
                fill="none"
                stroke="#0B5D6B"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 17 17)"
                style={{ transition: 'stroke-dashoffset 0.2s ease' }}
              />
            </svg>
            <span className="blog-inline-toc-pct">{roundedProgress}%</span>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="blog-inline-toc-collapse-btn"
            aria-label={expanded ? 'Collapse Table of Contents' : 'Expand Table of Contents'}
          >
            <ChevronDown
              size={16}
              style={{
                transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            />
          </button>
        </div>
      </div>

      <div className={`blog-inline-toc-collapse ${expanded ? 'is-open' : ''}`}>
        <div className="blog-inline-toc-collapse-inner">
          <nav className="blog-inline-toc-list">
            {headings.map((h, idx) => {
              const isH2 = h.level === 2;
              if (isH2) h2Counter += 1;
              const isActive = h.id === activeId;

              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => jumpTo(h.id)}
                  className={`blog-inline-toc-item ${isH2 ? 'is-h2' : 'is-h3'} ${
                    isActive ? 'is-active' : ''
                  }`}
                  style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                >
                  <span className="blog-inline-toc-rail" aria-hidden="true">
                    {isH2 ? (
                      <span className="blog-inline-toc-num">
                        {String(h2Counter).padStart(2, '0')}
                      </span>
                    ) : (
                      <span className="blog-inline-toc-dot" />
                    )}
                  </span>
                  <span className="blog-inline-toc-text">{h.text}</span>
                  <span className="blog-inline-toc-arrow" aria-hidden="true">
                    <ArrowRight size={13} />
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="blog-inline-toc-footer">
            <BookOpen size={13} />
            <span>Click any section to jump directly with smooth anchor highlight</span>
          </div>
        </div>
      </div>
    </section>
  );
}
