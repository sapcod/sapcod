'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Global scroll-down reveal observer.
 * Automatically reveals sections, cards, and feature blocks smoothly as the user scrolls.
 */
export default function ScrollRevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const selectors = [
      'section > .container > *',
      '.about-v3-value',
      '.about-v3-founder-card',
      '.service-card-v2',
      '.faq-v2-item',
      '.contact-v2-card',
      '.quote-v2-card',
      '.svc-module-card',
      '[data-reveal]',
    ].join(', ');

    const targets = Array.from(document.querySelectorAll<HTMLElement>(selectors));
    if (targets.length === 0) return;

    const viewportHeight = window.innerHeight || 800;

    targets.forEach((el, idx) => {
      // Skip header/nav/modals or already revealed elements
      if (el.closest('header, nav, [role="dialog"]')) return;

      const rect = el.getBoundingClientRect();
      if (rect.top < viewportHeight * 0.92) {
        el.classList.add('reveal-on-scroll', 'reveal-visible');
      } else {
        el.classList.add('reveal-on-scroll');
        const staggerMs = (idx % 4) * 70;
        el.style.transitionDelay = `${staggerMs}ms`;
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -36px 0px',
      }
    );

    targets.forEach((el) => {
      if (!el.classList.contains('reveal-visible')) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
