'use client';

import React, { useEffect, useRef, useState } from 'react';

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
          width: '100%',
          height: style?.height ? '100%' : undefined,
          aspectRatio: style?.height ? undefined : `${compositionWidth} / ${compositionHeight}`,
          display: 'block',
          position: 'relative',
        }}
      >
        <Component frame={frame} theme={theme} {...(inputProps || {})} />
      </div>
    </div>
  );
}
