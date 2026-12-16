import type { BlogPost } from '@prisma/client';
import prisma from '@/lib/prisma';

export const BLOG_CATEGORIES = [
  'SEBI RA/IA',
  'Algo Trading',
  'AI & Agents',
  'n8n Automation',
  'SaaS & ERP',
  'Growth & GEO',
] as const;

export const DEFAULT_BLOG_AUTHOR = {
  authorName: 'Sanjeev Kumar',
  authorRole: 'Founder & Principal Architect, SapCod Innovation Lab',
  authorBio:
    'Building 0%-commission SEBI RA/IA automation suites, sub-80ms algorithmic trading bridges, AI voice agents, and custom SaaS systems for Indian & global enterprises.',
  authorImage: '/assets/founder-sanjeev.jpg',
  authorLinkedIn: 'https://www.linkedin.com/in/sanjeevukumar/',
};

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export function slugifyTitle(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function calculateReadTime(htmlContent: string): number {
  const plain = String(htmlContent || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return 1;
  const words = plain.split(' ').length;
  return Math.max(1, Math.ceil(words / 220));
}

export function parseTags(raw: string | string[] | null | undefined): string[] {
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean);
  }
  if (!raw) return [];
  const str = String(raw).trim();
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        return parsed.map((t) => String(t).trim()).filter(Boolean);
      }
    } catch {
      // fall through to comma split
    }
  }
  return str
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

export function serializeTags(raw: string | string[] | null | undefined): string {
  return JSON.stringify(parseTags(raw));
}

export function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

export function extractTocAndInjectAnchors(html: string): {
  processedHtml: string;
  toc: TocHeading[];
} {
  const toc: TocHeading[] = [];
  const usedIds = new Map<string, number>();

  const processedHtml = String(html || '').replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_full, levelStr: string, attrs: string, innerHtml: string) => {
      const level = Number(levelStr) === 3 ? 3 : 2;
      const plainText = decodeHtmlEntities(innerHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
      if (!plainText) return _full;

      const existingIdMatch = attrs.match(/\sid=["']([^"']+)["']/i);
      let id = existingIdMatch ? existingIdMatch[1] : slugifyTitle(plainText) || `section-${toc.length + 1}`;

      const count = usedIds.get(id) || 0;
      usedIds.set(id, count + 1);
      if (count > 0 && !existingIdMatch) {
        id = `${id}-${count + 1}`;
      }

      toc.push({ id, text: plainText, level });

      if (existingIdMatch) {
        return `<h${level}${attrs}>${innerHtml}</h${level}>`;
      }
      return `<h${level}${attrs} id="${id}">${innerHtml}</h${level}>`;
    }
  );

  return { processedHtml, toc };
}

let seededOnce = false;

export function getDefaultBlogSeedPosts(): BlogPost[] {
  const now = new Date('2026-12-16T00:00:00.000Z');
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  return [
    {
      id: 'default-blog-sebi-ra-ia',
      title: 'How SEBI RAs & IAs Can Automate Onboarding, KYC & 5-Year Audit Trails With 0% Commission',
      slug: 'sebi-ra-ia-automation-0-percent-commission-guide',
      excerpt:
        'Stop losing 10–25% of your advisory revenue to third-party platforms. Learn how to own your SEBI RA/IA tech stack with CVL KRA, Digio Aadhaar eSign, WhatsApp/Telegram alerts, and SHA-256 audit vaults.',
      bannerImage: '/assets/sapcod-founder-banner.jpg',
      bannerAlt: 'SEBI RA and IA Compliance Automation Architecture by SapCod',
      category: 'SEBI RA/IA',
      tags: JSON.stringify(['SEBI RA', 'CVL KRA', 'Digio eSign', 'Audit Vault', '0% Commission']),
      readTime: 6,
      status: 'PUBLISHED',
      views: 412,
      publishedAt: daysAgo(2),
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
      canonicalUrl: null,
      ogImage: null,
      noIndex: false,
      ...DEFAULT_BLOG_AUTHOR,
      metaTitle: 'SEBI RA/IA Automation Software (0% Revenue Share) | SapCod',
      metaDescription:
        'Automate CVL KRA, Digio Aadhaar eSign, WhatsApp/Telegram trade alerts & 5-year SHA-256 SEBI audit trails with 0% commission.',
      keywords: 'SEBI RA automation software, CVL KRA Digio eSign, 0% commission RA platform, SEBI audit trail',
      content: `
<h2>Why Third-Party Advisory Platforms Drain Your Margins</h2>
<p>Most independent SEBI Registered Research Analysts (RAs) and Investment Advisers (IAs) start by using aggregator apps that charge 15% to 25% revenue share on every subscription. At ₹10 Lakhs monthly recurring revenue, you give away ₹1.5–₹2.5 Lakhs every single month while never truly owning your client data or brand experience.</p>
<blockquote>Owning your compliance and delivery infrastructure turns recurring SaaS/commission leakage into permanent equity and higher net margins.</blockquote>

<h2>The 4 Mandatory Pillars of Automated SEBI Compliance</h2>
<h3>1. Hard-Locked CVL KRA &amp; Digio Aadhaar eSign</h3>
<p>Before a subscriber ever sees a research call or enters a paid Telegram/WhatsApp broadcast, your system should automatically verify PAN/KRA status and capture a timestamped Digio Aadhaar eSign on your Terms &amp; Most Important Terms and Conditions (MITC).</p>
<h3>2. 5-Year Tamper-Proof SHA-256 Audit Vault</h3>
<p>Under SEBI Reg 25(3), every research rationale, recommendation timestamp, client consent, and invoice must be preserved for at least 5 years. Storing immutable SHA-256 hashes alongside PDF snapshots makes SEBI inspections effortless.</p>

<h2>Automated WhatsApp &amp; Telegram Trade Dispatch</h2>
<p>Once compliance checks pass, analysts publish a research call once inside the SapCod RA Console—and the system dispatches formatted alerts simultaneously to paid Telegram channels, official WhatsApp Cloud API lists, and the client portal with automatic Annexure E disclosures.</p>

<h3>Key ROI Impact for Growing RAs</h3>
<ul>
  <li><strong>0% Revenue Share:</strong> Keep 100% of your Razorpay or Cashfree collections.</li>
  <li><strong>Zero Manual KYC Chasing:</strong> Automated onboarding links verify KRA &amp; eSign in under 90 seconds.</li>
  <li><strong>Audit-Ready Exports:</strong> Download complete client-wise compliance packs in one click.</li>
</ul>
`,
    },
    {
      id: 'default-blog-algo-trading',
      title: 'Sub-80ms Algo Trading Architecture in India: Avoiding Slippage & Naked Option Legs',
      slug: 'sub-80ms-algo-trading-architecture-india-risk-kill-switch',
      excerpt:
        'Why 90% of no-code trading bots fail during expiry volatility—and how institutional Python execution engines with self-healing WebSockets and MTM kill-switches protect your capital.',
      bannerImage: '/assets/sapcod-founder-banner.jpg',
      bannerAlt: 'Low-Latency Algorithmic Trading Execution Engine on AWS Mumbai',
      category: 'Algo Trading',
      tags: JSON.stringify(['Algo Trading', 'Zerodha Kite', 'Dhan API', 'Risk Kill-Switch', 'Python']),
      readTime: 5,
      status: 'PUBLISHED',
      views: 328,
      publishedAt: daysAgo(5),
      createdAt: daysAgo(5),
      updatedAt: daysAgo(5),
      canonicalUrl: null,
      ogImage: null,
      noIndex: false,
      ...DEFAULT_BLOG_AUTHOR,
      metaTitle: 'Sub-80ms Algo Trading Architecture & Risk Kill-Switch | SapCod',
      metaDescription:
        'Learn how to engineer sub-80ms Python algo trading bots with Zerodha/Dhan APIs, self-healing WebSockets & automated MTM kill-switches.',
      keywords: 'algo trading architecture India, TradingView to Zerodha bridge, risk kill switch algo',
      content: `
<h2>The Hidden Cost of 2-Second No-Code Delays</h2>
<p>During BankNifty or Nifty expiry spikes, a 1.5 to 3-second delay on shared cloud no-code platforms easily costs 8–15 points of slippage per lot. Over 200 trades a year, latency silently erodes the entire statistical edge of an otherwise profitable strategy.</p>

<h2>Designing a Self-Healing Order Execution Engine</h2>
<h3>1. AWS Mumbai (ap-south-1) Static IP Deployment</h3>
<p>Deploying your Python/FastAPI engine in AWS Mumbai places your execution server milliseconds away from Indian broker gateways while complying with Static IP algo standards.</p>
<h3>2. Partial-Fill &amp; Naked-Leg Protection</h3>
<p>Multi-leg option strategies (straddles, strangles, iron condors) must never leave an unhedged short leg open if one leg is rejected or partially filled. Our state machine reconciles order books via WebSocket ticks and executes instant fallback hedges.</p>

<h2>Multi-Layer MTM Risk Kill-Switch</h2>
<p>Every production trading system needs hard-coded capital protection independent of the strategy signal:</p>
<ul>
  <li><strong>Max Daily MTM Loss Lock:</strong> Automatically squares off all open positions and disables new entries if daily drawdown hits your threshold.</li>
  <li><strong>Trailing Profit Lock:</strong> Protects intraday gains once MTM crosses a target milestone.</li>
  <li><strong>1-Click Telegram / Web Panic Exit:</strong> Instant manual override from your mobile phone anytime.</li>
</ul>
`,
    },
    {
      id: 'default-blog-n8n-vs-zapier',
      title: 'Self-Hosted n8n vs Zapier in 2026: How Indian Businesses Save ₹3L+/Year on Automation',
      slug: 'self-hosted-n8n-vs-zapier-india-business-automation',
      excerpt:
        'Stop paying per-task SaaS taxes as your leads scale. Discover how self-hosted n8n + Python pipelines connect Meta Ads, WhatsApp Cloud API, Razorpay, CRMs, and Tally Prime with zero task limits.',
      bannerImage: '/assets/sapcod-founder-banner.jpg',
      bannerAlt: 'Self-Hosted n8n Workflow Automation Connecting WhatsApp CRM and Tally',
      category: 'n8n Automation',
      tags: JSON.stringify(['n8n', 'WhatsApp Cloud API', 'Tally Prime', 'Razorpay', 'Workflow Automation']),
      readTime: 4,
      status: 'PUBLISHED',
      views: 274,
      publishedAt: daysAgo(9),
      createdAt: daysAgo(9),
      updatedAt: daysAgo(9),
      canonicalUrl: null,
      ogImage: null,
      noIndex: false,
      ...DEFAULT_BLOG_AUTHOR,
      metaTitle: 'Self-Hosted n8n vs Zapier: Save ₹3L+/Year on Automation | SapCod',
      metaDescription:
        'Replace expensive Zapier task limits with self-hosted n8n & Python pipelines for Meta leads, WhatsApp Cloud API, Razorpay & Tally Prime.',
      keywords: 'self-hosted n8n India, Zapier alternative India, WhatsApp CRM Tally automation',
      content: `
<h2>Why Per-Task SaaS Automation Breaks at Scale</h2>
<p>When a business runs Meta or Google lead ads alongside WhatsApp follow-ups and invoice syncs, a single customer journey can consume 12 to 20 tasks. On Zapier or Make.com, scaling to 5,000 leads a month quickly pushes bills to ₹25,000–₹45,000 every month.</p>

<h2>The Self-Hosted n8n + Python Blueprint</h2>
<h3>Instant 10-Second Lead Qualification</h3>
<p>Instead of dumping Meta or IndiaMART leads into a spreadsheet, self-hosted n8n captures the webhook instantly, qualifies the prospect on WhatsApp Cloud API, scores intent using an LLM, and assigns the hot lead to your sales team.</p>
<h3>Automated Razorpay-to-Tally Reconciliation</h3>
<p>Every successful Razorpay or UPI payment triggers automatic GST invoice generation, emails the PDF to the client, sends a WhatsApp receipt, and syncs the voucher entry to Tally Prime or Zoho Books without manual copy-paste.</p>
`,
    },
  ];
}

export async function ensureDefaultBlogsSeeded(): Promise<void> {
  if (seededOnce) return;
  try {
    const count = await prisma.blogPost.count();
    if (count > 0) {
      seededOnce = true;
      return;
    }

    const seedData = getDefaultBlogSeedPosts().map(({ id: _id, createdAt: _c, updatedAt: _u, ...rest }) => rest);

    await prisma.blogPost.createMany({
      data: seedData,
    });
    seededOnce = true;
  } catch (err) {
    console.warn('Blog default seed skipped:', err);
  }
}
