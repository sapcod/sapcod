import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CORE_SERVICES = [
  {
    name: 'Web & SaaS MVP',
    slug: 'web-saas-mvp',
    category: 'Core Engineering',
    badge: 'NEXT.JS 15',
    description: 'High-conversion platforms, micro-SaaS MVPs, custom Next.js 15 architectures, Stripe/Razorpay integrations, and rapid production deployment.',
    typicalPriceInr: 45000,
    typicalPriceUsd: 650,
    typicalTimeline: '2-4 Weeks Launch',
    targetAudience: 'Founders, Bootstrappers, Micro-SaaS Builders, Early-stage Startups',
    deliverables: 'Full-stack Next.js 15 app\nResponsive Tailwind / CSS styling\nAuthentication & RBAC\nDatabase & Prisma ORM setup\nStripe / Razorpay payment gateway\nAutomated CI/CD deployment',
    outreachAngle: 'Founders with validated product ideas needing an enterprise-grade MVP launched in weeks without burning runway.',
    order: 1,
  },
  {
    name: 'Custom Core Software',
    slug: 'custom-core-software',
    category: 'Enterprise Systems',
    badge: 'ERP / CRM',
    description: 'Mission-critical internal systems, custom ERPs, scalable multi-tenant CRMs, inventory tracking, role-based fleet dashboards, and high-load backend architecture.',
    typicalPriceInr: 85000,
    typicalPriceUsd: 1200,
    typicalTimeline: '4-6 Weeks Launch',
    targetAudience: 'SMBs, Manufacturing, Logistics, Growing Agencies, E-Commerce Brands',
    deliverables: 'Custom workflow engine\nRole-based access control (RBAC)\nInventory & Sales ledger\nReal-time analytics & reporting dashboards\nOn-premise or cloud hosting setup',
    outreachAngle: 'Businesses struggling with fragmented spreadsheets or bloated SaaS costs needing a tailored internal software system.',
    order: 2,
  },
  {
    name: 'Applied AI & Agents',
    slug: 'applied-ai-agents',
    category: 'Artificial Intelligence',
    badge: 'AI / RAG',
    description: 'Multi-agent workflows, intelligent customer onboarding bots, voice AI, private document RAG, custom LLM fine-tuning, and zero data leakage integrations.',
    typicalPriceInr: 50000,
    typicalPriceUsd: 750,
    typicalTimeline: '2-3 Weeks',
    targetAudience: 'Customer Support Teams, Professional Service Firms, Real Estate, HealthTech',
    deliverables: 'Autonomous AI agent fleet\nPrivate knowledge base RAG with vector search\nHuman-in-the-loop escalation workflow\nAnalytics, chat logs & quality audit portal\nAPI gateway integration',
    outreachAngle: 'Companies losing leads or spending hours on repetitive customer interactions that can be autonomously handled 24/7.',
    order: 3,
  },
  {
    name: 'FinTech & Auto Trading',
    slug: 'fintech-auto-trading',
    category: 'Quantitative Finance',
    badge: 'SUB-80MS',
    description: 'Pine Script v5 custom indicators, automated backtesting strategies, multi-broker bridges (Zerodha, Dhan, Interactive Brokers, Binance), sub-80ms execution, and zero-repainting mathematical logic.',
    typicalPriceInr: 25000,
    typicalPriceUsd: 350,
    typicalTimeline: '3-5 Days Delivery',
    targetAudience: 'Prop Traders, Algo Trading Funds, Financial Educators, Active Retail Traders',
    deliverables: 'Pine Script v5 clean source code\nStrict non-repainting indicator/strategy\nWebhook JSON payload dispatch\nMulti-timeframe confluence\nBacktesting & slippage report',
    outreachAngle: 'Traders with proven manual setups seeking algorithmic automation with institutional speed and zero false signals.',
    order: 4,
  },
  {
    name: 'Workflow Automation',
    slug: 'workflow-automation',
    category: 'Operations & Automation',
    badge: 'N8N',
    description: 'Self-healing lead funnels, automated billing/invoicing, multi-app webhooks, CRM synchronization, automated Slack/WhatsApp notifications, and n8n/Zapier/Make orchestration.',
    typicalPriceInr: 20000,
    typicalPriceUsd: 300,
    typicalTimeline: '1-2 Weeks',
    targetAudience: 'Agencies, E-Commerce Operators, Consultancies, Sales Teams',
    deliverables: 'End-to-end webhook pipelines\nSelf-healing error alerts\nAutomated lead routing to CRM\nInvoice & receipt dispatch\nThird-party API connectors',
    outreachAngle: 'Operators wasting 10+ hours weekly on manual data entry, lead forwarding, or invoicing errors.',
    order: 5,
  },
  {
    name: 'AI Marketing & GEO',
    slug: 'ai-marketing-geo',
    category: 'Growth & Visibility',
    badge: 'GEO SEARCH',
    description: 'Generative Engine Optimization (ChatGPT, Claude, Perplexity visibility), structured schema architecture, programmatic citation building, and AI-first brand authority.',
    typicalPriceInr: 35000,
    typicalPriceUsd: 500,
    typicalTimeline: '2-4 Weeks',
    targetAudience: 'B2B SaaS, Professional Consultancies, Local Multi-City Businesses',
    deliverables: 'Full GEO citability audit\nJSON-LD Schema markup integration\nLLMs.txt creation & deployment\nBrand citation footprint\nAI answer engine ranking strategy',
    outreachAngle: 'Brands losing high-intent traffic to AI answer engines like Perplexity & ChatGPT because traditional SEO no longer suffices.',
    order: 6,
  },
];

async function seedServices() {
  console.log('Seeding SapCod Core Services into Acquisition Master System...');

  for (const s of CORE_SERVICES) {
    const upserted = await prisma.acquisitionService.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        category: s.category,
        badge: s.badge,
        description: s.description,
        typicalPriceInr: s.typicalPriceInr,
        typicalPriceUsd: s.typicalPriceUsd,
        typicalTimeline: s.typicalTimeline,
        targetAudience: s.targetAudience,
        deliverables: s.deliverables,
        outreachAngle: s.outreachAngle,
        order: s.order,
        isActive: true,
      },
      create: {
        name: s.name,
        slug: s.slug,
        category: s.category,
        badge: s.badge,
        description: s.description,
        typicalPriceInr: s.typicalPriceInr,
        typicalPriceUsd: s.typicalPriceUsd,
        typicalTimeline: s.typicalTimeline,
        targetAudience: s.targetAudience,
        deliverables: s.deliverables,
        outreachAngle: s.outreachAngle,
        order: s.order,
        isActive: true,
      },
    });
    console.log(`✓ Seeded Service: ${upserted.name} [${upserted.badge}]`);
  }

  console.log('All Core Services Seeded successfully.');
}

seedServices()
  .catch((err) => {
    console.error('Error seeding services:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

