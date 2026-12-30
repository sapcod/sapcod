import { promises as fs } from 'fs';
import path from 'path';

export interface PageSeoEntry {
  path: string;
  label: string;
  title: string;
  description: string;
  keywords: string;
  noIndex: boolean;
}

export interface WebsiteCmsConfig {
  siteName: string;
  tagline: string;
  officialEmail: string;
  officialPhone: string;
  officeAddress: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  showClientLogos: boolean;
  showFooterLogos: boolean;
  showWhatsAppWidget: boolean;
  seoPages: PageSeoEntry[];
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'website-cms.json');

export function getDefaultWebsiteCms(): WebsiteCmsConfig {
  return {
    siteName: 'SapCod Innovation Lab',
    tagline: 'Enterprise FinTech, SEBI RA/IA Automation, AI Agents & Custom SaaS',
    officialEmail: 'info@sapcod.com',
    officialPhone: '+91 78380 20709',
    officeAddress: 'DLF Tower, Jasola Vihar, New Delhi, Delhi 110025',
    announcementEnabled: false,
    announcementText: '0%-Commission SEBI RA/IA Automation Suite Live — Try Interactive Demo',
    announcementLink: 'https://raiademo.sapcod.com/',
    showClientLogos: true,
    showFooterLogos: true,
    showWhatsAppWidget: true,
    seoPages: [
      {
        path: '/',
        label: 'Homepage',
        title: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
        description:
          'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
        keywords: 'SapCod Innovation Lab, AI software development India, SEBI RA automation software',
        noIndex: false,
      },
      {
        path: '/sebi-ra-ia-automation',
        label: 'SEBI RA / IA Automation',
        title: 'SEBI RA & IA Automation Software (0% Revenue Share) | SapCod',
        description:
          'Run your SEBI RA/IA business on autopilot with 0% commission. Automated CVL KRA, Digio eSign, WhatsApp/Telegram alerts, AI research reports & 5-year audit vault.',
        keywords: 'SEBI RA automation software, CVL KRA Digio eSign automation, 0% commission RA platform',
        noIndex: false,
      },
      {
        path: '/services/web-saas-development',
        label: 'Web & SaaS Development',
        title: 'Web & SaaS MVP Development Agency (30-Day Launch) | SapCod',
        description:
          'Launch high-converting Next.js websites and revenue-ready SaaS MVPs in 30 days with built-in Razorpay/GST billing, WhatsApp API & 100% source code ownership.',
        keywords: 'SaaS MVP development India, Next.js web development agency Delhi',
        noIndex: false,
      },
      {
        path: '/services/custom-core-software',
        label: 'Custom Core Software & ERP',
        title: 'Custom ERP, CRM & Core Business Software Development | SapCod',
        description:
          'Stop paying per-user SaaS fees. Own custom ERP & CRM software tailored to your workflows with Tally/GST sync, WhatsApp automation & unlimited users.',
        keywords: 'custom ERP development India, bespoke CRM software Delhi',
        noIndex: false,
      },
      {
        path: '/services/ai-integration-agents',
        label: 'Applied AI & Autonomous Agents',
        title: 'Applied AI Agents, Hinglish Voice Bots & Private RAG | SapCod',
        description:
          'Deploy 24/7 autonomous AI agents, sub-500ms Hindi/English AI voice calling bots, WhatsApp AI sales agents & private RAG search on your private VPC.',
        keywords: 'AI voice bot development India, Hinglish AI calling agent, private RAG',
        noIndex: false,
      },
      {
        path: '/services/auto-trading-strategy',
        label: 'FinTech & Algo Trading',
        title: 'Custom Algo Trading & Auto-Trading Strategy Development India | SapCod',
        description:
          'Build sub-80ms Python algo trading bots, TradingView-to-Broker bridges & multi-account execution engines with Risk Kill-Switch.',
        keywords: 'algo trading strategy development India, TradingView to Zerodha bridge',
        noIndex: false,
      },
      {
        path: '/services/workflow-automation',
        label: 'n8n Workflow Automation',
        title: 'n8n Workflow Automation Agency (Zero Zapier Fees) | SapCod',
        description:
          'Eliminate 80% manual busywork with self-hosted n8n & Python automation connecting Meta/IndiaMART leads, WhatsApp Cloud API, CRMs, Razorpay & Tally.',
        keywords: 'n8n workflow automation India, self-hosted n8n agency, Zapier alternative',
        noIndex: false,
      },
      {
        path: '/services/digital-marketing-branding',
        label: 'Digital Marketing & GEO',
        title: 'Performance Branding, High-ROAS Ads & AI Search (GEO) | SapCod',
        description:
          'Build a revenue-generating brand with performance ads, conversion landing pages, AI Search (GEO), and 24/7 WhatsApp/CRM lead funnels.',
        keywords: 'performance marketing agency India, generative engine optimization GEO',
        noIndex: false,
      },
      {
        path: '/faq',
        label: 'FAQ Knowledge Base (58 Q&As)',
        title: 'FAQ — Short Answers on SEBI RA/IA, AI Agents, Algo Trading, SaaS & GEO',
        description:
          'Quick, clear answers to 58 frequently asked questions about SapCod: SEBI RA/IA software, AI voice bots, algo trading, n8n automation, SaaS MVPs, pricing, NDA & partners.',
        keywords: 'SapCod FAQ, SEBI RA software FAQ, algo trading FAQ, GEO vs SEO FAQ',
        noIndex: false,
      },
      {
        path: '/services',
        label: 'All Services Matrix',
        title: 'All Core Services & Live Architecture Matrix | SapCod Innovation Lab',
        description:
          'Explore all 7 SapCod core services: Web & SaaS MVPs, Custom ERP, AI Agents, Algo Trading, SEBI RA/IA Automation, n8n Workflows & GEO Growth.',
        keywords: 'SapCod services, SaaS MVP India, AI agents, SEBI RA automation',
        noIndex: false,
      },
      {
        path: '/partner-with-us',
        label: 'Partner & Affiliate Program',
        title: 'Partner & Affiliate Program | SapCod Innovation Lab',
        description:
          'Join the SapCod Partner & Affiliate Program to earn 15%+ commissions referring clients for SaaS MVPs, AI Agents, Algo Trading & SEBI RA/IA software.',
        keywords: 'SapCod partner program, software affiliate India',
        noIndex: false,
      },
      {
        path: '/blog',
        label: 'Blog & Insights',
        title: 'SapCod Engineering & Growth Insights | AI, SEBI RA, Algo Trading & SaaS Blog',
        description:
          'Read deep-dive engineering guides on 0%-commission SEBI RA/IA automation, sub-80ms algo trading systems, self-hosted n8n workflows & AI growth.',
        keywords: 'SapCod blog, SEBI RA compliance guide, algo trading architecture',
        noIndex: false,
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export async function readWebsiteCms(): Promise<WebsiteCmsConfig> {
  const defaults = getDefaultWebsiteCms();
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      seoPages: Array.isArray(parsed.seoPages) && parsed.seoPages.length > 0 ? parsed.seoPages : defaults.seoPages,
    };
  } catch {
    return defaults;
  }
}

export async function writeWebsiteCms(cfg: WebsiteCmsConfig): Promise<WebsiteCmsConfig> {
  const next = { ...cfg, updatedAt: new Date().toISOString() };
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}
