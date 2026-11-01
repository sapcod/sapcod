'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { SaaSEdgeComposition } from '@/components/remotion/SaaSEdgeComposition';
import { EnterpriseCoreComposition } from '@/components/remotion/EnterpriseCoreComposition';
import { AiAgentsComposition } from '@/components/remotion/AiAgentsComposition';
import { AlgoTradingComposition } from '@/components/remotion/AlgoTradingComposition';
import { WorkflowAutomationComposition } from '@/components/remotion/WorkflowAutomationComposition';
import { GeoGrowthComposition } from '@/components/remotion/GeoGrowthComposition';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import {
  WalletIcon,
  SecurityShieldIcon,
  RetinaScanIcon,
  TrendUpIcon,
  DecentralizationIcon,
  GrowthPlantIcon,
  BitcoinIcon,
  EthereumIcon,
  LiquidityIcon,
  StatisticsIcon,
  BigDataCloudIcon,
} from './AttachedIcons';

interface ServicesSectionProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

export default function ServicesSection({ onOpenAppointment, onOpenQuote }: ServicesSectionProps) {
  const [pricing, setPricing] = useState<Record<string, ServicePriceItem>>(DEFAULT_SERVICE_PRICING);

  useEffect(() => {
    fetch('/api/pricing')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricingList) {
          const map: Record<string, ServicePriceItem> = {};
          data.pricingList.forEach((item: any) => {
            map[item.serviceSlug] = item;
          });
          setPricing((prev) => ({ ...prev, ...map }));
        }
      })
      .catch(() => {});
  }, []);

  const renderPriceBox = (slug: string) => {
    const item = pricing[slug] || DEFAULT_SERVICE_PRICING[slug];
    if (!item) return null;

    return (
      <div
        className="svc-price-box"
        style={{
          margin: '18px 0 16px',
          padding: '14px 18px',
          borderRadius: '14px',
          background: 'rgba(0, 102, 255, 0.04)',
          border: '1px solid rgba(0, 102, 255, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              color: '#64748b',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <i className="fas fa-tag" style={{ color: '#0066ff' }}></i> Starting Investment Tier
            <span
              style={{
                fontSize: '0.68rem',
                padding: '1px 6px',
                borderRadius: '4px',
                background: 'rgba(51, 153, 102, 0.1)',
                color: '#339966',
                fontWeight: 600,
              }}
            >
              Direct Engineering Rates
            </span>
          </div>
          <div
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginTop: '2px',
              display: 'flex',
              alignItems: 'baseline',
              gap: '6px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ color: '#0066ff' }}>${item.startingPriceUsd?.toLocaleString()}</span>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 500 }}>/</span>
            <span style={{ fontSize: '1.05rem', color: '#339966' }}>₹{item.startingPriceInr?.toLocaleString()}</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>({item.billingModel})</span>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block' }}>Estimated Timeline</span>
          <strong style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>{item.deliveryTimeline}</strong>
        </div>

        {/* 100% Flexible Pricing & Urgent Delivery Disclaimer */}
        <div
          style={{
            width: '100%',
            marginTop: '6px',
            paddingTop: '8px',
            borderTop: '1px dashed rgba(0, 102, 255, 0.16)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            fontSize: '0.74rem',
            color: 'var(--text-muted, #64748b)',
            lineHeight: 1.45,
          }}
        >
          <span
            style={{
              color: '#0066ff',
              fontWeight: 800,
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <i className="fas fa-bolt"></i> 100% Flexible:
          </span>
          <span>
            Every project is unique. Final prices and delivery schedules adapt to your exact scope and budget. <strong>For priority business launches, urgent fast-track delivery is available upon request.</strong>
          </span>
        </div>
      </div>
    );
  };

  return (
    <section className="svc-premium" id="services">
      <div className="container">
        {/* Section Header */}
        <div className="svc-premium-header">
          <span className="svc-premium-chip">
            <i className="fas fa-microchip"></i> // 02 CORE CAPABILITIES & SPECIFICATIONS
          </span>
          <h2 className="svc-premium-title">
            Enterprise <span className="text-gradient">IT &amp; AI Architectures</span> Built For Scale
          </h2>
          <p className="svc-premium-subtitle">
            Modular engineering blocks powering mission-critical workflows, automated trading venues, and high-conversion SaaS platforms.
          </p>
        </div>

        {/* Services Showcase */}
        <div className="svc-premium-showcase">
          {/* Service 1: Next-Gen Web & SaaS Development */}
          <div className="svc-service-item">
            <div className="svc-service-visual">
              <RemotionPlayerCard
                component={SaaSEdgeComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
              />
            </div>
            <div className="svc-service-content">
              <div className="svc-service-number">01</div>
              <WalletIcon size={46} badgeVariant="blue" animated={true} />
              <h3>Next-Gen Web &amp; SaaS Development</h3>
              <p className="svc-service-desc">
                We craft high-performance, visually stunning websites and micro-SaaS MVPs that
                captivate audiences and drive conversions. Engineered with Next.js 15, TypeScript,
                and edge infrastructure for lightning loads.
              </p>
              <div className="svc-service-features">
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>AI-Native Web Applications &amp; PWAs</strong>
                    <span>App-like responsiveness with edge caching and offline resiliency</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Micro-SaaS MVP Rapid Build</strong>
                    <span>Ship full-featured SaaS products in 4-6 weeks with auth &amp; billing</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>E-Commerce &amp; Client Portals</strong>
                    <span>Conversion-engineered checkouts and secure multi-tenant architectures</span>
                  </div>
                </div>
              </div>
              <div className="svc-service-tech">
                <span>Next.js 15</span>
                <span>React 19</span>
                <span>TypeScript</span>
                <span>Prisma</span>
                <span>PostgreSQL</span>
              </div>

              {/* Admin Managed Basic Price */}
              {renderPriceBox('web-saas-development')}

              <Link href="/services/web-saas-development" className="svc-service-link">
                Explore Web &amp; SaaS Solutions <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {/* Service 2: Custom Core Software & Enterprise IT */}
          <div className="svc-service-item reverse">
            <div className="svc-service-visual">
              <RemotionPlayerCard
                component={EnterpriseCoreComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
              />
            </div>
            <div className="svc-service-content">
              <div className="svc-service-number">02</div>
              <SecurityShieldIcon size={46} badgeVariant="mint" animated={true} />
              <h3>Custom Core Software &amp; Enterprise IT</h3>
              <p className="svc-service-desc">
                From bespoke ERP &amp; CRM suites to high-concurrency business calculation engines,
                we engineer core digital infrastructure that transforms operations and scales
                flawlessly.
              </p>
              <div className="svc-service-features">
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Bespoke ERP &amp; CRM Architecture</strong>
                    <span>Built exactly to your enterprise workflows with zero software bloat</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Core Computation Engines</strong>
                    <span>High-throughput transaction and settlement logic with ACID safety</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Legacy Modernization &amp; Middleware</strong>
                    <span>Safe cloud migration and connectors for Tally, SAP, and bank gateways</span>
                  </div>
                </div>
              </div>
              <div className="svc-service-tech">
                <span>Node.js</span>
                <span>Go</span>
                <span>Python</span>
                <span>Docker</span>
                <span>Redis</span>
              </div>

              {/* Admin Managed Basic Price */}
              {renderPriceBox('custom-core-software')}

              <Link href="/services/custom-core-software" className="svc-service-link">
                Explore Enterprise Core Software <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {/* Service 3: Applied AI & Autonomous Agents */}
          <div className="svc-service-item">
            <div className="svc-service-visual">
              <RemotionPlayerCard
                component={AiAgentsComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
              />
            </div>
            <div className="svc-service-content">
              <div className="svc-service-number">03</div>
              <RetinaScanIcon size={46} badgeVariant="purple" animated={true} />
              <h3>Applied AI &amp; Autonomous Agents</h3>
              <p className="svc-service-desc">
                Deploy production-ready artificial intelligence directly into your daily operations.
                We construct collaborative multi-agent workflows, conversational voice calling bots,
                and private RAG knowledge bases.
              </p>
              <div className="svc-service-features">
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Autonomous Multi-Agent Workflows</strong>
                    <span>Self-executing systems that conduct research, drafts, and data actions</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>AI Voice Calling Assistants</strong>
                    <span>Sub-500ms conversational bots for inbound and outbound qualification</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Private Enterprise RAG Systems</strong>
                    <span>Zero data retention vector knowledge search over internal documentation</span>
                  </div>
                </div>
              </div>
              <div className="svc-service-tech">
                <span>LangChain</span>
                <span>FastAPI</span>
                <span>pgvector</span>
                <span>Whisper</span>
                <span>DeepSeek R1</span>
              </div>

              {/* Admin Managed Basic Price */}
              {renderPriceBox('ai-integration-agents')}

              <Link href="/services/ai-integration-agents" className="svc-service-link">
                Explore Applied AI &amp; Agents <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {/* Service 4: FinTech & Algorithmic Trading Suite */}
          <div className="svc-service-item reverse">
            <div className="svc-service-visual">
              <RemotionPlayerCard
                component={AlgoTradingComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
              />
            </div>
            <div className="svc-service-content">
              <div className="svc-service-number">04</div>
              <TrendUpIcon size={46} badgeVariant="cyan" animated={true} />
              <h3>FinTech &amp; Algorithmic Trading Suite</h3>
              <p className="svc-service-desc">
                Institutional-grade algorithmic execution software. We engineer automated trading
                systems, multi-broker API execution bridges, master-child copy trading, and risk
                kill-switch engines.
              </p>
              <div className="svc-service-features">
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Custom Strategy Coding</strong>
                    <span>Quant algorithms in Python, PineScript (v5), AFL, and MQL4/5</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Multi-Broker API Execution Bridge</strong>
                    <span>Direct low-latency order routing for Indian, Crypto, and Global broker APIs</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Master-Child Copy Trading &amp; Risk Kill-Switch</strong>
                    <span>Synchronize 1 to 100+ accounts with real-time drawdown protection</span>
                  </div>
                </div>
              </div>
              <div className="svc-service-tech">
                <span>Python</span>
                <span>FastAPI</span>
                <span>WebSockets</span>
                <span>PineScript</span>
                <span>Redis</span>
              </div>

              {/* Admin Managed Basic Price */}
              {renderPriceBox('auto-trading-strategy')}

              <Link href="/services/auto-trading-strategy" className="svc-service-link">
                Explore Algo Trading Architecture <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {/* Service 5: Business Process & Workflow Automation */}
          <div className="svc-service-item">
            <div className="svc-service-visual">
              <RemotionPlayerCard
                component={WorkflowAutomationComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
              />
            </div>
            <div className="svc-service-content">
              <div className="svc-service-number">05</div>
              <DecentralizationIcon size={46} badgeVariant="mint" animated={true} />
              <h3>Business Process &amp; Workflow Automation</h3>
              <p className="svc-service-desc">
                Replace manual operational busywork with robust automated data pipelines. Connect
                your CRM, email, accounting, and internal tools into unified self-healing workflows.
              </p>
              <div className="svc-service-features">
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>End-to-End Business Automation</strong>
                    <span>Orchestrated pipelines using self-hosted n8n, Make, or custom Python</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Omnichannel Lead &amp; Email Funnels</strong>
                    <span>Automate instant lead routing, follow-up sequences, and CRM syncing</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Automated Operations &amp; Finance</strong>
                    <span>Invoice reconciliation, contractor onboarding, and automated report delivery</span>
                  </div>
                </div>
              </div>
              <div className="svc-service-tech">
                <span>n8n</span>
                <span>Python</span>
                <span>Make</span>
                <span>Webhooks</span>
                <span>PostgreSQL</span>
              </div>

              {/* Admin Managed Basic Price */}
              {renderPriceBox('workflow-automation')}

              <Link href="/services/workflow-automation" className="svc-service-link">
                Explore Automation Capabilities <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>

          {/* Service 6: AI Growth Marketing, GEO & Branding */}
          <div className="svc-service-item reverse">
            <div className="svc-service-visual">
              <RemotionPlayerCard
                component={GeoGrowthComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
              />
            </div>
            <div className="svc-service-content">
              <div className="svc-service-number">06</div>
              <GrowthPlantIcon size={46} badgeVariant="purple" animated={true} />
              <h3>AI Growth Marketing, GEO &amp; Branding</h3>
              <p className="svc-service-desc">
                Future-proof your brand discovery. We optimize your digital presence for both Google
                and Generative AI search engines (ChatGPT, Perplexity), supported by cohesive brand
                identity design.
              </p>
              <div className="svc-service-features">
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Generative Engine Optimization (GEO)</strong>
                    <span>Be cited and recommended by LLM search engines when buyers evaluate software</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>Programmatic &amp; Local SEO</strong>
                    <span>Hyper-local programmatic hubs targeting commercial intent keywords</span>
                  </div>
                </div>
                <div className="svc-feature-item">
                  <i className="fas fa-check-circle"></i>
                  <div>
                    <strong>AI-Scalable Brand Identity Systems</strong>
                    <span>Cohesive design systems, memory-engineered logos, and UI asset kits</span>
                  </div>
                </div>
              </div>
              <div className="svc-service-tech">
                <span>JSON-LD</span>
                <span>Knowledge Graph</span>
                <span>Server-Side CAPI</span>
                <span>Figma</span>
                <span>GA4</span>
              </div>

              {/* Admin Managed Basic Price */}
              {renderPriceBox('digital-marketing-branding')}

              <Link href="/services/digital-marketing-branding" className="svc-service-link">
                Explore GEO &amp; Growth Strategy <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
