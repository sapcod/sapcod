'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import TryItSection from '@/components/TryItSection';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';

export default function ServicesHubClient() {
  const [appointmentOpen, setAppointmentOpen] = useState(false);

  return (
    <>
      <Header
        onOpenAppointment={() => setAppointmentOpen(true)}
        onOpenQuote={() => {
          window.location.href = '/#quote-form';
        }}
      />

      <main style={{ paddingTop: '92px' }}>
        <section className="container" style={{ textAlign: 'center', padding: '18px 20px 6px' }}>
          <nav
            aria-label="Breadcrumb"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#64748B',
              marginBottom: '10px',
            }}
          >
            <Link href="/" style={{ color: '#0B5D6B', textDecoration: 'none' }}>
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Services</span>
          </nav>
          <h1
            style={{
              fontSize: 'clamp(1.9rem, 4vw, 2.8rem)',
              fontWeight: 900,
              lineHeight: 1.15,
              margin: '0 auto 10px',
              maxWidth: '820px',
              color: 'var(--text-main, #0F172A)',
            }}
          >
            Enterprise IT, AI &amp; FinTech Engineering Services
          </h1>
          <p
            style={{
              margin: '0 auto',
              maxWidth: '720px',
              fontSize: '0.98rem',
              lineHeight: 1.6,
              color: 'var(--text-muted, #475569)',
            }}
          >
            Explore all 7 SapCod core capabilities — from 0%-commission SEBI RA/IA automation and
            sub-80ms algo trading bridges to AI voice bots, self-hosted n8n workflows, custom ERPs,
            and 30-day SaaS MVPs.
          </p>
        </section>

        <TryItSection />
      </main>

      <Footer />

      <AppointmentModal
        isOpen={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
      />
    </>
  );
}
