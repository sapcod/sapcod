'use client';

import React, { useState } from 'react';

interface FaqProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

interface FaqItem {
  id: number;
  category: 'sebi-ra-ia' | 'services' | 'ai-trading' | 'pricing-process' | 'security-support';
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
      'We build production-ready Web apps and SaaS MVPs using Next.js 15, TypeScript, React 19, Prisma ORM, and high-performance Node.js/PostgreSQL services. A standard launch-ready MVP—including user login, database setup, payment gateways (Stripe or Razorpay), and admin dashboards—is typically delivered in 3 to 5 weeks with live progress tracking in your Client Portal.',
  },
  {
    id: 2,
    category: 'ai-trading',
    icon: 'fas fa-robot',
    iconClass: 'qc-green',
    question: 'How do your autonomous AI agents and private RAG systems protect proprietary business data?',
    answer:
      'We enforce strict zero-data-retention privacy standards. Our AI systems use private, self-hosted vector databases and isolated cloud instances. Your confidential business documents, client chats, and proprietary data are never shared with public models or used for third-party AI training. All workflows run safely in secure, sandboxed environments.',
  },
  {
    id: 3,
    category: 'ai-trading',
    icon: 'fas fa-chart-line',
    iconClass: 'qc-purple',
    question: 'Which stock and crypto brokers do your algorithmic trading bridges support, and how is risk managed?',
    answer:
      'Our trading engines connect directly with leading Indian brokers (Zerodha Kite Connect, AngelOne SmartAPI, Fyers, Upstox, Dhan) and global platforms (Interactive Brokers, Binance, Bybit, MT5). Every setup includes an automated Risk Guardian with real-time Kill-Switch triggers, maximum daily loss limits, slippage protection, and multi-account copy trading.',
  },
  {
    id: 4,
    category: 'pricing-process',
    icon: 'fas fa-coins',
    iconClass: 'qc-amber',
    question: 'How does your basic service pricing work, and are there any hidden fees?',
    answer:
      'Our starting baseline prices (e.g. $1,299 / ₹99,000 for Web MVPs, $1,499 / ₹1,20,000 for Algo Trading Bridges, and $1,999 / ₹1,60,000 for Applied AI) are clearly published and managed by our administrators. We work on milestone-based billing (such as 30% kickoff, 40% milestone delivery, 30% final sign-off) with 100% full transparency and zero hidden fees.',
  },
  {
    id: 5,
    category: 'services',
    icon: 'fas fa-code',
    iconClass: 'qc-blue',
    question: 'Can SapCod modernize our legacy software or ERP without causing business downtime?',
    answer:
      'Yes! We specialize in safe, zero-downtime modernization. We update older software (such as legacy PHP, ASP.NET, or older Java systems) into fast, modern cloud microservices. Real-time data synchronization ensures your day-to-day business operations run smoothly without interruption while the new platform is tested and launched.',
  },
  {
    id: 6,
    category: 'services',
    icon: 'fas fa-sitemap',
    iconClass: 'qc-rose',
    question: 'How does your business workflow automation connect our existing CRM, accounting, and communication tools?',
    answer:
      'We build reliable automation pipelines using self-hosted n8n and custom Python services. These connect your CRM (HubSpot, Salesforce, Zoho), accounting software (Tally, QuickBooks, Zoho Books), and communication channels (Slack, WhatsApp, email) so data updates automatically between tools with zero manual copy-pasting.',
  },
  {
    id: 7,
    category: 'services',
    icon: 'fas fa-magnifying-glass-chart',
    iconClass: 'qc-green',
    question: 'What is Generative Engine Optimization (GEO) and how does it differ from traditional SEO?',
    answer:
      'While traditional SEO aims for rankings on Google search result pages, Generative Engine Optimization (GEO) structures your business data so AI engines like ChatGPT, Perplexity, Claude, and Google Gemini cite and recommend your brand when people ask questions about your industry.',
  },
  {
    id: 8,
    category: 'pricing-process',
    icon: 'fas fa-calendar-check',
    iconClass: 'qc-purple',
    question: 'Why is there a limit of 5 consultation appointments per day, and how do international timezones work?',
    answer:
      'To provide deep technical focus and undivided attention to every project, our senior engineering leads accept a maximum of 5 strategy calls per day. Our booking calendar automatically converts meeting slots into your local timezone (EST, PST, GMT, CET, GST, SGT, IST) with instant Google Meet calendar invitations.',
  },
  {
    id: 9,
    category: 'security-support',
    icon: 'fas fa-layer-group',
    iconClass: 'qc-blue',
    question: 'How does the SapCod Client Portal work during project development?',
    answer:
      'When your project begins, you receive secure login credentials to your dedicated Client Portal. Inside, you can see live milestone completion percentages, review task deliverables, inspect code releases, view invoices, and communicate directly with your engineering team with full transparency.',
  },
  {
    id: 10,
    category: 'security-support',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-amber',
    question: 'Who owns the source code, models, and intellectual property after project completion?',
    answer:
      'You own 100% of everything. We sign a strict mutual Non-Disclosure Agreement (NDA) before starting. Upon milestone completion, all source code, database architectures, proprietary logic, and digital assets belong exclusively to your organization.',
  },
  {
    id: 11,
    category: 'security-support',
    icon: 'fas fa-headset',
    iconClass: 'qc-rose',
    question: 'What support and SLA guarantees do you provide after product launch?',
    answer:
      'Every project includes a 30 to 60-day complimentary post-launch bug warranty. For continuous peace of mind, we offer ongoing maintenance plans featuring guaranteed 99.9% uptime SLAs, 24/7 server monitoring, regular security updates, and priority emergency response via our Support Portal.',
  },
  {
    id: 12,
    category: 'pricing-process',
    icon: 'fas fa-file-invoice-dollar',
    iconClass: 'qc-green',
    question: 'How quickly can I receive an official technical scope and cost estimate?',
    answer:
      'You can submit your requirements through our interactive Quote Request form or schedule a 1-on-1 discovery call. Our solutions architects analyze your needs and provide a clear roadmap, sprint breakdown, and tailored cost estimate within 24 business hours.',
  },
  {
    id: 13,
    category: 'pricing-process',
    icon: 'fas fa-sliders',
    iconClass: 'qc-blue',
    question: 'Are your pricing and delivery schedules flexible, or are they rigidly fixed?',
    answer:
      'Our pricing and timelines are 100% flexible. The rates and turnaround times shown on our website are baseline starting points. Because every business has unique goals, feature scope, and integrations, we calculate a tailored milestone quote specifically for your needs. We adapt our deliverables to fit your exact budget comfortably with zero rigid constraints.',
  },
  {
    id: 14,
    category: 'pricing-process',
    icon: 'fas fa-bolt',
    iconClass: 'qc-amber',
    question: 'Can SapCod deliver on an urgent basis if we have an immediate launch deadline?',
    answer:
      'Yes, absolutely! We understand that pressing investor meetings, product launches, or market windows sometimes require fast turnarounds. For priority projects, we assign dedicated fast-track sprint teams to deliver on an urgent basis—often shipping functional MVPs in 10 to 14 days without cutting corners on security or code quality. Simply let us know your deadline during consultation.',
  },
  {
    id: 15,
    category: 'services',
    icon: 'fas fa-rotate',
    iconClass: 'qc-green',
    question: 'What happens if our project scope or requirements change mid-way through development?',
    answer:
      'We work in agile sprints designed for adaptability. If your business requirements evolve or user feedback reveals new opportunities mid-project, we discuss changes collaboratively and re-prioritize your development backlog. We adjust sprint tasks transparently so your software always moves in the direction that delivers the highest business value.',
  },
  {
    id: 16,
    category: 'security-support',
    icon: 'fas fa-globe-americas',
    iconClass: 'qc-purple',
    question: 'How does SapCod work with international clients across different countries and timezones?',
    answer:
      'We collaborate smoothly with clients across the United States, United Kingdom, Canada, Europe, UAE, Singapore, and Australia. We communicate in clear, simple English without confusing jargon. Our team schedules regular updates in your working hours, provides 24/7 progress tracking through our Client Portal, and supports global invoicing in both USD ($) and INR (₹).',
  },
  {
    id: 17,
    category: 'sebi-ra-ia',
    icon: 'fas fa-fingerprint',
    iconClass: 'qc-blue',
    question: 'What does SapCod’s SEBI RA / IA Automation Software include for KYC and client onboarding?',
    answer:
      'Our SEBI RA / IA Automation platform streamlines compliant onboarding end-to-end with instant PAN OCR and live verification, CVL KRA status checks, Digio DigiLocker KYC, automated 12-page MITC agreement generation with Aadhaar eSign, and built-in ₹1.51L IA fee cap enforcement—eliminating manual paperwork.',
  },
  {
    id: 18,
    category: 'sebi-ra-ia',
    icon: 'fas fa-file-shield',
    iconClass: 'qc-green',
    question: 'How does the platform handle SEBI Reg 25(3) audits and inspections?',
    answer:
      'It includes a dedicated SEBI Reg 25(3) Audit Center with 1-click 8-folder Excel audit exports, a 5-year immutable research archive, staff NISM certification tracking, personal trade checks, and a monthly SEBI complaint board—keeping you inspection-ready at all times.',
  },
  {
    id: 19,
    category: 'sebi-ra-ia',
    icon: 'fas fa-tower-broadcast',
    iconClass: 'qc-purple',
    question: 'How does the Real-Time Signal Desk & Client Portal work for advisory delivery?',
    answer:
      'The Real-Time Signal Desk broadcasts market tips simultaneously to Telegram and your branded Client Portal. It supports partial profit/loss booking, maintains a live verified P&L ledger, provides a client trade journal, and includes plan pause controls.',
  },
  {
    id: 20,
    category: 'sebi-ra-ia',
    icon: 'fas fa-file-invoice-dollar',
    iconClass: 'qc-amber',
    question: 'Does the SEBI RA / IA platform support 18% GST invoicing and Indian payment gateways?',
    answer:
      'Yes. It integrates Cashfree, PineLabs, and Bank Wire for automated payment link dispatch with full webhook success/failure logs, and automatically generates 18% GST tax invoice PDFs in 3 customizable templates.',
  },
  {
    id: 21,
    category: 'sebi-ra-ia',
    icon: 'fas fa-filter-circle-dollar',
    iconClass: 'qc-rose',
    question: 'How does Lead Growth, 5-Day Trial Automation, and Ads Tracking work?',
    answer:
      'You get a high-conversion SEBI Lead CRM with level-wise round-robin lead distribution, automated 5-day compliant trial workflows, AI voice follow-ups, and Meta & Google Ads Server CAPI tracking to measure exact ROI on your ad spend.',
  },
  {
    id: 22,
    category: 'sebi-ra-ia',
    icon: 'fas fa-sitemap',
    iconClass: 'qc-blue',
    question: 'How are team permissions, payroll, and internal support managed?',
    answer:
      'The platform features a 4-tier RBAC staff hierarchy (L1–L4), automated HR payroll and sales commission calculations, internal staff chat, a client support desk with 5MB file sharing, an Email Studio, and an AI Data Analyst.',
  },
  {
    id: 23,
    category: 'sebi-ra-ia',
    icon: 'fas fa-scale-balanced',
    iconClass: 'qc-green',
    question: 'How does the automated ₹1.51L IA Fee Cap Guard work?',
    answer:
      'For SEBI Investment Advisers (IAs), the system automatically tracks cumulative fees collected per client across all plans and invoices, blocking or alerting before any payment crosses the ₹1.51L annual regulatory cap.',
  },
  {
    id: 24,
    category: 'sebi-ra-ia',
    icon: 'fas fa-database',
    iconClass: 'qc-purple',
    question: 'How long are research reports and client records retained?',
    answer:
      'All research reports, call rationales, timestamps, KYC documents, and signed MITC agreements are stored in a 5-year immutable research archive, ensuring full compliance with SEBI record-retention mandates.',
  },
  {
    id: 25,
    category: 'sebi-ra-ia',
    icon: 'fas fa-plug',
    iconClass: 'qc-amber',
    question: 'Which third-party tools integrate out of the box with the SEBI RA / IA platform?',
    answer:
      'It integrates seamlessly with Digio (KYC & Aadhaar eSign), Cashfree & PineLabs, Telegram, WATI WhatsApp, Mailchimp, Google Docs, Google Meet, and Google Keep.',
  },
  {
    id: 26,
    category: 'sebi-ra-ia',
    icon: 'fas fa-shield-halved',
    iconClass: 'qc-rose',
    question: 'Is the SEBI RA / IA software white-labeled and who owns the client data?',
    answer:
      'Yes, it is deployed on your own dedicated cloud infrastructure under your brand name and domain. You retain 100% ownership of all client data, KYC records, research archives, and source code.',
  },
];

export default function Faq({ onOpenAppointment, onOpenQuote }: FaqProps) {
  const [activeCategory, setActiveCategory] = useState<string>('sebi-ra-ia');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openItemIds, setOpenItemIds] = useState<number[]>([17]);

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
            <i className="fas fa-circle-question"></i> Frequently Asked Questions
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
            placeholder="Search questions... (e.g. trading, SEBI RA/IA, pricing, AI, SLA, timeline, IP)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <i className="fas fa-search faq-v2-search-icon"></i>
        </div>

        {/* Category Pills */}
        <div className="faq-v2-categories">
          <button
            type="button"
            className={`faq-v2-cat-pill ${activeCategory === 'sebi-ra-ia' ? 'active' : ''}`}
            onClick={() => setActiveCategory('sebi-ra-ia')}
          >
            <i className="fas fa-file-shield"></i> SEBI RA / IA
            <span className="cat-count">{getCategoryCount('sebi-ra-ia')}</span>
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
                  color: '#0B5D6B',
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
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={onOpenAppointment}
              >
                <div className="co-icon ci-green" style={{ background: '#059669', color: '#fff' }}>
                  <i className="fas fa-calendar-check"></i>
                </div>
                <div className="co-info">
                  <h4 style={{ color: '#0F172A' }}>Schedule Strategy Call</h4>
                  <span style={{ color: '#059669' }}>Pick from 5 daily slots in your timezone</span>
                </div>
              </button>

              {/* Option 2: Get Instant Project Quote */}
              <button
                type="button"
                className="faq-v2-contact-option"
                style={{
                  width: '100%',
                  background: '#E6F7FA',
                  border: '1px solid #45C4D6',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={onOpenQuote}
              >
                <div className="co-icon ci-blue" style={{ background: '#0B5D6B', color: '#fff' }}>
                  <i className="fas fa-file-invoice"></i>
                </div>
                <div className="co-info">
                  <h4 style={{ color: '#0F172A' }}>Request Project Quote</h4>
                  <span style={{ color: '#0B5D6B' }}>Automated AI brief &amp; sprint estimation</span>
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
