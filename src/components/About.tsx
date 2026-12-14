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
    <section className="about-premium-v3" id="about">
      <div className="container">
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
          {/* Left: Human Studio Photography + Founder Card */}
          <div className="about-v3-visual" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                borderRadius: '18px',
                overflow: 'hidden',
                border: '1px solid var(--surface-border)',
                boxShadow: '0 20px 45px rgba(2, 6, 23, 0.25)',
                position: 'relative',
              }}
            >
              <img
                src="/assets/hero-engineering-studio.jpg"
                alt="SapCod Innovation Lab Engineering Studio"
                style={{ width: '100%', height: '270px', objectFit: 'cover', display: 'block' }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: '16px 20px',
                  background: 'linear-gradient(180deg, transparent 0%, rgba(6, 9, 19, 0.88) 100%)',
                  color: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                <span>New Delhi Engineering Studio &bull; Global Delivery</span>
                <span style={{ color: '#38bdf8' }}>Est. 2020</span>
              </div>
            </div>

            {/* Founder Message Card */}
            <div
              className="about-v3-founder-card"
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--surface-border)',
                borderRadius: '18px',
                padding: '22px',
                display: 'flex',
                gap: '18px',
                alignItems: 'flex-start',
                boxShadow: '0 14px 34px rgba(2, 6, 23, 0.14)',
              }}
            >
              <img
                src="/assets/founder-sanjeev.jpg"
                alt="Sanjeev Kumar - Founder & CEO, SapCod Innovation Lab"
                style={{
                  width: '82px',
                  height: '82px',
                  borderRadius: '14px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  flexShrink: 0,
                  border: '2px solid rgba(59, 130, 246, 0.45)',
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      Sanjeev Kumar
                    </h4>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#3b82f6', marginTop: '2px' }}>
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
                      padding: '5px 10px',
                      borderRadius: '8px',
                      background: 'rgba(10, 102, 194, 0.12)',
                      border: '1px solid rgba(10, 102, 194, 0.28)',
                      color: '#0a66c2',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <i className="fab fa-linkedin"></i> LinkedIn
                  </a>
                </div>
                <p style={{ margin: '10px 0 0', fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                  &ldquo;When we started SapCod, our goal was simple: build software that people actually enjoy using and can rely on every single day. Whether it is a SEBI compliance platform, a trading bridge, or an enterprise web app, we treat every project with personal accountability and honest engineering.&rdquo;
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
