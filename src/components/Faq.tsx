'use client';

import React, { useState } from 'react';

interface FaqProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

interface FaqItem {
  id: number;
  category: 'services' | 'ai-trading' | 'pricing-process' | 'security-support';
  icon: string;
  iconClass: string;
  question: string;
  answer: string;
}

const FAQ_DATA: FaqItem[] = [
  {
    id: 1,
    category: 'services',
    icon: 'fas fa-globe',
    iconClass: 'qc-blue',
    question: 'What tech stack does SapCod use for Web & SaaS MVPs, and what is the typical turnaround?',
    answer:
      'We engineer production-grade Web applications and micro-SaaS MVPs using Next.js 15 (App Router), TypeScript, Tailwind CSS, Prisma ORM, and high-concurrency Node.js/PostgreSQL microservices. A complete, launch-ready MVP—including JWT/OAuth authentication, database schema, payment gateways (Stripe/Razorpay), and responsive administrative dashboards—is typically delivered in 3 to 5 weeks with live progress tracking in your Client Portal.',
  },
  {
    id: 2,
    category: 'ai-trading',
    icon: 'fas fa-robot',
    iconClass: 'qc-green',
    question: 'How do your autonomous AI agents and private RAG systems protect proprietary business data?',
    answer:
      'We enforce strict zero-data-retention enterprise standards. Our applied AI systems leverage self-hosted vector databases (Pinecone, Qdrant, pgvector) and private LLM inference endpoints. Your internal documentation, customer communications, and proprietary algorithms are never utilized for model training by third parties. Workflows execute securely inside sandboxed LangGraph and CrewAI execution environments.',
  },
  {
    id: 3,
    category: 'ai-trading',
    icon: 'fas fa-chart-line',
    iconClass: 'qc-purple',
    question: 'Which stock and crypto brokers do your algorithmic trading bridges support, and how is risk managed?',
    answer:
      'Our algorithmic execution engines connect directly with leading Indian brokers (Zerodha Kite Connect, AngelOne SmartAPI, Fyers, Upstox) and global venues (Interactive Brokers, Binance, Bybit, MT5). Every deployment incorporates an automated Hardware-Grade Risk Guardian with real-time Kill-Switch triggers, maximum daily drawdown tripwires, slippage protection, and master-child multi-account copy trading.',
  },
  {
    id: 4,
    category: 'pricing-process',
    icon: 'fas fa-coins',
    iconClass: 'qc-amber',
    question: 'How does your basic service pricing work, and are there any hidden fees?',
    answer:
      'Our baseline starting prices (e.g. $1,299 / ₹99,000 for Core Software & Web MVPs, $1,599 / ₹1,25,000 for Algo Trading Bridges, and $1,799 / ₹1,40,000 for Applied AI) are transparently published and managed live by our administrators. Projects operate under milestone-based billing (typically 30% initiation, 40% milestone delivery, 30% final signoff) with zero hidden maintenance fees or recurring surprises.',
  },
  {
    id: 5,
    category: 'services',
    icon: 'fas fa-code',
    iconClass: 'qc-blue',
    question: 'Can SapCod modernize our legacy software or ERP without causing business downtime?',
    answer:
      'Yes. We specialize in non-disruptive modernization using the strangler-fig migration pattern. We decouple legacy monolithic systems (legacy PHP, ASP.NET, Java) into modern microservices, high-performance REST/GraphQL APIs, and modular database architectures. Dual-write telemetry and shadow-testing ensure 100% operational continuity and zero data loss throughout the cutover.',
  },
  {
    id: 6,
    category: 'services',
    icon: 'fas fa-sitemap',
    iconClass: 'qc-rose',
    question: 'How does your business workflow automation connect our existing CRM, accounting, and communication tools?',
    answer:
      'We architect self-healing automation pipelines using self-hosted n8n, Make, and custom Python microservices. These pipelines orchestrate automated data handshakes between your CRM (HubSpot, Salesforce), accounting systems (Tally Prime, QuickBooks, Zoho Books), communication channels (Slack, Microsoft Teams, automated email alerts), and SQL databases with auto-retry webhooks and real-time failure alerts.',
  },
  {
    id: 7,
    category: 'services',
    icon: 'fas fa-magnifying-glass-chart',
    iconClass: 'qc-green',
    question: 'What is Generative Engine Optimization (GEO) and how does it differ from traditional SEO?',
    answer:
      'While traditional SEO optimizes for search engine rankings on Google, Generative Engine Optimization (GEO) specifically structures your digital presence to be cited and recommended by generative AI engines like Perplexity, ChatGPT Search, Claude, and Google Gemini. We embed deep JSON-LD entity graphs, citation authority clusters, and semantic technical schemas that position your brand as an authoritative industry source.',
  },
  {
    id: 8,
    category: 'pricing-process',
    icon: 'fas fa-calendar-check',
    iconClass: 'qc-purple',
    question: 'Why is there a limit of 5 consultation appointments per day, and how do international timezones work?',
    answer:
      'To provide undivided architectural attention and deep technical discovery, our senior engineering leads accept a strict maximum of 5 strategy appointments per day in Indian Standard Time (IST). Our booking engine automatically converts slots into your local timezone (EST, PST, GMT, CET, GST, SGT) with instant calendar invitations and Google Meet credentials.',
  },
  {
    id: 9,
    category: 'security-support',
    icon: 'fas fa-layer-group',
    iconClass: 'qc-blue',
    question: 'How does the SapCod Client Portal work during project development?',
    answer:
      'Upon project initiation, you receive secure credentials to our Unified Client Portal. Inside, you can track real-time milestone progress percentages, inspect task deliverables, review code releases, view contractual documentation and invoices, and collaborate with your assigned engineering team with full transparency.',
  },
  {
    id: 10,
    category: 'security-support',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-amber',
    question: 'Who owns the source code, models, and intellectual property after project completion?',
    answer:
      'You do. We operate under strict mutual Non-Disclosure Agreements (NDAs). Upon final payment for agreed project milestones, 100% of all bespoke source code, proprietary algorithms, database schemas, and intellectual property belong exclusively to your organization, documented in a formal Master Services Agreement (MSA).',
  },
  {
    id: 11,
    category: 'security-support',
    icon: 'fas fa-headset',
    iconClass: 'qc-rose',
    question: 'What support and SLA guarantees do you provide after product launch?',
    answer:
      'Every project includes a 60-day complimentary bug warranty. For continuous enterprise reliability, we provide Annual Maintenance Contracts (AMC) featuring guaranteed 99.9% uptime SLAs, 24/7 server infrastructure telemetry, regular dependency security patches, and a guaranteed 2-hour priority emergency escalation response via our Support Portal.',
  },
  {
    id: 12,
    category: 'pricing-process',
    icon: 'fas fa-file-invoice-dollar',
    iconClass: 'qc-green',
    question: 'How quickly can I receive an official technical scope and cost estimate?',
    answer:
      'Submit your technical requirements through our interactive Quote Request modal or schedule a 1-on-1 consultation call. Our automated AI Brief Engine analyzes your tech stack and feature requirements immediately, and our solutions architects deliver a detailed architecture blueprint, sprint breakdown, and fixed-price quote within 24 business hours.',
  },
];

export default function Faq({ onOpenAppointment, onOpenQuote }: FaqProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openItemIds, setOpenItemIds] = useState<number[]>([1]);

  const toggleItem = (id: number) => {
    if (openItemIds.includes(id)) {
      setOpenItemIds(openItemIds.filter((item) => item !== id));
    } else {
      setOpenItemIds([...openItemIds, id]);
    }
  };

  const filteredFaqs = FAQ_DATA.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryCount = (category: string) => {
    if (category === 'all') return FAQ_DATA.length;
    return FAQ_DATA.filter((i) => i.category === category).length;
  };

  return (
    <section className="sapcod-faq-v2" id="faq">
      <div className="container">
        {/* Header */}
        <div className="faq-v2-header">
          <div className="faq-v2-chip">
            <i className="fas fa-terminal"></i> // 04 TECHNICAL FREQUENTLY ASKED QUESTIONS
          </div>
          <h2 className="faq-v2-title">
            Engineering &amp; Engagement <span className="t-grad">FAQ</span>
          </h2>
          <p className="faq-v2-subtitle">
            Direct clarity on production delivery cycles, broker bridge latency, intellectual property ownership, and client portal governance.
          </p>
        </div>

        {/* Search Bar */}
        <div className="faq-v2-search-wrap">
          <input
            type="text"
            className="faq-v2-search"
            placeholder="Search questions... (e.g. trading, pricing, AI, SLA, timeline, IP)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <i className="fas fa-search faq-v2-search-icon"></i>
        </div>

        {/* Category Pills */}
        <div className="faq-v2-categories">
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            <i className="fas fa-th-large"></i> All Questions
            <span className="cat-count">{getCategoryCount('all')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'services' ? 'active' : ''}`}
            onClick={() => setActiveCategory('services')}
          >
            <i className="fas fa-code"></i> Web &amp; Core Software
            <span className="cat-count">{getCategoryCount('services')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'ai-trading' ? 'active' : ''}`}
            onClick={() => setActiveCategory('ai-trading')}
          >
            <i className="fas fa-robot"></i> AI &amp; Algo Trading
            <span className="cat-count">{getCategoryCount('ai-trading')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'pricing-process' ? 'active' : ''}`}
            onClick={() => setActiveCategory('pricing-process')}
          >
            <i className="fas fa-coins"></i> Pricing &amp; Booking
            <span className="cat-count">{getCategoryCount('pricing-process')}</span>
          </button>
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'security-support' ? 'active' : ''}`}
            onClick={() => setActiveCategory('security-support')}
          >
            <i className="fas fa-shield-alt"></i> Security &amp; Portal SLA
            <span className="cat-count">{getCategoryCount('security-support')}</span>
          </button>
        </div>

        {/* No Results Fallback */}
        {filteredFaqs.length === 0 && (
          <div className="faq-v2-no-results" style={{ display: 'block' }}>
            <p>
              🔍 No questions found matching &quot;{searchQuery}&quot;. Have a specific technical
              requirement?{' '}
              <button
                type="button"
                onClick={onOpenAppointment}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0066ff',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Schedule an appointment with our team
              </button>
              .
            </p>
          </div>
        )}

        {/* Two Column Layout */}
        <div className="faq-v2-main">
          {/* Left: Accordion List */}
          <div className="faq-v2-list">
            {filteredFaqs.map((faq) => {
              const isOpen = openItemIds.includes(faq.id);
              return (
                <div
                  key={faq.id}
                  className={`faq-v2-item revealed ${isOpen ? 'active' : ''}`}
                  data-category={faq.category}
                >
                  <div className="faq-v2-question" onClick={() => toggleItem(faq.id)}>
                    <div className="faq-v2-question-left">
                      <div className={`faq-v2-q-icon ${faq.iconClass}`}>
                        <i className={faq.icon}></i>
                      </div>
                      <h3>{faq.question}</h3>
                    </div>
                    <div className="faq-v2-toggle">
                      <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`}></i>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="faq-v2-answer" style={{ display: 'block' }}>
                      <div className="faq-v2-answer-inner">
                        <p>{faq.answer}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Support Card (WhatsApp & direct phone removed, replaced by appointment & quote) */}
          <div className="faq-v2-support-card">
            <div className="faq-v2-support-icon">
              <i className="fas fa-headset"></i>
            </div>
            <h3>Still Have Questions?</h3>
            <p>
              Can&apos;t find what you&apos;re looking for? Our solutions architecture team is ready
              to help you with personalized technical blueprints and project roadmaps.
            </p>

            <div className="faq-v2-quick-contact">
              {/* Option 1: Schedule 1-on-1 Consultation */}
              <button
                type="button"
                className="faq-v2-contact-option"
                style={{
                  width: '100%',
                  background: 'rgba(51, 153, 102, 0.08)',
                  border: '1px solid rgba(51, 153, 102, 0.25)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={onOpenAppointment}
              >
                <div className="co-icon ci-green" style={{ background: '#339966', color: '#fff' }}>
                  <i className="fas fa-calendar-check"></i>
                </div>
                <div className="co-info">
                  <h4>Schedule Strategy Call</h4>
                  <span>Pick from 5 daily slots in your timezone</span>
                </div>
              </button>

              {/* Option 2: Get Instant Project Quote */}
              <button
                type="button"
                className="faq-v2-contact-option"
                style={{
                  width: '100%',
                  background: 'rgba(0, 102, 255, 0.08)',
                  border: '1px solid rgba(0, 102, 255, 0.25)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={onOpenQuote}
              >
                <div className="co-icon ci-blue" style={{ background: '#0066ff', color: '#fff' }}>
                  <i className="fas fa-file-invoice"></i>
                </div>
                <div className="co-info">
                  <h4>Request Project Quote</h4>
                  <span>Automated AI brief &amp; sprint estimation</span>
                </div>
              </button>

              {/* Option 3: Official Inquiries Email */}
              <a href="mailto:info@sapcod.com" className="faq-v2-contact-option">
                <div className="co-icon ci-email">
                  <i className="fas fa-envelope"></i>
                </div>
                <div className="co-info">
                  <h4>Email Engineering Lead</h4>
                  <span>info@sapcod.com</span>
                </div>
              </a>
            </div>

            <div className="faq-v2-support-badge">
              <i className="fas fa-bolt"></i>
              <span>Average Response Time: &lt; 2 Hours</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
