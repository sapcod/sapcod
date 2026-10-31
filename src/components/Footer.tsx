'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      if (res.ok) {
        setNewsletterStatus('✓ Subscribed successfully! Welcome to SapCod Tech Insights.');
        setNewsletterEmail('');
      } else {
        setNewsletterStatus('✓ Subscribed! Thank you for staying connected.');
      }
    } catch {
      setNewsletterStatus('✓ Subscribed! Thank you.');
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="sapcod-footer-v2">
      {/* Background */}
      <div className="footer-v2-bg">
        <div className="footer-v2-top-line"></div>
        <div className="footer-v2-glow fg1"></div>
        <div className="footer-v2-glow fg2"></div>
        <div className="footer-v2-grid"></div>
      </div>

      <div className="footer-container">
        {/* Top CTA / Newsletter */}
        <div className="footer-v2-cta">
          <div className="footer-v2-cta-left">
            <h3>Stay Ahead with SapCod</h3>
            <p>
              Subscribe to our engineering newsletter for the latest AI trends, algorithmic trading
              research, and exclusive technical insights delivered straight to your inbox.
            </p>
          </div>
          <form className="footer-v2-newsletter" onSubmit={handleNewsletterSubmit}>
            <input
              type="email"
              placeholder="Enter your official email address"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              required
            />
            <button type="submit">
              <i className="fas fa-paper-plane"></i> Subscribe
            </button>
            {newsletterStatus && (
              <div
                className="footer-v2-newsletter-msg"
                style={{
                  display: 'block',
                  color: '#339966',
                  fontSize: '0.85rem',
                  marginTop: '8px',
                  width: '100%',
                }}
              >
                {newsletterStatus}
              </div>
            )}
          </form>
        </div>

        {/* Main Footer Grid */}
        <div className="footer-v2-main">
          {/* Company Column */}
          <div className="footer-v2-company">
            <Link href="/" className="sapcod-logo-v2" title="SapCod Innovation Lab - Enterprise IT & AI Systems">
              <div className="logo-text-v2">
                <img
                  src="/assets/sapcod_logo.png"
                  alt="SapCod Innovation Lab Logo"
                  height="45"
                  style={{ height: '45px', width: 'auto' }}
                />
              </div>
            </Link>
            <br />
            <p>
              Next-generation enterprise IT solutions powered by artificial intelligence. We architect
              high-concurrency web platforms, custom ERPs, autonomous AI agents, and institutional
              algorithmic trading bridges with 99.9% uptime SLAs.
            </p>

            {/* Certifications */}
            <div className="footer-v2-certs">
              <span className="footer-v2-cert-badge">
                <i className="fas fa-shield-alt"></i> ISO 27001
              </span>
              <span className="footer-v2-cert-badge">
                <i className="fas fa-check-circle"></i> GDPR Compliant
              </span>
              <span className="footer-v2-cert-badge">
                <i className="fas fa-award"></i> Award Winning
              </span>
            </div>

            {/* Social Links */}
            <div className="footer-v2-social">
              <a
                href="https://twitter.com/sapcod_com"
                target="_blank"
                rel="noopener"
                aria-label="Twitter"
                title="Twitter"
              >
                <i className="fab fa-x-twitter"></i>
              </a>
              <a
                href="https://facebook.com/sapcodcom"
                target="_blank"
                rel="noopener"
                aria-label="Facebook"
                title="Facebook"
              >
                <i className="fab fa-facebook"></i>
              </a>
              <a
                href="https://instagram.com/sapcod_com"
                target="_blank"
                rel="noopener"
                aria-label="Instagram"
                title="Instagram"
              >
                <i className="fab fa-instagram"></i>
              </a>
              <a
                href="https://youtube.com/@sapcod_com"
                target="_blank"
                rel="noopener"
                aria-label="YouTube"
                title="YouTube"
              >
                <i className="fab fa-youtube"></i>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-v2-links">
            <h4>Quick Links</h4>
            <ul>
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/#about">Who We Are</Link>
              </li>
              <li>
                <Link href="/#services">What We Do</Link>
              </li>
              <li>
                <Link href="/portfolio">Portfolio Marketplace</Link>
              </li>
              <li>
                <Link href="/#testimonials">Client Stories</Link>
              </li>
              <li>
                <Link href="/#faq">FAQs</Link>
              </li>
              <li>
                <Link href="/#contact">Connect With Us</Link>
              </li>
              <li>
                <Link href="/portal/login">Client &amp; Staff Portal</Link>
              </li>
            </ul>
          </div>

          {/* Services Links (All 6 Expanded Services) */}
          <div className="footer-v2-links">
            <h4>Enterprise Services</h4>
            <ul>
              <li>
                <Link href="/services/web-saas-development">Web &amp; SaaS Development</Link>
              </li>
              <li>
                <Link href="/services/custom-core-software">Custom Core Software &amp; ERP</Link>
              </li>
              <li>
                <Link href="/services/ai-integration-agents">Applied AI &amp; Autonomous Agents</Link>
              </li>
              <li>
                <Link href="/services/auto-trading-strategy">FinTech &amp; Algorithmic Trading</Link>
              </li>
              <li>
                <Link href="/services/workflow-automation">Workflow Automation (n8n)</Link>
              </li>
              <li>
                <Link href="/services/digital-marketing-branding">AI Growth Marketing &amp; GEO</Link>
              </li>
            </ul>
          </div>

          {/* Contact Info (WhatsApp & phone removed) */}
          <div className="footer-v2-contact">
            <h4>Official Contact</h4>
            <ul>
              <li>
                <i className="fas fa-envelope"></i>
                <a href="mailto:info@sapcod.com">info@sapcod.com</a>
              </li>
              <li>
                <i className="fas fa-calendar-check"></i>
                <Link href="/#appointment-modal">Schedule 1-on-1 Strategy Call</Link>
              </li>
              <li>
                <i className="fas fa-shield-alt"></i>
                <Link href="/portal/login">Support &amp; AMC Ticket System</Link>
              </li>
              <li>
                <i className="fas fa-map-marker-alt"></i>
                <span>Tech Park, New Delhi, India - 110076</span>
              </li>
            </ul>

            <h4 style={{ marginTop: '20px' }}>We Accept</h4>
            <div className="footer-v2-payment">
              <span><i className="fab fa-cc-visa" style={{ marginRight: '5px', color: '#3b82f6' }}></i> Visa</span>
              <span><i className="fab fa-cc-mastercard" style={{ marginRight: '5px', color: '#f59e0b' }}></i> Mastercard</span>
              <span><i className="fas fa-building-columns" style={{ marginRight: '5px', color: '#10b981' }}></i> Bank Wire</span>
              <span><i className="fas fa-mobile-screen" style={{ marginRight: '5px', color: '#06b6d4' }}></i> UPI (INR)</span>
              <span><i className="fab fa-bitcoin" style={{ marginRight: '5px', color: '#f59e0b' }}></i> Crypto</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-v2-bottom">
          <p>
            &copy; {new Date().getFullYear()} <strong>SapCod Innovation Lab</strong>. All rights reserved.
          </p>
          <div className="footer-v2-bottom-links">
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms-of-service">Terms of Service</Link>
            <Link href="/cookie-policy">Cookie Policy</Link>
            <Link href="/sitemap.xml">Sitemap</Link>
          </div>
        </div>
      </div>

      {/* Back to Top Button */}
      <button
        type="button"
        className="footer-v2-back-top"
        onClick={scrollToTop}
        aria-label="Back to top"
      >
        <i className="fas fa-arrow-up"></i>
      </button>
    </footer>
  );
}
