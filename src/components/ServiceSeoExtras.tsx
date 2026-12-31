import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';

const RELATED_SOLUTIONS_MAP: Record<
  string,
  Array<{ title: string; desc: string; href: string }>
> = {
  'auto-trading-strategy': [
    {
      title: 'SEBI RA & IA Automation Suite',
      desc: '0% commission KRA, Aadhaar eSign, WhatsApp/Telegram alerts & 5-year audit vault.',
      href: '/sebi-ra-ia-automation',
    },
    {
      title: 'Applied AI & Autonomous Agents',
      desc: 'Sub-500ms Hinglish AI voice bots & private RAG document search.',
      href: '/services/ai-integration-agents',
    },
    {
      title: 'Workflow Automation (n8n)',
      desc: 'Self-hosted n8n pipelines for alerts, invoicing & CRM sync.',
      href: '/services/workflow-automation',
    },
  ],
  'ai-integration-agents': [
    {
      title: 'Workflow Automation (n8n)',
      desc: 'Zero-Zapier-fee self-hosted n8n + Python pipelines.',
      href: '/services/workflow-automation',
    },
    {
      title: 'Web & SaaS MVP Development',
      desc: 'Launch production Next.js SaaS MVPs in 30 days.',
      href: '/services/web-saas-development',
    },
    {
      title: 'Custom Core Software & ERP',
      desc: 'Unlimited-user ERPs & CRMs with built-in AI Ops Copilot.',
      href: '/services/custom-core-software',
    },
  ],
  'workflow-automation': [
    {
      title: 'Applied AI & Autonomous Agents',
      desc: 'Voice calling bots, WhatsApp AI sales agents & invoice scanners.',
      href: '/services/ai-integration-agents',
    },
    {
      title: 'SEBI RA & IA Automation Suite',
      desc: 'Automated KYC, eSign & broadcast compliance.',
      href: '/sebi-ra-ia-automation',
    },
    {
      title: 'Custom Core Software & ERP',
      desc: 'Tally Prime, GST E-Invoicing & bespoke internal ops systems.',
      href: '/services/custom-core-software',
    },
  ],
  'web-saas-development': [
    {
      title: 'Applied AI & Autonomous Agents',
      desc: 'Embed AI agents, RAG bots & automated workflows into your SaaS.',
      href: '/services/ai-integration-agents',
    },
    {
      title: 'AI Growth Marketing & GEO',
      desc: 'Get recommended on ChatGPT, Gemini & high-ROAS Meta/Google Ads.',
      href: '/services/digital-marketing-branding',
    },
    {
      title: 'Custom Core Software & ERP',
      desc: 'Enterprise multi-branch ERPs & bespoke operations software.',
      href: '/services/custom-core-software',
    },
  ],
  'custom-core-software': [
    {
      title: 'Workflow Automation (n8n)',
      desc: 'Connect Tally, WhatsApp Cloud API, Razorpay & CRMs automatically.',
      href: '/services/workflow-automation',
    },
    {
      title: 'Web & SaaS MVP Development',
      desc: 'Customer-facing Next.js portals & 30-day SaaS launches.',
      href: '/services/web-saas-development',
    },
    {
      title: 'Applied AI & Autonomous Agents',
      desc: 'Add AI Ops Copilots & automated GST/KYC document scanners.',
      href: '/services/ai-integration-agents',
    },
  ],
  'digital-marketing-branding': [
    {
      title: 'Web & SaaS MVP Development',
      desc: 'High-converting Next.js websites & landing funnels built for CRO.',
      href: '/services/web-saas-development',
    },
    {
      title: 'Workflow Automation (n8n)',
      desc: '30-second automated WhatsApp & CRM lead qualification.',
      href: '/services/workflow-automation',
    },
    {
      title: 'Applied AI & Autonomous Agents',
      desc: '24/7 AI voice & WhatsApp sales agents that book calls.',
      href: '/services/ai-integration-agents',
    },
  ],
};

export function ServiceBreadcrumbs({ pageTitle }: { pageTitle: string }) {
  return (
    <nav
      aria-label="Breadcrumb"
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '88px 20px 0',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.78rem',
        fontWeight: 600,
        color: '#64748B',
        flexWrap: 'wrap',
      }}
    >
      <Link href="/" style={{ color: '#0B5D6B', textDecoration: 'none' }}>
        Home
      </Link>
      <ChevronRight size={13} />
      <Link href="/#services" style={{ color: '#0B5D6B', textDecoration: 'none' }}>
        Services
      </Link>
      <ChevronRight size={13} />
      <span style={{ color: 'var(--text-main, #0F172A)', fontWeight: 700 }}>{pageTitle}</span>
    </nav>
  );
}

export function RelatedSolutionsStrip({ currentSlug }: { currentSlug: string }) {
  const items = RELATED_SOLUTIONS_MAP[currentSlug] || RELATED_SOLUTIONS_MAP['web-saas-development'];
  return (
    <section
      aria-label="Related Solutions"
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '28px 20px 56px',
      }}
    >
      <div
        style={{
          padding: '24px',
          borderRadius: '18px',
          background: 'var(--surface-muted, #F4FAFB)',
          border: '1px solid var(--border-subtle, #D5E9EE)',
        }}
      >
        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent-primary, #0B5D6B)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '6px' }}>
          EXPLORE COMPLEMENTARY ENGINEERING
        </div>
        <h2 style={{ margin: '0 0 16px', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary, #0F172A)', fontFamily: 'var(--font-heading)' }}>
          Related SapCod Solutions
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: 'var(--surface-card, #FFFFFF)',
                border: '1px solid var(--border-subtle, #E2ECEF)',
                textDecoration: 'none',
                color: 'var(--text-primary, #0F172A)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.94rem', fontWeight: 800, color: 'var(--accent-primary, #0B5D6B)', marginBottom: '4px' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.45 }}>
                  {item.desc}
                </div>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary, #0B5D6B)' }}>
                Explore Solution <ArrowRight size={13} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
