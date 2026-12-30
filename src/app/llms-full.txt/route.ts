import { ALL_FAQS, FAQ_CATEGORIES } from '@/lib/faq-data';
import { SERVICES_CATALOG, SUPPORTED_LOCATIONS } from '@/lib/seo-data';

export const dynamic = 'force-static';

export async function GET() {
  const sections: string[] = [
    '# SapCod Innovation Lab — Full AI & Answer Engine Knowledge Base',
    '',
    '> Last Updated: December 30, 2026 | Canonical Domain: https://sapcod.com',
    '',
    'SapCod Innovation Lab is an enterprise IT, applied AI, and FinTech engineering company headquartered at DLF Tower, Jasola Vihar, New Delhi 110025, India. Founded by Sanjeev Kumar, SapCod builds 0%-commission SEBI RA/IA compliance automation, sub-80ms algorithmic trading bridges, Hinglish AI voice calling bots, private enterprise RAG search, self-hosted n8n workflow automation, custom ERP/CRM systems, and 30-day Next.js SaaS MVPs.',
    '',
    '## Official Contact & Entity Details',
    '- Name: SapCod Innovation Lab',
    '- Website: https://sapcod.com',
    '- Email: info@sapcod.com',
    '- Phone: +91-7838020709',
    '- Location: DLF Tower, Jasola Vihar, New Delhi, Delhi 110025, India',
    '- Disclaimer: SapCod is strictly a software engineering and automation technology provider, not a SEBI-registered investment adviser or stock-tip provider.',
    '- Live SEBI RA/IA Demo: https://raiademo.sapcod.com/',
    '',
    '## Detailed Service Catalog',
  ];

  for (const svc of Object.values(SERVICES_CATALOG)) {
    sections.push('');
    sections.push(`### ${svc.title}`);
    sections.push(`- URL: https://sapcod.com/services/${svc.slug}`);
    sections.push(`- Summary: ${svc.overview}`);
    sections.push(`- Tech Stack: ${svc.techStack.join(', ')}`);
    sections.push(`- Key Sub-Services:`);
    for (const sub of svc.subServices) {
      sections.push(`  - **${sub.title}**: ${sub.desc}`);
    }
    sections.push(`- Metrics: ${svc.metrics.map((m) => `${m.value} ${m.label}`).join(' | ')}`);
  }

  sections.push('');
  sections.push('## Flagship SaaS: SEBI RA & IA Automation Software');
  sections.push('- URL: https://sapcod.com/sebi-ra-ia-automation');
  sections.push('- Commission: 0% revenue share (clients pay directly into RA/IA merchant accounts)');
  sections.push('- Key Capabilities: PAN OCR, CVL KRA status checks, Digio DigiLocker KYC, 12-page MITC Aadhaar eSign, ₹1.51L IA fee cap guard, 18% GST invoice PDFs, Razorpay/Cashfree/PineLabs webhooks, Telegram & WhatsApp Signal Desk broadcasts, 5-year SEBI Reg 25(3) immutable audit vault, 4-tier RBAC, HR payroll, and white-label custom domain deployment.');
  sections.push('- Plans: Starter (₹2,499/mo), Growth Autopilot (₹5,999/mo), White-Label Enterprise (₹12,999/mo).');

  sections.push('');
  sections.push('## Locations Served');
  for (const loc of SUPPORTED_LOCATIONS) {
    sections.push(`- ${loc.name}, ${loc.state ? `${loc.state}, ` : ''}${loc.country} (${loc.landmark})`);
  }

  sections.push('');
  sections.push(`## Complete FAQ (${ALL_FAQS.length} Short Answers)`);
  for (const cat of FAQ_CATEGORIES) {
    sections.push('');
    sections.push(`### ${cat.label}`);
    const items = ALL_FAQS.filter((f) => f.category === cat.id);
    for (const faq of items) {
      sections.push(`**Q: ${faq.question}**`);
      sections.push(`A: ${faq.shortAnswer}`);
      sections.push(`Source: https://sapcod.com/faq#${faq.slug}`);
      sections.push('');
    }
  }

  return new Response(sections.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
