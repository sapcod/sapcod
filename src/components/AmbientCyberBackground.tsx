'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useCurrentTheme } from './remotion/RemotionPlayerCard';

export default function AmbientCyberBackground() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useCurrentTheme();
  const isLight = theme === 'light';
  const isPortal = pathname?.startsWith('/portal');

  useEffect(() => {
    if (isPortal) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Subtle floating constellation particles
    const particleCount = Math.min(36, Math.floor((width * height) / 36000));
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
      pulseSpeed: number;
    }> = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        radius: Math.random() * 1.5 + 0.9,
        alpha: Math.random() * 0.35 + 0.15,
        pulseSpeed: Math.random() * 0.018 + 0.008,
      });
    }

    let tick = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;

      const nodeColor = isLight ? 'rgba(11, 93, 107,' : 'rgba(69, 196, 214,';
      const lineColor = isLight ? 'rgba(69, 196, 214,' : 'rgba(69, 196, 214,';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        const currentAlpha = isLight
          ? 0.16 + Math.sin(tick * p.pulseSpeed) * 0.06
          : p.alpha + Math.sin(tick * p.pulseSpeed) * 0.12;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${nodeColor} ${Math.max(0.08, currentAlpha)})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            const lineAlpha = (1 - dist / 130) * (isLight ? 0.14 : 0.18);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `${lineColor} ${lineAlpha})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isLight, isPortal]);

  if (isPortal) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* 1. Reference-Style Soft Center Spotlight Gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isLight
            ? 'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(69, 196, 214, 0.075) 0%, rgba(11, 93, 107, 0.025) 48%, transparent 80%)'
            : 'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(69, 196, 214, 0.14) 0%, rgba(11, 93, 107, 0.08) 48%, transparent 82%)',
          animation: 'remotionFloat 18s ease-in-out infinite',
        }}
      />

      {/* 2. Reference-Style Light Square Grid with Radial Edge Fade (Light & Dark Mode) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isLight
            ? 'linear-gradient(to right, rgba(11, 93, 107, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(11, 93, 107, 0.055) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(69, 196, 214, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(69, 196, 214, 0.12) 1px, transparent 1px)',
          backgroundSize: '52px 52px',
          backgroundPosition: 'center center',
          WebkitMaskImage:
            'radial-gradient(ellipse 84% 76% at 50% 45%, rgba(0, 0, 0, 0.95) 28%, rgba(0, 0, 0, 0.4) 68%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 84% 76% at 50% 45%, rgba(0, 0, 0, 0.95) 28%, rgba(0, 0, 0, 0.4) 68%, transparent 100%)',
        }}
      />

      {/* 3. Subtle Animated Constellation Particles */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: isLight ? 0.5 : 0.75,
        }}
      />
    </div>
  );
}
