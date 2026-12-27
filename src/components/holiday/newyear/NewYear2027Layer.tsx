'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  phase: number;
  kind: 'stardust' | 'confetti' | 'star' | 'streamer';
  life?: number;
  maxLife?: number;
  rotation?: number;
  vRot?: number;
}

interface Balloon {
  x: number;
  y: number;
  vy: number;
  radiusX: number;
  radiusY: number;
  color: string;
  midColor: string;
  highlight: string;
  phase: number;
  swayAmp: number;
  alpha: number;
  label: 'left' | 'right';
}

const COLORS = ['#F59E0B', '#FDE68A', '#45C4D6', '#0B5D6B', '#FFFFFF'];

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.35;
    const angle = (Math.PI / 4) * i;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export default function NewYear2027Layer() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [
      // Subtle twinkling stardust
      ...Array.from({ length: 18 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.18 - Math.random() * 0.25,
        size: 1.5 + Math.random() * 2,
        alpha: 0.3 + Math.random() * 0.35,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        kind: 'stardust' as const,
      })),
      // Few sparkling 4-point stars
      ...Array.from({ length: 8 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.2,
        vy: 0.2 + Math.random() * 0.3,
        size: 4 + Math.random() * 4,
        alpha: 0.45 + Math.random() * 0.25,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        kind: 'star' as const,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.03,
      })),
      // Few curling party streamers
      ...Array.from({ length: 6 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: 0.45 + Math.random() * 0.45,
        size: 7 + Math.random() * 5,
        alpha: 0.45 + Math.random() * 0.2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        kind: 'streamer' as const,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.05,
      })),
    ];

    // Only left & right signature "HAPPY NEW YEAR 2027" balloons
    const balloons: Balloon[] = [
      {
        x: Math.max(72, window.innerWidth * 0.075),
        y: window.innerHeight * 0.75,
        vy: -0.5,
        radiusX: 46,
        radiusY: 56,
        color: '#B45309',
        midColor: '#F59E0B',
        highlight: '#FEF3C7',
        phase: 0.4,
        swayAmp: 10,
        alpha: 0.92,
        label: 'left',
      },
      {
        x: Math.min(window.innerWidth - 72, window.innerWidth * 0.925),
        y: window.innerHeight * 0.58,
        vy: -0.52,
        radiusX: 46,
        radiusY: 56,
        color: '#0B5D6B',
        midColor: '#0891B2',
        highlight: '#CFFAFE',
        phase: 2.1,
        swayAmp: 10,
        alpha: 0.92,
        label: 'right',
      },
    ];

    const spawnBurst = (cx: number, cy: number) => {
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
        const speed = 1.2 + Math.random() * 2.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          size: 3 + Math.random() * 3,
          alpha: 0.8,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          phase: Math.random() * Math.PI * 2,
          kind: 'confetti',
          life: 0,
          maxLife: 80 + Math.random() * 35,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
        });
      }
    };

    // Subtle initial bursts
    spawnBurst(window.innerWidth * 0.2, window.innerHeight * 0.24);
    spawnBurst(window.innerWidth * 0.8, window.innerHeight * 0.24);

    let lastBurst = 0;

    const render = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Gentle celebration burst every ~4.5s
      if (t - lastBurst > 4500) {
        lastBurst = t;
        spawnBurst(
          canvas.width * (0.15 + Math.random() * 0.7),
          canvas.height * (0.15 + Math.random() * 0.45)
        );
      }

      // Draw left & right rising balloons
      for (const b of balloons) {
        b.y += b.vy;
        const swayX = b.x + Math.sin(t * 0.0012 + b.phase) * b.swayAmp;
        const tilt = Math.cos(t * 0.0012 + b.phase) * 0.07;

        if (b.y < -130) {
          b.y = canvas.height + 90 + Math.random() * 60;
          b.x =
            b.label === 'left'
              ? Math.max(72, canvas.width * 0.075)
              : Math.min(canvas.width - 72, canvas.width * 0.925);
        }

        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.translate(swayX, b.y);
        ctx.rotate(tilt);

        // Wavy string
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, b.radiusY + 4);
        ctx.bezierCurveTo(
          Math.sin(t * 0.003 + b.phase) * 9,
          b.radiusY + 20,
          -Math.sin(t * 0.003 + b.phase) * 9,
          b.radiusY + 36,
          0,
          b.radiusY + 54
        );
        ctx.stroke();

        // Balloon knot
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(-4, b.radiusY + 4);
        ctx.lineTo(4, b.radiusY + 4);
        ctx.lineTo(0, b.radiusY - 1);
        ctx.closePath();
        ctx.fill();

        // 3D-like balloon body
        const grad = ctx.createRadialGradient(
          -b.radiusX * 0.32,
          -b.radiusY * 0.35,
          2,
          0,
          0,
          b.radiusY * 1.1
        );
        grad.addColorStop(0, b.highlight);
        grad.addColorStop(0.35, b.midColor);
        grad.addColorStop(1, b.color);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.radiusX, b.radiusY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glossy specular shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(
          -b.radiusX * 0.36,
          -b.radiusY * 0.34,
          b.radiusX * 0.16,
          b.radiusY * 0.28,
          -0.45,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // "HAPPY NEW YEAR 2027" badge
        ctx.fillStyle = 'rgba(11, 24, 33, 0.55)';
        ctx.beginPath();
        ctx.roundRect(-b.radiusX * 0.82, -18, b.radiusX * 1.64, 36, 10);
        ctx.fill();

        ctx.strokeStyle = 'rgba(253, 230, 138, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '800 9px "Work Sans", sans-serif';
        ctx.fillText('HAPPY NEW YEAR', 0, -6);

        ctx.fillStyle = '#45C4D6';
        ctx.font = '800 13px "Chillax", "Work Sans", sans-serif';
        ctx.fillText('2027', 0, 9);

        ctx.restore();
      }

      // Draw stardust, stars, streamers & confetti
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.kind === 'confetti') {
          p.life = (p.life ?? 0) + 1;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.032;
          p.vx *= 0.985;
          p.rotation = (p.rotation ?? 0) + (p.vRot ?? 0);
          const progress = p.life / (p.maxLife ?? 90);
          if (progress >= 1) {
            particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha * (1 - progress);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation ?? 0);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        } else if (p.kind === 'star') {
          p.x += p.vx + Math.sin(t * 0.001 + p.phase) * 0.15;
          p.y += p.vy;
          p.rotation = (p.rotation ?? 0) + (p.vRot ?? 0.02);
          if (p.y > canvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * canvas.width;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(t * 0.004 + p.phase));
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation ?? 0);
          ctx.fillStyle = p.color;
          drawFourPointStar(ctx, p.size);
          ctx.restore();
        } else if (p.kind === 'streamer') {
          p.x += p.vx + Math.sin(t * 0.002 + p.phase) * 0.35;
          p.y += p.vy;
          p.rotation = (p.rotation ?? 0) + (p.vRot ?? 0.03);
          if (p.y > canvas.height + 25) {
            p.y = -25;
            p.x = Math.random() * canvas.width;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation ?? 0);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-p.size, 0);
          ctx.quadraticCurveTo(0, -p.size * 0.6, p.size, 0);
          ctx.stroke();
          ctx.restore();
        } else {
          p.x += p.vx + Math.sin(t * 0.0008 + p.phase) * 0.12;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = canvas.height + 10;
            p.x = Math.random() * canvas.width;
          }
          if (p.x < -10) p.x = canvas.width + 10;
          if (p.x > canvas.width + 10) p.x = -10;

          const twinkle = 0.6 + 0.4 * Math.sin(t * 0.003 + p.phase);
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (
    pathname?.startsWith('/portal') ||
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/embed')
  ) {
    return null;
  }

  return (
    <div data-holiday-layer="new-year-2027">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 55,
        }}
      />
    </div>
  );
}
