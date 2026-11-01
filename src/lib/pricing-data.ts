// SapCod Central Service Pricing Registry & Helper Defaults
// Pricing is completely manageable by Admin via /portal/super-admin and /portal/manager

export const PRICING_FLEXIBILITY_NOTE =
  'Flexible Pricing & Delivery: All rates and timelines shown are baseline estimates. Every project has unique requirements, scope, and technical depth. We are 100% flexible and adapt our architecture, pricing milestones, and timelines to your exact business needs. For urgent or priority business launches, expedited fast-track sprints are available upon request.';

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
    priceNote: 'Complete production-grade web application or SaaS MVP with fast load times and clean code. Final cost and timeline adapt to your exact feature scope. Urgent fast-track delivery is available for priority launches.',
    includedFeatures: [
      'Next.js 15 & React 19 Modern Architecture',
      'Clean, High-Conversion Design That Works on All Devices',
      'Secure User Login, Signup & Profile Management',
      'Stripe & Razorpay Payment Integration (Credit Cards, UPI, Netbanking)',
      'Easy Admin Dashboard to Manage Content & Users',
      'Fast Global Hosting, SEO Setup & 30-Day Launch Warranty',
    ],
    deliveryTimeline: '3-5 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'Top Requested',
  },
  'custom-core-software': {
    serviceSlug: 'custom-core-software',
    serviceName: 'Custom Core Software & Enterprise IT',
    startingPriceUsd: 2499,
    startingPriceInr: 195000,
    billingModel: 'Milestone Architecture',
    priceNote: 'Tailor-made business software, bespoke ERP/CRM systems, and custom automated tools. 100% flexible scope and pricing based on your operational workflow. Urgent sprint delivery available.',
    includedFeatures: [
      'Bespoke ERP & CRM Built Specifically for Your Operations',
      'High-Speed Transaction & Calculation Engines with Zero Lag',
      'Safe Data Migration from Legacy Systems with Zero Downtime',
      'Smooth Connectors for Tally, SAP, Bank Portals & External APIs',
      'Bank-Grade AES-256 Encryption & Strict Role-Based Security',
      'Guaranteed 99.9% Uptime with Full Source Code Handover',
    ],
    deliveryTimeline: '4-8 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'Enterprise Grade',
  },
  'ai-integration-agents': {
    serviceSlug: 'ai-integration-agents',
    serviceName: 'Applied AI & Autonomous Multi-Agent Workflows',
    startingPriceUsd: 1999,
    startingPriceInr: 160000,
    billingModel: 'Implementation Package',
    priceNote: 'Smart AI assistants, autonomous workflow agents, and private document search bots. Custom-tailored to your exact business use case with variable scope. Urgent delivery sprints available.',
    includedFeatures: [
      'Autonomous Multi-Agent Systems That Research & Complete Work',
      'Natural AI Voice Calling Bots for Lead Calls & Appointments',
      'Private AI Knowledge Search Over Your Internal Files & PDFs',
      'Automated Document Scanner (Invoices, IDs, Receipts & Forms)',
      'Strict Factual Guardrails to Prevent False or Made-up Information',
      'Full CRM & Webhook Integration with 60 Days of Hands-on Tuning',
    ],
    deliveryTimeline: '3-5 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'High ROI',
  },
  'auto-trading-strategy': {
    serviceSlug: 'auto-trading-strategy',
    serviceName: 'FinTech & Algorithmic Trading Suite',
    startingPriceUsd: 1499,
    startingPriceInr: 120000,
    billingModel: 'Strategy Package',
    priceNote: 'Automated trading software, broker API bridges, and real-time risk safeguards. Scope and pricing adjust to your strategy rules and broker count. Expedited same-week setup available for priority cases.',
    includedFeatures: [
      'Custom Strategy Coding in Python, PineScript (TradingView) & AFL',
      'Direct Broker Bridges for Zerodha, AngelOne, Binance, IBKR & More',
      'Multi-Account Copy Trading with Instant Microsecond Execution',
      'Automated Risk Guardian with Daily Drawdown Emergency Kill-Switch',
      'Deep Historical Backtesting & Live Paper Trading Simulation',
      'Cloud VPS Setup with 24/7 Watchdog and Automatic Reconnect',
    ],
    deliveryTimeline: '2-4 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'FinTech Ready',
  },
  'workflow-automation': {
    serviceSlug: 'workflow-automation',
    serviceName: 'Business Process & Workflow Automation',
    startingPriceUsd: 999,
    startingPriceInr: 79000,
    billingModel: 'Turnkey Implementation',
    priceNote: 'Automate repetitive tasks across sales, marketing, billing, and customer support. Fully tailored to your current software stack. Urgent rollout available within days for pressing bottlenecks.',
    includedFeatures: [
      'Self-Hosted Workflow Engine on Private Cloud (Zero Recurring Monthly SaaS Fees)',
      'Automated Lead Capture, Instant WhatsApp/Email Replies & CRM Routing',
      'Automated Invoicing, Payment Matching & Accounting Sync',
      'Instant Notifications via WhatsApp, Slack, Teams, or SMS',
      'Self-Healing Logic with Auto-Retry on Internet or API Hiccups',
      'Complete Video Walkthrough, Documentation & Team Training',
    ],
    deliveryTimeline: '1-3 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'Fast Turnaround',
  },
  'digital-marketing-branding': {
    serviceSlug: 'digital-marketing-branding',
    serviceName: 'AI Growth Marketing, GEO & Branding',
    startingPriceUsd: 799,
    startingPriceInr: 65000,
    billingModel: 'Monthly / Campaign Retainer',
    priceNote: 'Generative Engine Optimization (GEO) to get recommended on ChatGPT and Perplexity, technical SEO, and brand design. Packages scale up or down with your growth targets.',
    includedFeatures: [
      'Generative Engine Optimization (GEO) so AI Engines Cite Your Brand',
      'Technical SEO & Programmatic Search Landing Pages for High Rankings',
      'Modern Brand Identity, Logo Design & Complete Visual Guidelines',
      'Server-Side Conversion Tracking (CAPI) for Meta & Google Ads',
      'High-Converting Landing Pages & Persuasive Copywriting',
      'Transparent Monthly Growth Dashboard Showing Real Leads & Traffic',
    ],
    deliveryTimeline: '2-3 Weeks Initial Setup (Flexible Sprints)',
    badgeText: 'GEO Powered',
  },
};
