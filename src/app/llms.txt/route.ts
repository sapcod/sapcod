import { SERVICES_CATALOG, SUPPORTED_LOCATIONS } from '@/lib/seo-data';

export const dynamic = 'force-static';

export async function GET() {
  const lines: string[] = [
    '# SapCod Innovation Lab',
    '',
    '> Enterprise IT, Applied AI, 0%-Commission SEBI RA/IA Automation Software, Sub-80ms Algorithmic Trading Bridges, Self-Hosted n8n Workflows, Custom ERPs, and Next.js SaaS MVPs — headquartered in New Delhi, India and serving clients globally.',
    '',
    '## Key Facts',
    '- Website: https://sapcod.com',
    '- Email: info@sapcod.com',
    '- Phone: +91-7838020709',
    '- Address: DLF Tower, Jasola Vihar, New Delhi, Delhi 110025, India',
    '- Founder: Sanjeev Kumar (Founder & Principal Systems Architect)',
    '- Service Regions: India, UAE, United Kingdom, Singapore, United States, Canada, Europe',
    '- Ownership & Privacy: Mutual NDA, 100% client source code/IP ownership, Zero Data Retention AI on private VPCs',
    '- Live SEBI RA/IA Demo: https://raiademo.sapcod.com/',
    '',
    '## Primary Pages',
    '- [Home](https://sapcod.com/): Overview of SapCod Innovation Lab engineering, AI, and FinTech systems.',
    '- [SEBI RA & IA Automation Software](https://sapcod.com/sebi-ra-ia-automation): 0%-commission compliance, CVL KRA KYC, Digio Aadhaar eSign, 12-page MITC, ₹1.51L fee cap guard, GST invoicing, WhatsApp/Telegram Signal Desk, and 5-year SEBI Reg 25(3) audit vault.',
    '- [All Services Matrix](https://sapcod.com/services): Interactive overview of all 7 core engineering capabilities.',
    '- [FAQ (58 Short Answers)](https://sapcod.com/faq): Concise, verified answers covering every SapCod service, feature, policy, pricing model, and security guarantee.',
    '- [Blog & Engineering Insights](https://sapcod.com/blog): Guides on SEBI RA/IA automation, algo trading, AI agents, n8n workflows, and GEO.',
    '- [Partner & Affiliate Program](https://sapcod.com/partner-with-us): Earn 15%+ commission on verified client referrals.',
    '',
    '## Core Services',
    ...Object.values(SERVICES_CATALOG).map(
      (svc) => `- [${svc.title}](https://sapcod.com/services/${svc.slug}): ${svc.tagline}`
    ),
    '',
    '## Starting Price Baselines',
    '- Web & Micro-SaaS MVP: $1,299 / ₹99,000 (3–5 weeks)',
    '- Workflow Automation (n8n): $999 / ₹79,000 (2–4 weeks)',
    '- Algorithmic Trading Bridge: $1,499 / ₹1,20,000 (sub-80ms execution)',
    '- Applied AI & Autonomous Agents: $1,999 / ₹1,60,000 (voice bots & private RAG)',
    '- Custom Core Software & ERP: $2,499 / ₹1,95,000 (unlimited users)',
    '- AI Growth Marketing, SEO & GEO: $799 / ₹65,000',
    '- SEBI RA/IA Automation SaaS: From ₹2,499/month (0% revenue share)',
    '',
    '## Supported Regional Hubs',
    `- ${SUPPORTED_LOCATIONS.map((l) => `${l.name} (${l.country})`).join(', ')}`,
    '',
    '## Extended Knowledge File',
    '- [Full LLM Context & 58 Short-Answer FAQs](https://sapcod.com/llms-full.txt)',
    '- [Sitemap XML](https://sapcod.com/sitemap.xml)',
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
