'use client';

import React, { useState } from 'react';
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

      <main style={{ paddingTop: '72px' }}>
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
