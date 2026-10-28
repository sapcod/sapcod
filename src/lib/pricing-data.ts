// SapCod Central Service Pricing Registry & Helper Defaults
// Pricing is completely manageable by Admin via /portal/super-admin and /portal/manager

export interface ServicePriceItem {
  serviceSlug: string;
  serviceName: string;
  startingPriceUsd: number;
  startingPriceInr: number;
  billingModel: string;
  priceNote: string;
  includedFeatures: string[];
  deliveryTimeline: string;
  badgeText: string;
}

export const DEFAULT_SERVICE_PRICING: Record<string, ServicePriceItem> = {
  'web-saas-development': {
    serviceSlug: 'web-saas-development',
    serviceName: 'Next-Gen Web & Micro-SaaS MVP Development',
    startingPriceUsd: 1299,
    startingPriceInr: 99000,
    billingModel: 'MVP Package (Milestone Based)',
    priceNote: 'Complete production-grade web application or SaaS MVP with 100/100 Core Web Vitals',
    includedFeatures: [
      'Next.js 15 & React 19 App Router Architecture',
      'Modern High-Conversion UI/UX Design System',
      'Multi-Tenant RBAC Authentication & Profile Management',
      'Stripe / Razorpay Payment Gateway & Webhook Integration',
      'Admin Command Dashboard & CMS Analytics',
      'Sub-Second Edge Caching & 30-Day Launch Warranty',
    ],
    deliveryTimeline: '3-5 Weeks',
    badgeText: 'Top Requested',
  },
  'custom-core-software': {
    serviceSlug: 'custom-core-software',
    serviceName: 'Custom Core Software & Enterprise IT',
    startingPriceUsd: 2499,
    startingPriceInr: 195000,
    billingModel: 'Milestone Architecture',
    priceNote: 'Institutional-grade core business logic, bespoke ERP/CRM, and high-concurrency middleware',
    includedFeatures: [
      'Bespoke ERP / CRM Core Operating Engine',
      'Microservices & Event-Driven Message Brokers (Kafka/gRPC)',
      'Legacy System Modernization & Zero-Downtime Data Migration',
      'Custom Connectors for Tally, SAP, Banking APIs & Salesforce',
      'AES-256 Encrypted Security & ISO 27001 Compliance Guidelines',
      'Guaranteed 99.9% Uptime SLA & Dedicated Architecture Blueprint',
    ],
    deliveryTimeline: '4-8 Weeks',
    badgeText: 'Enterprise Grade',
  },
  'ai-integration-agents': {
    serviceSlug: 'ai-integration-agents',
    serviceName: 'Applied AI & Autonomous Multi-Agent Workflows',
    startingPriceUsd: 1999,
    startingPriceInr: 160000,
    billingModel: 'Implementation Package',
    priceNote: 'Production-ready LLM pipelines, autonomous reasoning agents, and zero-data-retention RAG',
    includedFeatures: [
      'Multi-Agent Collaborative Workflows (LangGraph / CrewAI)',
      'Sub-500ms AI Voice Calling & Lead Qualification Bot',
      'Private Enterprise RAG with Self-Hosted Vector Storage',
      'Intelligent Document Processing (OCR + Vision Extraction)',
      'Deterministic Hallucination Guards & Token Cost Optimization',
      'Complete Webhook & CRM Sync with 60-Day Tuning Support',
    ],
    deliveryTimeline: '3-5 Weeks',
    badgeText: 'High ROI',
  },
  'auto-trading-strategy': {
    serviceSlug: 'auto-trading-strategy',
    serviceName: 'FinTech & Algorithmic Trading Suite',
    startingPriceUsd: 1499,
    startingPriceInr: 120000,
    billingModel: 'Strategy Package',
    priceNote: 'Sub-80ms automated execution bridges, custom strategy coding, and automated capital protection',
    includedFeatures: [
      'Custom Strategy Coding (Python, PineScript, AFL, MQL4/5)',
      'Multi-Broker API Execution Bridge (Zerodha, Angel, Binance, IBKR)',
      'Master-Child Copy Trading Engine with Microsecond Dispatch',
      'Automated Risk Guardian & Capital Loss Kill-Switch',
      'Historical Backtesting & Real-Time Paper Trading Simulation',
      'Cloud VPS Deployment with Auto-Restart & Failover Watchdog',
    ],
    deliveryTimeline: '2-4 Weeks',
    badgeText: 'FinTech Ready',
  },
  'workflow-automation': {
    serviceSlug: 'workflow-automation',
    serviceName: 'Business Process & Workflow Automation',
    startingPriceUsd: 999,
    startingPriceInr: 79000,
    billingModel: 'Turnkey Implementation',
    priceNote: 'Self-hosted n8n pipelines, omnichannel lead funnels, and automated HR/Finance processes',
    includedFeatures: [
      'Self-Hosted n8n / Python Pipeline Setup on Private Cloud',
      'Omnichannel Lead Capture, Auto-Reply & CRM Distribution',
      'Automated Invoicing, Payment Reconciliation & Ledger Posting',
      'Slack / WhatsApp / Email Instant Notification Triggers',
      'Zero Monthly SaaS Subscription Fees for Workflow Engine',
      'Self-Healing Error Logging & Automatic Retry Mechanisms',
    ],
    deliveryTimeline: '1-3 Weeks',
    badgeText: 'Fast Turnaround',
  },
  'digital-marketing-branding': {
    serviceSlug: 'digital-marketing-branding',
    serviceName: 'AI Growth Marketing, GEO & Branding',
    startingPriceUsd: 799,
    startingPriceInr: 65000,
    billingModel: 'Monthly / Campaign Retainer',
    priceNote: 'Generative Engine Optimization (ChatGPT/Perplexity), programmatic local SEO, and brand design',
    includedFeatures: [
      'Generative Engine Optimization (GEO) for AI Citations',
      'Programmatic Technical SEO & Schema Markup Architecture',
      'Enterprise Visual Identity, UI Brand System & Guidelines',
      'Server-Side Conversions API (CAPI) for Meta & Google Ads',
      'High-Intent Funnel Copywriting & Landing Page Optimization',
      'Transparent Monthly ROI & Search Performance Dashboard',
    ],
    deliveryTimeline: '2-3 Weeks Initial Setup',
    badgeText: 'GEO Powered',
  },
};
