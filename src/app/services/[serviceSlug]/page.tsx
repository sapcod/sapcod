import React from 'react';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/JsonLd';
import { SERVICES_CATALOG } from '@/lib/seo-data';
import { ServiceBreadcrumbs } from '@/components/ServiceSeoExtras';

const ServiceDetailPageClient = dynamic(() => import('./ServiceDetailPageClient'));
const DigitalMarketingLandingClient = dynamic(() => import('./DigitalMarketingLandingClient'));
const WebSaaSLandingClient = dynamic(() => import('./WebSaaSLandingClient'));
const CustomCoreLandingClient = dynamic(() => import('./CustomCoreLandingClient'));
const AiAgentsLandingClient = dynamic(() => import('./AiAgentsLandingClient'));
const AlgoTradingLandingClient = dynamic(() => import('./AlgoTradingLandingClient'));
const WorkflowAutomationLandingClient = dynamic(() => import('./WorkflowAutomationLandingClient'));

interface PageProps {
  params: Promise<{ serviceSlug: string }>;
}

const SERVICE_SEO_META: Record<
  string,
  {
    title: string;
    description: string;
    keywords: string[];
    breadcrumbName: string;
    faqs: Array<{ q: string; a: string }>;
  }
> = {
  'auto-trading-strategy': {
    title: 'Custom Algo Trading & Auto-Trading Strategy Development India | SapCod',
    description:
      'Build sub-80ms Python algo trading bots, TradingView-to-Broker bridges & multi-account execution engines with Risk Kill-Switch. Zerodha, Dhan, Angel One APIs.',
    keywords: [
      'algo trading strategy development India',
      'TradingView to Zerodha bridge',
      'custom Python trading bot developer',
      'multi-account copy trading software India',
    ],
    breadcrumbName: 'FinTech & Auto Trading Strategy',
    faqs: [
      {
        q: 'How do you guarantee my trading strategy remains 100% confidential?',
        a: 'We sign a strict Non-Disclosure Agreement (NDA) before you share your logic. The entire codebase is deployed directly on your own private cloud/VPS and GitHub—we retain zero access after handover.',
      },
      {
        q: 'What happens if my broker API disconnects or an order gets partially filled?',
        a: 'Our self-healing execution engine automatically reconnects WebSockets, retries rejected orders based on your rules, reconciles partial fills, and sends instant Telegram/WhatsApp alerts so no naked position goes unnoticed.',
      },
      {
        q: 'Can I test my strategy without risking real money first?',
        a: 'Yes. Every Pro and Enterprise build includes a live-market Paper Trading mode so you can verify exact order triggers, MTM tracking, and kill-switch behavior before switching to live capital.',
      },
    ],
  },
  'ai-integration-agents': {
    title: 'Applied AI Agents, Hinglish Voice Bots & Private RAG | SapCod',
    description:
      'Deploy 24/7 autonomous AI agents, sub-500ms Hindi/English AI voice calling bots, WhatsApp AI sales agents & private RAG document search on your private VPC.',
    keywords: [
      'AI voice bot development India',
      'Hinglish AI calling agent',
      'private RAG enterprise search',
      'WhatsApp AI sales agent',
      'autonomous AI agents agency',
    ],
    breadcrumbName: 'Applied AI & Autonomous Agents',
    faqs: [
      {
        q: 'How natural and fast are your conversational AI voice calling bots (and do they support Hindi/Hinglish)?',
        a: 'Our voice agents operate at sub-500ms latency, handle natural interruptions, and speak fluent English, Hindi, and Hinglish for outbound qualification, reminders, and inbound support.',
      },
      {
        q: 'How do you ensure our private company data is never leaked or used for AI training?',
        a: 'We deploy private RAG vector databases and LLM endpoints on your private VPC with Zero Data Retention agreements so your documents and prompts are never used for model training.',
      },
      {
        q: 'What happens if an AI agent generates inaccurate information (hallucination)?',
        a: 'We enforce strict RAG guardrails with page-level source citations and instant Human-in-the-Loop (HITL) escalation for edge cases.',
      },
    ],
  },
  'workflow-automation': {
    title: 'n8n Workflow Automation Agency (Zero Zapier Fees) | SapCod',
    description:
      'Eliminate 80% manual busywork with self-hosted n8n & Python automation. Connect Meta/IndiaMART leads, WhatsApp Cloud API, CRMs, Razorpay & Tally with zero task fees.',
    keywords: [
      'n8n workflow automation India',
      'self-hosted n8n agency',
      'Zapier alternative India',
      'WhatsApp CRM Tally automation',
      'business process automation',
    ],
    breadcrumbName: 'Workflow Automation (n8n)',
    faqs: [
      {
        q: 'Do we have to pay expensive monthly software subscriptions like Zapier or Make.com?',
        a: 'No. We deploy self-hosted n8n and custom Python workers on your own private cloud/VPS, giving you unlimited workflow runs with ₹0 per-task SaaS fees.',
      },
      {
        q: 'What happens if a tool goes offline or an API connection fails?',
        a: 'Our pipelines include self-healing auto-retry queues, dead-letter error handling, and instant Slack or WhatsApp failure alerts so zero leads or invoices are dropped.',
      },
      {
        q: 'Which applications and Indian business tools (Tally, WhatsApp, Razorpay, CRMs) can you connect together?',
        a: 'We natively connect Meta WhatsApp Cloud API, Razorpay, Cashfree, Tally Prime, Zoho Books, HubSpot, Zoho CRM, IndiaMART, Google Workspace, and custom webhooks.',
      },
    ],
  },
  'web-saas-development': {
    title: 'Web & SaaS MVP Development Agency (30-Day Launch) | SapCod',
    description:
      'Launch high-converting Next.js websites and revenue-ready SaaS MVPs in 30 days. Built-in Razorpay/GST billing, WhatsApp API, AI modules & 100% source code ownership.',
    keywords: [
      'SaaS MVP development India',
      'Next.js web development agency Delhi',
      'custom SaaS developers India',
      'rapid MVP launch 30 days',
    ],
    breadcrumbName: 'Web & SaaS Development',
    faqs: [
      {
        q: 'Will I own 100% of the source code and intellectual property?',
        a: 'Yes. Everything is pushed directly to your GitHub repository and deployed on your own cloud account. You have 100% ownership with zero vendor lock-in.',
      },
      {
        q: 'How do you deliver a full SaaS MVP in 30 days?',
        a: 'We combine AI-accelerated engineering with our pre-tested modules for authentication, Razorpay/Stripe GST billing, WhatsApp Cloud APIs, and admin dashboards.',
      },
      {
        q: 'What tech stack do you use?',
        a: 'We build on Next.js, React, TypeScript, Tailwind CSS, Node.js, Python/FastAPI, and PostgreSQL for 90+ Core Web Vitals speed and easy scaling.',
      },
    ],
  },
  'custom-core-software': {
    title: 'Custom ERP, CRM & Core Business Software Development | SapCod',
    description:
      'Stop paying per-user SaaS fees. Own custom ERP, CRM & operations software with unlimited users, Tally/GST sync, WhatsApp alerts & built-in AI Ops Copilot.',
    keywords: [
      'custom ERP development India',
      'bespoke CRM software company Delhi',
      'Tally GST integrated custom software',
      'enterprise software development India',
    ],
    breadcrumbName: 'Custom Core Software & ERP',
    faqs: [
      {
        q: 'Can you integrate with our existing Tally, GST, and WhatsApp workflows?',
        a: 'Absolutely. We specialize in India-stack integrations including Tally Prime, GSTN E-Invoicing, Razorpay/UPI reconciliation, and official Meta WhatsApp Cloud API.',
      },
      {
        q: 'What happens to our years of historical Excel or old software data?',
        a: 'Our team cleans, maps, and migrates your historical data with a parallel-run testing phase so your daily operations face zero downtime.',
      },
      {
        q: 'Do we get full ownership of the source code?',
        a: 'Yes. 100% of the source code, IP, and cloud infrastructure belong to your company with zero recurring per-user fees.',
      },
    ],
  },
  'digital-marketing-branding': {
    title: 'Performance Branding, AI Growth Marketing & GEO Agency | SapCod',
    description:
      'Build a revenue-generating brand with high-ROAS Meta/Google Ads, SEO + AI Search (GEO), automated WhatsApp/CRM funnels & a live 24/7 ROI dashboard.',
    keywords: [
      'performance marketing agency India',
      'GEO generative engine optimization',
      'branding and digital marketing Delhi',
      'WhatsApp CRM lead funnel agency',
    ],
    breadcrumbName: 'Digital Marketing & Branding',
    faqs: [
      {
        q: 'Do I retain 100% ownership of my ad accounts, creatives, and data?',
        a: 'Yes. All ad accounts, pixels, domains, and creative assets stay in your name. You never lose your data.',
      },
      {
        q: 'How is Sapcod different from regular digital marketing agencies?',
        a: 'We build the complete revenue engine—brand positioning, conversion landing pages, ads, instant WhatsApp/CRM lead qualification, SEO + GEO, and a live 24/7 ROI dashboard.',
      },
      {
        q: 'Do you have long-term lock-in contracts?',
        a: 'No. We work on transparent monthly retainers because our results and live dashboard speak for themselves.',
      },
    ],
  },
};

export async function generateStaticParams() {
  return Object.keys(SERVICES_CATALOG).map((slug) => ({
    serviceSlug: slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { serviceSlug } = await params;
  const service = SERVICES_CATALOG[serviceSlug];
  const seo = SERVICE_SEO_META[serviceSlug];

  if (!service) {
    return { title: 'Service Not Found | SapCod' };
  }

  const title = seo?.title || `${service.title} | SapCod`;
  const description = seo?.description || service.metaDesc;
  const canonicalUrl = `https://sapcod.com/services/${service.slug}`;

  return {
    title,
    description,
    keywords: seo?.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'website',
      images: [
        {
          url: '/assets/og-image.jpg',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function ServicePage({ params }: PageProps) {
  const { serviceSlug } = await params;
  const service = SERVICES_CATALOG[serviceSlug];

  if (!service) {
    notFound();
  }

  const seo = SERVICE_SEO_META[serviceSlug];
  const canonicalUrl = `https://sapcod.com/services/${service.slug}`;

  const serviceSchema = {
    '@type': 'Service',
    '@id': `${canonicalUrl}#service`,
    name: service.title,
    url: canonicalUrl,
    provider: {
      '@type': 'Organization',
      name: 'SapCod Innovation Lab',
      url: 'https://sapcod.com',
    },
    description: seo?.description || service.metaDesc,
    areaServed: ['India', 'UAE', 'United Kingdom', 'Singapore', 'United States'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${service.title} Offerings`,
      itemListElement: service.subServices.map((sub, idx) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: sub.title,
          description: sub.desc,
        },
        position: idx + 1,
      })),
    },
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://sapcod.com/#services' },
      { '@type': 'ListItem', position: 3, name: seo?.breadcrumbName || service.title, item: canonicalUrl },
    ],
  };

  const faqSchema = seo?.faqs?.length
    ? {
        '@type': 'FAQPage',
        mainEntity: seo.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }
    : null;

  const schemas: Record<string, any>[] = [serviceSchema, breadcrumbSchema];
  if (faqSchema) schemas.push(faqSchema);

  return (
    <>
      <JsonLd data={schemas} />
      <ServiceBreadcrumbs pageTitle={seo?.breadcrumbName || service.title} />
      {serviceSlug === 'digital-marketing-branding' ? (
        <DigitalMarketingLandingClient service={service} />
      ) : serviceSlug === 'web-saas-development' ? (
        <WebSaaSLandingClient service={service} />
      ) : serviceSlug === 'custom-core-software' ? (
        <CustomCoreLandingClient service={service} />
      ) : serviceSlug === 'ai-integration-agents' ? (
        <AiAgentsLandingClient service={service} />
      ) : serviceSlug === 'auto-trading-strategy' ? (
        <AlgoTradingLandingClient service={service} />
      ) : serviceSlug === 'workflow-automation' ? (
        <WorkflowAutomationLandingClient service={service} />
      ) : (
        <ServiceDetailPageClient service={service} />
      )}
    </>
  );
}
