'use client';

import React from 'react';
import {
  SecurityShieldIcon,
  RetinaScanIcon,
  BigDataCloudIcon,
  WalletIcon,
  DecentralizationIcon,
} from './AttachedIcons';

interface AboutProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

export default function About({ onOpenAppointment, onOpenQuote }: AboutProps) {
  return (
    <section
      className="about-premium-v3"
      id="about"
      style={{ position: 'relative', overflow: 'hidden' }}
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
          opacity: 0.12,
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
            'linear-gradient(180deg, var(--canvas-primary) 0%, transparent 22%, transparent 78%, var(--canvas-primary) 100%)',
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
          <div className="about-v3-visual">
            <div
              className="about-v3-founder-card"
              style={{
                position: 'relative',
                width: '100%',
                minHeight: '520px',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid var(--surface-border)',
                boxShadow: '0 22px 50px rgba(2, 6, 23, 0.28)',
              }}
            >
              <img
                src="/assets/founder-sanjeev.jpg"
                alt="Sanjeev Kumar - Founder & Principal Architect, SapCod Innovation Lab"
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

              {/* Bottom 90% Translucent Overlay with Short Founder Message */}
              <div
                style={{
                  position: 'absolute',
                  left: '16px',
                  right: '16px',
                  bottom: '16px',
                  background: 'rgba(11, 17, 32, 0.90)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  color: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#ffffff' }}>
                      Sanjeev Kumar
                    </h4>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#38bdf8', marginTop: '2px' }}>
                      Founder &amp; Principal Architect, SapCod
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
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '8px',
                      background: 'rgba(56, 189, 248, 0.14)',
                      border: '1px solid rgba(56, 189, 248, 0.32)',
                      color: '#7dd3fc',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <i className="fab fa-linkedin"></i> LinkedIn
                  </a>
                </div>
                <p style={{ margin: '10px 0 0', fontSize: '0.84rem', lineHeight: 1.55, color: '#cbd5e1' }}>
                  &ldquo;We build reliable software, SEBI compliance platforms, and trading systems with personal accountability and honest engineering.&rdquo;
                </p>
              </div>
            </div>
          </div>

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
              <div className="about-v3-value">
                <BigDataCloudIcon size={46} badgeVariant="cyan" animated={true} />
                <div className="value-content">
                  <h5>AI-First Approach</h5>
                  <p>Intelligence embedded in every solution we build</p>
                </div>
              </div>
              <div className="about-v3-value">
                <WalletIcon size={46} badgeVariant="mint" animated={true} />
                <div className="value-content">
                  <h5>Client Partnership</h5>
                  <p>Your success is our success — we grow together</p>
                </div>
              </div>
              <div className="about-v3-value">
                <DecentralizationIcon size={46} badgeVariant="purple" animated={true} />
                <div className="value-content">
                  <h5>Innovation Driven</h5>
                  <p>Always ahead of the technology curve</p>
                </div>
              </div>
              <div className="about-v3-value">
                <SecurityShieldIcon size={46} badgeVariant="blue" animated={true} />
                <div className="value-content">
                  <h5>Quality Assured</h5>
                  <p>Rigorous testing for flawless delivery</p>
                </div>
              </div>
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
