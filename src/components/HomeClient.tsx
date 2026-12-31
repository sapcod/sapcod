'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import ClientShowcaseSection from '@/components/ClientShowcaseSection';
import About from '@/components/About';
import ServicesSection from '@/components/ServicesSection';
import Faq from '@/components/Faq';
import QuoteSection from '@/components/QuoteSection';
import ContactSection from '@/components/ContactSection';
import FooterLogosStrip from '@/components/FooterLogosStrip';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import PromoPopupModal from '@/components/PromoPopupModal';
import type { ClientLogoItem } from '@/lib/clients-data';

interface HomeClientProps {
  initialClients?: ClientLogoItem[];
}

export default function HomeClient({ initialClients }: HomeClientProps) {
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
      <Header
        onOpenAppointment={handleOpenAppointment}
        onOpenQuote={handleOpenQuote}
      />

      <main>
        <Hero
          onOpenQuote={handleOpenQuote}
          onOpenAppointment={handleOpenAppointment}
        />

        <ClientShowcaseSection initialClients={initialClients} />

        <About
          onOpenAppointment={handleOpenAppointment}
          onOpenQuote={handleOpenQuote}
        />

        <ServicesSection />

        <Faq
          onOpenAppointment={handleOpenAppointment}
          onOpenQuote={handleOpenQuote}
        />

        <QuoteSection />

        <ContactSection onOpenAppointment={handleOpenAppointment} />
      </main>

      <FooterLogosStrip />

      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />

      <PromoPopupModal
        onOpenAppointment={handleOpenAppointment}
        onOpenQuote={handleOpenQuote}
      />
    </>
  );
}
