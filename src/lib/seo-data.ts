// SapCod 6 Expanded Services & Programmatic SEO Registry

export interface SubService {
  title: string;
  desc: string;
  icon: string;
}

export interface ServiceCategoryDef {
  slug: string;
  number: string;
  title: string;
  tagline: string;
  badge: string;
  icon: string;
  iconColor: string;
  metaTitle: string;
  metaDesc: string;
  overview: string;
  subServices: SubService[];
  features: { title: string; desc: string }[];
  techStack: string[];
  metrics: { value: string; label: string }[];
}

export const SERVICES_CATALOG: Record<string, ServiceCategoryDef> = {
  'custom-core-software': {
    slug: 'custom-core-software',
    number: '01',
    title: 'Custom Core Software & Enterprise IT',
    tagline: 'Mission-critical business software engineered for scale, high concurrency, and zero downtime.',
    badge: 'Enterprise Core',
    icon: 'fas fa-code-branch',
    iconColor: 'icon-blue',
    metaTitle: 'Custom Core Software & Enterprise IT Development | SapCod',
    metaDesc: 'Enterprise custom ERP/CRM, core business engines, legacy modernization, and high-concurrency API middleware by SapCod.',
    overview: 'We design and engineer bespoke software architectures that power core operational workflows. From complex financial reconciliation engines to enterprise ERPs and legacy migration pipelines, our software delivers flawless performance.',
    subServices: [
      {
        title: 'Bespoke ERP & CRM Development',
        desc: 'Custom-built enterprise resource planning and CRM systems tailored to exact business operating logic.',
        icon: 'fas fa-cubes',
      },
      {
        title: 'Core Business Logic & Engine Creation',
        desc: 'High-speed computation engines for Fintech, Edtech, Healthcare, and Logistics sectors with ACID guarantees.',
        icon: 'fas fa-cogs',
      },
      {
        title: 'Legacy System Modernization',
        desc: 'Zero-data-loss transformation from legacy PHP/monolith stacks to modern cloud-native microservices.',
        icon: 'fas fa-cloud-upload-alt',
      },
      {
        title: 'Custom API & Middleware Development',
        desc: 'Seamless connectors linking Tally, SAP, Salesforce, Payment Gateways, and custom proprietary databases.',
        icon: 'fas fa-network-wired',
      },
    ],
    features: [
      {
        title: 'Microservices & Event-Driven Architecture',
        desc: 'Decoupled systems using Kafka, RabbitMQ, and gRPC for resilient scaling.',
      },
      {
        title: 'Enterprise-Grade Security & AES-256 Encryption',
        desc: 'Strict role-based access control, encrypted data-at-rest, and ISO 27001 compliant coding practices.',
      },
      {
        title: 'Automated CI/CD & 99.9% Uptime SLA',
        desc: 'Containerized Kubernetes pipelines with automated regression testing and canary rollouts.',
      },
    ],
    techStack: ['Node.js', 'Go', 'Python', 'TypeScript', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis'],
    metrics: [
      { value: '99.99%', label: 'System Uptime' },
      { value: '50ms', label: 'Average API Latency' },
      { value: '100%', label: 'Data Integrity' },
    ],
  },

  'ai-integration-agents': {
    slug: 'ai-integration-agents',
    number: '02',
    title: 'Applied AI & Autonomous Agents',
    tagline: 'Autonomous AI agents, enterprise RAG knowledge bases, and multi-modal intelligence integrated into your workflows.',
    badge: 'Applied AI',
    icon: 'fas fa-robot',
    iconColor: 'icon-purple',
    metaTitle: 'Applied AI & Autonomous Multi-Agent Development | SapCod',
    metaDesc: 'Deploy custom multi-agent workflows, AI voice bots, enterprise RAG knowledge bases, and computer vision with SapCod AI engineering.',
    overview: 'Transform passive business operations into autonomous, self-executing systems. We build production-ready LLM pipelines, autonomous reasoning agents, intelligent voice assistants, and enterprise retrieval-augmented generation systems.',
    subServices: [
      {
        title: 'Custom Multi-Agent Workflows',
        desc: 'Collaborative autonomous AI agents (LangGraph / CrewAI) that execute multi-step research, analysis, and actions.',
        icon: 'fas fa-brain',
      },
      {
        title: 'AI Voice Calling Bots',
        desc: 'Sub-500ms conversational voice agents for inbound and outbound lead qualification and appointment setting.',
        icon: 'fas fa-microphone-lines',
      },
      {
        title: 'Private Enterprise RAG Systems',
        desc: 'Secure vector search over your private company documentation, legal contracts, and financial logs.',
        icon: 'fas fa-database',
      },
      {
        title: 'Computer Vision & Intelligent Document Processing (IDP)',
        desc: 'Automated OCR, invoice extraction, KYC verification, and visual quality inspection engines.',
        icon: 'fas fa-eye',
      },
    ],
    features: [
      {
        title: 'Local & Cloud LLM Orchestration',
        desc: 'Seamless deployment across Claude 3.7, OpenAI, DeepSeek R1, or private on-premise Ollama instances.',
      },
      {
        title: 'Strict Hallucination Guards',
        desc: 'Deterministic evaluation pipelines with automated guardrails ensuring 100% factual output.',
      },
      {
        title: 'Zero Data Retention Compliance',
        desc: 'Guaranteed customer data isolation ensuring intellectual property is never used for external training.',
      },
    ],
    techStack: ['Python', 'LangChain', 'LangGraph', 'FastAPI', 'pgvector', 'ChromaDB', 'Whisper', 'Docker'],
    metrics: [
      { value: '10x', label: 'Operational Speed' },
      { value: '< 600ms', label: 'Voice Response Time' },
      { value: '98.5%', label: 'Document Extraction Accuracy' },
    ],
  },

  'workflow-automation': {
    slug: 'workflow-automation',
    number: '03',
    title: 'Business Process & Workflow Automation',
    tagline: 'Eliminate repetitive manual tasks with bulletproof automated pipelines connecting all your tools.',
    badge: 'Workflow Automation',
    icon: 'fas fa-sitemap',
    iconColor: 'icon-green',
    metaTitle: 'Business Process & Workflow Automation (n8n, Make, Python) | SapCod',
    metaDesc: 'End-to-end workflow automation, n8n/Make orchestration, and automated lead funnels for modern enterprises by SapCod.',
    overview: 'Connect disjointed software tools into frictionless, automated data pipelines. We build robust automated workflows that sync customer leads, trigger accounting events, process approvals, and manage departmental handoffs 24/7 without human intervention.',
    subServices: [
      {
        title: 'End-to-End Business Automation',
        desc: 'Enterprise workflow design and hosting on self-hosted n8n, Make, or custom event-driven Python microservices.',
        icon: 'fas fa-arrows-split-up-and-left',
      },
      {
        title: 'Omnichannel & Email Automated Funnels',
        desc: 'Trigger-based lead capture, instant qualification sequences, and personalized multi-touch follow-ups.',
        icon: 'fas fa-envelope-open-text',
      },
      {
        title: 'Automated HR, Finance & Operations Pipelines',
        desc: 'Instant invoice generation, payroll synchronization, automated contractor onboarding, and compliance tracking.',
        icon: 'fas fa-file-invoice-dollar',
      },
    ],
    features: [
      {
        title: 'Self-Hosted Data Privacy',
        desc: 'Deploy automated engines in your own VPC to retain 100% control over sensitive customer information.',
      },
      {
        title: 'Automatic Error Recovery & Dead-Letter Queues',
        desc: 'Fail-safe architectures that auto-retry failed webhooks and notify your technical team instantly.',
      },
      {
        title: 'Real-Time Operational Dashboards',
        desc: 'Track workflow throughput, cost savings, and execution health via unified management metrics.',
      },
    ],
    techStack: ['n8n', 'Python', 'Make', 'Redis', 'Webhooks', 'REST APIs', 'PostgreSQL', 'Docker'],
    metrics: [
      { value: '80%', label: 'Manual Hours Saved' },
      { value: 'Zero', label: 'Data Sync Delays' },
      { value: '24/7/365', label: 'Unattended Execution' },
    ],
  },

  'auto-trading-strategy': {
    slug: 'auto-trading-strategy',
    number: '04',
    title: 'FinTech & Algorithmic Trading Suite',
    tagline: 'Institutional-grade automated trading systems, multi-broker execution bridges, and automated risk guardians.',
    badge: 'Algorithmic Trading',
    icon: 'fas fa-chart-line',
    iconColor: 'icon-blue',
    metaTitle: 'Algorithmic Trading Strategy & Multi-Broker API Bridge | SapCod',
    metaDesc: 'Custom algorithmic trading strategy coding (Python, PineScript, AFL), multi-broker API execution bridges, copy trading, and risk guardians.',
    overview: 'Deploy algorithmic trading strategies with institutional precision. We build high-throughput execution engines that interface directly with broker APIs, execute orders within milliseconds, manage multi-account copy trading, and enforce strict capital preservation rules.',
    subServices: [
      {
        title: 'Custom Strategy Coding & Quantitative Modeling',
        desc: 'Turn your trading rules into deterministic algorithms in Python, PineScript (TradingView v5), Amibroker AFL, or MQL5.',
        icon: 'fas fa-laptop-code',
      },
      {
        title: 'Multi-Broker API Execution Bridge',
        desc: 'Low-latency bridge connecting TradingView webhooks or Python engines with Indian (Zerodha, Angel, Fyers) and Global/Crypto brokers.',
        icon: 'fas fa-bolt',
      },
      {
        title: 'Master-Child Copy Trading Infrastructure',
        desc: 'Scale single trades to hundreds of client investor accounts simultaneously with proportional lot-sizing and latency compensation.',
        icon: 'fas fa-users-gear',
      },
      {
        title: 'AI News/Sentiment Bots & Risk Kill-Switch Engine',
        desc: 'Real-time NLP sentiment filters paired with automated capital drawdown protection (Kill-Switch) to protect accounts.',
        icon: 'fas fa-shield-virus',
      },
    ],
    features: [
      {
        title: 'Ultra-Low Latency Execution Engine',
        desc: 'Async event loop architecture designed for sub-100ms order placement and confirmation tracking.',
      },
      {
        title: 'Automated Slippage & Spread Protection',
        desc: 'Smart order routing algorithms that prevent fills during high-impact news spikes or illiquid market books.',
      },
      {
        title: 'Comprehensive Historical Backtesting & Monte Carlo',
        desc: 'Validate strategy robust performance over tick data and multi-year market cycles before capital deployment.',
      },
    ],
    techStack: ['Python', 'FastAPI', 'PineScript', 'WebSockets', 'Redis', 'Zerodha Kite', 'Interactive Brokers', 'Binance API'],
    metrics: [
      { value: '< 80ms', label: 'Execution Latency' },
      { value: '99.99%', label: 'Bridge Reliability' },
      { value: '150+', label: 'Strategies Deployed' },
    ],
  },

  'web-saas-development': {
    slug: 'web-saas-development',
    number: '05',
    title: 'Next-Gen Web & SaaS Development',
    tagline: 'High-conversion websites, AI-native SaaS products, and progressive web applications built for speed.',
    badge: 'Web & SaaS',
    icon: 'fas fa-globe',
    iconColor: 'icon-green',
    metaTitle: 'Next-Gen Web & Micro-SaaS MVP Development Company | SapCod',
    metaDesc: 'AI-native web applications, PWAs, e-commerce, and rapid micro-SaaS MVP development with modern Next.js and high-conversion architecture.',
    overview: 'We build high-performance web applications that convert traffic into loyal customers. Leveraging Next.js App Router, TypeScript, and modern headless architectures, our platforms load in milliseconds and deliver delightful user journeys.',
    subServices: [
      {
        title: 'AI-Native Web Applications & PWAs',
        desc: 'Interactive, app-like experiences accessible right in the browser with offline caching and blazing speed.',
        icon: 'fas fa-layer-group',
      },
      {
        title: 'Micro-SaaS MVP Rapid Development',
        desc: 'From concept to revenue-generating SaaS product in 4-6 weeks with integrated billing, auth, and analytics.',
        icon: 'fas fa-rocket',
      },
      {
        title: 'Conversion-Engineered E-Commerce & Portals',
        desc: 'High-load digital storefronts and B2B portals designed with ultra-streamlined checkout funnels.',
        icon: 'fas fa-cart-shopping',
      },
    ],
    features: [
      {
        title: 'Perfect 100 Google Lighthouse Core Web Vitals',
        desc: 'Optimized server-side rendering, responsive images, and minimal JavaScript payloads for instant loads.',
      },
      {
        title: 'Enterprise RBAC & Multi-Tenant Infrastructure',
        desc: 'Secure tenant isolation, role-based controls, and seamless team workspace management.',
      },
      {
        title: 'Global Edge Caching & Scalability',
        desc: 'Deployed on edge networks ensuring sub-second response times worldwide.',
      },
    ],
    techStack: ['Next.js 15', 'React 19', 'TypeScript', 'Prisma', 'Tailwind/Vanilla CSS', 'PostgreSQL', 'Stripe', 'Vercel/AWS'],
    metrics: [
      { value: '100/100', label: 'Lighthouse Score' },
      { value: '< 1.2s', label: 'First Contentful Paint' },
      { value: '3x', label: 'Conversion Lift' },
    ],
  },

  'digital-marketing-branding': {
    slug: 'digital-marketing-branding',
    number: '06',
    title: 'AI Growth Marketing, GEO & Branding',
    tagline: 'Generative Engine Optimization (GEO), technical SEO, and data-backed performance advertising for rapid growth.',
    badge: 'Growth & Branding',
    icon: 'fas fa-bullhorn',
    iconColor: 'icon-purple',
    metaTitle: 'Generative Engine Optimization (GEO), Technical SEO & Branding | SapCod',
    metaDesc: 'Dominate traditional Google search and AI answer engines (ChatGPT, Perplexity) with Generative Engine Optimization and branding by SapCod.',
    overview: 'Traditional SEO is evolving into Generative Engine Optimization. We engineer your brand authority so that both conventional search engines and modern AI recommendation engines cite your business as the premier authority in your industry.',
    subServices: [
      {
        title: 'Generative Engine Optimization (GEO)',
        desc: 'Optimize your technical footprint, entity graphs, and citations to be recommended by ChatGPT, Perplexity, and Claude.',
        icon: 'fas fa-magnifying-glass-chart',
      },
      {
        title: 'Technical SEO & Programmatic Pages',
        desc: 'Data-driven programmatic location landing pages, structured JSON-LD graphs, and lightning Core Web Vitals.',
        icon: 'fas fa-code',
      },
      {
        title: 'AI-Scalable Brand Identity & Visual Systems',
        desc: 'Comprehensive design guidelines, memorably engineered typography, digital assets, and cohesive visual identities.',
        icon: 'fas fa-palette',
      },
      {
        title: 'Automated High-ROI Performance Ad Funnels',
        desc: 'Multi-channel acquisition strategies across Google Search, Meta, and LinkedIn with automated creative optimization.',
        icon: 'fas fa-chart-pie',
      },
    ],
    features: [
      {
        title: 'Semantic Entity & Knowledge Graph Engineering',
        desc: 'Establish your brand as an authoritative Knowledge Graph entity recognized by AI search engines.',
      },
      {
        title: 'Full Attribution & Conversion Tracking',
        desc: 'Server-side tracking (CAPI) and GA4 funnel modeling ensuring zero attribution blindspots.',
      },
      {
        title: 'Continuous Content Intelligence',
        desc: 'Automated competitive gap analysis identifying high-intent search terms before competitors.',
      },
    ],
    techStack: ['Schema.org', 'Google Tag Manager', 'Semrush', 'OpenAI API', 'GA4 Server-Side', 'Meta CAPI'],
    metrics: [
      { value: '450%', label: 'Average Organic Growth' },
      { value: '#1', label: 'AI Citation Share' },
      { value: '4.8x', label: 'Average ROAS' },
    ],
  },
};

export const SUPPORTED_LOCATIONS = [
  { slug: 'delhi', name: 'Delhi', state: 'Delhi', country: 'India', landmark: 'Connaught Place & South Delhi Tech Hub' },
  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', country: 'India', landmark: 'Bandra-Kurla Complex (BKC) & Nariman Point' },
  { slug: 'bangalore', name: 'Bangalore', state: 'Karnataka', country: 'India', landmark: 'Electronic City & Whitefield Tech Corridor' },
  { slug: 'noida', name: 'Noida', state: 'Uttar Pradesh', country: 'India', landmark: 'Sector 62 IT Zone & Express Way' },
  { slug: 'sarita-vihar', name: 'Sarita Vihar', state: 'Delhi', country: 'India', landmark: 'Mathura Road & South-East Delhi Corporate Hub' },
  { slug: 'dubai', name: 'Dubai', state: 'Dubai', country: 'United Arab Emirates', landmark: 'DIFC & Business Bay Tech Zone' },
  { slug: 'london', name: 'London', state: 'England', country: 'United Kingdom', landmark: 'City of London & Canary Wharf FinTech District' },
  { slug: 'singapore', name: 'Singapore', state: 'Central', country: 'Singapore', landmark: 'Marina Bay & One-North Innovation District' },
  { slug: 'new-york', name: 'New York', state: 'New York', country: 'United States', landmark: 'Manhattan Silicon Alley & Wall Street' },
];
