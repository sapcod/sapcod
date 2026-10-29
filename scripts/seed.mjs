import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting SapCod Database Seeding...');

  const defaultPassword = await bcrypt.hash('Admin@123', 10);
  const clientPassword = await bcrypt.hash('Client@123', 10);

  // 1. Super Admin
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@sapcod.com' },
    update: {},
    create: {
      email: 'superadmin@sapcod.com',
      passwordHash: defaultPassword,
      fullName: 'SapCod Super Administrator',
      role: 'SUPER_ADMIN',
      phone: '+91 90000 00001',
      isActive: true,
      staffProfile: {
        create: {
          department: 'MANAGEMENT',
          escalationLevel: 'MANAGER_ADMIN',
          designation: 'Chief Technology Officer / Super Admin',
        },
      },
    },
  });
  console.log('✓ Super Admin created:', superAdmin.email);

  // 1b. Lead Admin (admin@sapcod.com alias)
  const leadAdmin = await prisma.user.upsert({
    where: { email: 'admin@sapcod.com' },
    update: {},
    create: {
      email: 'admin@sapcod.com',
      passwordHash: defaultPassword,
      fullName: 'SapCod Lead Administrator',
      role: 'SUPER_ADMIN',
      phone: '+91 90000 00000',
      isActive: true,
      staffProfile: {
        create: {
          department: 'MANAGEMENT',
          escalationLevel: 'MANAGER_ADMIN',
          designation: 'Chief Administrator',
        },
      },
    },
  });
  console.log('✓ Lead Admin created:', leadAdmin.email);

  // 2. Department Manager
  const manager = await prisma.user.upsert({
    where: { email: 'manager@sapcod.com' },
    update: {},
    create: {
      email: 'manager@sapcod.com',
      passwordHash: defaultPassword,
      fullName: 'SapCod Operations Manager',
      role: 'MANAGER',
      phone: '+91 90000 00002',
      isActive: true,
      staffProfile: {
        create: {
          department: 'MANAGEMENT',
          escalationLevel: 'MANAGER_ADMIN',
          designation: 'Engineering & Operations Manager',
        },
      },
    },
  });
  console.log('✓ Manager created:', manager.email);

  // 3. Department Staff Members
  const staffMembers = [
    {
      email: 'sales@sapcod.com',
      fullName: 'Vikram Mehta (Sales Lead)',
      dept: 'SALES',
      level: 'DEPT_LEAD',
      desig: 'Head of Solutions & Sales',
    },
    {
      email: 'devlead@sapcod.com',
      fullName: 'Ananya Sharma (Senior Dev)',
      dept: 'DEVELOPER',
      level: 'SENIOR_QA',
      desig: 'Senior Full-Stack Architect',
    },
    {
      email: 'developer@sapcod.com',
      fullName: 'Rohan Verma (Core Dev)',
      dept: 'DEVELOPER',
      level: 'JUNIOR',
      desig: 'Full-Stack Software Engineer',
    },
    {
      email: 'ai@sapcod.com',
      fullName: 'Dr. Arjun Nair (AI/Quant)',
      dept: 'AI_TRADING',
      level: 'DEPT_LEAD',
      desig: 'Lead AI & Algorithmic Trading Engineer',
    },
    {
      email: 'support@sapcod.com',
      fullName: 'Pooja Iyer (Support Lead)',
      dept: 'SUPPORT',
      level: 'DEPT_LEAD',
      desig: 'Client Success & Support Specialist',
    },
  ];

  const createdStaff = [];
  for (const s of staffMembers) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        email: s.email,
        passwordHash: defaultPassword,
        fullName: s.fullName,
        role: 'STAFF',
        isActive: true,
        staffProfile: {
          create: {
            department: s.dept,
            escalationLevel: s.level,
            designation: s.desig,
          },
        },
      },
    });
    createdStaff.push(user);
    console.log(`✓ Staff created: ${s.email} [${s.dept}]`);
  }

  // 4. Sample Client
  const clientUser = await prisma.user.upsert({
    where: { email: 'client@techcorp.com' },
    update: { isActive: true },
    create: {
      email: 'client@techcorp.com',
      passwordHash: clientPassword,
      fullName: 'Rajesh Kulkarni',
      role: 'CLIENT',
      phone: '+91 98200 12345',
      isActive: true,
      clientProfile: {
        create: {
          companyName: 'TechCorp Solutions Pvt Ltd',
          designation: 'Chief Product Officer',
          companySize: '51-200',
          industry: 'FinTech & B2B SaaS',
          country: 'India',
          timezone: 'Asia/Kolkata',
          websiteUrl: 'https://techcorp-sample.com',
        },
      },
    },
  });
  console.log('✓ Client created:', clientUser.email);

  // 5. Sample Quotation
  const sampleQuote = await prisma.quotation.upsert({
    where: { quoteRef: 'SAP-QT-2026-0042' },
    update: {},
    create: {
      quoteRef: 'SAP-QT-2026-0042',
      fullName: 'Rajesh Kulkarni',
      companyName: 'TechCorp Solutions Pvt Ltd',
      designation: 'CPO',
      companySize: '51-200',
      industry: 'FinTech',
      email: 'client@techcorp.com',
      phone: '+91 98200 12345',
      country: 'India',
      serviceCategory: 'FinTech & Algorithmic Trading Suite',
      projectDetails: 'Multi-broker copy trading execution bridge with risk kill-switch and client analytics dashboard.',
      budgetRange: '$15,000 - $30,000',
      timeline: '1-3 Months',
      status: 'APPROVED',
      aiBrief: 'High-speed algorithmic trading engine connecting Indian (Zerodha, AngelOne) and Global brokers via WebSocket APIs.',
      aiScopeEstimate: 'Phase 1: Broker Authentication & Order Bridge; Phase 2: Kill-Switch & Risk Guardian; Phase 3: Web Dashboard.',
      clientUserId: clientUser.id,
    },
  });

  // 6. Sample Project with Milestones & Auto-Escalation Tasks
  const sampleProject = await prisma.project.upsert({
    where: { projectCode: 'SAP-PRJ-2026-001' },
    update: {},
    create: {
      projectCode: 'SAP-PRJ-2026-001',
      title: 'Enterprise Algo Trading & Risk Engine',
      description: 'End-to-end multi-broker API execution bridge, copy trading, and automated risk guardian engine.',
      serviceCategory: 'FinTech & Algorithmic Trading Suite',
      status: 'IN_PROGRESS',
      progressPct: 45,
      clientUserId: clientUser.id,
      quotationId: sampleQuote.id,
      startDate: new Date(),
    },
  });

  const milestone1 = await prisma.milestone.create({
    data: {
      projectId: sampleProject.id,
      title: 'Architecture & Core Engine Setup',
      orderIndex: 1,
      isCompleted: true,
    },
  });

  const milestone2 = await prisma.milestone.create({
    data: {
      projectId: sampleProject.id,
      title: 'Multi-Broker API Execution Bridge',
      orderIndex: 2,
      isCompleted: false,
    },
  });

  // Create an escalating task
  const devStaff = createdStaff.find(s => s.email === 'developer@sapcod.com');
  const seniorDev = createdStaff.find(s => s.email === 'devlead@sapcod.com');

  const task1 = await prisma.task.create({
    data: {
      projectId: sampleProject.id,
      milestoneId: milestone2.id,
      title: 'WebSocket Feed Normalization & Broker Connectors',
      description: 'Implement standardized normalized JSON payload format across Zerodha, Angel, and Interactive Brokers.',
      department: 'DEVELOPER',
      priority: 'HIGH',
      status: 'SUBMITTED_FOR_REVIEW',
      escalationLevel: 'SENIOR_QA',
      assignedStaffId: devStaff?.id,
      currentReviewerId: seniorDev?.id,
    },
  });

  await prisma.taskEscalationLog.create({
    data: {
      taskId: task1.id,
      fromLevel: 'JUNIOR',
      toLevel: 'SENIOR_QA',
      fromStaffId: devStaff?.id,
      toStaffId: seniorDev?.id,
      action: 'SUBMITTED',
      comment: 'Core connectors built and local tests passing. Ready for Senior Review & QA test suite.',
    },
  });

  // 7. Active Dynamic Promo Popup
  const existingPopup = await prisma.promoPopup.findFirst();
  if (!existingPopup) {
    await prisma.promoPopup.create({
      data: {
        title: 'Accelerate Your Digital Evolution with AI',
        subtitle: 'Exclusive Enterprise Transformation Package 2026',
        badgeText: 'LIMITED APPOINTMENTS AVAILABLE',
        bulletList: JSON.stringify([
          'Complimentary AI Architecture Consultation & System Audit',
          'Custom Multi-Agent Proof of Concept (POC) within 7 Days',
          'Direct Access to Senior IT & Algorithmic Architects',
          'Guaranteed 99.9% SLA & Enterprise-Grade AES-256 Security',
        ]),
        ctaText: 'Schedule Consultation Now',
        ctaLink: '#appointment-modal',
        bannerImage: 'assets/og-image.jpg',
        isActive: true,
        createdById: superAdmin.id,
      },
    });
  }

  // 8. Programmatic Local SEO Pages
  const locations = [
    { name: 'Delhi', state: 'Delhi', country: 'India' },
    { name: 'Mumbai', state: 'Maharashtra', country: 'India' },
    { name: 'Bangalore', state: 'Karnataka', country: 'India' },
    { name: 'Noida', state: 'Uttar Pradesh', country: 'India' },
    { name: 'Sarita Vihar', state: 'Delhi', country: 'India' },
    { name: 'Dubai', state: 'Dubai', country: 'United Arab Emirates' },
    { name: 'London', state: 'England', country: 'United Kingdom' },
  ];

  const serviceCategories = [
    {
      slug: 'custom-core-software',
      title: 'Custom Core Software & Enterprise IT',
      h1Prefix: 'Enterprise Custom Software Development in',
    },
    {
      slug: 'ai-integration-agents',
      title: 'Applied AI & Autonomous Agents',
      h1Prefix: 'Applied AI & Autonomous Agent Development in',
    },
    {
      slug: 'auto-trading-strategy',
      title: 'FinTech & Algorithmic Trading Suite',
      h1Prefix: 'Algorithmic Trading & FinTech Software in',
    },
    {
      slug: 'web-saas-development',
      title: 'Next-Gen Web & SaaS Development',
      h1Prefix: 'Next-Gen Web Development & SaaS MVP in',
    },
    {
      slug: 'workflow-automation',
      title: 'Business Process & Workflow Automation',
      h1Prefix: 'Business Workflow Automation & n8n Systems in',
    },
    {
      slug: 'digital-marketing-branding',
      title: 'AI Growth Marketing, GEO & Branding',
      h1Prefix: 'AI Growth Marketing, Technical SEO & Branding in',
    },
  ];

  for (const svc of serviceCategories) {
    for (const loc of locations) {
      const locSlug = loc.name.toLowerCase().replace(/\s+/g, '-');
      const fullSlug = `services/${svc.slug}/in/${locSlug}`;
      await prisma.seoPage.upsert({
        where: { slug: fullSlug },
        update: {},
        create: {
          slug: fullSlug,
          path: `/${fullSlug}`,
          pageTitle: `${svc.title} in ${loc.name} | SapCod`,
          metaDescription: `Enterprise ${svc.title} services in ${loc.name}, ${loc.country}. Architected by SapCod with AI intelligence, 99.9% SLA, and custom enterprise engineering.`,
          canonicalUrl: `https://sapcod.com/${fullSlug}`,
          ogTitle: `${svc.title} in ${loc.name} - SapCod`,
          ogDescription: `Transform your business in ${loc.name} with bespoke ${svc.title} solutions built by SapCod engineers.`,
          ogImage: 'assets/og-image.jpg',
          keywords: `${svc.title}, ${loc.name} IT solutions, software development ${loc.name}, AI engineering`,
          schemaType: 'LocalBusiness',
          isDynamicLocation: true,
          serviceCategory: svc.title,
          locationName: loc.name,
          locationState: loc.state,
          locationCountry: loc.country,
          h1Title: `${svc.h1Prefix} ${loc.name}`,
          localizedContent: `Looking for top-tier ${svc.title.toLowerCase()} in ${loc.name}? SapCod brings industry-proven engineering expertise to businesses across ${loc.name}, delivering high-concurrency systems, rock-solid security, and scalable digital architectures.`,
        },
      });
    }
  }

  // 9. Sample Support Ticket
  const existingTicket = await prisma.supportTicket.findUnique({
    where: { ticketRef: 'SAP-TK-1001' },
  });
  if (!existingTicket) {
    await prisma.supportTicket.create({
      data: {
        ticketRef: 'SAP-TK-1001',
        title: 'Inquiry regarding AWS Cloud deployment for broker bridge',
        category: 'DEPLOYMENT',
        priority: 'HIGH',
        status: 'OPEN',
        clientUserId: clientUser.id,
        projectId: sampleProject.id,
        messages: {
          create: {
            senderUserId: clientUser.id,
            isStaff: false,
            message: 'Hi team, could you please confirm the recommended EC2 instance sizing for low-latency WebSocket order dispatch?',
            aiDraftReply: 'Hello Rajesh, for low-latency WebSocket bridges with Indian and Global brokers, we recommend a c6i.xlarge or c7g.xlarge compute-optimized instance hosted in ap-south-1 (Mumbai) with enhanced networking enabled.',
          },
        },
      },
    });
  }

  // 10. Seed Service Pricing (Admin Managed)
  const defaultServicesPricing = [
    {
      serviceSlug: 'web-saas-development',
      serviceName: 'Next-Gen Web & Micro-SaaS MVP Development',
      startingPriceUsd: 1299,
      startingPriceInr: 99000,
      billingModel: 'MVP Package (Milestone Based)',
      priceNote: 'Complete production-grade web application or SaaS MVP with 100/100 Core Web Vitals',
      includedFeatures: JSON.stringify([
        'Next.js 15 & React 19 App Router Architecture',
        'Modern High-Conversion UI/UX Design System',
        'Multi-Tenant RBAC Authentication & Profile Management',
        'Stripe / Razorpay Payment Gateway & Webhook Integration',
        'Admin Command Dashboard & CMS Analytics',
        'Sub-Second Edge Caching & 30-Day Launch Warranty',
      ]),
      deliveryTimeline: '3-5 Weeks',
      badgeText: 'Top Requested',
    },
    {
      serviceSlug: 'custom-core-software',
      serviceName: 'Custom Core Software & Enterprise IT',
      startingPriceUsd: 2499,
      startingPriceInr: 195000,
      billingModel: 'Milestone Architecture',
      priceNote: 'Institutional-grade core business logic, bespoke ERP/CRM, and high-concurrency middleware',
      includedFeatures: JSON.stringify([
        'Bespoke ERP / CRM Core Operating Engine',
        'Microservices & Event-Driven Message Brokers (Kafka/gRPC)',
        'Legacy System Modernization & Zero-Downtime Data Migration',
        'Custom Connectors for Tally, SAP, Banking APIs & Salesforce',
        'AES-256 Encrypted Security & ISO 27001 Compliance Guidelines',
        'Guaranteed 99.9% Uptime SLA & Dedicated Architecture Blueprint',
      ]),
      deliveryTimeline: '4-8 Weeks',
      badgeText: 'Enterprise Grade',
    },
    {
      serviceSlug: 'ai-integration-agents',
      serviceName: 'Applied AI & Autonomous Multi-Agent Workflows',
      startingPriceUsd: 1999,
      startingPriceInr: 160000,
      billingModel: 'Implementation Package',
      priceNote: 'Production-ready LLM pipelines, autonomous reasoning agents, and zero-data-retention RAG',
      includedFeatures: JSON.stringify([
        'Multi-Agent Collaborative Workflows (LangGraph / CrewAI)',
        'Sub-500ms AI Voice Calling & Lead Qualification Bot',
        'Private Enterprise RAG with Self-Hosted Vector Storage',
        'Intelligent Document Processing (OCR + Vision Extraction)',
        'Deterministic Hallucination Guards & Token Cost Optimization',
        'Complete Webhook & CRM Sync with 60-Day Tuning Support',
      ]),
      deliveryTimeline: '3-5 Weeks',
      badgeText: 'High ROI',
    },
    {
      serviceSlug: 'auto-trading-strategy',
      serviceName: 'FinTech & Algorithmic Trading Suite',
      startingPriceUsd: 1499,
      startingPriceInr: 120000,
      billingModel: 'Strategy Package',
      priceNote: 'Sub-80ms automated execution bridges, custom strategy coding, and automated capital protection',
      includedFeatures: JSON.stringify([
        'Custom Strategy Coding (Python, PineScript, AFL, MQL4/5)',
        'Multi-Broker API Execution Bridge (Zerodha, Angel, Binance, IBKR)',
        'Master-Child Copy Trading Engine with Microsecond Dispatch',
        'Automated Risk Guardian & Capital Loss Kill-Switch',
        'Historical Backtesting & Real-Time Paper Trading Simulation',
        'Cloud VPS Deployment with Auto-Restart & Failover Watchdog',
      ]),
      deliveryTimeline: '2-4 Weeks',
      badgeText: 'FinTech Ready',
    },
    {
      serviceSlug: 'workflow-automation',
      serviceName: 'Business Process & Workflow Automation',
      startingPriceUsd: 999,
      startingPriceInr: 79000,
      billingModel: 'Turnkey Implementation',
      priceNote: 'Self-hosted n8n pipelines, omnichannel lead funnels, and automated HR/Finance processes',
      includedFeatures: JSON.stringify([
        'Self-Hosted n8n / Python Pipeline Setup on Private Cloud',
        'Omnichannel Lead Capture, Auto-Reply & CRM Distribution',
        'Automated Invoicing, Payment Reconciliation & Ledger Posting',
        'Slack / WhatsApp / Email Instant Notification Triggers',
        'Zero Monthly SaaS Subscription Fees for Workflow Engine',
        'Self-Healing Error Logging & Automatic Retry Mechanisms',
      ]),
      deliveryTimeline: '1-3 Weeks',
      badgeText: 'Fast Turnaround',
    },
    {
      serviceSlug: 'digital-marketing-branding',
      serviceName: 'AI Growth Marketing, GEO & Branding',
      startingPriceUsd: 799,
      startingPriceInr: 65000,
      billingModel: 'Monthly / Campaign Retainer',
      priceNote: 'Generative Engine Optimization (ChatGPT/Perplexity), programmatic local SEO, and brand design',
      includedFeatures: JSON.stringify([
        'Generative Engine Optimization (GEO) for AI Citations',
        'Programmatic Technical SEO & Schema Markup Architecture',
        'Enterprise Visual Identity, UI Brand System & Guidelines',
        'Server-Side Conversions API (CAPI) for Meta & Google Ads',
        'High-Intent Funnel Copywriting & Landing Page Optimization',
        'Transparent Monthly ROI & Search Performance Dashboard',
      ]),
      deliveryTimeline: '2-3 Weeks Initial Setup',
      badgeText: 'GEO Powered',
    },
  ];

  for (const item of defaultServicesPricing) {
    await prisma.servicePricing.upsert({
      where: { serviceSlug: item.serviceSlug },
      update: item,
      create: item,
    });
  }
  console.log('✓ 6 Core Services Seeded with Admin-Managed Basic Pricing');

  console.log('✅ SapCod Database successfully seeded with full enterprise state!');

}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
