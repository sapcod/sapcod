// Centralized Knowledge Base & AI Agent Context for SapCod AI OS

export interface KnowledgeItem {
  category: 'COMPANY' | 'SERVICE' | 'PRICING' | 'TECH_STACK' | 'POLICY' | 'FAQ';
  title: string;
  content: string;
  tags: string[];
}

export const SAPCOD_KNOWLEDGE_BASE: KnowledgeItem[] = [
  {
    category: 'COMPANY',
    title: 'About SapCod Innovation Lab',
    content: `SapCod Innovation Lab (www.sapcod.com) is an enterprise software engineering and AI automation firm. Brand Tagline: "Innovate • Build • Transform". We engineer production-grade web SaaS platforms, cross-platform mobile apps (Flutter/React Native), algorithmic trading bots, automated workflow pipelines (n8n/AI agents), and cloud infrastructure with 99.9% uptime SLA. Official contact: info@sapcod.com.`,
    tags: ['about', 'company', 'tagline', 'location', 'contact', 'sla'],
  },
  {
    category: 'SERVICE',
    title: 'Custom Core Software & Enterprise Architecture',
    content: `High-concurrency microservices, robust relational & NoSQL databases, scalable APIs, and modern distributed systems. Starting from $1,499 (₹1,25,000) with milestone-based delivery in 4-8 weeks.`,
    tags: ['software', 'enterprise', 'backend', 'api', 'microservices'],
  },
  {
    category: 'SERVICE',
    title: 'Next-Gen Web & Micro-SaaS MVP Development',
    content: `Engineered using Next.js 15, React 19, Tailwind CSS, Stripe / Razorpay dual payment gateways, multi-tenant RBAC auth, 100/100 Core Web Vitals, and edge deployment. Package starts from $1,299 (₹99,000). Delivery timeline: 3-5 weeks.`,
    tags: ['web', 'saas', 'nextjs', 'react', 'mvp', 'ecommerce'],
  },
  {
    category: 'SERVICE',
    title: 'Cross-Platform Mobile App Engineering',
    content: `Flutter and React Native native-speed mobile applications with offline-first local SQLite sync, push notifications, and App Store / Google Play submission. Package starts from $1,499 (₹1,15,000). Timeline: 4-6 weeks.`,
    tags: ['mobile', 'flutter', 'react native', 'ios', 'android', 'app'],
  },
  {
    category: 'SERVICE',
    title: 'AI Multi-Agent & Autonomous Workflow Pipelines',
    content: `Custom autonomous business agents, LLM integrations (OpenAI / Gemini / Claude), self-hosted n8n workflows, CRM automation, WhatsApp Business automation, and document extraction. Starts from $999 (₹79,000). Timeline: 2-4 weeks.`,
    tags: ['ai', 'agents', 'automation', 'n8n', 'workflow', 'whatsapp', 'bot'],
  },
  {
    category: 'SERVICE',
    title: 'Algorithmic Trading & FinTech Protocol Engineering',
    content: `Low-latency automated trading bots (Zerodha, AngelOne, Interactive Brokers, Crypto), backtesting engines, and risk management modules. Starts from $1,999 (₹1,65,000).`,
    tags: ['trading', 'algo', 'fintech', 'zerodha', 'angelone', 'crypto'],
  },
  {
    category: 'POLICY',
    title: 'Mutual NDA & Intellectual Property Ownership',
    content: `SapCod executes a strict cryptographic Mutual Non-Disclosure Agreement (NDA) with all clients before project kickoff. 100% of bespoke source code, architecture, and IP transfer unconditionally to the client upon milestone settlement.`,
    tags: ['nda', 'security', 'ip', 'ownership', 'copyright', 'contract'],
  },
  {
    category: 'POLICY',
    title: 'Support Warranty & Post-Launch Guarantee',
    content: `Every production launch includes 30 days of complimentary bug-fixing, patch support, and 99.9% uptime SLA monitoring. Extended AMC support is available 24/7.`,
    tags: ['warranty', 'guarantee', 'support', 'sla', 'amc'],
  },
  {
    category: 'FAQ',
    title: 'How does the project process work at SapCod?',
    content: `1. Consultation & RFQ: Share your requirements via chat, quote form, or book a 1-on-1 meeting.
2. Architecture & Proposal: We deliver a detailed milestone proposal within 24 hours.
3. Mutual NDA & Kickoff: Execution of legal NDA and Phase 1 milestone.
4. Sprint Delivery & Client Portal: Track real-time progress, staging preview, and task board inside your Client Portal.
5. Production Launch & 30-Day Warranty.`,
    tags: ['process', 'how it works', 'steps', 'timeline', 'quote'],
  },
];

/**
 * Retrieve relevant knowledge items based on visitor query
 */
export function queryKnowledgeBase(query: string): string {
  const q = query.toLowerCase();
  const matched = SAPCOD_KNOWLEDGE_BASE.filter((item) => {
    return (
      item.tags.some((t) => q.includes(t)) ||
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q)
    );
  });

  const selected = matched.length > 0 ? matched : SAPCOD_KNOWLEDGE_BASE.slice(0, 4);

  return selected
    .map((item) => `[${item.category}] ${item.title}:\n${item.content}`)
    .join('\n\n');
}

