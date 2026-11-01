'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import { ServiceCategoryDef, SUPPORTED_LOCATIONS } from '@/lib/seo-data';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';

interface LocationPageClientProps {
  service: ServiceCategoryDef;
  location: { slug: string; name: string; state: string; country: string; landmark?: string };
  h1Title: string;
  localizedContent: string;
}

export default function LocationPageClient({
  service,
  location,
  h1Title,
  localizedContent,
}: LocationPageClientProps) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [pricing, setPricing] = useState<ServicePriceItem>(
    DEFAULT_SERVICE_PRICING[service.slug] || DEFAULT_SERVICE_PRICING['web-saas-development']
  );

  useEffect(() => {
    fetch(`/api/pricing?serviceSlug=${service.slug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricing) {
          setPricing(data.pricing);
        }
      })
      .catch(() => {});
  }, [service.slug]);

  const isIndia = location.country === 'India';

  return (
    <>
      <Header
        onOpenAppointment={() => setAppointmentModalOpen(true)}
        onOpenQuote={() => {
          const el = document.getElementById('location-pricing-card');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <main style={{ minHeight: '80vh', paddingTop: '90px' }}>
        {/* Localized Hero Banner */}
        <section className="sp-hero-section">
          <div className="container">
            {/* Breadcrumb */}
            <div className="sp-text-muted" style={{ marginBottom: '18px', fontSize: '0.85rem' }}>
              <Link href="/" style={{ color: '#0066ff', textDecoration: 'none' }}>
                Home
              </Link>{' '}
              /{' '}
              <Link
                href={`/services/${service.slug}`}
                style={{ color: '#0066ff', textDecoration: 'none' }}
              >
                {service.title}
              </Link>{' '}
              / <span className="sp-heading">{location.name}</span>
            </div>

            <div style={{ maxWidth: '880px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'rgba(51, 153, 102, 0.12)',
                    border: '1px solid rgba(51, 153, 102, 0.35)',
                    color: '#339966',
                    padding: '5px 14px',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                  }}
                >
                  <i className="fas fa-location-dot"></i> Regional Hub: {location.name},{' '}
                  {location.country}
                </span>

                {/* Admin-Managed Basic Price Tag */}
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'rgba(0, 102, 255, 0.12)',
                    border: '1px solid rgba(0, 102, 255, 0.35)',
                    color: '#0066ff',
                    padding: '5px 14px',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                  }}
                >
                  <i className="fas fa-tag"></i> Basic Price:{' '}
                  {isIndia
                    ? `₹${pricing.startingPriceInr?.toLocaleString()} / $${pricing.startingPriceUsd?.toLocaleString()}`
                    : `$${pricing.startingPriceUsd?.toLocaleString()} / ₹${pricing.startingPriceInr?.toLocaleString()}`}
                </span>
              </div>

              <h1 className="sp-h1">
                {h1Title}
              </h1>

              <p className="sp-p-lead">
                {localizedContent}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                <button
                  type="button"
                  className="btn-tech-primary"
                  onClick={() => setAppointmentModalOpen(true)}
                  style={{
                    background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                    color: '#fff',
                    border: 'none',
                    padding: '13px 26px',
                    borderRadius: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <i className="fas fa-calendar-check"></i> Book Call for {location.name} Project
                </button>
                <a
                  href="#location-pricing-card"
                  className="btn-tech-outline"
                  style={{
                    border: '1px solid rgba(0, 102, 255, 0.3)',
                    color: 'var(--primary-color, #0066ff)',
                    padding: '13px 24px',
                    borderRadius: '12px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'rgba(0, 102, 255, 0.05)',
                  }}
                >
                  <i className="fas fa-coins"></i> View {location.name} Basic Pricing
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Localized Advantage Grid */}
        <section className="sp-subservices-section">
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '750px', margin: '0 auto 40px' }}>
              <h2 className="sp-heading" style={{ fontSize: '2rem', margin: '0 0 10px' }}>
                Why Enterprises in <span className="text-gradient">{location.name}</span> Partner with SapCod
              </h2>
              <p className="sp-text-muted" style={{ fontSize: '0.95rem', margin: 0 }}>
                We understand the technical landscape, compliance expectations, and operational demands
                of companies operating in {location.name}.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '24px',
              }}
            >
              <div className="sp-card">
                <div style={{ fontSize: '1.5rem', color: '#0066ff', marginBottom: '12px' }}>
                  <i className="fas fa-bolt"></i>
                </div>
                <h3 className="sp-heading" style={{ fontSize: '1.15rem', margin: '0 0 8px' }}>
                  Low-Latency Regional Routing
                </h3>
                <p className="sp-text-muted" style={{ fontSize: '0.88rem', lineHeight: 1.5, margin: 0 }}>
                  Hosted in Tier-4 regional data centers and cloud VPCs ensuring minimal ping times
                  and blazing fast response for users in {location.name}.
                </p>
              </div>

              <div className="sp-card">
                <div style={{ fontSize: '1.5rem', color: '#339966', marginBottom: '12px' }}>
                  <i className="fas fa-shield-alt"></i>
                </div>
                <h3 className="sp-heading" style={{ fontSize: '1.15rem', margin: '0 0 8px' }}>
                  Regulatory Compliance &amp; NDAs
                </h3>
                <p className="sp-text-muted" style={{ fontSize: '0.88rem', lineHeight: 1.5, margin: 0 }}>
                  Full adherence to local data privacy laws (DPDP Act, GDPR, ISO 27001) with legal
                  NDAs protecting your trade secrets and algorithms.
                </p>
              </div>

              <div className="sp-card">
                <div style={{ fontSize: '1.5rem', color: '#7c3aed', marginBottom: '12px' }}>
                  <i className="fas fa-clock"></i>
                </div>
                <h3 className="sp-heading" style={{ fontSize: '1.15rem', margin: '0 0 8px' }}>
                  Dedicated Timezone Alignment
                </h3>
                <p className="sp-text-muted" style={{ fontSize: '0.88rem', lineHeight: 1.5, margin: 0 }}>
                  Direct overlap with your local operational working hours for agile daily standups,
                  real-time Slack/Teams updates, and fast issue resolution.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Localized Basic Pricing Section */}
        <section
          id="location-pricing-card"
          className="sp-pricing-section"
        >
          <div className="container">
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div className="sp-pricing-box-outer">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      color: '#0066ff',
                      fontWeight: 700,
                    }}
                  >
                    <i className="fas fa-shield-halved" style={{ marginRight: '6px' }}></i>
                    Admin Verified Basic Rate for {location.name}
                  </span>
                  <span
                    style={{
                      background: 'rgba(51, 153, 102, 0.15)',
                      border: '1px solid rgba(51, 153, 102, 0.4)',
                      color: '#339966',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    Direct Engineering Rates
                  </span>
                </div>

                <h3 className="sp-heading" style={{ fontSize: '1.8rem', margin: '0 0 10px' }}>
                  Starting Price for {service.title} in {location.name}
                </h3>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap', margin: '16px 0' }}>
                  {isIndia ? (
                    <>
                      <span style={{ fontSize: '2.6rem', fontWeight: 800, color: '#339966' }}>
                        ₹{pricing.startingPriceInr?.toLocaleString()}
                      </span>
                      <span className="sp-text-muted" style={{ fontSize: '1.1rem', fontWeight: 500 }}>INR</span>
                      <span style={{ fontSize: '1.3rem', color: '#64748b' }}>/</span>
                      <span className="sp-heading" style={{ fontSize: '1.8rem', fontWeight: 700 }}>
                        ${pricing.startingPriceUsd?.toLocaleString()}
                      </span>
                      <span className="sp-text-muted" style={{ fontSize: '1rem', fontWeight: 500 }}>USD</span>
                    </>
                  ) : (
                    <>
                      <span className="sp-heading" style={{ fontSize: '2.6rem', fontWeight: 800 }}>
                        ${pricing.startingPriceUsd?.toLocaleString()}
                      </span>
                      <span className="sp-text-muted" style={{ fontSize: '1.1rem', fontWeight: 500 }}>USD</span>
                      <span style={{ fontSize: '1.3rem', color: '#64748b' }}>/</span>
                      <span style={{ fontSize: '1.8rem', fontWeight: 700, color: '#339966' }}>
                        ₹{pricing.startingPriceInr?.toLocaleString()}
                      </span>
                      <span className="sp-text-muted" style={{ fontSize: '1rem', fontWeight: 500 }}>INR</span>
                    </>
                  )}
                  <span className="sp-text-muted" style={{ fontSize: '0.85rem' }}>
                    ({pricing.billingModel})
                  </span>
                </div>

                <p className="sp-text-body" style={{ fontSize: '0.92rem', lineHeight: 1.5, marginBottom: '22px' }}>
                  {pricing.priceNote}. Fully customizable for businesses located in {location.name}, {location.country} with dedicated local milestone sign-offs.
                </p>

                <div style={{ borderTop: '1px solid rgba(0, 102, 255, 0.12)', paddingTop: '20px', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '0.85rem' }}>
                    <span className="sp-text-muted">
                      <i className="fas fa-clock" style={{ color: '#339966', marginRight: '6px' }}></i>
                      Estimated Timeline: <strong className="sp-heading">{pricing.deliveryTimeline}</strong>
                    </span>
                    <span className="sp-text-muted">
                      <i className="fas fa-check-double" style={{ color: '#0066ff', marginRight: '6px' }}></i>
                      SLA: <strong className="sp-heading">99.9% Uptime SLA</strong>
                    </span>
                  </div>

                  {/* Reassuring Flexibility Note */}
                  <div
                    style={{
                      marginTop: '16px',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      background: 'rgba(0, 102, 255, 0.05)',
                      border: '1px dashed rgba(0, 102, 255, 0.25)',
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary, #64748b)',
                      lineHeight: 1.5,
                    }}
                  >
                    <strong style={{ color: '#0066ff' }}>
                      <i className="fas fa-bolt" style={{ marginRight: '6px' }}></i>
                      Flexible Scope &amp; Urgent Delivery Available:
                    </strong>{' '}
                    All rates and timelines are baseline estimates. We adapt 100% to your project scope and budget. For time-sensitive business launches in {location.name}, expedited urgent fast-track delivery is available.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setAppointmentModalOpen(true)}
                    style={{
                      background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                      color: '#fff',
                      border: 'none',
                      padding: '13px 24px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <i className="fas fa-calendar-check"></i> Book Consultation for {location.name}
                  </button>
                  <Link
                    href="/#quote"
                    style={{
                      border: '1px solid rgba(0, 102, 255, 0.3)',
                      color: 'var(--primary-color, #0066ff)',
                      padding: '13px 22px',
                      borderRadius: '12px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'rgba(0, 102, 255, 0.05)',
                    }}
                  >
                    <i className="fas fa-file-contract"></i> Get Custom Quote
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Other Local Hubs Internal Navigation */}
        <section className="sp-locations-section">
          <div className="container">
            <h4 className="sp-heading" style={{ fontSize: '1rem', marginBottom: '14px' }}>
              Other Regional Hubs for {service.title}:
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {SUPPORTED_LOCATIONS.filter((l) => l.slug !== location.slug).map((loc) => (
                <Link
                  key={loc.slug}
                  href={`/services/${service.slug}/in/${loc.slug}`}
                  className="sp-location-pill"
                >
                  {service.title.split('&')[0]} in {loc.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Appointment Modal */}
      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </>
  );
}
