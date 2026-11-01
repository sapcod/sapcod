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
    tagline: 'Custom business software built for high speed, reliability, and smooth day-to-day operations.',
    badge: 'Enterprise Core',
    icon: 'fas fa-code-branch',
    iconColor: 'icon-blue',
    metaTitle: 'Custom Core Software & Enterprise IT Development | SapCod',
    metaDesc: 'Enterprise custom ERP/CRM, core business engines, legacy modernization, and high-concurrency API middleware by SapCod.',
    overview: 'We build custom business software that powers your daily operations. From bespoke ERP and CRM platforms to high-speed calculation engines and legacy software upgrades, our software runs fast, securely, and reliably without monthly license traps.',
    subServices: [
      {
        title: 'Bespoke ERP & CRM Development',
        desc: 'Custom business management and CRM systems built specifically around your company’s real-world processes.',
        icon: 'fas fa-cubes',
      },
      {
        title: 'Core Business Logic & Calculation Engines',
        desc: 'High-speed computation engines for Fintech, Healthcare, Logistics, and E-commerce with 100% data accuracy.',
        icon: 'fas fa-cogs',
      },
      {
        title: 'Legacy System Modernization',
        desc: 'Safe migration from older PHP or desktop systems to modern, fast cloud applications with zero downtime.',
        icon: 'fas fa-cloud-upload-alt',
      },
      {
        title: 'Custom API & Middleware Connectors',
        desc: 'Direct, reliable connections linking Tally, SAP, Salesforce, payment gateways, and external APIs.',
        icon: 'fas fa-network-wired',
      },
    ],
    features: [
      {
        title: 'Modular & Scalable Architecture',
        desc: 'Clean microservices that handle growing user traffic and heavy workloads smoothly.',
      },
      {
        title: 'Bank-Grade AES-256 Security',
        desc: 'Strict role-based access, encrypted databases, and international security standards.',
      },
      {
        title: 'Guaranteed 99.9% Uptime SLA',
        desc: 'Continuous cloud monitoring, automatic data backups, and quick emergency support.',
      },
    ],
    techStack: ['Node.js', 'Go', 'Python', 'TypeScript', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis'],
    metrics: [
      { value: '99.99%', label: 'System Uptime' },
      { value: '50ms', label: 'Average Response' },
      { value: '100%', label: 'Data Accuracy' },
    ],
  },

  'ai-integration-agents': {
    slug: 'ai-integration-agents',
    number: '02',
    title: 'Applied AI & Autonomous Agents',
    tagline: 'Smart AI assistants, human-like voice bots, and private company search tools that save hundreds of work hours.',
    badge: 'Applied AI',
    icon: 'fas fa-robot',
    iconColor: 'icon-purple',
    metaTitle: 'Applied AI & Autonomous Multi-Agent Development | SapCod',
    metaDesc: 'Deploy custom multi-agent workflows, AI voice bots, enterprise RAG knowledge bases, and computer vision with SapCod AI engineering.',
    overview: 'Transform repetitive manual tasks with practical artificial intelligence. We build smart AI customer assistants, autonomous research agents, human-like voice calling bots, and private document search engines that work 24/7.',
    subServices: [
      {
        title: 'Autonomous Multi-Agent Systems',
        desc: 'Collaborative AI agents that conduct research, analyze data, and complete multi-step tasks independently.',
        icon: 'fas fa-brain',
      },
      {
        title: 'AI Conversational Voice Bots',
        desc: 'Natural, human-like voice calling agents that answer customer questions, qualify leads, and book meetings.',
        icon: 'fas fa-microphone-lines',
      },
      {
        title: 'Private Enterprise Knowledge Search',
        desc: 'Secure AI search over your company’s internal PDFs, policies, and contracts with complete privacy.',
        icon: 'fas fa-database',
      },
      {
        title: 'Intelligent Document & Invoice Scanner',
        desc: 'Instant data extraction from invoices, receipts, identity documents, and business forms with zero errors.',
        icon: 'fas fa-eye',
      },
    ],
    features: [
      {
        title: 'Works with Top AI Models & Private Cloud',
        desc: 'Flexible setup with Claude, OpenAI, Gemini, or private local models hosted on your own server.',
      },
      {
        title: 'Strict Factual Guardrails',
        desc: 'Built-in verification safeguards so the AI only provides accurate, verified business facts.',
      },
      {
        title: '100% Private Data Protection',
        desc: 'Zero data retention. Your proprietary business information is never used to train public models.',
      },
    ],
    techStack: ['Python', 'LangChain', 'LangGraph', 'FastAPI', 'pgvector', 'ChromaDB', 'Whisper', 'Docker'],
    metrics: [
      { value: '10x', label: 'Operational Speed' },
      { value: '< 500ms', label: 'Voice Response' },
      { value: '99%', label: 'Document Accuracy' },
    ],
  },

  'workflow-automation': {
    slug: 'workflow-automation',
    number: '03',
    title: 'Business Process & Workflow Automation',
    tagline: 'Eliminate repetitive manual busywork with reliable automated pipelines connecting all your tools.',
    badge: 'Workflow Automation',
    icon: 'fas fa-sitemap',
    iconColor: 'icon-green',
    metaTitle: 'Business Process & Workflow Automation (n8n, Make, Python) | SapCod',
    metaDesc: 'End-to-end workflow automation, n8n/Make orchestration, and automated lead funnels for modern enterprises by SapCod.',
    overview: 'Connect disjointed software tools into smooth, automated workflows. We build reliable automation pipelines that route incoming leads, trigger accounting tasks, send instant notifications, and handle handoffs without manual effort.',
    subServices: [
      {
        title: 'End-to-End Business Automation',
        desc: 'Custom workflows built on self-hosted n8n or Python to connect all your business tools together.',
        icon: 'fas fa-arrows-split-up-and-left',
      },
      {
        title: 'Instant Lead Capture & Follow-up Funnels',
        desc: 'Capture leads from web forms, WhatsApp, or ads and send immediate personalized replies and CRM updates.',
        icon: 'fas fa-envelope-open-text',
      },
      {
        title: 'Automated Invoicing & Operations Workflows',
        desc: 'Instant invoice creation, payment status tracking, contractor onboarding, and automated report generation.',
        icon: 'fas fa-file-invoice-dollar',
      },
    ],
    features: [
      {
        title: 'Zero Monthly SaaS Software Fees',
        desc: 'Hosted on your private cloud server so you never pay expensive per-task monthly bills.',
      },
      {
        title: 'Self-Healing Error Recovery',
        desc: 'Automatic retry systems that handle temporary network or API drops with zero lost data.',
      },
      {
        title: 'Live Workflow Health Dashboard',
        desc: 'Easily monitor execution history, time saved, and system status from a single clear dashboard.',
      },
    ],
    techStack: ['n8n', 'Python', 'Make', 'Redis', 'Webhooks', 'REST APIs', 'PostgreSQL', 'Docker'],
    metrics: [
      { value: '80%', label: 'Manual Time Saved' },
      { value: 'Zero', label: 'Data Sync Delays' },
      { value: '24/7', label: 'Automated Operations' },
    ],
  },

  'auto-trading-strategy': {
    slug: 'auto-trading-strategy',
    number: '04',
    title: 'FinTech & Algorithmic Trading Suite',
    tagline: 'Automated trading software, low-latency broker bridges, and built-in capital protection.',
    badge: 'Algorithmic Trading',
    icon: 'fas fa-chart-line',
    iconColor: 'icon-blue',
    metaTitle: 'Algorithmic Trading Strategy & Multi-Broker API Bridge | SapCod',
    metaDesc: 'Custom algorithmic trading strategy coding (Python, PineScript, AFL), multi-broker API execution bridges, copy trading, and risk guardians.',
    overview: 'Deploy algorithmic trading strategies with speed and precision. We build reliable execution bridges that connect your trading indicators directly to broker APIs, execute orders in milliseconds, copy trades across accounts, and safeguard your capital.',
    subServices: [
      {
        title: 'Custom Strategy Coding & Quant Rules',
        desc: 'Turn your trading rules and indicators into automated algorithms in Python, PineScript, or AFL.',
        icon: 'fas fa-laptop-code',
      },
      {
        title: 'Multi-Broker API Execution Bridge',
        desc: 'Fast, automated order execution connecting TradingView alerts or Python scripts to your broker accounts.',
        icon: 'fas fa-bolt',
      },
      {
        title: 'Master-Child Multi-Account Copy Trading',
        desc: 'Mirror trades from one master account across multiple investor accounts simultaneously with custom lot sizes.',
        icon: 'fas fa-users-gear',
      },
      {
        title: 'Risk Guardian & Capital Kill-Switch',
        desc: 'Automated equity protection that closes positions and locks trading if daily loss limits are reached.',
        icon: 'fas fa-shield-virus',
      },
    ],
    features: [
      {
        title: 'Sub-80ms Low-Latency Execution',
        desc: 'Optimized speed so your orders fill quickly at the intended market price without delays.',
      },
      {
        title: 'Slippage & News Volatility Protection',
        desc: 'Smart execution filters that avoid trading during volatile market spikes or wide spreads.',
      },
      {
        title: 'Realistic Backtesting & Paper Trading',
        desc: 'Verify strategy performance over years of historical tick data before trading real capital.',
      },
    ],
    techStack: ['Python', 'FastAPI', 'PineScript', 'WebSockets', 'Redis', 'Zerodha Kite', 'Interactive Brokers', 'Binance API'],
    metrics: [
      { value: '< 80ms', label: 'Execution Speed' },
      { value: '99.99%', label: 'Bridge Reliability' },
      { value: '150+', label: 'Strategies Deployed' },
    ],
  },

  'web-saas-development': {
    slug: 'web-saas-development',
    number: '05',
    title: 'Next-Gen Web & SaaS Development',
    tagline: 'High-converting websites and SaaS platforms built for fast loading, clean design, and rapid growth.',
    badge: 'Web & SaaS',
    icon: 'fas fa-globe',
    iconColor: 'icon-green',
    metaTitle: 'Next-Gen Web & Micro-SaaS MVP Development Company | SapCod',
    metaDesc: 'AI-native web applications, PWAs, e-commerce, and rapid micro-SaaS MVP development with modern Next.js and high-conversion architecture.',
    overview: 'We build fast, beautiful web applications that turn visitors into happy customers. Using Next.js 15, React 19, and clean modern code, our applications load in milliseconds, look sharp on mobile and desktop, and scale effortlessly.',
    subServices: [
      {
        title: 'Modern Web Applications & PWAs',
        desc: 'Interactive, fast web apps that work smoothly on phones, tablets, and desktops with offline support.',
        icon: 'fas fa-layer-group',
      },
      {
        title: 'Micro-SaaS MVP Rapid Development',
        desc: 'Launch a complete SaaS product in 3 to 5 weeks with user login, subscription billing, and admin panels.',
        icon: 'fas fa-rocket',
      },
      {
        title: 'High-Converting E-Commerce & Client Portals',
        desc: 'Online stores and private client portals designed for easy navigation, fast checkout, and high sales.',
        icon: 'fas fa-cart-shopping',
      },
    ],
    features: [
      {
        title: 'Near-Instant Loading & Top Google Score',
        desc: 'Optimized page load speeds with near 100 Google Lighthouse scores for smooth user experiences.',
      },
      {
        title: 'Secure User Accounts & Permissions',
        desc: 'Reliable user signup, password reset, team workspaces, and role-based access management.',
      },
      {
        title: 'Global Fast Cloud Hosting',
        desc: 'Worldwide edge content delivery ensuring lightning-fast load times for users in any country.',
      },
    ],
    techStack: ['Next.js 15', 'React 19', 'TypeScript', 'Prisma', 'Tailwind/Vanilla CSS', 'PostgreSQL', 'Stripe', 'Vercel/AWS'],
    metrics: [
      { value: '100/100', label: 'Lighthouse Score' },
      { value: '< 1.2s', label: 'Page Load Speed' },
      { value: '3x', label: 'Conversion Boost' },
    ],
  },

  'digital-marketing-branding': {
    slug: 'digital-marketing-branding',
    number: '06',
    title: 'AI Growth Marketing, GEO & Branding',
    tagline: 'Generative Engine Optimization (GEO), technical SEO, and modern brand design that brings qualified customers.',
    badge: 'Growth & Branding',
    icon: 'fas fa-bullhorn',
    iconColor: 'icon-purple',
    metaTitle: 'Generative Engine Optimization (GEO), Technical SEO & Branding | SapCod',
    metaDesc: 'Dominate traditional Google search and AI answer engines (ChatGPT, Perplexity) with Generative Engine Optimization and branding by SapCod.',
    overview: 'Search is changing with AI. We help your business get found not just on Google search, but also recommended by AI engines like ChatGPT and Perplexity, paired with cohesive brand design that builds customer trust.',
    subServices: [
      {
        title: 'Generative Engine Optimization (GEO)',
        desc: 'Optimize your online profile and citations so ChatGPT, Perplexity, and Claude recommend your business.',
        icon: 'fas fa-magnifying-glass-chart',
      },
      {
        title: 'Technical SEO & Search Landing Pages',
        desc: 'High-ranking location landing pages, structured data schemas, and speed optimization for Google rankings.',
        icon: 'fas fa-code',
      },
      {
        title: 'Modern Brand Identity & Visual Design',
        desc: 'Distinctive logo design, clean typography, brand guidelines, and visual assets that make an impact.',
        icon: 'fas fa-palette',
      },
      {
        title: 'High-ROI Ad Funnels & Persuasive Copy',
        desc: 'Targeted ad campaigns on Google, Meta, and LinkedIn paired with clear copy that converts traffic into leads.',
        icon: 'fas fa-chart-pie',
      },
    ],
    features: [
      {
        title: 'AI Knowledge Graph Citations',
        desc: 'Positions your business as a recognized, trustworthy authority across both AI and traditional search.',
      },
      {
        title: 'Accurate Analytics & Lead Tracking',
        desc: 'Clean server-side tracking so you can clearly see which campaigns and pages generate real revenue.',
      },
      {
        title: 'Continuous Growth Insights',
        desc: 'Monthly performance reports and continuous optimizations to keep your lead flow consistent.',
      },
    ],
    techStack: ['Schema.org', 'Google Tag Manager', 'Semrush', 'OpenAI API', 'GA4 Server-Side', 'Meta CAPI'],
    metrics: [
      { value: '450%', label: 'Organic Traffic Lift' },
      { value: '#1', label: 'AI Recommendation Share' },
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
