'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { SaaSEdgeComposition } from '@/components/remotion/SaaSEdgeComposition';
import { EnterpriseCoreComposition } from '@/components/remotion/EnterpriseCoreComposition';
import { AiAgentsComposition } from '@/components/remotion/AiAgentsComposition';
import { AlgoTradingComposition } from '@/components/remotion/AlgoTradingComposition';
import { WorkflowAutomationComposition } from '@/components/remotion/WorkflowAutomationComposition';
import { GeoGrowthComposition } from '@/components/remotion/GeoGrowthComposition';
import {
  WalletIcon,
  SecurityShieldIcon,
  RetinaScanIcon,
  TrendUpIcon,
  DecentralizationIcon,
  GrowthPlantIcon,
} from './AttachedIcons';

interface ServicesSectionProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

interface ServiceItem {
  number: string;
  title: string;
  description: string;
  reverse?: boolean;
  composition: React.ComponentType<{ frame: number; theme: 'dark' | 'light' }>;
  icon: React.ReactNode;
  features: Array<{ title: string; subtitle: string }>;
  tech: string[];
  href: string;
  ctaLabel: string;
}

const SERVICES: ServiceItem[] = [
  {
    number: '01',
    title: 'Next-Gen Web & SaaS Development',
    description:
      'We craft high-performance, visually stunning websites and micro-SaaS MVPs that captivate audiences and drive conversions. Engineered with Next.js 15, TypeScript, and edge infrastructure for lightning loads.',
    composition: SaaSEdgeComposition,
    icon: <WalletIcon size={42} badgeVariant="blue" animated={true} />,
    features: [
      {
        title: 'AI-Native Web Applications & PWAs',
        subtitle: 'App-like responsiveness with edge caching and offline resiliency',
      },
      {
        title: 'Micro-SaaS MVP Rapid Build',
        subtitle: 'Ship full-featured SaaS products in 4-6 weeks with auth & billing',
      },
      {
        title: 'E-Commerce & Client Portals',
        subtitle: 'Conversion-engineered checkouts and secure multi-tenant architectures',
      },
    ],
    tech: ['Next.js 15', 'React 19', 'TypeScript', 'Prisma', 'PostgreSQL'],
    href: '/services/web-saas-development',
    ctaLabel: 'Explore Web & SaaS Solutions',
  },
  {
    number: '02',
    title: 'Custom Core Software & Enterprise IT',
    description:
      'From bespoke ERP & CRM suites to high-concurrency business calculation engines, we engineer core digital infrastructure that transforms operations and scales flawlessly.',
    reverse: true,
    composition: EnterpriseCoreComposition,
    icon: <SecurityShieldIcon size={42} badgeVariant="mint" animated={true} />,
    features: [
      {
        title: 'Bespoke ERP & CRM Architecture',
        subtitle: 'Built exactly to your enterprise workflows with zero software bloat',
      },
      {
        title: 'Core Computation Engines',
        subtitle: 'High-throughput transaction and settlement logic with ACID safety',
      },
      {
        title: 'Legacy Modernization & Middleware',
        subtitle: 'Safe cloud migration and connectors for Tally, SAP, and bank gateways',
      },
    ],
    tech: ['Node.js', 'Go', 'Python', 'Docker', 'Redis'],
    href: '/services/custom-core-software',
    ctaLabel: 'Explore Enterprise Core Software',
  },
  {
    number: '03',
    title: 'Applied AI & Autonomous Agents',
    description:
      'Deploy production-ready artificial intelligence directly into your daily operations. We construct collaborative multi-agent workflows, conversational voice calling bots, and private RAG knowledge bases.',
    composition: AiAgentsComposition,
    icon: <RetinaScanIcon size={42} badgeVariant="purple" animated={true} />,
    features: [
      {
        title: 'Autonomous Multi-Agent Workflows',
        subtitle: 'Self-executing systems that conduct research, drafts, and data actions',
      },
      {
        title: 'AI Voice Calling Assistants',
        subtitle: 'Sub-500ms conversational bots for inbound and outbound qualification',
      },
      {
        title: 'Private Enterprise RAG Systems',
        subtitle: 'Zero data retention vector knowledge search over internal documentation',
      },
    ],
    tech: ['LangChain', 'FastAPI', 'pgvector', 'Whisper', 'DeepSeek R1'],
    href: '/services/ai-integration-agents',
    ctaLabel: 'Explore Applied AI & Agents',
  },
  {
    number: '04',
    title: 'FinTech & Algorithmic Trading Suite',
    description:
      'Institutional-grade algorithmic execution software. We engineer automated trading systems, multi-broker API execution bridges, master-child copy trading, and risk kill-switch engines.',
    reverse: true,
    composition: AlgoTradingComposition,
    icon: <TrendUpIcon size={42} badgeVariant="cyan" animated={true} />,
    features: [
      {
        title: 'Custom Strategy Coding',
        subtitle: 'Quant algorithms in Python, PineScript (v5), AFL, and MQL4/5',
      },
      {
        title: 'Multi-Broker API Execution Bridge',
        subtitle: 'Direct low-latency order routing for Indian, Crypto, and Global broker APIs',
      },
      {
        title: 'Master-Child Copy Trading & Risk Kill-Switch',
        subtitle: 'Synchronize 1 to 100+ accounts with real-time drawdown protection',
      },
    ],
    tech: ['Python', 'FastAPI', 'WebSockets', 'PineScript', 'Redis'],
    href: '/services/auto-trading-strategy',
    ctaLabel: 'Explore Algo Trading Architecture',
  },
  {
    number: '05',
    title: 'Business Process & Workflow Automation',
    description:
      'Replace manual operational busywork with robust automated data pipelines. Connect your CRM, email, accounting, and internal tools into unified self-healing workflows.',
    composition: WorkflowAutomationComposition,
    icon: <DecentralizationIcon size={42} badgeVariant="mint" animated={true} />,
    features: [
      {
        title: 'End-to-End Business Automation',
        subtitle: 'Orchestrated pipelines using self-hosted n8n, Make, or custom Python',
      },
      {
        title: 'Omnichannel Lead & Email Funnels',
        subtitle: 'Automate instant lead routing, follow-up sequences, and CRM syncing',
      },
      {
        title: 'Automated Operations & Finance',
        subtitle: 'Invoice reconciliation, contractor onboarding, and automated report delivery',
      },
    ],
    tech: ['n8n', 'Python', 'Make', 'Webhooks', 'PostgreSQL'],
    href: '/services/workflow-automation',
    ctaLabel: 'Explore Automation Capabilities',
  },
  {
    number: '06',
    title: 'AI Growth Marketing, GEO & Branding',
    description:
      'Future-proof your brand discovery. We optimize your digital presence for both Google and Generative AI search engines (ChatGPT, Perplexity), supported by cohesive brand identity design.',
    reverse: true,
    composition: GeoGrowthComposition,
    icon: <GrowthPlantIcon size={42} badgeVariant="purple" animated={true} />,
    features: [
      {
        title: 'Generative Engine Optimization (GEO)',
        subtitle: 'Be cited and recommended by LLM search engines when buyers evaluate software',
      },
      {
        title: 'Programmatic & Local SEO',
        subtitle: 'Hyper-local programmatic hubs targeting commercial intent keywords',
      },
      {
        title: 'AI-Scalable Brand Identity Systems',
        subtitle: 'Cohesive design systems, memory-engineered logos, and UI asset kits',
      },
    ],
    tech: ['JSON-LD', 'Knowledge Graph', 'Server-Side CAPI', 'Figma', 'GA4'],
    href: '/services/digital-marketing-branding',
    ctaLabel: 'Explore GEO & Growth Strategy',
  },
  {
    number: '07',
    title: 'SEO + AI Search (AEO/GEO) Content Retainer',
    description:
      'Fixed-scope, answer-first content retainers engineered to get your brand cited by Google AI Overviews, ChatGPT, and Perplexity. Save up to 40% with multi-month terms.',
    reverse: false,
    composition: GeoGrowthComposition,
    icon: <RetinaScanIcon size={42} badgeVariant="mint" animated={true} />,
    features: [
      {
        title: 'Answer-First AEO Articles + JSON-LD',
        subtitle: '4 to 12 researched articles/month delivered as DOCX, TXT & FAQPage schema',
      },
      {
        title: 'Verified Knowledge Base Guardrails',
        subtitle: 'Strict Never-Claim rules prevent hallucinated pricing or compliance risks',
      },
      {
        title: 'Monthly AI Citation Tracking',
        subtitle: 'Track brand mentions & cited URLs with PDF + DOCX executive reports',
      },
    ],
    tech: ['AEO', 'GEO', 'FAQPage Schema', 'Gemini Grounded', 'WordPress / Next.js'],
    href: '/seo-ai-content',
    ctaLabel: 'View Plans & Save up to 40%',
  },
];

interface StackedServiceCardProps {
  service: ServiceItem;
  index: number;
  total: number;
  progress: MotionValue<number>;
  isActive: boolean;
}

function StackedServiceCard({
  service,
  index,
  total,
  progress,
  isActive,
}: StackedServiceCardProps) {
  const steps = total - 1;
  const step = 1 / steps;
  const anchor = index * step;
  const prevAnchor = (index - 1) * step;

  // Build piecewise transform keyframes so each card slides up smoothly over the previous one
  // and gently scales down + dims as subsequent cards stack on top.
  const yStops: number[] = [];
  const yValues: string[] = [];
  const scaleStops: number[] = [];
  const scaleValues: number[] = [];
  const opacityStops: number[] = [];
  const opacityValues: number[] = [];

  if (index === 0) {
    yStops.push(0);
    yValues.push('0%');
    scaleStops.push(0);
    scaleValues.push(1);
    opacityStops.push(0);
    opacityValues.push(1);
  } else {
    yStops.push(0, prevAnchor, anchor);
    yValues.push('108%', '108%', '0%');
    scaleStops.push(0, prevAnchor, anchor);
    scaleValues.push(0.98, 0.98, 1);
    opacityStops.push(0, prevAnchor, prevAnchor + step * 0.14, anchor);
    opacityValues.push(0, 0, 1, 1);
  }

  // Keep previous cards cleanly visible in the stacked deck behind the active card
  for (let ahead = 1; index + ahead <= total - 1; ahead++) {
    const nextStop = (index + ahead) * step;
    yStops.push(nextStop);
    yValues.push(`${-ahead * 16}px`);
    scaleStops.push(nextStop);
    scaleValues.push(Math.max(0.84, 1 - ahead * 0.03));
    opacityStops.push(nextStop);
    opacityValues.push(ahead <= 3 ? 1 : 0.85);
  }

  if (yStops[yStops.length - 1] < 1) {
    yStops.push(1);
    yValues.push(yValues[yValues.length - 1]);
    scaleStops.push(1);
    scaleValues.push(scaleValues[scaleValues.length - 1]);
    opacityStops.push(1);
    opacityValues.push(opacityValues[opacityValues.length - 1]);
  }

  const y = useTransform(progress, yStops, yValues);
  const scale = useTransform(progress, scaleStops, scaleValues);
  const opacity = useTransform(progress, opacityStops, opacityValues);

  return (
    <motion.div
      className="svc-stack-card-motion"
      style={{
        y,
        scale,
        opacity,
        zIndex: index + 1,
        pointerEvents: isActive ? 'auto' : 'none',
      }}
      aria-hidden={!isActive}
    >
      <div className={`svc-stack-card${service.reverse ? ' reverse' : ''}`}>
        <div className="svc-service-visual">
          <RemotionPlayerCard
            component={service.composition}
            durationInFrames={480}
            compositionWidth={560}
            compositionHeight={440}
            fps={60}
          />
        </div>

        <div className="svc-service-content">
          <div className="svc-stack-card-head">
            {service.icon}
            <span className="svc-stack-card-badge">
              SERVICE {service.number} / {String(total).padStart(2, '0')}
            </span>
          </div>

          <h3>{service.title}</h3>
          <p className="svc-service-desc">{service.description}</p>

          <div className="svc-service-features">
            {service.features.map((feat) => (
              <div className="svc-feature-item" key={feat.title}>
                <i className="fas fa-check-circle"></i>
                <div>
                  <strong>{feat.title}</strong>
                  <span>{feat.subtitle}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="svc-service-tech">
            {service.tech.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>

          <Link href={service.href} className="svc-service-link">
            {service.ctaLabel} <i className="fas fa-arrow-right"></i>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export default function ServicesSection(_props: ServicesSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.55,
    restDelta: 0.0005,
  });

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    const idx = Math.min(SERVICES.length - 1, Math.max(0, Math.round(latest * (SERVICES.length - 1))));
    setActiveIndex(idx);
  });

  return (
    <section className="svc-premium" id="services">
      {/* Section Header sits above the sticky track so it scrolls away when cards pin */}
      <div className="svc-stack-intro">
        <div className="svc-premium-header">
          <span className="svc-premium-chip">
            <i className="fas fa-layer-group"></i> What We Build
          </span>
          <h2 className="svc-premium-title">
            Enterprise <span className="text-gradient">IT &amp; AI Architectures</span> Built For Scale
          </h2>
          <p className="svc-premium-subtitle">
            Modular engineering blocks powering mission-critical workflows, automated trading venues, and high-conversion SaaS platforms.
          </p>
        </div>
      </div>

      <div ref={trackRef} className="svc-stack-track">
        <div className="svc-stack-sticky">
          <div className="svc-stack-container">
            {/* Full-Width Centered Stacked Cards Stage */}
            <div className="svc-stack-stage-wrap">
              <div className="svc-stack-stage">
                {SERVICES.map((service, idx) => (
                  <StackedServiceCard
                    key={service.number}
                    service={service}
                    index={idx}
                    total={SERVICES.length}
                    progress={smoothProgress}
                    isActive={activeIndex === idx}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
