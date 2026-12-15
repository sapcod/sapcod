'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { createQuoteReceiptPdfBlob } from '@/lib/pdf-receipt';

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
  { range: 'Starts from $1,500', inr: 'Starts from ₹1.2L', timeline: '2-3 Weeks (Fast-Track MVP)', tag: 'MVP Scope' },
  { range: 'Starts from $5,000', inr: 'Starts from ₹4L', timeline: '3-5 Weeks', tag: 'Growth Tier' },
  { range: 'Starts from $15,000', inr: 'Starts from ₹12L', timeline: '5-8 Weeks', tag: 'Enterprise Grade' },
  { range: 'Starts from $35,000', inr: 'Starts from ₹28L', timeline: '2-4 Months', tag: 'Custom Infrastructure' },
  { range: 'Starts from $75,000', inr: 'Starts from ₹60L', timeline: '3-6 Months Sprint', tag: 'Institutional Scale' },
  { range: 'Flexible / Custom Scope', inr: 'Flexible / Custom Scope', timeline: 'Discuss on Discovery Call', tag: 'Guided Estimate' },
];

interface QuoteSuccessState {
  quoteRef: string;
  email: string;
  fullName: string;
  serviceCategory: string;
  budgetRange: string;
  currency: string;
  timeline: string;
  assignedDepartment?: string;
  leadStatus?: string;
  clientAccountCreated?: boolean;
  autoCredentials?: { email: string; tempPassword?: string } | null;
  slaCountdownHours?: number;
  portalUrl?: string;
  automation?: {
    aiEngine?: string;
    clientEmailSent?: boolean;
    clientEmailSimulated?: boolean;
    clientEmailError?: string;
    adminEmailSent?: boolean;
    telegramSent?: boolean;
    n8nTriggered?: boolean;
    crmSynced?: boolean;
  };
}

export default function QuoteSection() {
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [successData, setSuccessData] = useState<QuoteSuccessState | null>(null);
  const [showSuccessPopup, setShowSuccessPopup] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string>('');

  const scrollToQuoteForm = () => {
    const el = document.getElementById('quote-form');
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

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
    budgetRange: '',
    currency: 'USD',
    timeline: '',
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
    setErrorMsg('');
    setFormData((prev) => ({
      ...prev,
      budgetRange: prev.currency === 'INR' && tier.inr !== tier.range ? `${tier.inr} (${tier.range})` : tier.range,
      timeline: tier.timeline,
    }));
  };

  const isTierSelected = (tier: (typeof BUDGET_TIERS)[0]) => {
    return (
      formData.budgetRange === tier.range ||
      formData.budgetRange.startsWith(tier.inr)
    );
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

  const handleNext = (e?: React.MouseEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setErrorMsg('');
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setErrorMsg(err);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      const err = validateStep2();
      if (err) {
        setErrorMsg(err);
        return;
      }
      setStep(4);
    } else if (step === 4) {
      if (!formData.budgetRange.trim()) {
        setErrorMsg('Please select an estimated investment tier (or Flexible / Custom Scope) to continue.');
        return;
      }
      setStep(5);
    }
    setTimeout(scrollToQuoteForm, 40);
  };

  const handleBack = () => {
    setErrorMsg('');
    if (step > 1) {
      setStep(step - 1);
      setTimeout(scrollToQuoteForm, 40);
    }
  };

  const submitQuotation = async () => {
    if (step !== 5 || loading) return;

    const err1 = validateStep1();
    if (err1) {
      setErrorMsg(err1);
      setStep(1);
      return;
    }
    const err2 = validateStep2();
    if (err2) {
      setErrorMsg(err2);
      setStep(3);
      return;
    }
    if (!formData.budgetRange.trim()) {
      setErrorMsg('Please select an estimated investment tier (or Flexible / Custom Scope) before submitting.');
      setStep(4);
      return;
    }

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
          email: formData.email,
          fullName: formData.fullName,
          serviceCategory: data.quoteDetails?.serviceCategory || formData.serviceCategory,
          budgetRange: data.quoteDetails?.budgetRange || formData.budgetRange,
          currency: data.quoteDetails?.currency || formData.currency,
          timeline: data.quoteDetails?.timeline || formData.timeline,
          assignedDepartment: data.assignedDepartment,
          leadStatus: data.leadStatus,
          clientAccountCreated: data.clientAccountCreated,
          autoCredentials: data.autoCredentials,
          slaCountdownHours: data.slaCountdownHours || 24,
          portalUrl: data.portalUrl || '/portal/login',
          automation: data.automation,
        });
        setShowSuccessPopup(true);
        setTimeout(scrollToQuoteForm, 40);
        setToastMsg(
          data.automation?.clientEmailSent
            ? `Quote #${data.quoteRef} confirmed! Receipt emailed to ${formData.email}.`
            : `Quote #${data.quoteRef} confirmed and queued for Solutions Architect review!`
        );
        setTimeout(() => setToastMsg(''), 6500);
      } else {
        setErrorMsg(data.error || 'Failed to submit quote request. Please try again.');
      }
    } catch {
      setErrorMsg('Network error. Unable to establish connection with proposal server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 5) {
      handleNext();
      return;
    }
    await submitQuotation();
  };

  const copyCredentials = async () => {
    if (!successData?.autoCredentials) return;
    const text = `SapCod Client Portal Login\nURL: ${window.location.origin}/portal/login\nEmail: ${successData.autoCredentials.email}\nPassword: ${successData.autoCredentials.tempPassword || ''}\nQuote Ref: #${successData.quoteRef}`;
    try {
      await navigator.clipboard.writeText(text);
      setToastMsg('Client portal credentials copied to clipboard!');
      setTimeout(() => setToastMsg(''), 3500);
    } catch {
      setToastMsg('Copy manually from the box below.');
      setTimeout(() => setToastMsg(''), 3500);
    }
  };

  const downloadQuoteReceipt = () => {
    if (!successData) return;
    const blob = createQuoteReceiptPdfBlob({
      quoteRef: successData.quoteRef,
      fullName: successData.fullName,
      email: successData.email,
      serviceCategory: successData.serviceCategory,
      budgetRange: successData.budgetRange,
      currency: successData.currency,
      timeline: successData.timeline,
      assignedDepartment: successData.assignedDepartment,
      portalUrl: successData.portalUrl || '/portal/login',
      username: successData.autoCredentials?.email || successData.email,
      tempPassword: successData.autoCredentials?.tempPassword,
      emailSent: Boolean(successData.automation?.clientEmailSent),
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SapCod-Quote-${successData.quoteRef}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
            background: '#0F172A',
            border: '1px solid #45C4D6',
            borderRadius: '12px',
            padding: '14px 20px',
            boxShadow: '0 20px 40px rgba(15, 23, 42, 0.28)',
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
              background: '#059669',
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
            <i className="fas fa-file-invoice"></i> Project Scoping &amp; Estimate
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
          <div className="quote-v2-form-wrap" id="quote-form">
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

                <h3 style={{ fontSize: '1.55rem', color: 'var(--text-primary, #f8fafc)', margin: '0 0 8px' }}>
                  Quotation Confirmed &amp; Logged!
                </h3>
                <p style={{ color: 'var(--text-muted, #94a3b8)', fontSize: '0.92rem', margin: '0 0 16px' }}>
                  Your specifications for <strong>{successData.serviceCategory}</strong> ({successData.budgetRange}) have been routed under our <strong>24-Hour Proposal SLA</strong>.
                </p>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#E6F7FA',
                    border: '1.5px solid #45C4D6',
                    color: '#0B5D6B',
                    padding: '10px 24px',
                    borderRadius: '12px',
                    fontFamily: 'monospace',
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    margin: '8px 0 18px',
                    letterSpacing: '1px',
                  }}
                >
                  #{successData.quoteRef}
                </div>

                {/* Live Automation Pipeline Status Card */}
                <div
                  style={{
                    background: '#F4FAFB',
                    border: '1px solid #E2ECEF',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    maxWidth: '540px',
                    margin: '0 auto 16px',
                    textAlign: 'left',
                    fontSize: '0.82rem',
                    color: '#475569',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0B5D6B', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-bolt"></i>
                    <span>Automated Pipeline Receipt</span>
                  </div>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <span>
                        <i className="fas fa-envelope-circle-check" style={{ color: successData.automation?.clientEmailSent ? '#059669' : '#0B5D6B', marginRight: '6px' }}></i>
                        Confirmation Email
                      </span>
                      <strong style={{ color: successData.automation?.clientEmailSent ? '#059669' : '#475569' }}>
                        {successData.automation?.clientEmailSent
                          ? `Sent to ${successData.email}`
                          : successData.automation?.clientEmailSimulated
                            ? 'Logged (SMTP not active)'
                            : `Queued for ${successData.email}`}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <span>
                        <i className="fas fa-sliders" style={{ color: '#0B5D6B', marginRight: '6px' }}></i>
                        Budget &amp; Timeline
                      </span>
                      <strong style={{ color: '#0F172A' }}>
                        {successData.budgetRange} ({successData.currency}) • {successData.timeline || 'TBD'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <span>
                        <i className="fas fa-users-gear" style={{ color: '#059669', marginRight: '6px' }}></i>
                        Assigned Queue &amp; CRM
                      </span>
                      <strong style={{ color: '#059669' }}>
                        {successData.assignedDepartment || 'DEVELOPER'} {successData.automation?.crmSynced ? '• CRM Synced' : ''}
                      </strong>
                    </div>
                  </div>
                </div>

                {successData.clientAccountCreated && successData.autoCredentials && (
                  <div
                    style={{
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: '12px',
                      padding: '16px',
                      maxWidth: '540px',
                      margin: '0 auto 20px',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#059669', fontWeight: 700, fontSize: '0.88rem' }}>
                        <i className="fas fa-shield-halved"></i>
                        <span>Client Portal Credentials Ready</span>
                      </div>
                      <button
                        type="button"
                        onClick={copyCredentials}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #A7F3D0',
                          color: '#059669',
                          borderRadius: '6px',
                          padding: '3px 10px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <i className="fas fa-copy" style={{ marginRight: '5px' }}></i>Copy Login
                      </button>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                      A private portal account has been provisioned (and emailed to you if SMTP is active). Proposals, milestones, and invoices appear here after team review.
                    </div>
                    <div style={{ marginTop: '10px', fontSize: '0.82rem', fontFamily: 'monospace', color: '#0B5D6B', background: '#FFFFFF', border: '1px solid #E2ECEF', padding: '8px 10px', borderRadius: '8px' }}>
                      Login: <strong>{successData.autoCredentials.email}</strong> • Password: <strong>{successData.autoCredentials.tempPassword}</strong>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link
                    href="/portal/login"
                    style={{
                      background: '#0B5D6B',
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
                    onClick={downloadQuoteReceipt}
                    style={{
                      background: '#E6F7FA',
                      border: '1px solid #45C4D6',
                      color: '#0B5D6B',
                      padding: '12px 18px',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <i className="fas fa-download"></i> Save Receipt
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSuccessData(null);
                      setFormData((prev) => ({
                        ...prev,
                        projectDetails: '',
                        budgetRange: '',
                        timeline: '',
                      }));
                      setStep(1);
                    }}
                    style={{
                      background: '#FFFFFF',
                      color: '#475569',
                      border: '1px solid #E2ECEF',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: 600,
                    }}
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Minimal 5-Step Progress Indicator */}
                <div className="quote-v2-progress" style={{ marginBottom: '18px' }}>
                  {[
                    { num: 1, label: 'Contact' },
                    { num: 2, label: 'Company' },
                    { num: 3, label: 'Scope' },
                    { num: 4, label: 'Budget' },
                    { num: 5, label: 'Confirm' },
                  ].map((s, idx) => (
                    <React.Fragment key={s.num}>
                      <div className={`quote-v2-step ${step >= s.num ? 'active' : ''}`}>
                        <span className="quote-v2-step-num">{s.num}</span>
                        <span className="quote-v2-step-label">{s.label}</span>
                      </div>
                      {idx < 4 && <div className="quote-v2-step-line"></div>}
                    </React.Fragment>
                  ))}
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
                    {/* Step 1: Contact Details (Minimal 3 fields) */}
                    {step === 1 && (
                      <div className="quote-v2-form-step active" data-step="1">
                        <h4>Contact Details</h4>
                        <p className="step-desc" style={{ marginBottom: '14px' }}>
                          Enter your contact info for your quote receipt and portal access.
                        </p>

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
                            placeholder="e.g. +91 98765 43210"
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
                    )}

                    {/* Step 2: Organization Details */}
                    {step === 2 && (
                      <div className="quote-v2-form-step active" data-step="2">
                        <h4>Organization Profile</h4>
                        <p className="step-desc" style={{ marginBottom: '14px' }}>
                          Optional company context to help tailor your architecture.
                        </p>

                        <div className="quote-v2-form-row">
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
                          <div className="quote-v2-form-group">
                            <label>Designation / Role</label>
                            <input
                              type="text"
                              name="designation"
                              placeholder="e.g. Founder / CTO"
                              value={formData.designation}
                              onChange={handleChange}
                            />
                          </div>
                        </div>

                        <div className="quote-v2-form-row">
                          <div className="quote-v2-form-group">
                            <label>Company Size</label>
                            <select name="companySize" value={formData.companySize} onChange={handleChange}>
                              <option value="1-10">1-10 Employees (Startup)</option>
                              <option value="11-50">11-50 Employees (Growth Tier)</option>
                              <option value="51-200">51-200 Employees (Scale-up)</option>
                              <option value="200+">200+ Employees (Enterprise)</option>
                            </select>
                          </div>
                          <div className="quote-v2-form-group">
                            <label>Industry</label>
                            <input
                              type="text"
                              name="industry"
                              placeholder="e.g. FinTech, SaaS, Retail"
                              value={formData.industry}
                              onChange={handleChange}
                            />
                          </div>
                        </div>

                        <div className="quote-v2-form-group">
                          <label>Country / Base Location</label>
                          <input
                            type="text"
                            name="country"
                            placeholder="e.g. India, United States, UAE"
                            value={formData.country}
                            onChange={handleChange}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step 3: Service & Project Scope */}
                    {step === 3 && (
                      <div className="quote-v2-form-step active" data-step="3">
                        <h4>Service &amp; Project Scope</h4>
                        <p className="step-desc" style={{ marginBottom: '14px' }}>
                          Choose your service and briefly describe what you want to build.
                        </p>

                        <div className="quote-v2-form-group">
                          <label>
                            Service Category <span className="required-star">*</span>
                          </label>
                          <select name="serviceCategory" value={formData.serviceCategory} onChange={handleChange} required>
                            <option value="SEBI RA / IA Business on Autopilot">
                              SEBI RA / IA Business on Autopilot (KYC, eSign, Signals &amp; Audit)
                            </option>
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
                            Detailed Scope &amp; Requirements <span className="required-star">*</span>
                          </label>
                          <textarea
                            name="projectDetails"
                            rows={4}
                            placeholder="Describe your requirements, target users, or integrations..."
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
                      </div>
                    )}

                    {/* Step 4: Budget & Timeline */}
                    {step === 4 && (
                      <div className="quote-v2-form-step active" data-step="4">
                        <h4>Investment &amp; Timeline</h4>
                        <p className="step-desc" style={{ marginBottom: '12px' }}>
                          Select a baseline tier (100% flexible to your final scope).
                        </p>

                        <div className="quote-v2-currency-note" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#475569', fontSize: '0.82rem', fontWeight: 600 }}>
                            <i className="fas fa-globe" style={{ color: '#0B5D6B' }}></i>
                            <span>Multi-Rail Invoicing: USD ($) &amp; INR (₹)</span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() =>
                                setFormData((prev) => {
                                  const matched = BUDGET_TIERS.find((t) => prev.budgetRange === t.range || (t.inr !== t.range && prev.budgetRange.startsWith(t.inr)));
                                  return { ...prev, currency: 'USD', budgetRange: matched ? matched.range : prev.budgetRange };
                                })
                              }
                              style={{
                                padding: '5px 12px',
                                borderRadius: '8px',
                                border: formData.currency === 'USD' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                                background: formData.currency === 'USD' ? '#E6F7FA' : '#FFFFFF',
                                color: formData.currency === 'USD' ? '#0B5D6B' : '#475569',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              USD ($)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFormData((prev) => {
                                  const matched = BUDGET_TIERS.find((t) => prev.budgetRange === t.range || (t.inr !== t.range && prev.budgetRange.startsWith(t.inr)));
                                  return {
                                    ...prev,
                                    currency: 'INR',
                                    budgetRange: matched
                                      ? matched.inr !== matched.range
                                        ? `${matched.inr} (${matched.range})`
                                        : matched.range
                                      : prev.budgetRange,
                                  };
                                })
                              }
                              style={{
                                padding: '5px 12px',
                                borderRadius: '8px',
                                border: formData.currency === 'INR' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                                background: formData.currency === 'INR' ? '#E6F7FA' : '#FFFFFF',
                                color: formData.currency === 'INR' ? '#0B5D6B' : '#475569',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              INR (₹)
                            </button>
                          </div>
                        </div>

                        {/* Interactive Budget Range Selector */}
                        <div style={{ marginTop: '14px', marginBottom: '18px' }}>
                          <label style={{ display: 'block', fontSize: '0.84rem', color: 'var(--text-main, #0F172A)', marginBottom: '10px', fontWeight: 700 }}>
                            Select Target Investment Scope <span className="required-star">*</span>
                          </label>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '10px' }}>
                            {BUDGET_TIERS.map((tier) => {
                              const selected = isTierSelected(tier);
                              return (
                                <button
                                  key={tier.range}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() => handleSelectBudgetTier(tier)}
                                  style={{
                                    textAlign: 'left',
                                    padding: '13px 14px',
                                    borderRadius: '12px',
                                    border: selected ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                                    background: selected ? '#E6F7FA' : '#FFFFFF',
                                    cursor: 'pointer',
                                    transition: 'all 0.16s ease',
                                    boxShadow: selected ? '0 8px 20px -8px rgba(69, 196, 214, 0.4)' : 'none',
                                    color: '#0F172A',
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px', gap: '6px' }}>
                                    <span style={{ fontSize: '0.7rem', color: selected ? '#0B5D6B' : '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                                      {tier.tag}
                                    </span>
                                    {selected ? (
                                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.68rem', fontWeight: 800, color: '#0B5D6B' }}>
                                        <i className="fas fa-circle-check"></i> SELECTED
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: '0.68rem', color: '#64748b' }}>Choose</span>
                                    )}
                                  </div>

                                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                                    {formData.currency === 'USD' ? tier.range : tier.inr}
                                  </div>

                                  {tier.inr !== tier.range && (
                                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                                      Approx: {formData.currency === 'USD' ? tier.inr : tier.range}
                                    </div>
                                  )}

                                  <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '6px', fontWeight: 600 }}>
                                    <i className="fas fa-hourglass-half" style={{ marginRight: '4px' }}></i>
                                    {tier.timeline}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {/* Selection Confirmation Strip */}
                          <div
                            style={{
                              marginTop: '12px',
                              padding: '10px 14px',
                              borderRadius: '10px',
                              background: formData.budgetRange ? '#ECFDF5' : '#FFF1F2',
                              border: formData.budgetRange ? '1px solid #A7F3D0' : '1px solid #FECDD3',
                              color: formData.budgetRange ? '#059669' : '#E11D48',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <i className={formData.budgetRange ? 'fas fa-circle-check' : 'fas fa-hand-pointer'}></i>
                            <span>
                              {formData.budgetRange
                                ? `Selected Investment Tier: ${formData.budgetRange} (${formData.currency}) • ${formData.timeline}`
                                : 'Please click one of the budget options above to review and submit your quotation.'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step 5: Final Review & Submit */}
                    {step === 5 && (
                      <div className="quote-v2-form-step active" data-step="5">
                        <h4>Review &amp; Submit Quote</h4>
                        <p className="step-desc" style={{ marginBottom: '12px' }}>
                          Verify your summary below and submit for a 24-hour Solutions Architect response.
                        </p>

                        <div
                          style={{
                            padding: '14px',
                            borderRadius: '12px',
                            background: '#F4FAFB',
                            border: '1px solid #D5E9EE',
                            display: 'grid',
                            gap: '8px',
                            fontSize: '0.84rem',
                            marginBottom: '14px',
                          }}
                        >
                          <div><strong>Client:</strong> {formData.fullName} ({formData.email})</div>
                          <div><strong>Phone:</strong> {formData.phone} {formData.companyName ? `• ${formData.companyName}` : ''}</div>
                          <div><strong>Service:</strong> {formData.serviceCategory}</div>
                          <div><strong>Investment Tier:</strong> {formData.budgetRange} ({formData.currency}) • {formData.timeline}</div>
                        </div>

                        <div className="quote-v2-form-group">
                          <label>How did you discover SapCod Innovation Lab?</label>
                          <input
                            type="text"
                            name="referralSource"
                            placeholder="Google, LinkedIn, Referral, AI Search..."
                            value={formData.referralSource}
                            onChange={handleChange}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Navigation Buttons */}
                  <div className="quote-v2-form-nav">
                    {step > 1 && (
                      <button
                        key="quote-btn-back"
                        type="button"
                        className="quote-v2-btn-back"
                        onClick={handleBack}
                        style={{ display: 'inline-flex' }}
                      >
                        <i className="fas fa-arrow-left"></i> Back
                      </button>
                    )}

                    {step < 5 ? (
                      <button
                        key="quote-btn-next"
                        type="button"
                        className="quote-v2-btn-next"
                        onClick={handleNext}
                      >
                        Continue <i className="fas fa-arrow-right"></i>
                      </button>
                    ) : (
                      <button
                        key="quote-btn-submit"
                        type="button"
                        onClick={() => void submitQuotation()}
                        className="quote-v2-btn-submit"
                        disabled={loading || !formData.budgetRange}
                        style={{
                          display: 'inline-flex',
                          opacity: loading || !formData.budgetRange ? 0.65 : 1,
                          cursor: loading || !formData.budgetRange ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {loading ? (
                          <>
                            <i className="fas fa-circle-notch fa-spin"></i> Submitting &amp; Sending Confirmation...
                          </>
                        ) : !formData.budgetRange ? (
                          <>
                            <i className="fas fa-hand-pointer"></i> Select Budget Option Above First
                          </>
                        ) : (
                          <>
                            <i className="fas fa-paper-plane"></i> Confirm Scope &amp; Submit Quote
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
      {/* Centered Quote Submission Success Popup Modal */}
      {showSuccessPopup && successData && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000001,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setShowSuccessPopup(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              background: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '20px',
              border: '1px solid #C5ECF2',
              boxShadow: '0 28px 60px -16px rgba(11, 93, 107, 0.38)',
              padding: '26px 24px',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: '#059669',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                fontSize: '22px',
                margin: '0 auto 14px',
              }}
            >
              <i className="fas fa-check"></i>
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>
              Quote Request Confirmed
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.35rem', fontWeight: 800 }}>
              Thank You, {successData.fullName}!
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: '#475569', lineHeight: 1.55 }}>
              Reference <strong style={{ color: '#0B5D6B' }}>#{successData.quoteRef}</strong> has been logged for{' '}
              <strong>{successData.serviceCategory}</strong>. Confirmation sent to <strong>{successData.email}</strong>.
            </p>

            {/* Client Portal Login Details */}
            <div
              style={{
                textAlign: 'left',
                padding: '14px',
                borderRadius: '12px',
                background: '#F4FAFB',
                border: '1px solid #C5ECF2',
                marginBottom: '16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <i className="fas fa-key" style={{ marginRight: '5px' }}></i>
                  Client Portal Login Details
                </span>
                {successData.autoCredentials?.tempPassword && (
                  <button
                    type="button"
                    onClick={copyCredentials}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '6px',
                      border: '1px solid #C5ECF2',
                      background: '#FFFFFF',
                      color: '#0B5D6B',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Copy
                  </button>
                )}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#0F172A', display: 'grid', gap: '5px' }}>
                <div>
                  <span style={{ color: '#64748B' }}>Username (Email): </span>
                  <strong>{successData.autoCredentials?.email || successData.email}</strong>
                </div>
                {successData.autoCredentials?.tempPassword ? (
                  <div>
                    <span style={{ color: '#64748B' }}>Password: </span>
                    <code
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #C5ECF2',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        color: '#0B5D6B',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                      }}
                    >
                      {successData.autoCredentials.tempPassword}
                    </code>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                    Linked to your existing Client Portal account. Use your existing password to sign in.
                  </div>
                )}
              </div>
              <div style={{ marginTop: '10px' }}>
                <Link
                  href={successData.portalUrl || '/portal/login'}
                  onClick={() => setShowSuccessPopup(false)}
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#0B5D6B',
                    textDecoration: 'underline',
                  }}
                >
                  Open Client Portal Login →
                </Link>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={downloadQuoteReceipt}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: '#F4FAFB',
                  color: '#0B5D6B',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Download Receipt (PDF)
              </button>
              <button
                type="button"
                onClick={() => setShowSuccessPopup(false)}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
