export interface LeadMagnetConfig {
  id: string;
  route: string;
  badge: string;
  headline: string;
  subtext: string;
  ctaText: string;
  highlights: string[];
  downloadUrl: string;
  downloadFilename: string;
}

export const CONVERSION_CONFIG = {
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '917838020709').replace(/\D/g, ''),
  hasExternalBookingUrl: Boolean(process.env.NEXT_PUBLIC_BOOKING_URL),
  bookingUrl:
    process.env.NEXT_PUBLIC_BOOKING_URL ||
    'https://calendar.google.com/calendar/render?action=TEMPLATE&text=SapCod+15-Min+Strategy+Call&add=sapcod.com@gmail.com',
  bookingNewTabUrl:
    process.env.NEXT_PUBLIC_BOOKING_PUBLIC_URL ||
    'https://calendar.google.com/calendar/render?action=TEMPLATE&text=SapCod+15-Min+Strategy+Call&add=sapcod.com@gmail.com',
  leadWebhookUrl: process.env.LEAD_MAGNET_WEBHOOK_URL || '',
  whatsappMessages: {
    '/sebi-ra-ia-automation':
      'Hi SapCod, I want a demo of the 0%-commission SEBI RA/IA Automation software.',
    '/services/workflow-automation':
      'Hi SapCod, I want to automate our business workflows using self-hosted n8n (Zero Zapier fees).',
    '/services/auto-trading-strategy':
      'Hi SapCod, I want to discuss custom Algo Trading / TradingView-to-Broker strategy automation under NDA.',
    '/services/ai-integration-agents':
      "Hi SapCod, I'm interested in deploying AI Voice Bots / WhatsApp AI Agents for our business.",
    '/services/web-saas-development':
      'Hi SapCod, I want to discuss building a high-converting website or 30-day SaaS MVP.',
    '/services/custom-core-software':
      'Hi SapCod, I want to discuss custom ERP/CRM software with zero per-seat fees.',
    '/services/digital-marketing-branding':
      'Hi SapCod, I want a free growth audit for Performance Marketing, Branding & GEO.',
    default:
      'Hi SapCod, I visited sapcod.com and would like to discuss automating or scaling our business.',
  } as Record<string, string>,
  leadMagnets: {
    '/sebi-ra-ia-automation': {
      id: 'sebi-2026-compliance-checklist',
      route: '/sebi-ra-ia-automation',
      badge: 'FREE 2026 COMPLIANCE PLAYBOOK (PDF)',
      headline: 'Free 2026 SEBI RA/IA Compliance & Audit Checklist',
      subtext:
        'Not ready for a demo yet? Download our actionable checklist covering CVL KRA & Digio eSign hard-locks, 5-year SHA-256 audit vaults, Annexure E widgets, and SEBI Ad-Code red-flag words.',
      ctaText: 'Send Me the Free PDF Checklist',
      highlights: [
        'CVL KRA & Digio Aadhaar eSign hard-lock onboarding flow',
        '5-Year SHA-256 tamper-proof Reg 25(3) audit vault checklist',
        'Annexure E disclosure widgets & timestamped call archive',
        'SEBI Ad-Code red-flag words to avoid in ads & Telegram',
      ],
      downloadUrl: '/downloads/sapcod-2026-sebi-ra-ia-compliance-checklist.pdf',
      downloadFilename: 'sapcod-2026-sebi-ra-ia-compliance-checklist.pdf',
    },
    '/services/workflow-automation': {
      id: 'top-10-n8n-workflows-india',
      route: '/services/workflow-automation',
      badge: 'FREE AUTOMATION BLUEPRINT (PDF)',
      headline: 'Top 10 Ready-to-Use n8n Workflows for Indian Businesses',
      subtext:
        'See the exact self-hosted n8n blueprints we use to connect Meta/IndiaMART leads, WhatsApp Cloud API, Razorpay, CRMs, and Tally Prime—with zero monthly Zapier fees.',
      ctaText: 'Download the 10 n8n Blueprints',
      highlights: [
        'Meta / Google / IndiaMART lead to 10-second WhatsApp reply',
        'Razorpay payment to Auto GST Invoice PDF + Tally sync',
        'CRM Deal Won to Digio eSign + Client Portal provisioning',
        'Self-healing retry queue & Slack/WhatsApp error alerts',
      ],
      downloadUrl: '/downloads/sapcod-top-10-n8n-workflows-india.pdf',
      downloadFilename: 'sapcod-top-10-n8n-workflows-india.pdf',
    },
  } as Record<string, LeadMagnetConfig>,
};

export function getWhatsAppMessageForPath(pathname?: string | null): string {
  if (!pathname) return CONVERSION_CONFIG.whatsappMessages.default;
  const clean = pathname.split('?')[0].replace(/\/$/, '') || '/';
  return CONVERSION_CONFIG.whatsappMessages[clean] || CONVERSION_CONFIG.whatsappMessages.default;
}

export function getWhatsAppLink(pathname?: string | null): string {
  const msg = getWhatsAppMessageForPath(pathname);
  return `https://wa.me/${CONVERSION_CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
}

export function getLeadMagnetForPath(pathname?: string | null): LeadMagnetConfig | null {
  if (!pathname) return null;
  const clean = pathname.split('?')[0].replace(/\/$/, '') || '/';
  return CONVERSION_CONFIG.leadMagnets[clean] || null;
}
