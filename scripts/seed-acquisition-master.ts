import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

export async function seedAcquisitionMasterData() {
  console.log('Seeding SapCod Client Acquisition Master System data...');

  const passwordHash = await bcrypt.hash('SapCod@2026', 10);

  // 1. Seed Acquisition Users
  const usersToCreate = [
    {
      username: 'superadmin',
      email: 'superadmin@sapcod.com',
      fullName: 'SapCod Super Administrator',
      role: 'SUPER_ADMIN' as const,
      phone: '+919876543210',
    },
    {
      username: 'acqadmin',
      email: 'acqadmin@sapcod.com',
      fullName: 'Acquisition Operations Admin',
      role: 'ACQUISITION_ADMIN' as const,
      phone: '+919876543211',
    },
    {
      username: 'salesmanager',
      email: 'manager@sapcod.com',
      fullName: 'Vikram Malhotra (Sales Manager)',
      role: 'SALES_MANAGER' as const,
      phone: '+919876543212',
    },
    {
      username: 'salesexec',
      email: 'executive@sapcod.com',
      fullName: 'Aman Sharma (Sales Executive)',
      role: 'SALES_EXECUTIVE' as const,
      phone: '+919876543213',
    },
    {
      username: 'viewer',
      email: 'viewer@sapcod.com',
      fullName: 'External Board Viewer',
      role: 'VIEWER' as const,
      phone: '+919876543214',
    },
  ];

  const createdUsers: Record<string, any> = {};

  for (const u of usersToCreate) {
    const existing = await prisma.acquisitionUser.findFirst({
      where: {
        OR: [{ username: u.username }, { email: u.email }],
      },
    });

    if (!existing) {
      const created = await prisma.acquisitionUser.create({
        data: {
          username: u.username,
          email: u.email,
          fullName: u.fullName,
          passwordHash,
          role: u.role,
          phone: u.phone,
          isActive: true,
        },
      });
      createdUsers[u.username] = created;
      console.log(`Created Acquisition User: ${u.username} (${u.role})`);
    } else {
      createdUsers[u.username] = existing;
    }
  }

  // 2. Seed Acquisition Team
  let team = await prisma.acquisitionTeam.findFirst({
    where: { name: 'Alpha Sales Fleet (Pine Script & AI Automation)' },
  });

  if (!team) {
    team = await prisma.acquisitionTeam.create({
      data: {
        name: 'Alpha Sales Fleet (Pine Script & AI Automation)',
        description: 'Core founder-led client acquisition squad targeting India & Global FinTech/Algo Trading markets.',
        managerId: createdUsers['salesmanager']?.id,
      },
    });

    // Assign executive to team
    if (createdUsers['salesexec']?.id) {
      await prisma.acquisitionUser.update({
        where: { id: createdUsers['salesexec'].id },
        data: { teamId: team.id },
      });
    }
    console.log('Created Alpha Sales Fleet team');
  }

  // 3. Seed 30-Day Execution Plan
  const planDays = [
    { day: 1, phase: 'Foundation', action: 'Positioning', deliverable: 'One-page positioning', targetCheck: 'Choose primary offer: Pine Script / TradingView; define ideal customer and project boundaries.' },
    { day: 2, phase: 'Foundation', action: 'LinkedIn profile', deliverable: 'Profile ready', targetCheck: 'Update founder headline, About, services, portfolio link and company page.' },
    { day: 3, phase: 'Foundation', action: 'Demo 1', deliverable: '1 working demo', targetCheck: 'Build a custom indicator demo with clear feature explanation and screenshots.' },
    { day: 4, phase: 'Foundation', action: 'Demo 2', deliverable: '1 strategy case study', targetCheck: 'Build a sample strategy and document assumptions, backtest settings and limitations.' },
    { day: 5, phase: 'Foundation', action: 'Demo 3', deliverable: '1 workflow demo', targetCheck: 'Create a TradingView alert → webhook workflow demo, with safe test endpoint.' },
    { day: 6, phase: 'Foundation', action: 'Website', deliverable: 'Page published', targetCheck: 'Create focused TradingView service page, portfolio section and clear CTA.' },
    { day: 7, phase: 'Foundation', action: 'Prospect list', deliverable: '50 researched prospects', targetCheck: 'Research 30 relevant LinkedIn leads, 10 YouTube channels and 10 businesses.' },
    { day: 8, phase: 'Outreach', action: 'LinkedIn', deliverable: '10 relevant requests', targetCheck: 'Find trading educators, technical analysts, trading coaches and FinTech founders; send tailored requests.' },
    { day: 9, phase: 'Outreach', action: 'YouTube', deliverable: '10 prospects researched', targetCheck: 'Research creators; personalize outreach based on a specific video or trading workflow.' },
    { day: 10, phase: 'Outreach', action: 'Upwork', deliverable: 'Profile + 2–3 proposals if suitable jobs', targetCheck: 'Complete profile and submit tailored proposals only to relevant, legitimate jobs.' },
    { day: 11, phase: 'Outreach', action: 'AI automation', deliverable: '10 researched leads', targetCheck: 'Identify agencies / SMBs with visible repetitive workflows; pitch one relevant automation outcome.' },
    { day: 12, phase: 'Outreach', action: 'Web development', deliverable: '10 researched leads', targetCheck: 'Identify startups / businesses with a clear website or web-app need.' },
    { day: 13, phase: 'Outreach', action: 'Follow-up', deliverable: 'All active leads updated', targetCheck: 'Follow up politely with prior contacts; update CRM and next actions.' },
    { day: 14, phase: 'Review', action: 'Weekly review', deliverable: 'One-page review', targetCheck: 'Review source, replies, qualified conversations, objections and time spent.' },
    { day: 15, phase: 'Outreach', action: 'TradingView campaign', deliverable: '10 tailored messages', targetCheck: 'Contact trading educators and communities with a relevant demo.' },
    { day: 16, phase: 'Outreach', action: 'International campaign', deliverable: '10 relevant prospects', targetCheck: 'Research prospects in USA, UK, UAE and Australia; adapt timing and language.' },
    { day: 17, phase: 'Outreach', action: 'Agency partnerships', deliverable: '10 agency leads', targetCheck: 'Contact digital/software agencies for subcontracting or white-label technical delivery.' },
    { day: 18, phase: 'Outreach', action: 'Web campaign', deliverable: '10 tailored messages', targetCheck: 'Contact founders/business owners with a specific website/app improvement idea.' },
    { day: 19, phase: 'Sales', action: 'Discovery calls', deliverable: 'Record call notes', targetCheck: 'Ask about problem, current workflow, required features, deadline, budget and decision process.' },
    { day: 20, phase: 'Sales', action: 'Proposals', deliverable: '2–4 proposals target', targetCheck: 'Send scoped proposals with deliverables, exclusions, timeline, milestones and price.' },
    { day: 21, phase: 'Sales', action: 'Follow-up', deliverable: 'Every proposal has next step', targetCheck: 'Follow up open proposals and answer technical / commercial questions.' },
    { day: 22, phase: 'Conversion', action: 'Hot lead review', deliverable: 'Hot lead list', targetCheck: 'Prioritize prospects who replied, requested demos, pricing or proposals.' },
    { day: 23, phase: 'Conversion', action: 'Personalized demo', deliverable: '1–2 relevant demos', targetCheck: 'Prepare a small demo for one or two qualified prospects; avoid unpaid full builds.' },
    { day: 24, phase: 'Conversion', action: 'Closing', deliverable: 'Clear decision / next step', targetCheck: 'Discuss scope, timeline, payment milestones and written approval.' },
    { day: 25, phase: 'Partnerships', action: 'Partner outreach', deliverable: '10 partner prospects', targetCheck: 'Contact agencies and educators for referral or white-label relationships.' },
    { day: 26, phase: 'Diversify', action: 'AI + Web campaign', deliverable: 'One secondary offer tested', targetCheck: 'Run a small, separate campaign for one clearly defined AI or web offer.' },
    { day: 27, phase: 'Sales', action: 'Proposal follow-up', deliverable: 'Pipeline cleaned', targetCheck: 'Send concise follow-ups; close or mark stale opportunities accurately.' },
    { day: 28, phase: 'Onboarding', action: 'Onboarding setup', deliverable: 'Ready-to-use onboarding', targetCheck: 'Prepare agreement, scope checklist, kickoff questions, invoice and milestone plan.' },
    { day: 29, phase: 'Review', action: 'Performance analysis', deliverable: 'Next-month decisions', targetCheck: 'Compare channels, response quality, objections, proposal outcomes and spend.' },
    { day: 30, phase: 'Review', action: '30-day review', deliverable: 'Next 30-day plan', targetCheck: 'Review results, retain working channels and set next month\'s activity targets.' },
  ];

  for (const p of planDays) {
    const existingPlan = await prisma.acquisitionPlan.findUnique({
      where: { day: p.day },
    });
    if (!existingPlan) {
      await prisma.acquisitionPlan.create({
        data: {
          day: p.day,
          phase: p.phase,
          action: p.action,
          deliverable: p.deliverable,
          targetCheck: p.targetCheck,
          status: p.day <= 3 ? 'DONE' : p.day === 4 ? 'IN_PROGRESS' : 'NOT_STARTED',
          assignedUserId: createdUsers['salesexec']?.id || createdUsers['superadmin']?.id,
          completedDate: p.day <= 3 ? new Date() : null,
        },
      });
    }
  }
  console.log('Seeded 30-Day Execution Plan');

  // 4. Seed Outreach Templates
  const defaultTemplates = [
    {
      useCase: 'TradingView prospect',
      channel: 'LinkedIn / Email',
      category: 'OUTREACH',
      personalizationReminder: 'Mention one genuine detail from their content; do not imply endorsement.',
      content: `Hi [Name], I came across your [specific post/video/work] about [topic]. I'm reaching out from SapCod Innovation Lab. We build custom TradingView indicators, Pine Script strategies, backtesting tools and alert/webhook workflows. If you're considering a tool tailored to your methodology or community, I can share a short demo relevant to your use case. Would a brief conversation be useful? Best, [Your Name] | SapCod | https://sapcod.com`,
    },
    {
      useCase: 'AI automation prospect',
      channel: 'LinkedIn / Email',
      category: 'OUTREACH',
      personalizationReminder: "Pitch one concrete workflow, not generic 'AI transformation'.",
      content: `Hi [Name], I noticed [specific business process / customer workflow] at [Company]. SapCod helps businesses build AI chatbots, lead capture, CRM integrations and workflow automation. I have one practical idea that may reduce manual steps in [specific process]. Would you be open to a short conversation to see if it is relevant? Best, [Your Name] | SapCod | https://sapcod.com`,
    },
    {
      useCase: 'Agency partnership',
      channel: 'LinkedIn / Email',
      category: 'OUTREACH',
      personalizationReminder: 'Be transparent about solo-founder capacity and availability.',
      content: `Hi [Name], I'm the founder of SapCod Innovation Lab. We provide web development, AI automation, TradingView/Pine Script development and API integrations. I'm looking to connect with agencies that sometimes need dependable technical delivery capacity for client projects. If you use vetted subcontractors or white-label partners, could we explore whether our capabilities fit your workflow? Best, [Your Name] | https://sapcod.com`,
    },
    {
      useCase: 'Follow-up 1',
      channel: 'LinkedIn / Email',
      category: 'FOLLOW_UP',
      personalizationReminder: 'Send after a reasonable interval; one clear next step.',
      content: `Hi [Name], following up on my note about [specific problem / project]. If this is currently a priority, I can share a short relevant demo or ask a couple of questions to understand the requirement. If the timing isn't right, no problem. Best, [Your Name]`,
    },
    {
      useCase: 'Follow-up final',
      channel: 'LinkedIn / Email',
      category: 'FOLLOW_UP',
      personalizationReminder: 'After this, stop follow-ups unless they re-engage.',
      content: `Hi [Name], I'll close the loop here so I don't clutter your inbox. If [specific service] becomes relevant later, feel free to reach out. Wishing you and the team well. Best, [Your Name]`,
    },
    {
      useCase: 'Discovery call opener',
      channel: 'Call / Meeting',
      category: 'DISCOVERY',
      personalizationReminder: 'Qualify fit, budget, decision-maker and timeline before quoting.',
      content: `Thanks for your time. Before suggesting a solution, I'd like to understand the problem and desired outcome. Could you walk me through your current workflow, what isn't working, the must-have features, deadline, budget range and who will approve the project? I'll summarize the scope and send a proposal if we're a good fit.`,
    },
    {
      useCase: 'Proposal email',
      channel: 'Email',
      category: 'PROPOSAL',
      personalizationReminder: 'Never leave scope, price, currency, milestones or exclusions ambiguous.',
      content: `Subject: Proposal for [Project Name] – SapCod Innovation Lab

Hi [Name],

Thanks for discussing [problem]. Based on our conversation, I propose:
1. Objective: [business outcome]
2. Scope: [included features]
3. Exclusions / assumptions: [items not included]
4. Deliverables: [list]
5. Timeline: [milestones and dates]
6. Investment: [price and currency]
7. Payment: [milestones / advance]
8. Support: [period and boundaries]

The work will begin after written approval and the agreed initial payment. Please let me know if you'd like any scope adjustments.

Best regards,
[Your Name]
SapCod Innovation Lab
https://sapcod.com`,
    },
  ];

  for (const t of defaultTemplates) {
    const existing = await prisma.acquisitionTemplate.findFirst({
      where: { useCase: t.useCase },
    });
    if (!existing) {
      await prisma.acquisitionTemplate.create({ data: t });
    }
  }
  console.log('Seeded Outreach Templates');

  // 5. Seed Monthly Budget Categories
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const budgetItems = [
    {
      category: 'Upwork Connects',
      plannedAmount: 1500,
      actualAmount: 320,
      purpose: 'Only for relevant jobs; review each job before spending',
      notes: 'Applied for 4 Pine Script & webhook integration postings',
    },
    {
      category: 'Email / domain / communication',
      plannedAmount: 500,
      actualAmount: 0,
      purpose: 'Only if not already covered',
      notes: 'Covered under existing annual Hostinger infrastructure',
    },
    {
      category: 'Demo / portfolio material',
      plannedAmount: 500,
      actualAmount: 150,
      purpose: 'Hosting, recording or portfolio assets',
      notes: 'Loom screen recording subscription & test endpoints',
    },
    {
      category: 'Essential tools',
      plannedAmount: 500,
      actualAmount: 200,
      purpose: 'Use free tiers first',
      notes: 'TradingView Pro data feed test account',
    },
    {
      category: 'Reserve',
      plannedAmount: 2000,
      actualAmount: 0,
      purpose: 'Keep unspent unless justified',
      notes: 'Contingency capital for high-intent paid outreach',
    },
  ];

  for (const b of budgetItems) {
    const existingBudget = await prisma.acquisitionBudget.findFirst({
      where: { category: b.category, month: currentMonth, year: currentYear },
    });
    if (!existingBudget) {
      await prisma.acquisitionBudget.create({
        data: {
          category: b.category,
          plannedAmount: b.plannedAmount,
          actualAmount: b.actualAmount,
          purpose: b.purpose,
          notes: b.notes,
          month: currentMonth,
          year: currentYear,
        },
      });
    }
  }
  console.log('Seeded Monthly Budget');

  // 6. Seed Discovery Call & Client Onboarding Checklist
  const onboardingQuestions = [
    { stepOrder: 1, stage: 'Discovery', question: 'What business problem are you trying to solve?' },
    { stepOrder: 2, stage: 'Discovery', question: 'What is your current workflow / tool?' },
    { stepOrder: 3, stage: 'Discovery', question: 'Who will use the solution?' },
    { stepOrder: 4, stage: 'Discovery', question: 'What are the must-have features and acceptance criteria?' },
    { stepOrder: 5, stage: 'Discovery', question: 'What is explicitly out of scope?' },
    { stepOrder: 6, stage: 'Discovery', question: 'What is the budget range and currency?' },
    { stepOrder: 7, stage: 'Discovery', question: 'What is the deadline and why?' },
    { stepOrder: 8, stage: 'Discovery', question: 'Who approves the project and payment?' },
    { stepOrder: 9, stage: 'Technical', question: 'Do we have access to required APIs, accounts, data and documentation?' },
    { stepOrder: 10, stage: 'Technical', question: 'Are security, privacy, licensing or platform rules relevant?' },
    { stepOrder: 11, stage: 'Proposal', question: 'Scope, deliverables, assumptions, timeline and milestones documented?' },
    { stepOrder: 12, stage: 'Proposal', question: 'Price, currency, taxes, payment schedule and change requests documented?' },
    { stepOrder: 13, stage: 'Contract', question: 'Written agreement / platform contract accepted?' },
    { stepOrder: 14, stage: 'Payment', question: 'Initial milestone payment received / platform milestone funded?' },
    { stepOrder: 15, stage: 'Kickoff', question: 'Client communication channel and meeting cadence agreed?' },
    { stepOrder: 16, stage: 'Kickoff', question: 'Test environment, access controls and handover process agreed?' },
    { stepOrder: 17, stage: 'Delivery', question: 'Testing, client review, revisions and sign-off criteria agreed?' },
  ];

  const existingOnboardingCount = await prisma.acquisitionOnboarding.count({ where: { leadId: null } });
  if (existingOnboardingCount === 0) {
    for (const q of onboardingQuestions) {
      await prisma.acquisitionOnboarding.create({
        data: {
          leadId: null,
          stepOrder: q.stepOrder,
          stage: q.stage,
          questionOrChecklist: q.question,
          isDone: false,
        },
      });
    }
  }
  console.log('Seeded Master Onboarding Checklist');

  // 7. Seed Initial Leads & Proposals
  const sampleLeads = [
    {
      leadCustomId: 'LEAD-1001',
      name: 'Aditya Deshmukh',
      companyOrChannel: 'AlphaScalp Trading Academy',
      country: 'India',
      prospectType: 'Trading Educator',
      serviceInterest: 'Pine Script / TradingView',
      source: 'YouTube',
      status: 'QUALIFIED' as const,
      profileUrl: 'https://youtube.com/@alphascalp-trading',
      email: 'aditya@alphascalp.in',
      phone: '+919820011223',
      estimatedBudget: 35000,
      firstContacted: new Date(Date.now() - 6 * 86400000),
      lastContacted: new Date(Date.now() - 1 * 86400000),
      nextFollowUp: new Date(Date.now() + 1 * 86400000),
      notes: 'Interested in converting an intraday VWAP + RSI breakout strategy from Python into a clean Pine Script v5 indicator with alert webhooks.',
      painPoint: 'Manual order execution delay causes slippage on Dhan broker.',
    },
    {
      leadCustomId: 'LEAD-1002',
      name: 'David Mitchell',
      companyOrChannel: 'Quantum Prop Capital',
      country: 'United Kingdom',
      prospectType: 'FinTech Founder',
      serviceInterest: 'Pine Script / TradingView',
      source: 'LinkedIn',
      status: 'PROPOSAL_SENT' as const,
      profileUrl: 'https://linkedin.com/in/david-mitchell-quant',
      email: 'd.mitchell@quantumprop.co.uk',
      phone: '+447911123456',
      estimatedBudget: 85000,
      firstContacted: new Date(Date.now() - 10 * 86400000),
      lastContacted: new Date(Date.now() - 2 * 86400000),
      nextFollowUp: new Date(Date.now() + 2 * 86400000),
      notes: 'Needs multi-asset risk parity backtester with webhook relay to broker FIX engine.',
      painPoint: 'Existing TradingView scripts not optimized for v5 performance limits.',
    },
    {
      leadCustomId: 'LEAD-1003',
      name: 'Pooja Narang',
      companyOrChannel: 'Zenith Healthtech',
      country: 'India',
      prospectType: 'Startup Founder',
      serviceInterest: 'AI Automation',
      source: 'Website AI',
      status: 'CONTACTED' as const,
      profileUrl: 'https://zenithhealthtech.com',
      email: 'pooja@zenithhealthtech.com',
      phone: '+919988776655',
      estimatedBudget: 60000,
      firstContacted: new Date(Date.now() - 2 * 86400000),
      lastContacted: new Date(Date.now() - 2 * 86400000),
      nextFollowUp: new Date(Date.now() + 1 * 86400000),
      notes: 'Wants automated patient intake AI WhatsApp bot integrated with Google Sheets and CRM.',
      painPoint: 'Staff spends 4 hours every morning manually qualifying inbound WhatsApp messages.',
    },
    {
      leadCustomId: 'LEAD-1004',
      name: 'Michael Vance',
      companyOrChannel: 'Vance Digital Agency',
      country: 'United States',
      prospectType: 'Agency',
      serviceInterest: 'Web Development',
      source: 'Upwork',
      status: 'NEGOTIATION' as const,
      profileUrl: 'https://upwork.com/agencies/~vancedigital',
      email: 'mvance@vancedigital.io',
      phone: '+14155550198',
      estimatedBudget: 120000,
      firstContacted: new Date(Date.now() - 14 * 86400000),
      lastContacted: new Date(Date.now() - 1 * 86400000),
      nextFollowUp: new Date(Date.now() + 1 * 86400000),
      notes: 'Looking for a reliable white-label development partner for Next.js SaaS MVP platforms.',
      painPoint: 'In-house developers overloaded; needs dependable technical delivery capacity.',
    },
    {
      leadCustomId: 'LEAD-1005',
      name: 'Rohan Joshi',
      companyOrChannel: 'TrendRider Algo Labs',
      country: 'India',
      prospectType: 'Trader',
      serviceInterest: 'Pine Script / TradingView',
      source: 'LinkedIn',
      status: 'WON' as const,
      profileUrl: 'https://linkedin.com/in/rohan-joshi-trader',
      email: 'rohan.j@trendrider.org',
      phone: '+919765432109',
      estimatedBudget: 42000,
      firstContacted: new Date(Date.now() - 20 * 86400000),
      lastContacted: new Date(Date.now() - 3 * 86400000),
      nextFollowUp: null,
      notes: 'Project kicked off: Multi-timeframe EMA Ribbon + Supertrend strategy with automated alert payloads.',
      painPoint: 'Slippage and lack of automated alerts during high-volatility market opens.',
    },
  ];

  for (const l of sampleLeads) {
    const existingLead = await prisma.acquisitionLead.findUnique({
      where: { leadCustomId: l.leadCustomId },
    });
    if (!existingLead) {
      const createdLead = await prisma.acquisitionLead.create({
        data: {
          ...l,
          assignedUserId: createdUsers['salesexec']?.id || createdUsers['superadmin']?.id,
          teamId: team?.id,
        },
      });

      // Add activity
      await prisma.acquisitionLeadActivity.create({
        data: {
          leadId: createdLead.id,
          userId: createdUsers['salesexec']?.id,
          type: 'STATUS_CHANGE',
          title: `Lead added as ${l.status}`,
          description: `Initial prospect recorded via ${l.source} with service interest in ${l.serviceInterest}`,
        },
      });

      // Add follow up if scheduled
      if (l.nextFollowUp) {
        await prisma.acquisitionFollowUp.create({
          data: {
            leadId: createdLead.id,
            userId: createdUsers['salesexec']?.id,
            scheduledDate: l.nextFollowUp,
            status: 'PENDING',
            priority: l.status === 'PROPOSAL_SENT' || l.status === 'NEGOTIATION' ? 'HIGH' : 'MEDIUM',
            notes: `Follow up regarding ${l.serviceInterest} requirement.`,
          },
        });
      }

      // Add proposal if applicable
      if (l.status === 'PROPOSAL_SENT' || l.status === 'NEGOTIATION' || l.status === 'WON') {
        const propId = `PROP-${l.leadCustomId.split('-')[1]}`;
        const existingProp = await prisma.acquisitionProposal.findUnique({ where: { proposalCustomId: propId } });
        if (!existingProp) {
          await prisma.acquisitionProposal.create({
            data: {
              proposalCustomId: propId,
              leadId: createdLead.id,
              authorId: createdUsers['salesmanager']?.id || createdUsers['superadmin']?.id,
              clientOrCompany: l.companyOrChannel || l.name,
              projectName: `${l.serviceInterest} Engineering Architecture`,
              service: l.serviceInterest,
              scopeSummary: l.notes || 'Full technical specification and implementation deliverables.',
              quotedAmount: l.estimatedBudget || 50000,
              currency: 'INR',
              sentDate: new Date(Date.now() - 3 * 86400000),
              validUntil: new Date(Date.now() + 14 * 86400000),
              status: l.status === 'WON' ? 'ACCEPTED' : l.status === 'NEGOTIATION' ? 'NEGOTIATION' : 'SENT',
              nextFollowUp: l.nextFollowUp,
              notes: 'Includes full documentation, test script, and 14 days warranty support.',
            },
          });
        }
      }
    }
  }
  console.log('Seeded Initial Leads & Proposals');

  // 8. Seed Daily Activity Tracker for today and recent days
  const todayStr = new Date().toISOString().split('T')[0];
  const execUser = createdUsers['salesexec'];
  if (execUser) {
    const existingDaily = await prisma.acquisitionDailyActivity.findUnique({
      where: { userId_date: { userId: execUser.id, date: todayStr } },
    });
    if (!existingDaily) {
      await prisma.acquisitionDailyActivity.create({
        data: {
          userId: execUser.id,
          date: todayStr,
          prospectsResearched: 18,
          personalizedMessages: 9,
          followUps: 4,
          replies: 2,
          qualifiedConversations: 1,
          callsMeetings: 1,
          proposalsSent: 1,
          demosContentTasks: 1,
          hoursSpent: 5.5,
          learningNotes: 'TradingView community response is high when showcasing real backtesting code snippets instead of generic promises.',
        },
      });
      console.log('Seeded today daily activity log');
    }
  }

  console.log('SapCod Client Acquisition Master System seeding finished successfully!');
}

// Execute when invoked directly
if (require.main === module) {
  seedAcquisitionMasterData()
    .catch((err) => {
      console.error('Seeding error:', err);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}

