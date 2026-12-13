import type { Metadata } from 'next';
import SebiRaIaPageClient from './SebiRaIaPageClient';

export const metadata: Metadata = {
  title: 'SEBI RA / IA Automation Software | SapCod Innovation Lab',
  description:
    'Run your entire SEBI RA / IA business on autopilot. Automated PAN OCR, DigiLocker KYC, Aadhaar eSign, Live Signal Desk, GST Invoicing & Reg 25(3) Audit Exports.',
  keywords: [
    'SEBI RA Software',
    'SEBI IA Software',
    'SEBI Reg 25(3) Audit Software',
    'Research Analyst CRM India',
    'Investment Adviser Compliance Automation',
    'Digio DigiLocker KYC Aadhaar eSign',
    'MITC Agreement Automation',
  ],
  openGraph: {
    title: 'SEBI RA / IA Automation Software | Built for SEBI RAs & IAs',
    description:
      'One unified compliance & growth platform: PAN OCR, DigiLocker KYC, 12-page MITC eSign, Live Signal Broadcaster, 18% GST Invoicing & 1-Click Reg 25(3) Audit Export.',
    type: 'website',
  },
};

export default function SebiRaIaAutomationPage() {
  return <SebiRaIaPageClient />;
}
