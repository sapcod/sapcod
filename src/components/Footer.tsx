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
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setNewsletterStatus('✓ Subscribed successfully! Welcome to SapCod Tech Insights.');
        setNewsletterEmail('');
      } else {
        setNewsletterStatus(data.error || 'Please enter a valid email address.');
      }
    } catch {
      setNewsletterStatus('Unable to reach subscription server. Please try again.');
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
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
                <Link href="/sebi-ra-ia-automation">SEBI RA/IA Software</Link>
              </li>
              <li>
                <Link href="/blog">Blog &amp; Insights</Link>
              </li>
              <li>
                <Link href="/faq">FAQs</Link>
              </li>
              <li>
                <Link href="/#contact">Connect With Us</Link>
              </li>
              <li>
                <Link href="/partner-with-us">Partner With Us</Link>
              </li>
              <li>
                <Link href="/portal/login">Login</Link>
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
                <span>DLF Tower, Jasola Vihar, New Delhi, Delhi 110025</span>
              </li>
            </ul>
          </div>

          {/* We Accept */}
          <div className="footer-v2-accept">
            <h4>We Accept</h4>
            <div className="footer-v2-payment">
              <span className="payment-brand-pill" title="Visa">
                <svg width="28" height="10" viewBox="0 0 48 16" fill="none" aria-hidden="true">
                  <path d="M19.5 1.2L16.2 14.8H12.4L15.7 1.2H19.5ZM35.6 9.9L37.5 4.7L38.6 9.9H35.6ZM40.1 14.8H43.6L40.6 1.2H37.4C36.6 1.2 35.9 1.7 35.6 2.4L30.2 14.8H34.2L35 12.6H39.8L40.1 14.8ZM30.1 10.4C30.1 6.8 25.1 6.6 25.1 4.9C25.1 4.3 25.6 3.7 26.8 3.6C27.5 3.5 29.3 3.5 31.3 4.4L32.1 1.6C31 1.2 29.6 0.8 27.9 0.8C24.1 0.8 21.4 2.8 21.4 5.6C21.4 7.7 23.3 8.9 24.8 9.6C26.3 10.3 26.8 10.8 26.8 11.4C26.8 12.4 25.6 12.8 24.5 12.8C22.6 12.8 21.5 12.3 20.6 11.9L19.8 14.8C20.8 15.2 22.5 15.6 24.2 15.6C28.2 15.6 30.1 13.6 30.1 10.4ZM13.7 1.2L8.4 14.8H4.3L1.7 3.9C1.5 3.2 1.3 2.9 0.8 2.6C0 2.2 -1.3 1.8 -2.3 1.6L-2.1 1.2H4.2C5.1 1.2 5.9 1.8 6.1 2.8L7.4 9.7L10.7 1.2H13.7Z" fill="#1A1F71" />
                </svg>
                <span>Visa</span>
              </span>
              <span className="payment-brand-pill" title="Mastercard">
                <svg width="24" height="15" viewBox="0 0 24 15" fill="none" aria-hidden="true">
                  <circle cx="9" cy="7.5" r="6.5" fill="#EB001B" />
                  <circle cx="15" cy="7.5" r="6.5" fill="#F79E1B" fillOpacity="0.88" />
                </svg>
                <span>Mastercard</span>
              </span>
              <span className="payment-brand-pill" title="UPI">
                <svg width="22" height="14" viewBox="0 0 24 16" fill="none" aria-hidden="true">
                  <path d="M5 14L10 2H13.5L8.5 14H5Z" fill="#097939" />
                  <path d="M11 14L16 2H19.5L14.5 14H11Z" fill="#ED752E" />
                </svg>
                <span>UPI</span>
              </span>
              <span className="payment-brand-pill" title="Bank Wire / SWIFT">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" aria-hidden="true">
                  <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Bank Wire</span>
              </span>
              <span className="payment-brand-pill" title="Crypto / USDT">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="#26A17B" />
                  <path d="M13 10.5V8.5H16.5V6.5H7.5V8.5H11V10.5C8.2 10.7 6.5 11.4 6.5 12.2C6.5 13 8.2 13.7 11 13.9V17.5H13V13.9C15.8 13.7 17.5 13 17.5 12.2C17.5 11.4 15.8 10.7 13 10.5Z" fill="#ffffff" />
                </svg>
                <span>Crypto</span>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-v2-bottom">
          <p>
            &copy; {new Date().getFullYear()} <strong>SapCod Innovation Lab</strong>. All rights reserved.
          </p>
          <div className="footer-v2-bottom-links">
            <Link href="/faq">FAQ</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms-of-service">Terms of Service</Link>
            <Link href="/cookie-policy">Cookie Policy</Link>
            <Link href="/sitemap.xml">Sitemap</Link>
            <Link href="/llms.txt">LLMs.txt</Link>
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
