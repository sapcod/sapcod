'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ClientLogoItem } from '@/lib/clients-data';
import ClientBrandLogo from './ClientBrandLogo';

interface ClientShowcaseSectionProps {
  initialClients?: ClientLogoItem[];
}

export default function ClientShowcaseSection({ initialClients }: ClientShowcaseSectionProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [clients, setClients] = useState<ClientLogoItem[]>(initialClients ?? []);

  useEffect(() => {
    if (initialClients !== undefined) {
      setClients(initialClients);
      return;
    }
    let active = true;
    fetch('/api/clients')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.clients) && data.clients.length > 0) {
          setClients(data.clients);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialClients]);

  // Smooth RAF-driven marquee that pauses on hover/touch/focus
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId: number;
    let lastTime = 0;
    const speedPxPerSec = 64;

    const step = (time: number) => {
      if (!lastTime) lastTime = time;
      const dt = Math.min(50, time - lastTime);
      lastTime = time;

      if (!isPaused && viewport) {
        const halfWidth = viewport.scrollWidth / 2;
        viewport.scrollLeft += (speedPxPerSec * dt) / 1000;
        if (halfWidth > 0 && viewport.scrollLeft >= halfWidth) {
          viewport.scrollLeft -= halfWidth;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, clients.length]);

  const scrollByAmount = (dir: -1 | 1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollBy({ left: dir * 270, behavior: 'smooth' });
  };

  // Duplicate list for seamless infinite marquee loop
  const marqueeCards = [...clients, ...clients];

  if (clients.length === 0) {
    return null;
  }

  return (
    <section className="fintech-clients-section" id="clients" aria-label="Client Showcase">
      <div className="fintech-section-container">
        <div className="fintech-section-header-row">
          <div>
            <div className="fintech-eyebrow">
              <span>OUR CLIENTS • DELIVERED PROJECTS</span>
            </div>
            <h2 className="fintech-section-title">
              Trusted by Growing Brands &amp; Enterprises
            </h2>
            <p className="fintech-section-sub">
              SaaS platforms, custom enterprise software, AI automation, and digital products built
              for ambitious teams across industries.
            </p>
          </div>

          <div className="fintech-marquee-controls">
            <button
              type="button"
              className="fintech-scroll-btn"
              onClick={() => scrollByAmount(-1)}
              aria-label="Scroll clients left"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="fintech-scroll-btn"
              onClick={() => scrollByAmount(1)}
              aria-label="Scroll clients right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scrollable / Marquee Row: Only Logo & Company Name */}
      <div
        ref={viewportRef}
        className="fintech-marquee-viewport"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
      >
        <div className="fintech-marquee-track">
          {marqueeCards.map((client, idx) => {
            const isDuplicate = idx >= clients.length;
            return (
              <article
                key={`${client.id}-${idx}`}
                className="fintech-client-card is-logo-only"
                aria-hidden={isDuplicate ? true : undefined}
              >
                <div className="client-card-logo-box">
                  <ClientBrandLogo item={client} size={58} />
                </div>
                <h3 className="client-card-brand" style={{ margin: 0 }}>
                  {client.companyName}
                </h3>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
