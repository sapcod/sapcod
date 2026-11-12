'use client';

import React, { useState } from 'react';
import Link from 'next/link';

const DISPOSABLE_DOMAINS = [
  'tempmail.com',
  'throwawaymail.com',
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'trashmail.com',
  'fakeinbox.com',
  'yopmail.com',
  'dispostable.com',
  'temp-mail.org',
  'getnada.com',
  'mohmal.com',
];

const BUDGET_TIERS = [
  { range: '$1,500 - $5,000', inr: '₹1.2L - ₹4L', timeline: '2-3 Weeks (Fast-Track MVP)', tag: 'MVP Scope' },
  { range: '$5,000 - $15,000', inr: '₹4L - ₹12L', timeline: '3-5 Weeks', tag: 'Growth Tier' },
  { range: '$15,000 - $35,000', inr: '₹12L - ₹28L', timeline: '5-8 Weeks', tag: 'Enterprise Grade' },
  { range: '$35,000 - $75,000', inr: '₹28L - ₹60L', timeline: '2-4 Months', tag: 'Custom Infrastructure' },
  { range: 'Enterprise ($75k+)', inr: '₹60L+', timeline: '3-6 Months Sprint', tag: 'Institutional Scale' },
];

export default function QuoteSection() {
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [successData, setSuccessData] = useState<{
    quoteRef: string;
    clientAccountCreated?: boolean;
    autoCredentials?: { email: string; tempPassword?: string } | null;
    slaCountdownHours?: number;
    portalUrl?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string>('');

  const [formData, setFormData] = useState({
    fullName: '',
    companyName: '',
    designation: '',
    companySize: '11-50',
    industry: '',
    email: '',
    phone: '',
    country: 'United States',
    serviceCategory: 'Next-Gen Web & SaaS Development',
    projectDetails: '',
    budgetRange: '$15,000 - $35,000',
    currency: 'USD',
    timeline: '5-8 Weeks',
    referralSource: '',
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Real-Time Inline Validation Engine
  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'fullName':
        if (!value.trim()) return 'Full name is required';
        if (value.trim().length < 3) return 'Name must be at least 3 characters';
        return '';

      case 'email': {
        if (!value.trim()) return 'Official corporate email is required';
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value.trim())) return 'Please provide a valid email format';
        const domain = value.split('@')[1]?.toLowerCase();
        if (domain && DISPOSABLE_DOMAINS.includes(domain)) {
          return 'Temporary / disposable emails blocked. Please use an official work email.';
        }
        return '';
      }

      case 'phone': {
        if (!value.trim()) return 'Contact phone number is required';
        const cleanPhone = value.replace(/[\s\-\(\)\+]/g, '');
        if (cleanPhone.length < 8 || !/^\d+$/.test(cleanPhone)) {
          return 'Enter a valid international phone number (min 8 digits)';
        }
        return '';
      }

      case 'projectDetails':
        if (!value.trim()) return 'Project requirements description is required';
        if (value.trim().length < 15) return 'Please describe your scope in at least 15 characters';
        return '';

      default:
        return '';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name]) {
      const err = validateField(name, value);
      setFieldErrors((prev) => ({ ...prev, [name]: err }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  };

  const handleSelectBudgetTier = (tier: (typeof BUDGET_TIERS)[0]) => {
    setFormData((prev) => ({
      ...prev,
      budgetRange: tier.range,
      timeline: tier.timeline,
    }));
  };

  const validateStep1 = () => {
    const errName = validateField('fullName', formData.fullName);
    const errEmail = validateField('email', formData.email);
    const errPhone = validateField('phone', formData.phone);

    setTouched((prev) => ({ ...prev, fullName: true, email: true, phone: true }));
    setFieldErrors((prev) => ({ ...prev, fullName: errName, email: errEmail, phone: errPhone }));

    if (errName || errEmail || errPhone) {
      return errName || errEmail || errPhone;
    }
    return null;
  };

  const validateStep2 = () => {
    const errDetails = validateField('projectDetails', formData.projectDetails);
    setTouched((prev) => ({ ...prev, projectDetails: true }));
    setFieldErrors((prev) => ({ ...prev, projectDetails: errDetails }));

    if (errDetails) return errDetails;
    return null;
  };

  const handleNext = () => {
    setErrorMsg('');
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setErrorMsg(err);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const err = validateStep2();
      if (err) {
        setErrorMsg(err);
        return;
      }
      setStep(3);
    }
  };

  const handleBack = () => {
    setErrorMsg('');
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessData({
          quoteRef: data.quoteRef,
          clientAccountCreated: data.clientAccountCreated,
          autoCredentials: data.autoCredentials,
          slaCountdownHours: data.slaCountdownHours || 24,
          portalUrl: data.portalUrl || '/portal/client',
        });
        setToastMsg(`Proposal Brief #${data.quoteRef} dispatched to Lead Architect queue!`);
        setTimeout(() => setToastMsg(''), 6000);
      } else {
        setErrorMsg(data.error || 'Failed to submit quote request. Please try again.');
      }
    } catch {
      setErrorMsg('Network error. Unable to establish connection with proposal server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="sapcod-quote-v2" id="quote" style={{ position: 'relative' }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            bottom: '30px',
            right: '30px',
            zIndex: 999999,
            background: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid #10b981',
            borderRadius: '12px',
            padding: '14px 20px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5), 0 0 20px rgba(16, 185, 129, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#f8fafc',
            fontSize: '0.88rem',
            fontWeight: 600,
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: '#10b981',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
            }}
          >
            <i className="fas fa-check"></i>
          </div>
          <div>
            <div style={{ color: '#10b981', fontWeight: 800 }}>Automated Pipeline Dispatched</div>
            <div>{toastMsg}</div>
          </div>
        </div>
      )}

      <div className="container">
        {/* Header */}
        <div className="quote-v2-header">
          <div className="quote-v2-badge">
            <i className="fas fa-terminal"></i> // 05 INITIATE PROJECT SCOPING &amp; ESTIMATE
          </div>
          <h2 className="quote-v2-title">
            Enterprise Scope &amp; <span className="t-grad">Quote Request</span>
          </h2>
          <p className="quote-v2-subtitle">
            Submit your specifications to receive a formal sprint roadmap, delivery milestones, and guaranteed fixed pricing within 24 business hours.
          </p>
        </div>

        {/* Main Wrapper */}
        <div className="quote-v2-wrapper">
          {/* Left Sidebar */}
          <div className="quote-v2-sidebar">
            <div className="quote-v2-sidebar-header">
              <h3>Why Choose SapCod Innovation Lab?</h3>
              <p>Institutional founders and enterprise CTOs trust our resilient engineering</p>
            </div>

            <ul className="quote-v2-benefits">
              <li>
                <div className="benefit-icon-circle bic-blue">
                  <i className="fas fa-microchip"></i>
                </div>
                <div className="benefit-info">
                  <h4>Free Architectural Consultation</h4>
                  <p>Comprehensive scope analysis and tech stack evaluation</p>
                </div>
              </li>
              <li>
                <div className="benefit-icon-circle bic-green">
                  <i className="fas fa-clock"></i>
                </div>
                <div className="benefit-info">
                  <h4>24-Hour Proposal SLA Guarantee</h4>
                  <p>Automated countdown timer assigned to dedicated department lead</p>
                </div>
              </li>
              <li>
                <div className="benefit-icon-circle bic-blue">
                  <i className="fas fa-shield-halved"></i>
                </div>
                <div className="benefit-info">
                  <h4>Strict Mutual NDA Protection</h4>
                  <p>Your intellectual property and data remain 100% confidential</p>
                </div>
              </li>
              <li>
                <div className="benefit-icon-circle bic-green">
                  <i className="fas fa-layer-group"></i>
                </div>
                <div className="benefit-info">
                  <h4>Transparent Milestone Pricing</h4>
                  <p>Fixed milestones in USD or INR with zero hidden surprises</p>
                </div>
              </li>
              <li>
                <div className="benefit-icon-circle bic-blue">
                  <i className="fas fa-user-shield"></i>
                </div>
                <div className="benefit-info">
                  <h4>Automated Client Workspace</h4>
                  <p>Real-time staging telemetry, Kanban progress and Jira logs</p>
                </div>
              </li>
            </ul>

            <div className="quote-v2-sidebar-footer">
              <div className="quote-v2-trust-row">
                <div className="quote-v2-avatars">
                  <span className="qa1">RK</span>
                  <span className="qa2">PS</span>
                  <span className="qa3">AM</span>
                </div>
                <span className="quote-v2-trust-text">
                  <strong>250+</strong> happy clients
                </span>
              </div>
              <div className="quote-v2-rating">
                <div className="quote-v2-stars">★★★★★</div>
                <span className="quote-v2-rating-text">4.9/5 Average Rating</span>
              </div>
            </div>
          </div>

          {/* Form Side */}
          <div className="quote-v2-form-wrap">
            {successData ? (
              <div className="quote-v2-success" style={{ display: 'block', textAlign: 'center', padding: '36px 20px' }}>
                <div
                  className="quote-v2-success-icon"
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: '#10b981',
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '26px',
                    margin: '0 auto 16px',
                  }}
                >
                  <i className="fas fa-check"></i>
                </div>

                <h3 style={{ fontSize: '1.6rem', color: '#fff', margin: '0 0 8px' }}>
                  Quote Request &amp; Workspace Initialized!
                </h3>
                <p style={{ color: '#94a3b8', fontSize: '0.92rem', margin: '0 0 16px' }}>
                  Your technical brief has been assigned to a Senior Solution Architect under an active <strong>24-Hour Proposal SLA</strong>.
                </p>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'rgba(0, 102, 255, 0.15)',
                    border: '1.5px solid #0066ff',
                    color: '#38bdf8',
                    padding: '10px 24px',
                    borderRadius: '12px',
                    fontFamily: 'monospace',
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    margin: '10px 0 20px',
                    letterSpacing: '1px',
                  }}
                >
                  #{successData.quoteRef}
                </div>

                {successData.clientAccountCreated && successData.autoCredentials && (
                  <div
                    style={{
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      borderRadius: '12px',
                      padding: '16px',
                      maxWidth: '520px',
                      margin: '0 auto 20px',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontWeight: 700, fontSize: '0.88rem', marginBottom: '6px' }}>
                      <i className="fas fa-shield-halved"></i>
                      <span>Automated Client Portal Provisioned</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                      Your client account is ready. Log in anytime to check quote status — proposals, milestones, and invoices will appear here as our team publishes them.
                    </div>
                    <div style={{ marginTop: '10px', fontSize: '0.8rem', fontFamily: 'monospace', color: '#38bdf8' }}>
                      Login: <strong>{successData.autoCredentials.email}</strong> • Password: <strong>{successData.autoCredentials.tempPassword}</strong>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link
                    href="/portal/login"
                    style={{
                      background: '#0066ff',
                      color: '#fff',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <i className="fas fa-arrow-right-to-bracket"></i> Enter Client Workspace
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setSuccessData(null);
                      setStep(1);
                    }}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                    }}
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Progress Steps */}
                <div className="quote-v2-progress">
                  <div className={`quote-v2-step ${step >= 1 ? 'active' : ''}`}>
                    <span className="quote-v2-step-num">1</span>
                    <span className="quote-v2-step-label">Organization</span>
                  </div>
                  <div className="quote-v2-step-line"></div>
                  <div className={`quote-v2-step ${step >= 2 ? 'active' : ''}`}>
                    <span className="quote-v2-step-num">2</span>
                    <span className="quote-v2-step-label">Specifications</span>
                  </div>
                  <div className="quote-v2-step-line"></div>
                  <div className={`quote-v2-step ${step >= 3 ? 'active' : ''}`}>
                    <span className="quote-v2-step-num">3</span>
                    <span className="quote-v2-step-label">Scope &amp; Budget</span>
                  </div>
                </div>

                {/* Error Banner */}
                {errorMsg && (
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      color: '#fca5a5',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      fontSize: '0.88rem',
                      marginBottom: '18px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <i className="fas fa-exclamation-triangle"></i>
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Form Steps */}
                <form onSubmit={handleSubmit}>
                  <div className="quote-v2-steps-container">
                    {/* Step 1: Organization & Contact Info */}
                    {step === 1 && (
                      <div className="quote-v2-form-step active" data-step="1">
                        <h4>
                          <i className="fas fa-building" style={{ marginRight: '8px', color: '#0066ff' }}></i>
                          Organization &amp; Contact Details
                        </h4>
                        <p className="step-desc">
                          We use this information to personalize your scope, NDA records, and portal provisioning.
                        </p>

                        <div className="quote-v2-form-row">
                          <div className="quote-v2-form-group">
                            <label>
                              Full Name <span className="required-star">*</span>
                            </label>
                            <input
                              type="text"
                              name="fullName"
                              placeholder="e.g. Alexander Wright"
                              value={formData.fullName}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={touched.fullName ? (fieldErrors.fullName ? 'input-invalid' : 'input-valid') : ''}
                              required
                            />
                            {touched.fullName && fieldErrors.fullName && (
                              <span style={{ fontSize: '0.74rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                                {fieldErrors.fullName}
                              </span>
                            )}
                          </div>

                          <div className="quote-v2-form-group">
                            <label>Company / Organization Name</label>
                            <input
                              type="text"
                              name="companyName"
                              placeholder="e.g. Apex Global Tech Ltd."
                              value={formData.companyName}
                              onChange={handleChange}
                            />
                          </div>
                        </div>

                        <div className="quote-v2-form-row">
                          <div className="quote-v2-form-group">
                            <label>
                              Official Corporate Email <span className="required-star">*</span>
                            </label>
                            <input
                              type="email"
                              name="email"
                              placeholder="e.g. alexander@company.com"
                              value={formData.email}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={touched.email ? (fieldErrors.email ? 'input-invalid' : 'input-valid') : ''}
                              required
                            />
                            {touched.email && fieldErrors.email && (
                              <span style={{ fontSize: '0.74rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                                {fieldErrors.email}
                              </span>
                            )}
                          </div>

                          <div className="quote-v2-form-group">
                            <label>
                              Direct Phone / WhatsApp <span className="required-star">*</span>
                            </label>
                            <input
                              type="tel"
                              name="phone"
                              placeholder="e.g. +1 (555) 019-2834"
                              value={formData.phone}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              className={touched.phone ? (fieldErrors.phone ? 'input-invalid' : 'input-valid') : ''}
                              required
                            />
                            {touched.phone && fieldErrors.phone && (
                              <span style={{ fontSize: '0.74rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                                {fieldErrors.phone}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="quote-v2-form-row">
                          <div className="quote-v2-form-group">
                            <label>Designation / Role</label>
                            <input
                              type="text"
                              name="designation"
                              placeholder="e.g. CTO / Product Manager / Founder"
                              value={formData.designation}
                              onChange={handleChange}
                            />
                          </div>

                          <div className="quote-v2-form-group">
                            <label>Company Size</label>
                            <select
                              name="companySize"
                              value={formData.companySize}
                              onChange={handleChange}
                            >
                              <option value="1-10">1-10 Employees (Startup)</option>
                              <option value="11-50">11-50 Employees (Growth Tier)</option>
                              <option value="51-200">51-200 Employees (Scale-up)</option>
                              <option value="200+">200+ Employees (Enterprise)</option>
                            </select>
                          </div>
                        </div>

                        <div className="quote-v2-form-row">
                          <div className="quote-v2-form-group">
                            <label>Industry</label>
                            <input
                              type="text"
                              name="industry"
                              placeholder="e.g. FinTech, Healthcare, Logistics, SaaS"
                              value={formData.industry}
                              onChange={handleChange}
                            />
                          </div>

                          <div className="quote-v2-form-group">
                            <label>Country / Base Location</label>
                            <input
                              type="text"
                              name="country"
                              placeholder="e.g. United States, India, UAE, UK"
                              value={formData.country}
                              onChange={handleChange}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 2: Technical Specifications */}
                    {step === 2 && (
                      <div className="quote-v2-form-step active" data-step="2">
                        <h4>
                          <i className="fas fa-clipboard-list" style={{ marginRight: '8px', color: '#0066ff' }}></i>
                          Technical Specifications
                        </h4>
                        <p className="step-desc">
                          Help us understand your technical vision, architectural constraints, and target outcomes.
                        </p>

                        <div className="quote-v2-form-group">
                          <label>
                            Service Category <span className="required-star">*</span>
                          </label>
                          <select
                            name="serviceCategory"
                            value={formData.serviceCategory}
                            onChange={handleChange}
                            required
                          >
                            <option value="Next-Gen Web & SaaS Development">
                              Next-Gen Web &amp; SaaS Development (Next.js 15, PWAs, MVPs)
                            </option>
                            <option value="Custom Core Software & Enterprise IT">
                              Custom Core Software &amp; Enterprise IT (ERP, CRM, Engines)
                            </option>
                            <option value="Applied AI & Autonomous Agents">
                              Applied AI &amp; Autonomous Agents (Private RAG, Voice Bots)
                            </option>
                            <option value="FinTech & Algorithmic Trading Suite">
                              FinTech &amp; Algorithmic Trading Suite (Execution Bots, Broker APIs)
                            </option>
                            <option value="Business Process & Workflow Automation">
                              Business Process &amp; Workflow Automation (Self-Healing n8n Pipelines)
                            </option>
                            <option value="AI Growth Marketing, GEO & Branding">
                              AI Growth Marketing, GEO &amp; Branding (ChatGPT Citations)
                            </option>
                          </select>
                        </div>

                        <div className="quote-v2-form-group">
                          <label>
                            Detailed Scope &amp; Tech Requirements <span className="required-star">*</span>
                          </label>
                          <textarea
                            name="projectDetails"
                            rows={5}
                            placeholder="Describe your technical requirements: target users, volume, integrations (brokers, ERPs, APIs), tech stack preferences, or existing codebase..."
                            value={formData.projectDetails}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className={touched.projectDetails ? (fieldErrors.projectDetails ? 'input-invalid' : 'input-valid') : ''}
                            required
                          ></textarea>
                          {touched.projectDetails && fieldErrors.projectDetails && (
                            <span style={{ fontSize: '0.74rem', color: '#ef4444', marginTop: '4px', display: 'block' }}>
                              {fieldErrors.projectDetails}
                            </span>
                          )}
                        </div>

                        <div className="quote-v2-form-group">
                          <label>How did you discover SapCod Innovation Lab?</label>
                          <input
                            type="text"
                            name="referralSource"
                            placeholder="Google Search, Referral, LinkedIn, GitHub, AI Recommendation..."
                            value={formData.referralSource}
                            onChange={handleChange}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step 3: Interactive Budget & Scope Calculator */}
                    {step === 3 && (
                      <div className="quote-v2-form-step active" data-step="3">
                        <h4>
                          <i className="fas fa-layer-group" style={{ marginRight: '8px', color: '#0066ff' }}></i>
                          Interactive Budget &amp; Delivery Timeline
                        </h4>
                        <p className="step-desc">
                          Select your desired investment tier to preview automatic milestone structures and sprint timelines.
                        </p>

                        {/* Reassuring Flexibility & Urgent Delivery Note */}
                        <div
                          style={{
                            margin: '10px 0 14px',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            background: 'rgba(0, 102, 255, 0.06)',
                            border: '1px dashed rgba(0, 102, 255, 0.25)',
                            fontSize: '0.8rem',
                            color: 'var(--text-muted, #94a3b8)',
                            lineHeight: 1.45,
                          }}
                        >
                          <strong style={{ color: '#0066ff' }}>
                            <i className="fas fa-bolt" style={{ marginRight: '6px' }}></i>
                            100% Flexible &amp; Tailored:
                          </strong>{' '}
                          Tiers and timelines are baseline estimates. We adapt flexibly to your exact scope and budget. <strong>For priority business launches, urgent fast-track delivery is available upon request.</strong>
                        </div>

                        <div className="quote-v2-currency-note" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <i className="fas fa-globe"></i>
                            <span>Multi-Rail Invoicing: USD ($) &amp; INR (₹)</span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => setFormData((prev) => ({ ...prev, currency: 'USD' }))}
                              style={{
                                padding: '3px 10px',
                                borderRadius: '6px',
                                border: 'none',
                                background: formData.currency === 'USD' ? '#0066ff' : 'rgba(255,255,255,0.1)',
                                color: '#fff',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              USD ($)
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormData((prev) => ({ ...prev, currency: 'INR' }))}
                              style={{
                                padding: '3px 10px',
                                borderRadius: '6px',
                                border: 'none',
                                background: formData.currency === 'INR' ? '#0066ff' : 'rgba(255,255,255,0.1)',
                                color: '#fff',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              INR (₹)
                            </button>
                          </div>
                        </div>

                        {/* Interactive Budget Range Pill Selector */}
                        <div style={{ marginTop: '14px', marginBottom: '18px' }}>
                          <label style={{ display: 'block', fontSize: '0.82rem', color: '#94a3b8', marginBottom: '8px', fontWeight: 600 }}>
                            Select Target Investment Scope:
                          </label>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                            {BUDGET_TIERS.map((tier) => {
                              const isSelected = formData.budgetRange === tier.range;
                              return (
                                <div
                                  key={tier.range}
                                  onClick={() => handleSelectBudgetTier(tier)}
                                  style={{
                                    padding: '12px 14px',
                                    borderRadius: '12px',
                                    border: isSelected ? '1.5px solid #0066ff' : '1px solid rgba(255,255,255,0.08)',
                                    background: isSelected ? 'rgba(0, 102, 255, 0.16)' : 'rgba(15, 23, 42, 0.6)',
                                    cursor: 'pointer',
                                    transition: 'all 0.18s ease',
                                    boxShadow: isSelected ? '0 0 16px rgba(0, 102, 255, 0.3)' : 'none',
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                    <span style={{ fontSize: '0.7rem', color: isSelected ? '#38bdf8' : '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
                                      {tier.tag}
                                    </span>
                                    {isSelected && <i className="fas fa-circle-check" style={{ color: '#0066ff', fontSize: '0.85rem' }}></i>}
                                  </div>

                                  <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
                                    {formData.currency === 'USD' ? tier.range : tier.inr}
                                  </div>

                                  <div style={{ fontSize: '0.72rem', color: '#10b981', marginTop: '4px', fontWeight: 600 }}>
                                    <i className="fas fa-hourglass-half" style={{ marginRight: '4px' }}></i>
                                    {tier.timeline}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Automated SLA Notification Box */}
                        <div
                          style={{
                            padding: '14px 18px',
                            background: 'rgba(0, 102, 255, 0.05)',
                            border: '1px solid rgba(0, 102, 255, 0.25)',
                            borderRadius: '12px',
                            marginTop: '16px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8', fontSize: '0.82rem', fontWeight: 700, marginBottom: '4px' }}>
                            <i className="fas fa-bolt"></i>
                            <span>Instant Automated Workflow Pipeline</span>
                          </div>
                          <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: 0, lineHeight: 1.5 }}>
                            Upon submission, our engine validates your scope, calculates an initial architectural tier, automatically provisions your private Client Portal workspace, and assigns a Lead Solutions Architect under an active <strong>24-Hour Proposal SLA Countdown</strong>.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Navigation Buttons */}
                  <div className="quote-v2-form-nav">
                    {step > 1 && (
                      <button
                        type="button"
                        className="quote-v2-btn-back"
                        onClick={handleBack}
                        style={{ display: 'inline-flex' }}
                      >
                        <i className="fas fa-arrow-left"></i> Back
                      </button>
                    )}

                    {step < 3 ? (
                      <button
                        type="button"
                        className="quote-v2-btn-next"
                        onClick={handleNext}
                      >
                        Continue <i className="fas fa-arrow-right"></i>
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="quote-v2-btn-submit"
                        disabled={loading}
                        style={{ display: 'inline-flex' }}
                      >
                        {loading ? (
                          <>
                            <i className="fas fa-circle-notch fa-spin"></i> Encrypting &amp; Routing Project Brief...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-paper-plane"></i> Submit Quote &amp; Provision Workspace
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
