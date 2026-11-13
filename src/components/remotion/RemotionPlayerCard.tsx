'use client';

import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';

// Custom hook to detect light/dark theme dynamically from documentElement
export function useCurrentTheme(): 'dark' | 'light' {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const checkTheme = () => {
      const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      setTheme(current);
    };

    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('sapcod-theme-change', checkTheme);
    window.addEventListener('storage', checkTheme);

    return () => {
      observer.disconnect();
      window.removeEventListener('sapcod-theme-change', checkTheme);
      window.removeEventListener('storage', checkTheme);
    };
  }, []);

  return theme;
}

interface RemotionPlayerCardProps {
  component: React.ComponentType<{ frame: number; theme: 'dark' | 'light' }>;
  durationInFrames?: number;
  compositionWidth?: number;
  compositionHeight?: number;
  fps?: number;
  inputProps?: Record<string, any>;
  className?: string;
  style?: React.CSSProperties;
}

export default function RemotionPlayerCard({
  component: Component,
  durationInFrames = 480,
  compositionWidth = 560,
  compositionHeight = 440,
  fps = 60,
  inputProps,
  className = '',
  style = {},
}: RemotionPlayerCardProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [frame, setFrame] = useState(0);
  const [cardWidth, setCardWidth] = useState<number>(0);
  const theme = useCurrentTheme();
  const animRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const frameRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isVisibleRef = useRef<boolean>(true);

  useEffect(() => {
    setIsMounted(true);

    // Setup IntersectionObserver to only animate when in or near viewport
    if (typeof window !== 'undefined' && 'IntersectionObserver' in window && containerRef.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isVisibleRef.current = entry.isIntersecting;
          });
        },
        { rootMargin: '200px 0px' }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, []);

  // Measure container width responsively to calculate exact mathematical scale for mobile
  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const updateWidth = () => {
      if (containerRef.current) {
        // Measure parent width if container hasn't styled itself yet
        const parentW = containerRef.current.parentElement?.clientWidth;
        const selfW = containerRef.current.clientWidth;
        const w = selfW || parentW || 0;
        if (w > 0) {
          setCardWidth(w);
        }
      }
    };

    updateWidth();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          if (w > 0) {
            setCardWidth(w);
          }
        }
      });
      resizeObserver.observe(containerRef.current);
      if (containerRef.current.parentElement) {
        resizeObserver.observe(containerRef.current.parentElement);
      }
    }

    window.addEventListener('resize', updateWidth);
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isMounted]);

  useEffect(() => {
    if (!isMounted) return;

    const frameDurationMs = 1000 / fps;

    const updateFrame = (time: number) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = time;
      }

      const elapsed = time - lastTimeRef.current;

      if (elapsed >= frameDurationMs) {
        if (isVisibleRef.current) {
          const framesToAdvance = Math.max(1, Math.floor(elapsed / frameDurationMs));
          frameRef.current = (frameRef.current + framesToAdvance) % durationInFrames;
          setFrame(frameRef.current);
        }
        lastTimeRef.current = time - (elapsed % frameDurationMs);
      }

      animRef.current = requestAnimationFrame(updateFrame);
    };

    animRef.current = requestAnimationFrame(updateFrame);

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [fps, durationInFrames, isMounted]);

  const isLight = theme === 'light';

  // Responsive scale factor for mobile devices
  const targetScale = cardWidth > 0 && cardWidth < compositionWidth
    ? (cardWidth - 2) / compositionWidth
    : 1;

  const isScaled = targetScale < 0.999;
  const scaledHeight = Math.round(compositionHeight * targetScale);

  if (!isMounted) {
    return (
      <div
        className={className}
        style={{
          width: '100%',
          maxWidth: style?.maxWidth || '520px',
          aspectRatio: style?.height ? undefined : `${compositionWidth} / ${compositionHeight}`,
          height: style?.height || undefined,
          borderRadius: '18px',
          background: isLight ? '#ffffff' : '#060913',
          border: isLight ? '1px solid rgba(0, 102, 255, 0.16)' : '1px solid rgba(255, 255, 255, 0.08)',
          boxSizing: 'border-box',
          ...style,
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      data-card-theme={theme}
      className={`remotion-card-wrapper remotion-theme-${theme} ${className}`}
      style={{
        width: '100%',
        maxWidth: style?.maxWidth || '520px',
        position: 'relative',
        borderRadius: '18px',
        overflow: 'hidden',
        boxSizing: 'border-box',
        height: style?.height || (isScaled ? `${scaledHeight}px` : undefined),
        boxShadow: isLight
          ? '0 10px 30px -10px rgba(0, 102, 255, 0.12), 0 2px 10px rgba(0, 0, 0, 0.04)'
          : '0 25px 60px -15px rgba(0, 0, 0, 0.75), 0 0 50px -10px rgba(0, 102, 255, 0.35)',
        border: isLight
          ? '1px solid rgba(0, 102, 255, 0.22)'
          : '1px solid rgba(255, 255, 255, 0.14)',
        background: isLight ? '#ffffff' : '#060913',
        transition: 'background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
        ...style,
      }}
    >
      <div
        style={{
          width: isScaled ? `${compositionWidth}px` : '100%',
          height: isScaled ? `${compositionHeight}px` : style?.height ? '100%' : undefined,
          aspectRatio: isScaled ? 'unset' : style?.height ? undefined : `${compositionWidth} / ${compositionHeight}`,
          transform: isScaled ? `scale(${targetScale})` : undefined,
          transformOrigin: 'top left',
          display: 'block',
          position: 'relative',
          pointerEvents: 'auto',
        }}
      >
        <Component frame={frame} theme={theme} {...(inputProps || {})} />
      </div>
    </div>
  );
}
