import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SERVICE_TEMPLATES = [
  {
    useCase: 'Web & SaaS MVP Outreach',
    channel: 'LinkedIn / Email',
    category: 'OUTREACH',
    personalizationReminder: 'Reference their product announcement, waitlist page, or current beta release.',
    content: `Hi [Name], I saw your recent update regarding [product/feature]. I lead technical development at SapCod Innovation Lab. We specialize in engineering full-stack Web & Micro-SaaS MVPs on Next.js 15 with integrated authentication, billing (Stripe/Razorpay), and high-conversion UX in 2-4 weeks. If you are looking to fast-track production deployment without burning runway on agency overhead, I'd love to share a 2-minute architectural blueprint. Would a quick chat be useful? Best, [Your Name] | SapCod | https://sapcod.com`,
  },
  {
    useCase: 'Custom Core Software (ERP/CRM) Pitch',
    channel: 'Email / Meeting',
    category: 'OUTREACH',
    personalizationReminder: 'Identify manual bottlenecks in their operations (e.g. multi-spreadsheet reconciliation).',
    content: `Hi [Name], I noticed your team at [Company] manages [operations/logistics/sales]. Many growing firms hit a ceiling juggling 4-5 different SaaS tools or spreadsheets. SapCod engineers custom mission-critical core software—from internal ERPs and inventory tracking to multi-role team dashboards—with 100% data ownership and zero per-seat subscription bloat. Would you be open to seeing a 5-minute sandbox demo of an internal system we deployed? Best, [Your Name] | SapCod | https://sapcod.com`,
  },
  {
    useCase: 'Applied AI & Autonomous Agents Hook',
    channel: 'LinkedIn / Email',
    category: 'OUTREACH',
    personalizationReminder: 'Pitch one specific automated agent workflow, not vague buzzwords.',
    content: `Hi [Name], I came across [Company]'s customer interaction model. We build applied multi-agent AI systems: private document RAG that answers questions strictly from your internal knowledge base without data leakage, 24/7 lead capture agents, and automated voice bots. One workflow we recently implemented saved 18 hours/week in customer onboarding. Would you be open to testing a live interactive AI demo on your own domain? Best, [Your Name] | SapCod | https://sapcod.com`,
  },
  {
    useCase: 'Workflow Automation (n8n/Zapier) Angle',
    channel: 'LinkedIn / Email',
    category: 'OUTREACH',
    personalizationReminder: 'Mention their existing tech stack tools (e.g. HubSpot, Notion, Stripe, Slack).',
    content: `Hi [Name], quick note regarding your workflow at [Company]. We build self-healing webhook automations using n8n and serverless pipelines—connecting your lead forms, payment receipts, CRM updates, and team notifications with automatic error retries. If you have any manual copy-paste workflows slowing down your sales cycle, I can map out an automated pipeline for you in 48 hours. Let me know if that sounds interesting. Best, [Your Name] | SapCod | https://sapcod.com`,
  },
  {
    useCase: 'AI Marketing & GEO Citability Pitch',
    channel: 'Email / LinkedIn',
    category: 'OUTREACH',
    personalizationReminder: 'Check whether their brand currently appears when querying ChatGPT or Perplexity for their category.',
    content: `Hi [Name], traditional Google SEO is shifting fast—more than 40% of tech buyers now discover solutions through AI engines like ChatGPT, Claude, and Perplexity. At SapCod, we help B2B products engineer Generative Engine Optimization (GEO): structured semantic citations, LLMs.txt architecture, and knowledge graph authority that make your brand the recommended answer. Would you like a complimentary 1-page GEO citability audit for [Company]? Best, [Your Name] | SapCod | https://sapcod.com`,
  },
];

async function seedServiceTemplates() {
  console.log('Seeding Service-specific outreach templates...');
  for (const t of SERVICE_TEMPLATES) {
    const existing = await prisma.acquisitionTemplate.findFirst({
      where: { useCase: t.useCase },
    });
    if (!existing) {
      await prisma.acquisitionTemplate.create({
        data: {
          useCase: t.useCase,
          channel: t.channel,
          category: t.category,
          personalizationReminder: t.personalizationReminder,
          content: t.content,
          isDefault: true,
        },
      });
      console.log(`✓ Added template: ${t.useCase}`);
    } else {
      console.log(`- Template exists: ${t.useCase}`);
    }
  }
}

seedServiceTemplates()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

