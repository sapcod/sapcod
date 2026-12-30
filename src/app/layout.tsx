import type { Metadata, Viewport } from 'next';
import './globals.css';
import JsonLd from '@/components/JsonLd';
import AmbientCyberBackground from '@/components/AmbientCyberBackground';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import LiveAiChatWidget from '@/components/LiveAiChatWidget';
import { BookingProvider } from '@/components/BookingModal';
import LeadMagnetDrawer from '@/components/LeadMagnetDrawer';
import ScrollRevealObserver from '@/components/ScrollRevealObserver';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import NewYear2027Layer from '@/components/holiday/newyear/NewYear2027Layer';
import { getHolidayOgImageUrl } from '@/components/holiday/christmas/holidayConfig';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://sapcod.com'),
  title: {
    default: 'SapCod | AI Agents, SEBI RA Software, Algo Trading & SaaS',
    template: '%s | SapCod',
  },
  description:
    'SapCod builds 0%-commission SEBI RA/IA automation, sub-80ms algo trading bots, AI voice agents, n8n workflows, custom ERPs, and Next.js SaaS MVPs.',
  keywords: [
    'SapCod Innovation Lab',
    'Web Development',
    'Custom Software',
    'AI Integration',
    'Algorithmic Trading',
    'Autonomous AI Agents',
    'Workflow Automation',
    'Generative Engine Optimization',
    'Enterprise IT Solutions',
    'FinTech Engineering',
  ],
  applicationName: 'SapCod Innovation Lab',
  category: 'Technology & FinTech Software Engineering',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: {
      'msvalidate.01': process.env.BING_SITE_VERIFICATION || '6C08720F3F930ADC9701E1C93E0071F6',
      'degepe-site-verification': 'CR-96444',
    },
  },
  authors: [{ name: 'SapCod Innovation Lab', url: 'https://sapcod.com' }],
  creator: 'SapCod Innovation Lab',
  publisher: 'SapCod Innovation Lab',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://sapcod.com',
    siteName: 'SapCod Innovation Lab',
    title: 'SapCod Innovation Lab | Enterprise AI, Algorithmic Trading & Full-Stack Systems',
    description:
      'Enterprise software architecture, algorithmic trading execution systems, applied AI autonomous agents, SEBI RA/IA compliance automation, and high-concurrency web ecosystems.',
    images: [
      {
        url: getHolidayOgImageUrl('https://sapcod.com/assets/og-sapcod.png'),
        width: 1200,
        height: 630,
        alt: 'SapCod Innovation Lab - Enterprise IT, AI & SEBI RA/IA Systems',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SapCod Innovation Lab | Enterprise AI, Algorithmic Trading & Full-Stack Systems',
    description:
      'Enterprise software, algorithmic trading strategies, applied AI agents, SEBI RA/IA automation, and high-concurrency web systems.',
    images: [getHolidayOgImageUrl('https://sapcod.com/assets/og-sapcod.png')],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/assets/favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/assets/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationSchema = {
    '@type': 'Organization',
    '@id': 'https://sapcod.com/#organization',
    name: 'SapCod Innovation Lab',
    alternateName: 'SapCod',
    url: 'https://sapcod.com/',
    logo: 'https://sapcod.com/assets/sapcod_logo.png',
    image: 'https://sapcod.com/assets/og-sapcod.png',
    description:
      'Next-generation IT solutions and algorithmic trading laboratory powered by artificial intelligence. Custom software, algo trading bridges, autonomous agents, and enterprise web engineering.',
    email: 'info@sapcod.com',
    telephone: '+91-7838020709',
    founder: {
      '@type': 'Person',
      name: 'Sanjeev Kumar',
      jobTitle: 'Founder & Principal Systems Architect',
      worksFor: { '@id': 'https://sapcod.com/#organization' },
    },
    foundingLocation: {
      '@type': 'Place',
      name: 'New Delhi, India',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        email: 'info@sapcod.com',
        telephone: '+91-7838020709',
        availableLanguage: ['English', 'Hindi'],
        areaServed: ['IN', 'AE', 'GB', 'SG', 'US'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'technical support',
        email: 'info@sapcod.com',
        url: 'https://sapcod.com/portal/login',
        availableLanguage: ['English', 'Hindi'],
      },
    ],
    knowsAbout: [
      'SEBI Research Analyst Automation Software',
      'SEBI Investment Adviser Compliance Software',
      'Algorithmic Trading Bots',
      'Multi-Broker API Execution Bridges',
      'Applied AI & Autonomous Agents',
      'Hinglish AI Voice Calling Bots',
      'Private Enterprise RAG Systems',
      'Self-Hosted n8n Workflow Automation',
      'Next.js & SaaS MVP Development',
      'Custom ERP & CRM Software',
      'Generative Engine Optimization (GEO)',
      'Answer Engine Optimization (AEO)',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'SapCod Engineering & Automation Services',
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'SEBI RA & IA Automation Software', url: 'https://sapcod.com/sebi-ra-ia-automation' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Web & SaaS MVP Development', url: 'https://sapcod.com/services/web-saas-development' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Custom Core Software & ERP', url: 'https://sapcod.com/services/custom-core-software' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Applied AI & Autonomous Agents', url: 'https://sapcod.com/services/ai-integration-agents' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'FinTech & Algorithmic Trading Suite', url: 'https://sapcod.com/services/auto-trading-strategy' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Workflow Automation (n8n)', url: 'https://sapcod.com/services/workflow-automation' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'AI Growth Marketing, SEO & GEO', url: 'https://sapcod.com/services/digital-marketing-branding' } },
      ],
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'DLF Tower, Jasola Vihar',
      addressLocality: 'New Delhi',
      addressRegion: 'Delhi',
      postalCode: '110025',
      addressCountry: 'IN',
    },
    areaServed: ['India', 'UAE', 'United Kingdom', 'Singapore', 'United States'],
    sameAs: [
      'https://twitter.com/sapcod_com',
      'https://facebook.com/sapcodcom',
      'https://instagram.com/sapcod_com',
      'https://youtube.com/@sapcod_com',
    ],
  };

  const localBusinessSchema = {
    '@type': 'LocalBusiness',
    '@id': 'https://sapcod.com/#localbusiness',
    name: 'SapCod Innovation Lab',
    url: 'https://sapcod.com/',
    image: 'https://sapcod.com/assets/og-sapcod.png',
    email: 'info@sapcod.com',
    telephone: '+91-7838020709',
    priceRange: '₹₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'DLF Tower, Jasola Vihar',
      addressLocality: 'New Delhi',
      addressRegion: 'Delhi',
      postalCode: '110025',
      addressCountry: 'IN',
    },
    areaServed: ['India', 'UAE', 'United Kingdom', 'Singapore', 'United States'],
    sameAs: [
      'https://twitter.com/sapcod_com',
      'https://facebook.com/sapcodcom',
      'https://instagram.com/sapcod_com',
      'https://youtube.com/@sapcod_com',
    ],
  };

  const websiteSchema = {
    '@type': 'WebSite',
    '@id': 'https://sapcod.com/#website',
    url: 'https://sapcod.com/',
    name: 'SapCod Innovation Lab',
    description:
      'Enterprise IT, applied AI, 0%-commission SEBI RA/IA automation, algorithmic trading bridges, n8n workflows, and Next.js SaaS MVPs.',
    publisher: { '@id': 'https://sapcod.com/#organization' },
    inLanguage: ['en-IN', 'en-US'],
  };

  return (
    <html lang="en-IN" data-theme="light" suppressHydrationWarning>
      <head>
        {/* Google Tag (GTM-NWHKRQRL) */}
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-NWHKRQRL" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
            `,
          }}
        />
        {/* Instant Theme Bootstrapper to prevent any flash of incorrect theme */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('sapcod-fintech-theme');
                  var theme = saved === 'dark' ? 'dark' : 'light';
                  document.documentElement.setAttribute('data-theme', theme);
                } catch(e) {}
              })();
            `,
          }}
        />
        {/* Fontshare: Chillax (Display Headings) & Google Fonts: Work Sans (Body & UI) — zeroG.aero typography */}
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=chillax@400,500,600,700&display=swap"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Rubik:wght@700;800;900&family=Space+Grotesk:wght@400;500;600;700&family=Work+Sans:wght@300;400;500;600;700&display=swap"
        />
        {/* Font Awesome 6.5.1 */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
        {/* Performance preconnects */}
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossOrigin="anonymous" />
        <meta name="theme-color" content="#0B5D6B" />
      </head>
      <body>
        <BookingProvider>
          <AmbientCyberBackground />
          <FloatingWhatsApp />
          <LiveAiChatWidget />
          <LeadMagnetDrawer />
          <CookieConsentBanner />
          <NewYear2027Layer />
          <ScrollRevealObserver />
          <JsonLd data={[organizationSchema, localBusinessSchema, websiteSchema]} />
          {children}
        </BookingProvider>
      </body>
    </html>
  );
}
