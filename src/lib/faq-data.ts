export type FaqCategoryId =
  | 'sebi-ra-ia'
  | 'about'
  | 'services'
  | 'ai-agents'
  | 'algo-trading'
  | 'automation'
  | 'geo-seo'
  | 'pricing-process'
  | 'security-portal'
  | 'partner';

export interface FaqCategory {
  id: FaqCategoryId;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
}

export interface FaqEntry {
  id: number;
  slug: string;
  category: FaqCategoryId;
  homeCategory: 'sebi-ra-ia' | 'services' | 'ai-trading' | 'pricing-process' | 'security-support';
  icon: string;
  iconClass: 'qc-blue' | 'qc-green' | 'qc-purple' | 'qc-amber' | 'qc-rose';
  question: string;
  shortAnswer: string;
  featuredOnHome?: boolean;
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'about',
    label: 'About SapCod',
    shortLabel: 'About',
    icon: 'fas fa-building',
    description: 'Company overview, location, expertise, and global delivery.',
  },
  {
    id: 'sebi-ra-ia',
    label: 'SEBI RA / IA Software',
    shortLabel: 'SEBI RA/IA',
    icon: 'fas fa-file-shield',
    description: '0%-commission compliance, KYC, eSign, audit vault, and broadcasts.',
  },
  {
    id: 'services',
    label: 'Web, SaaS & Custom ERP',
    shortLabel: 'Web & ERP',
    icon: 'fas fa-code',
    description: 'Next.js SaaS MVPs, custom ERP/CRM, and legacy modernization.',
  },
  {
    id: 'ai-agents',
    label: 'Applied AI & Voice Bots',
    shortLabel: 'AI Agents',
    icon: 'fas fa-robot',
    description: 'Hinglish voice bots, WhatsApp AI sales agents, and private RAG.',
  },
  {
    id: 'algo-trading',
    label: 'Algo Trading & FinTech',
    shortLabel: 'Algo Trading',
    icon: 'fas fa-chart-line',
    description: 'Sub-80ms broker bridges, copy trading, and risk kill-switch.',
  },
  {
    id: 'automation',
    label: 'Workflow Automation (n8n)',
    shortLabel: 'n8n & Auto',
    icon: 'fas fa-sitemap',
    description: 'Self-hosted n8n pipelines with zero Zapier per-task fees.',
  },
  {
    id: 'geo-seo',
    label: 'SEO, AEO & GEO Growth',
    shortLabel: 'SEO & GEO',
    icon: 'fas fa-magnifying-glass-chart',
    description: 'Google page-1 rankings plus ChatGPT, Perplexity & Gemini citations.',
  },
  {
    id: 'pricing-process',
    label: 'Pricing, Timeline & Booking',
    shortLabel: 'Pricing',
    icon: 'fas fa-coins',
    description: 'Rates in INR/USD, flexible scope, fast-track delivery, and payments.',
  },
  {
    id: 'security-portal',
    label: 'Security, IP & Client Portal',
    shortLabel: 'Security & Portal',
    icon: 'fas fa-shield-halved',
    description: '100% code ownership, NDA, privacy, SLA, and portal tracking.',
  },
  {
    id: 'partner',
    label: 'Partner & Affiliate Program',
    shortLabel: 'Partners',
    icon: 'fas fa-handshake',
    description: 'Earn 15%+ commissions with live tracking links and payouts.',
  },
];

export const ALL_FAQS: FaqEntry[] = [
  // ===== ABOUT SAPCOD =====
  {
    id: 1,
    slug: 'what-is-sapcod',
    category: 'about',
    homeCategory: 'services',
    icon: 'fas fa-compass',
    iconClass: 'qc-blue',
    question: 'What is SapCod Innovation Lab?',
    shortAnswer:
      'SapCod Innovation Lab is an enterprise IT, AI, and FinTech engineering company in New Delhi building SEBI RA/IA automation, algo trading bots, AI agents, n8n workflows, custom ERPs, and SaaS MVPs.',
  },
  {
    id: 2,
    slug: 'where-is-sapcod-located',
    category: 'about',
    homeCategory: 'security-support',
    icon: 'fas fa-location-dot',
    iconClass: 'qc-green',
    question: 'Where is SapCod located and which regions do you serve?',
    shortAnswer:
      'Our office is at DLF Tower, Jasola Vihar, New Delhi 110025, India. We serve clients across India (Delhi, Mumbai, Bangalore, Noida) and globally in the UAE, UK, Singapore, US, Canada, and Europe.',
  },
  {
    id: 3,
    slug: 'who-should-work-with-sapcod',
    category: 'about',
    homeCategory: 'services',
    icon: 'fas fa-users',
    iconClass: 'qc-purple',
    question: 'Who are SapCod’s primary clients?',
    shortAnswer:
      'We build for SEBI-registered Research Analysts (RAs) and Investment Advisers (IAs), prop traders, startup founders, SaaS companies, agencies, and growing enterprises needing custom automation.',
  },
  {
    id: 4,
    slug: 'how-to-contact-sapcod',
    category: 'about',
    homeCategory: 'pricing-process',
    icon: 'fas fa-envelope',
    iconClass: 'qc-amber',
    question: 'How can I contact SapCod Innovation Lab?',
    shortAnswer:
      'Email info@sapcod.com, submit the quote form on sapcod.com, or book a 1-on-1 strategy call in your timezone. Our engineering team responds within 2 business hours.',
  },
  {
    id: 5,
    slug: 'does-sapcod-offer-investment-advice',
    category: 'about',
    homeCategory: 'ai-trading',
    icon: 'fas fa-scale-balanced',
    iconClass: 'qc-rose',
    question: 'Does SapCod provide stock tips or investment advice?',
    shortAnswer:
      'No. SapCod is strictly a software engineering and automation provider. We do not give stock tips, portfolio management, or guaranteed return advice.',
  },

  // ===== SEBI RA / IA AUTOMATION =====
  {
    id: 6,
    slug: 'sebi-zero-commission',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-percent',
    iconClass: 'qc-green',
    question: 'Does SapCod charge any commission on SEBI RA/IA advisory fees?',
    shortAnswer:
      'No. SapCod charges 0% revenue share. Payments go straight into your own Razorpay, Cashfree, or PineLabs account so you keep 100% of your advisory revenue.',
    featuredOnHome: true,
  },
  {
    id: 7,
    slug: 'sebi-kyc-esign-onboarding',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-fingerprint',
    iconClass: 'qc-blue',
    question: 'What does SEBI RA/IA onboarding automation include?',
    shortAnswer:
      'It automates PAN OCR verification, CVL KRA status checks, Digio DigiLocker KYC, risk profiling, and Digio Aadhaar eSign for 12-page MITC agreements in under 2 minutes.',
    featuredOnHome: true,
  },
  {
    id: 8,
    slug: 'sebi-reg-25-audit-center',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-file-shield',
    iconClass: 'qc-green',
    question: 'How does the platform handle SEBI Reg 25(3) audits?',
    shortAnswer:
      'The Audit Center provides 1-click 8-folder Excel exports, a 5-year immutable archive, staff NISM tracking, personal trade checks, and a monthly SEBI complaint board.',
    featuredOnHome: true,
  },
  {
    id: 9,
    slug: 'sebi-signal-desk-broadcast',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-tower-broadcast',
    iconClass: 'qc-purple',
    question: 'How do Telegram and WhatsApp trade alerts work?',
    shortAnswer:
      'The Signal Desk broadcasts calls simultaneously to Telegram, WhatsApp, and your branded Client Portal, with partial profit booking, verified P&L ledger, and auto-removal on plan expiry.',
    featuredOnHome: true,
  },
  {
    id: 10,
    slug: 'sebi-gst-invoicing-payments',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-file-invoice-dollar',
    iconClass: 'qc-amber',
    question: 'Does it support 18% GST invoicing and Indian payment gateways?',
    shortAnswer:
      'Yes. It integrates Cashfree, Razorpay, PineLabs, and Bank Wire with webhook logs, and auto-generates 18% GST tax invoice PDFs in 3 customizable templates.',
    featuredOnHome: true,
  },
  {
    id: 11,
    slug: 'sebi-ia-fee-cap-guard',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-scale-balanced',
    iconClass: 'qc-green',
    question: 'How does the ₹1.51L IA fee cap guard work?',
    shortAnswer:
      'The system tracks cumulative annual fees per client across all plans and invoices, blocking or alerting before any payment crosses the SEBI ₹1.51L regulatory cap.',
    featuredOnHome: true,
  },
  {
    id: 12,
    slug: 'sebi-5-year-retention',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-database',
    iconClass: 'qc-purple',
    question: 'How long are research reports and KYC records stored?',
    shortAnswer:
      'All research reports, call timestamps, rationales, KYC documents, GST invoices, and signed MITC agreements are retained for 5 years in a tamper-proof archive.',
    featuredOnHome: true,
  },
  {
    id: 13,
    slug: 'sebi-lead-crm-trial',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-filter-circle-dollar',
    iconClass: 'qc-rose',
    question: 'How do the Lead CRM and 5-day trial workflows work?',
    shortAnswer:
      'It includes round-robin lead routing, automated 5-day compliant trial access, AI voice follow-ups, and Meta/Google Ads Server CAPI tracking for exact ROI.',
    featuredOnHome: true,
  },
  {
    id: 14,
    slug: 'sebi-rbac-hr-payroll',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-sitemap',
    iconClass: 'qc-blue',
    question: 'How are staff permissions, payroll, and support managed?',
    shortAnswer:
      'It includes 4-tier RBAC access (L1–L4), HR payroll and sales commission tracking, internal chat, a ticket desk with 5MB uploads, Email Studio, and an AI Data Analyst.',
    featuredOnHome: true,
  },
  {
    id: 15,
    slug: 'sebi-third-party-integrations',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-plug',
    iconClass: 'qc-amber',
    question: 'Which tools integrate out of the box with the SEBI RA/IA suite?',
    shortAnswer:
      'It connects natively with Digio (KYC & Aadhaar eSign), Razorpay, Cashfree, PineLabs, Telegram, WATI WhatsApp, Mailchimp, Google Docs, Meet, and Keep.',
    featuredOnHome: true,
  },
  {
    id: 16,
    slug: 'sebi-white-label-ownership',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-rose',
    question: 'Is the SEBI RA/IA platform white-labeled on my domain?',
    shortAnswer:
      'Yes. White-Label Enterprise deploys under your own domain, branding, SMTP, and cloud server—giving you 100% ownership of client data and KYC records.',
    featuredOnHome: true,
  },
  {
    id: 17,
    slug: 'sebi-live-demo',
    category: 'sebi-ra-ia',
    homeCategory: 'sebi-ra-ia',
    icon: 'fas fa-desktop',
    iconClass: 'qc-blue',
    question: 'Can I try a live demo before buying the SEBI RA/IA software?',
    shortAnswer:
      'Yes. Visit raiademo.sapcod.com for an interactive walkthrough, or book a 15-minute live demo call with our engineering team.',
  },

  // ===== WEB, SAAS & CUSTOM ERP =====
  {
    id: 18,
    slug: 'web-saas-tech-stack',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-globe',
    iconClass: 'qc-blue',
    question: 'What tech stack does SapCod use for Web & SaaS MVPs?',
    shortAnswer:
      'We build with Next.js 15, React 19, TypeScript, Prisma ORM, Node.js, Python/FastAPI, and PostgreSQL for fast Core Web Vitals and easy scaling.',
    featuredOnHome: true,
  },
  {
    id: 19,
    slug: 'saas-mvp-delivery-time',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-rocket',
    iconClass: 'qc-green',
    question: 'How fast can you launch a SaaS MVP?',
    shortAnswer:
      'A launch-ready SaaS MVP with login, database, Razorpay/Stripe billing, and admin panel is typically delivered in 3 to 5 weeks (30-day launch track).',
  },
  {
    id: 20,
    slug: 'custom-erp-crm-benefits',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-cubes',
    iconClass: 'qc-purple',
    question: 'Why choose a custom ERP/CRM over monthly SaaS tools?',
    shortAnswer:
      'You get unlimited users, custom workflows, Tally/GST integration, and zero recurring per-user license fees—plus 100% ownership of the software.',
  },
  {
    id: 21,
    slug: 'legacy-software-modernization',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-code',
    iconClass: 'qc-blue',
    question: 'Can you upgrade legacy software without downtime?',
    shortAnswer:
      'Yes. We migrate older PHP, ASP.NET, or desktop systems in parallel with real-time data sync so daily operations never stop.',
    featuredOnHome: true,
  },
  {
    id: 22,
    slug: 'tally-gst-whatsapp-integration',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-network-wired',
    iconClass: 'qc-amber',
    question: 'Can custom software integrate with Tally Prime, GST, and WhatsApp?',
    shortAnswer:
      'Yes. We natively integrate Tally Prime, GSTN E-Invoicing, Razorpay/UPI reconciliation, SAP, Salesforce, and official Meta WhatsApp Cloud API.',
  },
  {
    id: 23,
    slug: 'scope-changes-mid-project',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-rotate',
    iconClass: 'qc-green',
    question: 'What happens if requirements change mid-project?',
    shortAnswer:
      'We work in agile sprints. Simply share changes during review and we re-prioritize the backlog transparently so the build always fits your goals.',
    featuredOnHome: true,
  },
  {
    id: 24,
    slug: 'mobile-app-pwa-support',
    category: 'services',
    homeCategory: 'services',
    icon: 'fas fa-mobile-screen',
    iconClass: 'qc-rose',
    question: 'Do you build mobile apps or mobile-ready PWAs?',
    shortAnswer:
      'Yes. We build responsive Progressive Web Apps (PWAs) with Next.js as well as cross-platform Flutter and React Native apps for Android and iOS.',
  },

  // ===== APPLIED AI & VOICE BOTS =====
  {
    id: 25,
    slug: 'ai-voice-bot-hinglish',
    category: 'ai-agents',
    homeCategory: 'ai-trading',
    icon: 'fas fa-microphone-lines',
    iconClass: 'qc-purple',
    question: 'Do your AI voice calling bots speak Hindi and Hinglish?',
    shortAnswer:
      'Yes. Our voice bots speak fluent English, Hindi, and Hinglish with sub-500ms latency, handling interruptions, lead qualification, reminders, and bookings.',
  },
  {
    id: 26,
    slug: 'private-rag-data-privacy',
    category: 'ai-agents',
    homeCategory: 'ai-trading',
    icon: 'fas fa-lock',
    iconClass: 'qc-green',
    question: 'How do private RAG AI systems protect confidential data?',
    shortAnswer:
      'We host vector databases and models on your private VPC with zero data retention, so your PDFs, contracts, and chats are never used to train public AI.',
    featuredOnHome: true,
  },
  {
    id: 27,
    slug: 'ai-hallucination-guardrails',
    category: 'ai-agents',
    homeCategory: 'ai-trading',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-blue',
    question: 'How do you prevent AI agents from giving wrong answers?',
    shortAnswer:
      'We enforce strict RAG grounding with source citations, verification rules, and instant human-in-the-loop escalation for uncertain queries.',
  },
  {
    id: 28,
    slug: 'which-llm-models-supported',
    category: 'ai-agents',
    homeCategory: 'ai-trading',
    icon: 'fas fa-brain',
    iconClass: 'qc-amber',
    question: 'Which AI models can SapCod integrate?',
    shortAnswer:
      'We integrate OpenAI, Claude, Gemini, Whisper, or self-hosted open-weight models on your own server depending on privacy, speed, and cost needs.',
  },
  {
    id: 29,
    slug: 'ai-document-invoice-ocr',
    category: 'ai-agents',
    homeCategory: 'ai-trading',
    icon: 'fas fa-file-lines',
    iconClass: 'qc-rose',
    question: 'Can AI extract data from invoices, KYC, and PDFs automatically?',
    shortAnswer:
      'Yes. Our document intelligence scanners extract structured data from invoices, PAN/Aadhaar cards, receipts, and forms with up to 99% accuracy.',
  },

  // ===== ALGO TRADING & FINTECH =====
  {
    id: 30,
    slug: 'algo-supported-brokers',
    category: 'algo-trading',
    homeCategory: 'ai-trading',
    icon: 'fas fa-chart-line',
    iconClass: 'qc-purple',
    question: 'Which brokers do your algo trading bridges support?',
    shortAnswer:
      'We support Zerodha Kite, AngelOne SmartAPI, Fyers, Upstox, Dhan, Interactive Brokers, Binance, Bybit, and MT5 via low-latency API bridges.',
    featuredOnHome: true,
  },
  {
    id: 31,
    slug: 'algo-execution-speed',
    category: 'algo-trading',
    homeCategory: 'ai-trading',
    icon: 'fas fa-bolt',
    iconClass: 'qc-blue',
    question: 'How fast is SapCod’s algo execution bridge?',
    shortAnswer:
      'Our Python/WebSocket execution bridges operate under 80ms latency from TradingView or script signal to broker order placement.',
  },
  {
    id: 32,
    slug: 'algo-risk-kill-switch',
    category: 'algo-trading',
    homeCategory: 'ai-trading',
    icon: 'fas fa-shield-virus',
    iconClass: 'qc-rose',
    question: 'How is trading capital protected against losses or API drops?',
    shortAnswer:
      'Every build includes a Risk Guardian with max daily loss kill-switch, slippage filters, auto-reconnect WebSockets, partial-fill handling, and Telegram alerts.',
  },
  {
    id: 33,
    slug: 'algo-paper-trading-backtest',
    category: 'algo-trading',
    homeCategory: 'ai-trading',
    icon: 'fas fa-flask',
    iconClass: 'qc-green',
    question: 'Can I backtest and paper-trade before using real money?',
    shortAnswer:
      'Yes. We validate rules on historical data and include a live-market paper trading mode to test triggers and MTM tracking with zero risk.',
  },
  {
    id: 34,
    slug: 'algo-strategy-confidentiality',
    category: 'algo-trading',
    homeCategory: 'ai-trading',
    icon: 'fas fa-user-secret',
    iconClass: 'qc-amber',
    question: 'Will my trading strategy remain 100% confidential?',
    shortAnswer:
      'Yes. We sign a strict NDA first and deploy all code directly on your own VPS and GitHub—we keep zero access or copies after handover.',
  },
  {
    id: 35,
    slug: 'algo-copy-trading',
    category: 'algo-trading',
    homeCategory: 'ai-trading',
    icon: 'fas fa-users-gear',
    iconClass: 'qc-blue',
    question: 'Do you build multi-account master-child copy trading?',
    shortAnswer:
      'Yes. Our copy trading engines mirror master trades across multiple client accounts simultaneously with custom lot multipliers and per-account risk limits.',
  },

  // ===== WORKFLOW AUTOMATION (n8n) =====
  {
    id: 36,
    slug: 'n8n-zero-zapier-fees',
    category: 'automation',
    homeCategory: 'services',
    icon: 'fas fa-piggy-bank',
    iconClass: 'qc-green',
    question: 'Do I have to pay monthly Zapier or Make per-task fees?',
    shortAnswer:
      'No. We deploy self-hosted n8n and Python workers on your own VPS, giving you unlimited executions with ₹0 per-task SaaS fees.',
  },
  {
    id: 37,
    slug: 'n8n-connected-tools',
    category: 'automation',
    homeCategory: 'services',
    icon: 'fas fa-sitemap',
    iconClass: 'qc-rose',
    question: 'Which apps can your workflow automation connect?',
    shortAnswer:
      'We connect HubSpot, Zoho, Salesforce, Tally Prime, QuickBooks, Razorpay, Cashfree, IndiaMART, Meta Leads, WhatsApp Cloud API, Slack, and Google Workspace.',
    featuredOnHome: true,
  },
  {
    id: 38,
    slug: 'n8n-error-recovery',
    category: 'automation',
    homeCategory: 'services',
    icon: 'fas fa-arrows-rotate',
    iconClass: 'qc-blue',
    question: 'What happens if an automated workflow fails or an API goes down?',
    shortAnswer:
      'Built-in auto-retry queues, dead-letter logs, and instant WhatsApp or Slack alerts ensure zero lost leads, invoices, or orders.',
  },
  {
    id: 39,
    slug: 'n8n-time-saved',
    category: 'automation',
    homeCategory: 'services',
    icon: 'fas fa-clock',
    iconClass: 'qc-amber',
    question: 'How much manual work can automation eliminate?',
    shortAnswer:
      'Most teams eliminate up to 80% of repetitive data entry, follow-ups, invoicing, and reporting tasks within 2 to 4 weeks of rollout.',
  },

  // ===== SEO, AEO & GEO GROWTH =====
  {
    id: 40,
    slug: 'what-is-geo-vs-seo',
    category: 'geo-seo',
    homeCategory: 'services',
    icon: 'fas fa-magnifying-glass-chart',
    iconClass: 'qc-green',
    question: 'What is the difference between SEO, AEO, and GEO?',
    shortAnswer:
      'SEO ranks your pages on Google search. AEO gives concise answers for snippets and voice assistants. GEO structures your data so ChatGPT, Perplexity, and Gemini cite your brand.',
    featuredOnHome: true,
  },
  {
    id: 41,
    slug: 'how-to-appear-in-ai-search',
    category: 'geo-seo',
    homeCategory: 'services',
    icon: 'fas fa-sparkles',
    iconClass: 'qc-purple',
    question: 'How does SapCod help websites appear in AI search engines?',
    shortAnswer:
      'We implement Schema.org JSON-LD, FAQPage markup, llms.txt guides, AI crawler access in robots.txt, fast SSR pages, and clear entity facts that AI engines cite easily.',
  },
  {
    id: 42,
    slug: 'ad-account-ownership',
    category: 'geo-seo',
    homeCategory: 'services',
    icon: 'fas fa-bullhorn',
    iconClass: 'qc-blue',
    question: 'Do I own my Google/Meta ad accounts and SEO data?',
    shortAnswer:
      'Yes. All ad accounts, pixels, Search Console properties, domains, and creatives stay strictly in your name with zero long-term lock-in contracts.',
  },
  {
    id: 43,
    slug: 'seo-ranking-timeline',
    category: 'geo-seo',
    homeCategory: 'services',
    icon: 'fas fa-chart-line',
    iconClass: 'qc-amber',
    question: 'How long does it take to see SEO and AI search results?',
    shortAnswer:
      'Technical fixes and indexing show within 1–4 weeks. Competitive Google rankings and consistent AI citations typically compound over 2 to 6 months.',
  },

  // ===== PRICING, TIMELINE & BOOKING =====
  {
    id: 44,
    slug: 'starting-prices-overview',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-coins',
    iconClass: 'qc-amber',
    question: 'What are SapCod’s starting prices?',
    shortAnswer:
      'Baseline starting rates: Web/SaaS MVP $1,299 (₹99k), n8n Automation $999 (₹79k), Algo Bridge $1,499 (₹1.2L), Applied AI $1,999 (₹1.6L), Custom ERP $2,499 (₹1.95L), and SEO/GEO $799 (₹65k).',
    featuredOnHome: true,
  },
  {
    id: 45,
    slug: 'flexible-pricing-milestones',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-sliders',
    iconClass: 'qc-blue',
    question: 'Are pricing and timelines fixed or flexible?',
    shortAnswer:
      '100% flexible. Published rates are starting baselines. We tailor milestone billing (typically 30% / 40% / 30%) to match your exact scope and budget with zero hidden fees.',
    featuredOnHome: true,
  },
  {
    id: 46,
    slug: 'urgent-fast-track-delivery',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-bolt',
    iconClass: 'qc-amber',
    question: 'Can SapCod deliver projects urgently?',
    shortAnswer:
      'Yes. For pressing launches or investor demos, our fast-track sprint teams can ship functional MVPs in 10 to 14 days without compromising security or code quality.',
    featuredOnHome: true,
  },
  {
    id: 47,
    slug: 'daily-consultation-limit',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-calendar-check',
    iconClass: 'qc-purple',
    question: 'Why are only 5 consultation calls available per day?',
    shortAnswer:
      'Our senior engineering leads cap calls at 5 per day to give full technical focus to every project. Slots auto-convert to your local timezone with Google Meet invites.',
    featuredOnHome: true,
  },
  {
    id: 48,
    slug: 'how-fast-quote-estimate',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-file-invoice',
    iconClass: 'qc-green',
    question: 'How quickly will I get a project quote and roadmap?',
    shortAnswer:
      'After submitting the quote form or finishing your discovery call, we deliver a clear sprint roadmap and cost estimate within 24 business hours.',
    featuredOnHome: true,
  },
  {
    id: 49,
    slug: 'payment-methods-currency',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-credit-card',
    iconClass: 'qc-blue',
    question: 'Which payment methods and currencies do you accept?',
    shortAnswer:
      'We accept INR (₹) and USD ($) via Razorpay, Cashfree, UPI, Visa/Mastercard, Bank Wire/SWIFT, and USDT/Crypto.',
  },
  {
    id: 50,
    slug: 'refund-policy',
    category: 'pricing-process',
    homeCategory: 'pricing-process',
    icon: 'fas fa-rotate-left',
    iconClass: 'qc-rose',
    question: 'What is your refund policy?',
    shortAnswer:
      'Started sprint milestones are non-refundable once work begins. Unused advance retainers or duplicate gateway charges are refunded within 5–7 business days.',
  },

  // ===== SECURITY, IP & CLIENT PORTAL =====
  {
    id: 51,
    slug: 'source-code-ip-ownership',
    category: 'security-portal',
    homeCategory: 'security-support',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-amber',
    question: 'Who owns the source code and IP after completion?',
    shortAnswer:
      'You own 100%. We sign a mutual NDA before kickoff, and all custom code, databases, and assets transfer unconditionally to you upon milestone settlement.',
    featuredOnHome: true,
  },
  {
    id: 52,
    slug: 'client-portal-features',
    category: 'security-portal',
    homeCategory: 'security-support',
    icon: 'fas fa-layer-group',
    iconClass: 'qc-blue',
    question: 'What can I track inside the SapCod Client Portal?',
    shortAnswer:
      'Inside your private portal, you track live milestone percentages, task deliverables, invoices, support tickets, AMC status, and direct team chat 24/7.',
    featuredOnHome: true,
  },
  {
    id: 53,
    slug: 'post-launch-warranty-sla',
    category: 'security-portal',
    homeCategory: 'security-support',
    icon: 'fas fa-headset',
    iconClass: 'qc-rose',
    question: 'What warranty and SLA support do you provide after launch?',
    shortAnswer:
      'Every project includes 30 to 60 days of free post-launch bug warranty. Optional AMC plans add 99.9% uptime SLA, 24/7 monitoring, and priority security patches.',
    featuredOnHome: true,
  },
  {
    id: 54,
    slug: 'gdpr-dpdp-security-compliance',
    category: 'security-portal',
    homeCategory: 'security-support',
    icon: 'fas fa-shield-alt',
    iconClass: 'qc-green',
    question: 'How does SapCod handle security and privacy compliance?',
    shortAnswer:
      'We follow AES-256 encryption, TLS 1.3, RBAC permissions, HTTP-only sessions, and align with India’s DPDP Act 2023, GDPR, CCPA, and ISO 27001 practices.',
  },
  {
    id: 55,
    slug: 'international-clients-timezones',
    category: 'security-portal',
    homeCategory: 'security-support',
    icon: 'fas fa-globe-americas',
    iconClass: 'qc-purple',
    question: 'How do you work with international clients across timezones?',
    shortAnswer:
      'We communicate in clear English, align check-in calls to EST, PST, GMT, CET, GST, SGT, or IST, share 24/7 portal updates, and invoice in USD or INR.',
    featuredOnHome: true,
  },

  // ===== PARTNER & AFFILIATE PROGRAM =====
  {
    id: 56,
    slug: 'partner-commission-rate',
    category: 'partner',
    homeCategory: 'pricing-process',
    icon: 'fas fa-handshake',
    iconClass: 'qc-green',
    question: 'How much commission can I earn in the SapCod Partner Program?',
    shortAnswer:
      'Partners earn 15%+ commission on every verified paid client referral across SaaS MVPs, AI agents, algo trading, and SEBI RA/IA software.',
  },
  {
    id: 57,
    slug: 'partner-tracking-cookie',
    category: 'partner',
    homeCategory: 'pricing-process',
    icon: 'fas fa-link',
    iconClass: 'qc-blue',
    question: 'How are partner referrals tracked and paid?',
    shortAnswer:
      'You get a unique referral link with a 30-day attribution window, real-time click/conversion analytics in the Partner Portal, ready-made banners, and UPI/bank payouts.',
  },
  {
    id: 58,
    slug: 'who-can-join-partner-program',
    category: 'partner',
    homeCategory: 'pricing-process',
    icon: 'fas fa-user-plus',
    iconClass: 'qc-purple',
    question: 'Who can join the SapCod Partner Program and is it free?',
    shortAnswer:
      'Yes, it is free to join. Consultants, agencies, FinTech educators, creators, and tech advisors can sign up at sapcod.com/partner/register in under a minute.',
  },

  // ===== SEO + AI SEARCH (AEO/GEO) CONTENT RETAINER =====
  {
    id: 59,
    slug: 'seo-ai-content-pricing-tiers',
    category: 'geo-seo',
    homeCategory: 'services',
    icon: 'fas fa-magnifying-glass-chart',
    iconClass: 'qc-green',
    question: 'What are the SEO + AI Search (AEO/GEO) Content Retainer pricing plans?',
    shortAnswer:
      'Starter is ₹11,999/mo ($149/mo) + ₹4,999 setup for 4 AEO articles/month; Growth (Most Popular) is ₹21,999/mo ($269/mo) + ₹7,999 setup for 8 articles; Authority is ₹34,999/mo ($429/mo) + ₹12,999 setup for 12 articles. Prices are excl. GST.',
    featuredOnHome: true,
  },
  {
    id: 60,
    slug: 'seo-aeo-term-discounts',
    category: 'geo-seo',
    homeCategory: 'pricing-process',
    icon: 'fas fa-percent',
    iconClass: 'qc-blue',
    question: 'How do the 10%, 20%, and 40% term discounts work on SEO + AEO retainers?',
    shortAnswer:
      'Choose a 3-month term for 10% off, 6-month term for 20% off, or 12-month term for 40% off your initial billing term. Standard monthly rates apply on renewal unless renewed on an active multi-month offer. Promo code SAPCOD10 applies only to the one-time setup fee.',
  },
  {
    id: 61,
    slug: 'diy-ai-vs-managed-seo-aeo',
    category: 'geo-seo',
    homeCategory: 'services',
    icon: 'fas fa-robot',
    iconClass: 'qc-purple',
    question: 'Why choose a managed SEO + AEO retainer instead of DIY ChatGPT prompts?',
    shortAnswer:
      'DIY prompts lack a verified website Knowledge Base, Never-Claim compliance rules, Google Autocomplete buyer-intent scoring, FAQPage JSON-LD schema, and monthly AI citation tracking across Google, ChatGPT, and Perplexity.',
  },
  {
    id: 62,
    slug: 'seo-aeo-ranking-guarantee',
    category: 'geo-seo',
    homeCategory: 'pricing-process',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-amber',
    question: 'Do you guarantee #1 Google rankings or guaranteed ChatGPT citations?',
    shortAnswer:
      'No. No ethical agency can guarantee fixed rankings or AI answers because AI responses vary from run to run. We guarantee consistent answer-first AEO deliverables, schema-ready formatting, 1 consolidated revision round, and transparent monthly visibility reports.',
  },
];

export const HOME_FEATURED_FAQS: FaqEntry[] = ALL_FAQS.filter((f) => f.featuredOnHome);
