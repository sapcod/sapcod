'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sparkles, X } from 'lucide-react';

const DISMISS_KEY = 'sapcod_ny2027_dismissed';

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
  label?: 'left' | 'right';
}

const COLORS = ['#F59E0B', '#FDE68A', '#45C4D6', '#0B5D6B', '#FB7185', '#A78BFA', '#FFFFFF'];
const BALLOON_PALETTE = [
  { color: '#D97706', midColor: '#F59E0B', highlight: '#FEF3C7' },
  { color: '#0891B2', midColor: '#45C4D6', highlight: '#E0F7FA' },
  { color: '#E11D48', midColor: '#FB7185', highlight: '#FFE4E6' },
  { color: '#7C3AED', midColor: '#A78BFA', highlight: '#EDE9FE' },
];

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
  const [dismissed, setDismissed] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const wasDismissed = window.sessionStorage.getItem(DISMISS_KEY) === '1';
      setDismissed(wasDismissed);
      if (!wasDismissed) {
        const timer = window.setTimeout(() => setVisible(true), 450);
        return () => window.clearTimeout(timer);
      }
    } catch {
      setDismissed(false);
      setVisible(true);
    }
  }, []);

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
      // Twinkling stardust across the screen
      ...Array.from({ length: 45 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.25 - Math.random() * 0.4,
        size: 1.8 + Math.random() * 2.5,
        alpha: 0.45 + Math.random() * 0.45,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        kind: 'stardust' as const,
      })),
      // Sparkling 4-point New Year stars
      ...Array.from({ length: 22 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: 0.25 + Math.random() * 0.45,
        size: 5 + Math.random() * 6,
        alpha: 0.65 + Math.random() * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        kind: 'star' as const,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.04,
      })),
      // Curling party streamers / ribbons
      ...Array.from({ length: 18 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.5,
        vy: 0.6 + Math.random() * 0.7,
        size: 8 + Math.random() * 7,
        alpha: 0.7 + Math.random() * 0.25,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        kind: 'streamer' as const,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.07,
      })),
    ];

    // Reduced balloon count: 2 signature balloons + 4 accent balloons
    const balloons: Balloon[] = [
      {
        x: Math.max(72, window.innerWidth * 0.075),
        y: window.innerHeight * 0.75,
        vy: -0.55,
        radiusX: 46,
        radiusY: 56,
        color: '#B45309',
        midColor: '#F59E0B',
        highlight: '#FEF3C7',
        phase: 0.4,
        swayAmp: 12,
        alpha: 0.92,
        label: 'left',
      },
      {
        x: Math.min(window.innerWidth - 72, window.innerWidth * 0.925),
        y: window.innerHeight * 0.58,
        vy: -0.58,
        radiusX: 46,
        radiusY: 56,
        color: '#0B5D6B',
        midColor: '#0891B2',
        highlight: '#CFFAFE',
        phase: 2.1,
        swayAmp: 12,
        alpha: 0.92,
        label: 'right',
      },
      ...Array.from({ length: 4 }, (_, i) => {
        const pal = BALLOON_PALETTE[i % BALLOON_PALETTE.length];
        return {
          x: window.innerWidth * (0.22 + i * 0.18),
          y: window.innerHeight + 40 + i * 110,
          vy: -0.7 - Math.random() * 0.4,
          radiusX: 22 + Math.random() * 8,
          radiusY: 27 + Math.random() * 10,
          color: pal.color,
          midColor: pal.midColor,
          highlight: pal.highlight,
          phase: Math.random() * Math.PI * 2,
          swayAmp: 14,
          alpha: 0.75,
        };
      }),
    ];

    const spawnBurst = (cx: number, cy: number) => {
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const speed = 1.8 + Math.random() * 3.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 4 + Math.random() * 4,
          alpha: 0.98,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          phase: Math.random() * Math.PI * 2,
          kind: 'confetti',
          life: 0,
          maxLife: 95 + Math.random() * 45,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
        });
      }
    };

    // Initial full-screen celebration bursts
    spawnBurst(window.innerWidth * 0.18, window.innerHeight * 0.22);
    spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.18);
    spawnBurst(window.innerWidth * 0.82, window.innerHeight * 0.24);
    spawnBurst(window.innerWidth * 0.32, window.innerHeight * 0.55);
    spawnBurst(window.innerWidth * 0.68, window.innerHeight * 0.52);

    let lastBurst = 0;

    const render = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Continuous full-screen celebration bursts every ~1.5s
      if (t - lastBurst > 1500) {
        lastBurst = t;
        spawnBurst(
          canvas.width * (0.08 + Math.random() * 0.84),
          canvas.height * (0.1 + Math.random() * 0.7)
        );
      }

      // Draw rising balloons
      for (const b of balloons) {
        b.y += b.vy;
        const swayX = b.x + Math.sin(t * 0.0012 + b.phase) * b.swayAmp;
        const tilt = Math.cos(t * 0.0012 + b.phase) * 0.07;

        if (b.y < -130) {
          b.y = canvas.height + 90 + Math.random() * 60;
          if (b.label === 'left') {
            b.x = Math.max(72, canvas.width * 0.075);
          } else if (b.label === 'right') {
            b.x = Math.min(canvas.width - 72, canvas.width * 0.925);
          } else {
            b.x = canvas.width * (0.15 + Math.random() * 0.7);
          }
        }

        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.translate(swayX, b.y);
        ctx.rotate(tilt);

        // Wavy string
        ctx.strokeStyle = b.label ? 'rgba(253, 230, 138, 0.9)' : 'rgba(203, 213, 225, 0.75)';
        ctx.lineWidth = b.label ? 1.6 : 1.25;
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

        if (b.label) {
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
        }

        ctx.restore();
      }

      // Draw stardust, stars, streamers & confetti
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.kind === 'confetti') {
          p.life = (p.life ?? 0) + 1;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.036;
          p.vx *= 0.985;
          p.rotation = (p.rotation ?? 0) + (p.vRot ?? 0);
          const progress = p.life / (p.maxLife ?? 100);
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
          p.x += p.vx + Math.sin(t * 0.001 + p.phase) * 0.2;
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
          p.x += p.vx + Math.sin(t * 0.002 + p.phase) * 0.45;
          p.y += p.vy;
          p.rotation = (p.rotation ?? 0) + (p.vRot ?? 0.04);
          if (p.y > canvas.height + 25) {
            p.y = -25;
            p.x = Math.random() * canvas.width;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation ?? 0);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-p.size, 0);
          ctx.quadraticCurveTo(0, -p.size * 0.6, p.size, 0);
          ctx.stroke();
          ctx.restore();
        } else {
          p.x += p.vx + Math.sin(t * 0.0008 + p.phase) * 0.16;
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

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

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

      {!dismissed && (
        <aside
          aria-label="New Year 2027 Greeting"
          style={{
            position: 'fixed',
            bottom: '22px',
            left: '22px',
            zIndex: 60,
            maxWidth: '320px',
            padding: '12px 14px',
            borderRadius: '14px',
            background: 'rgba(11, 24, 33, 0.88)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: '1px solid rgba(253, 230, 138, 0.35)',
            boxShadow: '0 18px 40px -12px rgba(7, 16, 21, 0.45)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#F8FAFC',
            fontFamily: "var(--font-sans, 'Work Sans', sans-serif)",
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(14px)',
            transition: 'opacity 0.4s ease, transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(69, 196, 214, 0.25))',
              border: '1px solid rgba(253, 230, 138, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              color: '#FDE68A',
            }}
          >
            <Sparkles size={18} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontFamily: "var(--font-heading, 'Chillax', sans-serif)",
                fontSize: '0.88rem',
                fontWeight: 700,
                letterSpacing: '-0.01em',
                background: 'linear-gradient(90deg, #FDE68A 0%, #FFFFFF 55%, #45C4D6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                lineHeight: 1.25,
              }}
            >
              Happy New Year 2027
            </div>
            <div
              style={{
                fontSize: '0.73rem',
                color: '#CBD5E1',
                lineHeight: 1.35,
                marginTop: '2px',
              }}
            >
              Wishing you breakthroughs in AI &amp; FinTech.
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss New Year 2027 greeting"
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#94A3B8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={14} />
          </button>
        </aside>
      )}
    </div>
  );
}
