'use client';

import React, { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  swayOffset: number;
  swaySpeed: number;
  angle: number;
  spin: number;
  isCrystal: boolean;
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  pulsePhase: number;
  pulseSpeed: number;
}

function drawCrystalSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.9, radius * 0.22);
  ctx.lineCap = 'round';

  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();

    // Small crystal branches
    const b = radius * 0.52;
    const tip = radius * 0.72;
    ctx.beginPath();
    ctx.moveTo(b, 0);
    ctx.lineTo(tip, -radius * 0.26);
    ctx.moveTo(b, 0);
    ctx.lineTo(tip, radius * 0.26);
    ctx.moveTo(-b, 0);
    ctx.lineTo(-tip, -radius * 0.26);
    ctx.moveTo(-b, 0);
    ctx.lineTo(-tip, radius * 0.26);
    ctx.stroke();
  }
  ctx.restore();
}

export default function ChristmasSnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotionQuery.matches) {
      return;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    const isMobile = width < 768;
    const targetFps = isMobile ? 30 : 48;
    const frameInterval = 1000 / targetFps;

    const snowCount = isMobile ? 28 : 58;
    const bokehCount = isMobile ? 5 : 10;

    const flakes: Snowflake[] = Array.from({ length: snowCount }, (_, idx) => {
      const isCrystal = idx % 3 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: isCrystal ? Math.random() * 3.5 + 4.2 : Math.random() * 2.1 + 1.2,
        vx: (Math.random() - 0.5) * 0.28,
        vy: Math.random() * 0.65 + 0.35,
        alpha: isCrystal ? Math.random() * 0.32 + 0.36 : Math.random() * 0.42 + 0.28,
        swayOffset: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.015 + 0.008,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.014,
        isCrystal,
      };
    });

    const orbs: BokehOrb[] = Array.from({ length: bokehCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 14 + 8,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -(Math.random() * 0.14 + 0.05),
      alpha: Math.random() * 0.09 + 0.04,
      pulsePhase: Math.random() * Math.PI * 2,
      pulseSpeed: Math.random() * 0.02 + 0.01,
    }));

    let rafId = 0;
    let lastTime = 0;
    let tick = 0;
    let isPaused = document.hidden;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
      if (!isPaused) {
        lastTime = performance.now();
      }
    };

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);

      if (isPaused) return;
      if (now - lastTime < frameInterval) return;
      lastTime = now;
      tick += 1;

      ctx.clearRect(0, 0, width, height);

      // Soft golden bokeh particles
      for (let i = 0; i < orbs.length; i++) {
        const orb = orbs[i];
        orb.x += orb.vx;
        orb.y += orb.vy;

        if (orb.y < -orb.r * 2) {
          orb.y = height + orb.r * 2;
          orb.x = Math.random() * width;
        }
        if (orb.x < -orb.r * 2) orb.x = width + orb.r * 2;
        if (orb.x > width + orb.r * 2) orb.x = -orb.r * 2;

        const pulse = 0.75 + 0.25 * Math.sin(tick * orb.pulseSpeed + orb.pulsePhase);
        const alpha = (isDark ? orb.alpha * 1.15 : orb.alpha * 0.85) * pulse;

        const grad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        grad.addColorStop(0, `rgba(245, 208, 118, ${alpha})`);
        grad.addColorStop(0.55, `rgba(251, 191, 36, ${alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp 6-point crystal snowflakes + soft snow dots (outbid.lol festive feel)
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.x += f.vx + Math.sin(tick * f.swaySpeed + f.swayOffset) * 0.26;
        f.y += f.vy;
        f.angle += f.spin;

        if (f.y > height + 12) {
          f.y = -12;
          f.x = Math.random() * width;
        }
        if (f.x < -12) f.x = width + 12;
        if (f.x > width + 12) f.x = -12;

        if (f.isCrystal) {
          const crystalColor = isDark
            ? `rgba(186, 230, 253, ${f.alpha})`
            : `rgba(56, 189, 248, ${f.alpha * 0.65})`;
          drawCrystalSnowflake(ctx, f.x, f.y, f.r, f.angle, crystalColor);
        } else {
          ctx.fillStyle = isDark
            ? `rgba(248, 250, 252, ${f.alpha})`
            : `rgba(11, 93, 107, ${f.alpha * 0.36})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      themeObserver.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="sapcod-christmas-canvas" aria-hidden="true" />;
}
