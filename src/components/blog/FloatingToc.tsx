'use client';

import React, { useEffect, useState } from 'react';
import { ChevronUp, ListTree, X } from 'lucide-react';
import type { TocHeading } from '@/lib/blog-utils';

export default function FloatingToc({ headings }: { headings: TocHeading[] }) {
  const [open, setOpen] = useState(false);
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
      { rootMargin: '-90px 0px -65% 0px', threshold: 0.05 }
    );

    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  const activeHeading = headings.find((h) => h.id === activeId) || headings[0];

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
      setOpen(false);
    }
  };

  return (
    <div className="blog-toc-floating">
      {open && (
        <div className="blog-toc-popover" role="dialog" aria-label="Table of Contents">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid var(--surface-border, #E2ECEF)' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ListTree size={14} /> Article Contents
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Contents"
              style={{ border: 'none', background: 'transparent', color: 'var(--text-muted, #64748B)', cursor: 'pointer', padding: '2px' }}
            >
              <X size={15} />
            </button>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {headings.map((h) => {
              const isActive = h.id === activeId;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => jumpTo(h.id)}
                  style={{
                    textAlign: 'left',
                    padding: h.level === 3 ? '6px 10px 6px 22px' : '7px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: isActive ? '#E6F7FA' : 'transparent',
                    color: isActive ? '#0B5D6B' : 'var(--text-main, #0F172A)',
                    fontSize: h.level === 3 ? '0.78rem' : '0.82rem',
                    fontWeight: isActive ? 800 : h.level === 2 ? 700 : 500,
                    cursor: 'pointer',
                    lineHeight: 1.35,
                  }}
                >
                  {h.text}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="blog-toc-pill"
        aria-expanded={open}
      >
        <ListTree size={15} color="#45C4D6" style={{ flexShrink: 0 }} />
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          Contents: {activeHeading?.text}
        </span>
        <ChevronUp
          size={14}
          style={{
            flexShrink: 0,
            transition: 'transform 0.2s',
            transform: open ? 'rotate(180deg)' : 'none',
          }}
        />
      </button>
    </div>
  );
}
