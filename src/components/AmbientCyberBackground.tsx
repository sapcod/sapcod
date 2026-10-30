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
    // If on portal pages, do not initialize canvas particle animations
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

    // Particle system configuration
    const particleCount = Math.min(48, Math.floor((width * height) / 28000));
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
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.8 + 1,
        alpha: Math.random() * 0.5 + 0.2,
        pulseSpeed: Math.random() * 0.02 + 0.01,
      });
    }

    let tick = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;

      // Color tokens based on theme
      const nodeColor = isLight ? 'rgba(0, 102, 255,' : 'rgba(56, 189, 248,';
      const lineColor = isLight ? 'rgba(0, 102, 255,' : 'rgba(0, 102, 255,';

      // Update and draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Wrap edges smoothly
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Subtle pulsing opacity
        const currentAlpha = p.alpha + Math.sin(tick * p.pulseSpeed) * 0.15;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${nodeColor} ${Math.max(0.1, currentAlpha)})`;
        ctx.fill();

        // Connect nearby particles with delicate cyber links
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            const lineAlpha = (1 - dist / 130) * (isLight ? 0.12 : 0.18);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `${lineColor} ${lineAlpha})`;
            ctx.lineWidth = 0.8;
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

  // Suppress cyber particles in portal views for a clean, distraction-free Swiss UI
  if (isPortal) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* 1. Luminous Deep Ambient Mesh Orbs */}
      <div
        style={{
          position: 'absolute',
          top: '-10%',
          left: '10%',
          width: '650px',
          height: '650px',
          borderRadius: '50%',
          background: isLight
            ? 'radial-gradient(circle, rgba(0, 102, 255, 0.08) 0%, transparent 65%)'
            : 'radial-gradient(circle, rgba(0, 102, 255, 0.14) 0%, transparent 68%)',
          filter: 'blur(70px)',
          animation: 'remotionFloat 16s ease-in-out infinite',
        }}
      />

      <div
        style={{
          position: 'absolute',
          bottom: '5%',
          right: '5%',
          width: '700px',
          height: '700px',
          borderRadius: '50%',
          background: isLight
            ? 'radial-gradient(circle, rgba(16, 185, 129, 0.06) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.1) 0%, transparent 70%)',
          filter: 'blur(80px)',
          animation: 'remotionFloatReverse 18s ease-in-out infinite',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: '45%',
          right: '25%',
          width: '550px',
          height: '550px',
          borderRadius: '50%',
          background: isLight
            ? 'radial-gradient(circle, rgba(139, 92, 246, 0.05) 0%, transparent 65%)'
            : 'radial-gradient(circle, rgba(139, 92, 246, 0.08) 0%, transparent 65%)',
          filter: 'blur(75px)',
          animation: 'remotionFloat 22s ease-in-out infinite',
        }}
      />

      {/* 2. Interactive Constellation Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: isLight ? 0.65 : 0.85,
        }}
      />

      {/* 3. Architectural Cyber Grid Matrix */}
      <svg
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: isLight ? 0.35 : 0.45,
        }}
      >
        <defs>
          <pattern id="ambientCyberGridPattern" width="56" height="56" patternUnits="userSpaceOnUse">
            <path
              d="M 56 0 L 0 0 0 56"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.6"
              style={{ color: isLight ? 'rgba(0, 102, 255, 0.08)' : 'rgba(0, 102, 255, 0.16)' }}
            />
            <circle
              cx="0"
              cy="0"
              r="1.2"
              fill="currentColor"
              style={{ color: isLight ? 'rgba(0, 102, 255, 0.2)' : 'rgba(56, 189, 248, 0.35)' }}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#ambientCyberGridPattern)" />
      </svg>
    </div>
  );
}
