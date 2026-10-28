'use client';

import React from 'react';

interface TestimonialsProps {
  onOpenQuote?: () => void;
}

export default function Testimonials({ onOpenQuote }: TestimonialsProps) {
  return (
    <section className="sapcod-testi-new" id="testimonials">
      <div className="testi-container">
        {/* Section Header */}
        <div className="testi-new-header">
          <div className="testi-new-badge">
            <i className="fas fa-check-double"></i> // 03 PROVEN IMPACT &amp; METRICS
          </div>
          <h2 className="testi-new-title">
            Enterprise Client <span>Testimonials</span>
          </h2>
          <p className="testi-new-subtitle">
            Direct feedback and performance benchmarks from founders, CTOs, and asset managers powered by SapCod Innovation Lab.
          </p>
        </div>

        {/* Stats Row */}
        <div className="testi-new-stats">
          <div className="testi-new-stat">
            <span className="stat-icon"><i className="fas fa-star" style={{ color: '#f59e0b' }}></i></span>
            <div className="stat-number">99.8%</div>
            <div className="stat-label">Client Satisfaction</div>
          </div>
          <div className="testi-new-stat">
            <span className="stat-icon"><i className="fas fa-comments" style={{ color: '#3b82f6' }}></i></span>
            <div className="stat-number">250+</div>
            <div className="stat-label">5-Star Reviews</div>
          </div>
          <div className="testi-new-stat">
            <span className="stat-icon"><i className="fas fa-arrows-rotate" style={{ color: '#10b981' }}></i></span>
            <div className="stat-number">85%</div>
            <div className="stat-label">Repeat Clients</div>
          </div>
          <div className="testi-new-stat">
            <span className="stat-icon"><i className="fas fa-trophy" style={{ color: '#8b5cf6' }}></i></span>
            <div className="stat-number">12+</div>
            <div className="stat-label">Industry Awards</div>
          </div>
        </div>

        {/* Testimonials Grid */}
        <div className="testi-new-grid">
          {/* Testimonial 1 */}
          <div className="testi-new-card">
            <span className="testi-new-quote q-blue">&ldquo;</span>
            <div className="testi-new-stars-row">★★★★★</div>
            <p className="testi-new-text">
              &quot;SapCod transformed our online presence completely. Their AI-powered trading
              strategy and multi-broker bridge increased our execution speed and returns by 40%
              within just three months. Highly recommended!&quot;
            </p>
            <div className="testi-new-author">
              <div className="testi-new-avatar av-blue">RK</div>
              <div className="testi-new-author-info">
                <h4>Rajesh Kumar</h4>
                <span>CEO, FinTech Solutions</span>
                <div className="testi-new-verified">
                  <i className="fas fa-check-circle"></i> Verified Client
                </div>
              </div>
            </div>
          </div>

          {/* Testimonial 2 */}
          <div className="testi-new-card">
            <span className="testi-new-quote q-green">&ldquo;</span>
            <div className="testi-new-stars-row">★★★★★</div>
            <p className="testi-new-text">
              &quot;The Next.js SaaS platform SapCod built for us is not only visually stunning but
              incredibly fast. Our user conversion rate improved by 65% within the first month.
              Outstanding results!&quot;
            </p>
            <div className="testi-new-author">
              <div className="testi-new-avatar av-green">PS</div>
              <div className="testi-new-author-info">
                <h4>Priya Sharma</h4>
                <span>Founder, StyleHub</span>
                <div className="testi-new-verified">
                  <i className="fas fa-check-circle"></i> Verified Client
                </div>
              </div>
            </div>
          </div>

          {/* Testimonial 3 */}
          <div className="testi-new-card">
            <span className="testi-new-quote q-purple">&ldquo;</span>
            <div className="testi-new-stars-row">★★★★★</div>
            <p className="testi-new-text">
              &quot;Their AI autonomous agent pipelines and custom ERP middleware solved our workflow
              bottlenecks completely. SapCod understood our vision and delivered ahead of
              deadline.&quot;
            </p>
            <div className="testi-new-author">
              <div className="testi-new-avatar av-purple">AM</div>
              <div className="testi-new-author-info">
                <h4>Amit Mehta</h4>
                <span>Director, InnovateTech</span>
                <div className="testi-new-verified">
                  <i className="fas fa-check-circle"></i> Verified Client
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="testi-new-cta">
          <h3>Ready to Be Our Next Success Story?</h3>
          <p>Join 250+ happy clients who have transformed their businesses with SapCod.</p>
          <button
            type="button"
            className="testi-new-cta-btn"
            onClick={() => {
              if (onOpenQuote) onOpenQuote();
              else {
                const el = document.getElementById('quote');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            <i className="fas fa-rocket"></i> Start Your Project Today
            <i className="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    </section>
  );
}
