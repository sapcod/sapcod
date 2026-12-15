'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  SecurityShieldIcon,
  BigDataCloudIcon,
  WalletIcon,
  DecentralizationIcon,
} from './AttachedIcons';

interface AboutProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

export default function About({ onOpenAppointment, onOpenQuote }: AboutProps) {
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 95%', 'center 52%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.5,
    restDelta: 0.0005,
  });

  // Founder Photo: enters Left -> Right when scrolling down; reverses Right -> Left when scrolling up
  const photoX = useTransform(smoothProgress, [0, 0.85, 1], [-140, 0, 0]);
  const photoOpacity = useTransform(smoothProgress, [0, 0.55, 1], [0, 1, 1]);

  // 4 Small Value Grid Cards: enter Right -> Left (staggered) when scrolling down; reverse Left -> Right when scrolling up
  const card1X = useTransform(smoothProgress, [0.05, 0.72, 1], [130, 0, 0]);
  const card1Opacity = useTransform(smoothProgress, [0.05, 0.52, 1], [0, 1, 1]);

  const card2X = useTransform(smoothProgress, [0.14, 0.80, 1], [140, 0, 0]);
  const card2Opacity = useTransform(smoothProgress, [0.14, 0.60, 1], [0, 1, 1]);

  const card3X = useTransform(smoothProgress, [0.22, 0.88, 1], [150, 0, 0]);
  const card3Opacity = useTransform(smoothProgress, [0.22, 0.68, 1], [0, 1, 1]);

  const card4X = useTransform(smoothProgress, [0.30, 0.96, 1], [160, 0, 0]);
  const card4Opacity = useTransform(smoothProgress, [0.30, 0.76, 1], [0, 1, 1]);

  return (
    <section
      ref={sectionRef}
      className="about-premium-v3"
      id="about"
      style={{ position: 'relative', overflowX: 'clip' }}
    >
      {/* Subtle Full-Width Background Image */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/assets/sapcod-founder-banner.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center right',
          opacity: 0.06,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, var(--surface-muted, #F4FAFB) 0%, transparent 22%, transparent 78%, var(--surface-muted, #F4FAFB) 100%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        {/* Section Header */}
        <div className="about-v3-header">
          <span className="about-v3-chip">
            <i className="fas fa-users"></i> Who We Are
          </span>
          <h2 className="about-v3-title">
            Pioneering <span className="text-gradient">Digital Innovation</span> Since 2020
          </h2>
          <p className="about-v3-subtitle">
            We&apos;re not just an IT vendor — we are your dedicated engineering partner,
            building reliable software, AI workflows, and trading systems that power real business growth.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="about-v3-main">
          {/* Left: Full-Bleed Founder Card with 90% Translucent Bottom Message */}
          <motion.div
            className="about-v3-visual"
            style={{ x: photoX, opacity: photoOpacity, willChange: 'transform, opacity' }}
          >
            <div
              className="about-v3-founder-card"
              style={{
                position: 'relative',
                width: '100%',
                minHeight: '620px',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid var(--surface-border)',
                boxShadow: '0 22px 50px rgba(2, 6, 23, 0.28)',
              }}
            >
              <img
                src="/assets/founder-sanjeev.jpg"
                alt="Sanjeev Kumar - Founder, SapCod Innovation Lab"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  display: 'block',
                }}
              />

              {/* Bottom 90% Translucent Overlay with Compact Founder Message */}
              <div
                style={{
                  position: 'absolute',
                  left: '10px',
                  right: '10px',
                  bottom: '10px',
                  background: 'rgba(11, 17, 32, 0.86)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: '12px',
                  padding: '9px 12px',
                  color: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: '#ffffff' }}>
                      Sanjeev Kumar
                    </h4>
                    <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#45C4D6', marginTop: '1px' }}>
                      Founder, SapCod Innovation Lab
                    </div>
                  </div>
                  <a
                    href="https://www.linkedin.com/in/sanjeevukumar/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sanjeev Kumar on LinkedIn"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 8px',
                      borderRadius: '7px',
                      background: 'rgba(69, 196, 214, 0.16)',
                      border: '1px solid rgba(69, 196, 214, 0.35)',
                      color: '#45C4D6',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <i className="fab fa-linkedin"></i> LinkedIn
                  </a>
                </div>
                <p style={{ margin: '5px 0 0', fontSize: '0.73rem', lineHeight: 1.38, color: '#cbd5e1' }}>
                  &ldquo;We build reliable software, SEBI compliance platforms, and trading systems with personal accountability and honest engineering.&rdquo;
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right: Content */}
          <div className="about-v3-content">
            <h3>
              We Transform Ideas Into <span className="highlight">Powerful Digital Solutions</span>
            </h3>

            <p className="about-v3-text">
              Founded in 2020, <strong>SapCod</strong> has grown from a small team of passionate
              developers into a full-service technology partner serving clients across{' '}
              <strong>15+ countries</strong>. We combine deep technical expertise with creative
              innovation to deliver solutions that make a real difference.
            </p>

            <p className="about-v3-text">
              Our team of <strong>15+ engineers, designers, and strategists</strong> works at the
              intersection of technology and business — building websites, software, AI systems, and
              brands that drive measurable results.
            </p>

            {/* Core Values with Attached Icons */}
            <div className="about-v3-values">
              <motion.div
                className="about-v3-value"
                style={{ x: card1X, opacity: card1Opacity, willChange: 'transform, opacity' }}
              >
                <BigDataCloudIcon size={46} badgeVariant="cyan" animated={true} />
                <div className="value-content">
                  <h5>AI-First Approach</h5>
                  <p>Intelligence embedded in every solution we build</p>
                </div>
              </motion.div>
              <motion.div
                className="about-v3-value"
                style={{ x: card2X, opacity: card2Opacity, willChange: 'transform, opacity' }}
              >
                <WalletIcon size={46} badgeVariant="mint" animated={true} />
                <div className="value-content">
                  <h5>Client Partnership</h5>
                  <p>Your success is our success — we grow together</p>
                </div>
              </motion.div>
              <motion.div
                className="about-v3-value"
                style={{ x: card3X, opacity: card3Opacity, willChange: 'transform, opacity' }}
              >
                <DecentralizationIcon size={46} badgeVariant="purple" animated={true} />
                <div className="value-content">
                  <h5>Innovation Driven</h5>
                  <p>Always ahead of the technology curve</p>
                </div>
              </motion.div>
              <motion.div
                className="about-v3-value"
                style={{ x: card4X, opacity: card4Opacity, willChange: 'transform, opacity' }}
              >
                <SecurityShieldIcon size={46} badgeVariant="blue" animated={true} />
                <div className="value-content">
                  <h5>Quality Assured</h5>
                  <p>Rigorous testing for flawless delivery</p>
                </div>
              </motion.div>
            </div>

            {/* CTA */}
            <div className="about-v3-cta">
              <button
                type="button"
                className="btn-about-primary"
                onClick={() => {
                  if (onOpenQuote) onOpenQuote();
                  else {
                    const el = document.getElementById('quote');
                    if (el) el.scrollIntoView({ behavior: 'auto' });
                  }
                }}
              >
                <i className="fas fa-paper-plane"></i> Start Your Project
              </button>
              <button
                type="button"
                className="btn-about-outline"
                onClick={onOpenAppointment}
                title="Schedule 1-on-1 Consultation"
              >
                <i className="fas fa-calendar-check"></i> Schedule a Call
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
