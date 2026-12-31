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
  whatYouGet?: string[];
  whatYouCanDo?: string[];
  deliveryTimeline: string;
  badgeText: string;
}

export function getServiceCapabilities(service?: Partial<ServicePriceItem> | null): {
  whatYouGet: string[];
  whatYouCanDo: string[];
} {
  const whatYouGet =
    service?.whatYouGet && service.whatYouGet.length > 0
      ? service.whatYouGet
      : service?.includedFeatures && service.includedFeatures.length > 0
      ? service.includedFeatures
      : [
          'Dedicated Client Portal Workspace & Milestone Tracker',
          'Full Source Code / Deployment Access & Documentation',
          'Automated GST/Enterprise Invoicing & Priority Support Desk',
          '30-Day Post-Launch Warranty & Engineering Handover',
        ];

  const whatYouCanDo =
    service?.whatYouCanDo && service.whatYouCanDo.length > 0
      ? service.whatYouCanDo
      : [
          'Track live sprint progress, builds, and staging URLs in your Client Portal',
          'Approve milestones, download invoices, and manage payments online',
          'Chat directly with assigned engineers & raise priority tickets',
          'Request feature iterations, custom integrations, or scale-up sprints anytime',
        ];

  return { whatYouGet, whatYouCanDo };
}

export const DEFAULT_SERVICE_PRICING: Record<string, ServicePriceItem> = {
  'seo-starter': {
    serviceSlug: 'seo-starter',
    serviceName: 'SEO + AI Search (AEO/GEO) — Starter',
    startingPriceUsd: 149,
    startingPriceInr: 11999,
    billingModel: 'Monthly Retainer (Term Discounts Available)',
    priceNote: '4 AEO-structured articles/month, 10 tracked buyer questions, 1 visibility check/month (excl. GST). Save 10% (3m), 20% (6m), or 40% (12m). One-time setup fee: ₹4,999.',
    includedFeatures: [
      '4 AEO-Structured Articles / Month (DOCX + TXT)',
      '10 Tracked Buyer Questions & 1 Visibility Check / Month',
      'Verified Knowledge Base + Never-Claim Guardrails',
      '1 Consolidated Revision Round per Article',
      'Monthly PDF + DOCX Progress Report',
    ],
    deliveryTimeline: 'First Articles in 5 Days',
    badgeText: 'SEO + AEO Starter',
  },
  'seo-growth': {
    serviceSlug: 'seo-growth',
    serviceName: 'SEO + AI Search (AEO/GEO) — Growth',
    startingPriceUsd: 269,
    startingPriceInr: 21999,
    billingModel: 'Monthly Retainer (Most Popular)',
    priceNote: '8 AEO-structured articles/month, 20 tracked buyer questions, 2 visibility checks/month (excl. GST). Save 10% (3m), 20% (6m), or 40% (12m). One-time setup fee: ₹7,999.',
    includedFeatures: [
      '8 AEO-Structured Articles / Month (DOCX + TXT)',
      '20 Tracked Buyer Questions & 2 Visibility Checks / Month',
      'Verified Knowledge Base + Never-Claim Guardrails',
      'FAQPage JSON-LD Schema Included',
      'Monthly PDF + DOCX Progress Report',
    ],
    deliveryTimeline: 'First Articles in 5 Days',
    badgeText: 'Most Popular',
  },
  'seo-authority': {
    serviceSlug: 'seo-authority',
    serviceName: 'SEO + AI Search (AEO/GEO) — Authority',
    startingPriceUsd: 429,
    startingPriceInr: 34999,
    billingModel: 'Monthly Retainer (Category Leader)',
    priceNote: '12 AEO-structured articles/month, 35 tracked buyer questions, 4 visibility checks/month (excl. GST). Save 10% (3m), 20% (6m), or 40% (12m). One-time setup fee: ₹12,999.',
    includedFeatures: [
      '12 AEO-Structured Articles / Month (DOCX + TXT)',
      '35 Tracked Buyer Questions & 4 Visibility Checks / Month',
      'Verified Knowledge Base + Never-Claim Guardrails',
      'Priority Strategy & FAQPage JSON-LD Schema',
      'Weekly Tracking + Monthly PDF + DOCX Report',
    ],
    deliveryTimeline: 'First Articles in 3 Days',
    badgeText: 'Authority',
  },
  'web-saas-development': {
    serviceSlug: 'web-saas-development',
    serviceName: 'Next-Gen Web & Micro-SaaS MVP Development',
    startingPriceUsd: 599,
    startingPriceInr: 49999,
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
    whatYouGet: [
      'Complete Next.js 15 + React 19 production web app / SaaS MVP',
      'Database schema, auth system, role-based access & admin dashboard',
      'Integrated Razorpay & Cashfree payment gateway + webhook sync',
      'SEO metadata, OpenGraph, sitemap & 30-day post-launch warranty',
    ],
    whatYouCanDo: [
      'Launch & onboard paying customers immediately with built-in billing',
      'Manage users, content, pricing, and analytics from your Admin panel',
      'Scale horizontally on Vercel / AWS / Docker with clean TypeScript code',
      'Monitor sprint builds and staging previews live in SapCod Client Portal',
    ],
    deliveryTimeline: '3-5 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'Top Requested',
  },
  'custom-core-software': {
    serviceSlug: 'custom-core-software',
    serviceName: 'Custom Core Software & Enterprise IT',
    startingPriceUsd: 2999,
    startingPriceInr: 249999,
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
    whatYouGet: [
      'Custom-engineered ERP/CRM/operational software tailored to your workflow',
      'High-speed transaction engine, AES-256 encryption & audit logging',
      'Zero-downtime legacy data migration & Tally/SAP/Bank API bridges',
      'Full source code ownership, technical docs & team training',
    ],
    whatYouCanDo: [
      'Run multi-branch operations, billing, and approvals from one unified system',
      'Assign granular staff roles & automate daily operational reporting',
      'Connect external accounting, banking, and webhook APIs seamlessly',
      'Track every engineering milestone & UAT build in your Client Portal',
    ],
    deliveryTimeline: '4-8 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'Enterprise Grade',
  },
  'ai-integration-agents': {
    serviceSlug: 'ai-integration-agents',
    serviceName: 'Applied AI & Autonomous Multi-Agent Workflows',
    startingPriceUsd: 899,
    startingPriceInr: 69999,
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
    whatYouGet: [
      'Custom autonomous AI agents + RAG knowledge base over your docs',
      'AI voice/chat assistant with hallucination guardrails & memory',
      'OCR/Document parser for invoices, IDs, PDFs & forms',
      'CRM/WhatsApp webhook integration + 60 days of prompt & accuracy tuning',
    ],
    whatYouCanDo: [
      'Automate 24/7 customer support, lead qualification & appointment booking',
      'Query internal PDFs, SOPs, and contracts with cited factual answers',
      'Trigger multi-step CRM actions automatically from voice or chat',
      'Review AI conversation logs & tune responses from your dashboard',
    ],
    deliveryTimeline: '3-5 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'High ROI',
  },
  'auto-trading-strategy': {
    serviceSlug: 'auto-trading-strategy',
    serviceName: 'FinTech & Algorithmic Trading Suite',
    startingPriceUsd: 499,
    startingPriceInr: 39999,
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
    whatYouGet: [
      'Production-ready algorithmic trading bot (Python / PineScript / AFL)',
      'Direct broker API bridge (Zerodha, AngelOne, Dhan, Binance, IBKR)',
      'Multi-account copy-trading engine + daily drawdown kill-switch',
      'Historical backtest report, paper-trading mode & 24/7 VPS watchdog',
    ],
    whatYouCanDo: [
      'Execute automated strategies across multiple client/prop accounts simultaneously',
      'Enforce strict max-loss, trailing SL, and lot-size risk controls in real time',
      'Monitor live P&L, order logs, and Telegram alerts from anywhere',
      'Switch seamlessly between paper-trading sandbox and live broker execution',
    ],
    deliveryTimeline: '2-4 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'FinTech Ready',
  },
  'workflow-automation': {
    serviceSlug: 'workflow-automation',
    serviceName: 'Business Process & Workflow Automation',
    startingPriceUsd: 399,
    startingPriceInr: 29999,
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
    whatYouGet: [
      'Self-hosted workflow automation cluster (zero recurring SaaS fees)',
      'End-to-end lead capture, WhatsApp/Email auto-responders & CRM sync',
      'Automated invoice generation, payment matching & Slack/Teams alerts',
      'Error-recovery retry queues, video SOPs & team handover session',
    ],
    whatYouCanDo: [
      'Eliminate manual copy-pasting between forms, WhatsApp, CRM & sheets',
      'Route incoming leads to sales staff instantly with automated follow-ups',
      'Trigger instant receipts, reminders, and status updates on every payment',
      'Add new workflow triggers anytime without per-task SaaS charges',
    ],
    deliveryTimeline: '1-3 Weeks (Flexible / Fast-Track Available)',
    badgeText: 'Fast Turnaround',
  },
  'digital-marketing-branding': {
    serviceSlug: 'digital-marketing-branding',
    serviceName: 'AI Growth Marketing, GEO & Branding',
    startingPriceUsd: 399,
    startingPriceInr: 29999,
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
    whatYouGet: [
      'GEO (Generative Engine Optimization) for ChatGPT, Perplexity & Gemini',
      'Technical SEO audit, schema markup & programmatic landing pages',
      'Meta & Google Ads server-side CAPI tracking + high-converting copy',
      'Brand visual kit & live monthly ROI/lead attribution dashboard',
    ],
    whatYouCanDo: [
      'Rank your brand in both Google Search and AI answer engines',
      'Track exact ad spend to qualified lead & revenue conversion',
      'Launch high-converting campaign landing pages in days',
      'Review weekly growth metrics & creative deliverables in Client Portal',
    ],
    deliveryTimeline: '2-3 Weeks Initial Setup (Flexible Sprints)',
    badgeText: 'GEO Powered',
  },
  'sebi-starter': {
    serviceSlug: 'sebi-starter',
    serviceName: 'SEBI RA/IA Autopilot — Starter (Solo RA/IA)',
    startingPriceUsd: 35,
    startingPriceInr: 2499,
    billingModel: 'Monthly (Min. 3 Months Advance)',
    priceNote: 'Up to 50 Active Clients with 0% Revenue Share, CVL KRA + Digio eSign, Direct WhatsApp API, Auto Telegram & 5-Year Audit Vault. Includes 15-Day Full-Featured Free Trial.',
    includedFeatures: [
      'Up to 50 Active Clients • 0% Revenue Share',
      'CVL KRA + Digio Aadhaar eSign Onboarding',
      'Direct Meta WhatsApp API + Auto Telegram',
      '5-Year Tamper-Proof Audit Vault & GST Invoicing',
    ],
    whatYouGet: [
      'SEBI RA/IA Autopilot SaaS workspace (up to 50 active clients, 0% rev share)',
      'Automated CVL KRA verification + Digio Aadhaar eSign onboarding',
      'Direct Meta WhatsApp API + Auto Telegram channel/group access control',
      '5-Year immutable SEBI audit vault + automated GST invoicing',
    ],
    whatYouCanDo: [
      'Onboard new subscribers with KYC, risk profiling & eSign in under 2 minutes',
      'Broadcast trade calls & research reports simultaneously to WhatsApp & Telegram',
      'Auto-remove expired subscribers from paid Telegram channels',
      'Export SEBI-ready compliance logs & GST invoices with 1 click',
    ],
    deliveryTimeline: '48 Hours Go-Live (15-Day Free Trial)',
    badgeText: 'Solo RA/IA',
  },
  'sebi-growth': {
    serviceSlug: 'sebi-growth',
    serviceName: 'SEBI RA/IA Autopilot — Growth Autopilot',
    startingPriceUsd: 79,
    startingPriceInr: 5999,
    billingModel: 'Monthly (Min. 3 Months Advance)',
    priceNote: 'Up to 200 Active Clients with 0% Revenue Share, 1-Click Annual Audit Pack, Auditor Seat, AI Research Report Generator, AI Ad-Code Guard & Broker Execution Links.',
    includedFeatures: [
      'Up to 200 Active Clients • 0% Revenue Share',
      '1-Click Annual Audit Pack + Read-Only Auditor Seat',
      'AI Research Report Generator & AI Ad-Code Guard',
      'Affiliate Portal & 1-Click Broker Execution Links',
    ],
    whatYouGet: [
      'SEBI RA/IA Growth Autopilot workspace (up to 200 active clients, 0% rev share)',
      '1-Click Annual SEBI Audit Pack + dedicated Read-Only Auditor Seat',
      'AI Research Report Generator + AI Ad-Code Compliance Guard',
      'Affiliate/Partner portal + 1-click broker order execution links',
    ],
    whatYouCanDo: [
      'Generate compliant research reports & scan marketing copy for SEBI ad-code',
      'Give your CA/Auditor read-only access to your 5-year compliance vault',
      'Run referral/affiliate campaigns with automated payout tracking',
      'Send 1-click broker execution baskets directly to subscribers',
    ],
    deliveryTimeline: '48 Hours Go-Live (15-Day Free Trial)',
    badgeText: 'Most Popular',
  },
  'sebi-enterprise': {
    serviceSlug: 'sebi-enterprise',
    serviceName: 'SEBI RA/IA Autopilot — White-Label Enterprise',
    startingPriceUsd: 169,
    startingPriceInr: 12999,
    billingModel: 'Monthly (Min. 3 Months Advance)',
    priceNote: 'Unlimited Clients with 0% Revenue Share, Custom Domain, Full White-Label Branding & Team Roles.',
    includedFeatures: [
      'Unlimited Clients • 0% Revenue Share',
      'Custom Domain & Full White-Label Branding',
      'Multi-User Team Roles & Permissions',
      'All Growth Autopilot Features Included',
    ],
    whatYouGet: [
      'Unlimited clients white-label SEBI RA/IA platform on your custom domain',
      'Full custom branding, logo, email sender & white-label client portal',
      'Multi-user team roles & granular staff permissions',
      'All Growth Autopilot features + priority dedicated engineering support',
    ],
    whatYouCanDo: [
      'Operate a fully branded wealth-tech & advisory platform under your own domain',
      'Assign research analysts, sales reps & compliance officers with custom roles',
      'Scale to thousands of subscribers with 0% revenue share',
      'Integrate custom broker APIs, webhooks, and enterprise ERP workflows',
    ],
    deliveryTimeline: '48 Hours Go-Live (15-Day Free Trial)',
    badgeText: 'Enterprise',
  },
};
