'use client';

import React, { useState } from 'react';
import { InlineBookingCalendar } from '@/components/BookingModal';

interface ContactSectionProps {
  onOpenAppointment?: () => void;
}

export default function ContactSection({ onOpenAppointment }: ContactSectionProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSubmitted(true);
      } else {
        setErrorMsg(data.error || 'Failed to send message. Please try again.');
      }
    } catch {
      setErrorMsg('Network error. Please try again or email us directly at info@sapcod.com.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="sapcod-contact-v2" id="contact">
      <div className="container">
        {/* Header */}
        <div className="contact-v2-header">
          <div className="contact-v2-chip">
            <span className="chip-pulse"></span> Get In Touch
          </div>
          <h2 className="contact-v2-title">
            Direct Communications &amp; <span className="t-grad">Advisory</span>
          </h2>
          <p className="contact-v2-subtitle">
            Connect directly with our solutions architects for custom systems engineering, algorithmic trading bridges, and AI automations.
          </p>
        </div>

        {/* Quick Contact Cards (WhatsApp and direct phone removed) */}
        <div className="contact-v2-quick-row">
          {/* Card 1: Official Email */}
          <a href="mailto:info@sapcod.com" className="contact-v2-quick-card qc-blue">
            <div className="quick-card-icon qci-blue">
              <i className="fas fa-envelope"></i>
            </div>
            <h4>Official Email</h4>
            <p className="contact-link-text">info@sapcod.com</p>
            <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
              Direct technical inquiry
            </span>
          </a>

          {/* Card 2: Schedule 1-on-1 Consultation */}
          <button
            type="button"
            className="contact-v2-quick-card qc-green"
            style={{
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              cursor: 'pointer',
              textAlign: 'center',
            }}
            onClick={onOpenAppointment}
          >
            <div className="quick-card-icon qci-green">
              <i className="fas fa-calendar-check"></i>
            </div>
            <h4>Book an Appointment</h4>
            <p className="contact-link-text" style={{ color: '#059669' }}>
              5 Slots Daily / Timezone Auto-Converted
            </p>
            <span style={{ fontSize: '0.75rem', color: '#475569', marginTop: '4px' }}>
              Instant slot confirmation
            </span>
          </button>

          {/* Card 3: Scheduled Callback */}
          <button
            type="button"
            className="contact-v2-quick-card qc-purple"
            style={{
              background: '#E6F7FA',
              border: '1px solid #45C4D6',
              cursor: 'pointer',
              textAlign: 'center',
            }}
            onClick={onOpenAppointment}
          >
            <div className="quick-card-icon qci-purple">
              <i className="fas fa-phone-volume"></i>
            </div>
            <h4>Request Scheduled Callback</h4>
            <p className="contact-link-text" style={{ color: '#0B5D6B' }}>
              Leave your number for scheduled call
            </p>
            <span style={{ fontSize: '0.75rem', color: '#475569', marginTop: '4px' }}>
              Responded within business hours
            </span>
          </button>
        </div>

        {/* Inline 1-Click 15-Min Calendar */}
        <InlineBookingCalendar />

        {/* Main Grid */}
        <div className="contact-v2-main">
          {/* Info Side */}
          <div className="contact-v2-info-side">
            <div className="contact-v2-info-card">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '34px',
                    height: '34px',
                    borderRadius: '10px',
                    background: '#E6F7FA',
                    border: '1px solid #C5ECF2',
                    flexShrink: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B5D6B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </span>
                Global &amp; Regional Offices
              </h3>
              <p>
                Headquartered in India&apos;s premier tech hub, serving enterprise clients across
                15+ countries globally.
              </p>

              <div className="contact-v2-hours">
                <h5>Business Operational Hours</h5>
                <div className="hours-row">
                  <span className="day">Monday - Friday</span>
                  <span className="time">9:00 AM - 7:00 PM IST</span>
                </div>
                <div className="hours-row">
                  <span className="day">Saturday</span>
                  <span className="time">10:00 AM - 4:00 PM IST</span>
                </div>
                <div className="hours-row closed">
                  <span className="day">Sunday</span>
                  <span className="time">Closed (Emergency AMC Active)</span>
                </div>
              </div>

              <h5
                style={{
                  fontSize: '0.78rem',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: '#888',
                  margin: '20px 0 12px',
                  fontWeight: 700,
                }}
              >
                Connect With Us
              </h5>
              <div className="contact-v2-social">
                <a
                  href="https://twitter.com/sapcod_com"
                  target="_blank"
                  rel="noopener"
                  aria-label="Twitter"
                >
                  <i className="fab fa-x-twitter"></i>
                </a>
                <a
                  href="https://facebook.com/sapcodcom"
                  target="_blank"
                  rel="noopener"
                  aria-label="Facebook"
                >
                  <i className="fab fa-facebook"></i>
                </a>
                <a
                  href="https://instagram.com/sapcod_com"
                  target="_blank"
                  rel="noopener"
                  aria-label="Instagram"
                >
                  <i className="fab fa-instagram"></i>
                </a>
                <a
                  href="https://youtube.com/@sapcod_com"
                  target="_blank"
                  rel="noopener"
                  aria-label="YouTube"
                >
                  <i className="fab fa-youtube"></i>
                </a>
              </div>
            </div>

            {/* Location Box */}
            <div className="contact-v2-map">
              <i className="fas fa-map-marker-alt"></i>
              <p>DLF Tower, Jasola Vihar</p>
              <span>📍 New Delhi, Delhi 110025, India</span>
            </div>
          </div>

          {/* Form Side */}
          <div className="contact-v2-form-wrap">
            <div className="contact-v2-form-content">
              <h3>Send Us a Message</h3>
              <p className="form-subtitle">
                Fill out the form below and an engineer will get back to you within 24 hours.
              </p>

              {submitted ? (
                <div className="contact-v2-success-state" style={{ display: 'block' }}>
                  <div className="contact-v2-success-icon">
                    <i className="fas fa-check"></i>
                  </div>
                  <h3>Message Sent Successfully!</h3>
                  <p>
                    Thank you for reaching out. Our team will review your message and reply from{' '}
                    <strong>info@sapcod.com</strong> within <strong>24 hours</strong>.
                  </p>
                </div>
              ) : (
                <form id="contactFormV2" onSubmit={handleSubmit} noValidate>
                  {errorMsg && (
                    <div
                      style={{
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        color: '#fca5a5',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        marginBottom: '14px',
                      }}
                    >
                      <i className="fas fa-exclamation-circle" style={{ marginRight: '6px' }}></i>
                      {errorMsg}
                    </div>
                  )}

                  <div className="contact-v2-form-row">
                    <div className="contact-v2-form-group">
                      <label>
                        Your Name <span className="req-star">*</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="contact-v2-form-group">
                      <label>
                        Email Address <span className="req-star">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        placeholder="john@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="contact-v2-form-row">
                    <div className="contact-v2-form-group">
                      <label>Phone Number (for Callback Record)</label>
                      <input
                        type="tel"
                        name="phone"
                        placeholder="+1 (555) 000-0000"
                        value={formData.phone}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="contact-v2-form-group">
                      <label>Subject</label>
                      <input
                        type="text"
                        name="subject"
                        placeholder="Project Inquiry / Advisory / Partnership"
                        value={formData.subject}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="contact-v2-form-group">
                    <label>
                      Your Message <span className="req-star">*</span>
                    </label>
                    <textarea
                      name="message"
                      rows={5}
                      placeholder="Tell us about your project, requirements, or any questions you have..."
                      value={formData.message}
                      onChange={handleChange}
                      required
                    ></textarea>
                  </div>

                  <button type="submit" className="contact-v2-submit-btn" disabled={loading}>
                    {loading ? (
                      <>
                        <i className="fas fa-spinner fa-spin"></i> Sending Message...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-paper-plane"></i> Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
