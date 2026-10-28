'use client';

import React from 'react';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { AboutTrustComposition } from '@/components/remotion/AboutTrustComposition';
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
            <i className="fas fa-terminal"></i> // 01 ARCHITECTURE & PHILOSOPHY
          </span>
          <h2 className="about-v3-title">
            Pioneering <span className="text-gradient">Digital Innovation</span> Since 2020
          </h2>
          <p className="about-v3-subtitle">
            We&apos;re not just an IT vendor — we are your strategic engineering partner,
            architecting resilient, high-concurrency solutions that power compounding business growth.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="about-v3-main">
          {/* Left: Remotion Visual Story */}
          <div className="about-v3-visual">
            <RemotionPlayerCard
              component={AboutTrustComposition}
              durationInFrames={480}
              compositionWidth={560}
              compositionHeight={440}
              fps={60}
            />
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
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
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

        {/* Mission & Vision Row */}
        <div className="about-v3-mv-row">
          <div className="about-v3-mv-card mission-card">
            <div className="mv-icon-wrap">
              <i className="fas fa-bullseye"></i>
            </div>
            <h4>Our Mission</h4>
            <p>
              To democratize advanced technology and make enterprise-grade AI solutions accessible to
              businesses of every size, enabling them to compete and thrive in the digital economy.
            </p>
          </div>
          <div className="about-v3-mv-card vision-card">
            <div className="mv-icon-wrap">
              <i className="fas fa-eye"></i>
            </div>
            <h4>Our Vision</h4>
            <p>
              To be the global standard for AI-powered business solutions — creating a future where
              technology seamlessly amplifies human potential and drives sustainable growth.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
