'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import ClientShowcaseSection from '@/components/ClientShowcaseSection';
import TryItSection from '@/components/TryItSection';
import About from '@/components/About';
import ServicesSection from '@/components/ServicesSection';
import Faq from '@/components/Faq';
import QuoteSection from '@/components/QuoteSection';
import ContactSection from '@/components/ContactSection';
import FooterLogosStrip from '@/components/FooterLogosStrip';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import PromoPopupModal from '@/components/PromoPopupModal';

export default function HomePage() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#appointment-modal') {
        setAppointmentModalOpen(true);
      }
    };
    const handleOpenEvent = () => setAppointmentModalOpen(true);

    checkHash();
    window.addEventListener('hashchange', checkHash);
    window.addEventListener('sapcod:open-appointment', handleOpenEvent);
    return () => {
      window.removeEventListener('hashchange', checkHash);
      window.removeEventListener('sapcod:open-appointment', handleOpenEvent);
    };
  }, []);

  const handleOpenAppointment = () => {
    setAppointmentModalOpen(true);
  };

  const handleOpenQuote = () => {
    const el = document.getElementById('quote-form') || document.getElementById('quote');
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 82;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Exact SapCod Header with Nav, Mega-menu & Triggers */}
      <Header
        onOpenAppointment={handleOpenAppointment}
        onOpenQuote={handleOpenQuote}
      />

      <main>
        {/* Clean Fintech SaaS Hero Section */}
        <Hero
          onOpenQuote={handleOpenQuote}
          onOpenAppointment={handleOpenAppointment}
        />

        {/* Horizontal Scrollable / Marquee Client Showcase */}
        <ClientShowcaseSection />

        {/* Interactive Strategy & Client Access "Try It" Section */}
        <TryItSection />

        {/* About Section */}
        <About
          onOpenAppointment={handleOpenAppointment}
          onOpenQuote={handleOpenQuote}
        />

        {/* 6 Upgraded Enterprise Services Showcase */}
        <ServicesSection />

        {/* Interactive FAQ (Phone & WhatsApp removed, Appointment triggers active) */}
        <Faq
          onOpenAppointment={handleOpenAppointment}
          onOpenQuote={handleOpenQuote}
        />

        {/* 3-Step Quote Request System with SAP-QT Reference */}
        <QuoteSection />

        {/* Contact Section (Email & Appointment / Callback triggers) */}
        <ContactSection onOpenAppointment={handleOpenAppointment} />
      </main>

      {/* Logo-Only Strip Above Footer (Admin Managed) */}
      <FooterLogosStrip />

      {/* Ultra-Premium Footer */}
      <Footer />

      {/* Smart 5-Slots/Day Timezone Appointment & Callback Modal */}
      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />

      {/* Database-Driven Dynamic Promo Popup System */}
      <PromoPopupModal
        onOpenAppointment={handleOpenAppointment}
        onOpenQuote={handleOpenQuote}
      />
    </>
  );
}
