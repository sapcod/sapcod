'use client';

import React, { useState } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import About from '@/components/About';
import ServicesSection from '@/components/ServicesSection';
import Testimonials from '@/components/Testimonials';
import Faq from '@/components/Faq';
import QuoteSection from '@/components/QuoteSection';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import PromoPopupModal from '@/components/PromoPopupModal';

export default function HomePage() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  const handleOpenAppointment = () => {
    setAppointmentModalOpen(true);
  };

  const handleOpenQuote = () => {
    const el = document.getElementById('quote');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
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
        {/* Exact Locked SapCod Tech Hero Section */}
        <Hero
          onOpenQuote={handleOpenQuote}
          onOpenAppointment={handleOpenAppointment}
        />

        {/* About Section */}
        <About
          onOpenAppointment={handleOpenAppointment}
          onOpenQuote={handleOpenQuote}
        />

        {/* 6 Upgraded Enterprise Services Showcase */}
        <ServicesSection />

        {/* Testimonials */}
        <Testimonials onOpenQuote={handleOpenQuote} />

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
