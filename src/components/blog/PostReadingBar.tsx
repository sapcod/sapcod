'use client';

import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Clock, Copy, ListTree } from 'lucide-react';
import type { TocHeading } from '@/lib/blog-utils';

export default function PostReadingBar({
  title,
  readTime,
  headings,
  progress,
}: {
  title: string;
  readTime: number;
  headings: TocHeading[];
  progress: number;
}) {
  const [visible, setVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 300);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const activeHeading = headings.find((h) => h.id === activeId) || headings[0];
  const roundedPct = Math.round(progress);
  const minsLeft = Math.max(1, Math.ceil((readTime * (100 - progress)) / 100));

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
    setMenuOpen(false);
    el.classList.remove('blog-heading-flash');
    void el.offsetWidth;
    el.classList.add('blog-heading-flash');
    setTimeout(() => el.classList.remove('blog-heading-flash'), 1600);
  };

  const handleCopy = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      {/* Top Viewport Reading Progress Line */}
      <div className="blog-reading-progress" style={{ width: `${progress}%` }} />

      {/* Sticky Post Reading Bar */}
      <div
        className={`blog-post-reading-bar ${visible ? 'is-visible' : ''}`}
        aria-hidden={!visible}
      >
        <div className="blog-post-reading-bar-inner">
          <div className="blog-prb-left">
            <span className="blog-prb-live-dot" aria-hidden="true" />
            <span className="blog-prb-title" title={title}>
              {title}
            </span>
          </div>

          {headings.length > 0 && (
            <div className="blog-prb-toc-wrap">
              <button
                type="button"
                className="blog-prb-section-btn"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
              >
                <ListTree size={13} />
                <span className="blog-prb-section-label">
                  {activeHeading?.text || 'Sections'}
                </span>
                <ChevronDown
                  size={13}
                  style={{
                    transition: 'transform 0.2s ease',
                    transform: menuOpen ? 'rotate(180deg)' : 'none',
                  }}
                />
              </button>

              {menuOpen && (
                <div className="blog-prb-dropdown" role="menu">
                  <div className="blog-prb-dropdown-head">Jump to Section</div>
                  {headings.map((h) => {
                    const isActive = h.id === activeId;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => jumpTo(h.id)}
                        className={`blog-prb-dropdown-item ${h.level === 3 ? 'is-sub' : ''} ${
                          isActive ? 'is-active' : ''
                        }`}
                      >
                        {h.text}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="blog-prb-right">
            <span className="blog-prb-time">
              <Clock size={12} />
              {roundedPct >= 96 ? 'Finished' : `${minsLeft} min left`}
            </span>
            <span className="blog-prb-pct">{roundedPct}%</span>
            <button
              type="button"
              onClick={handleCopy}
              className="blog-prb-copy"
              title="Copy article link"
              aria-label="Copy article link"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span className="blog-prb-copy-text">{copied ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
