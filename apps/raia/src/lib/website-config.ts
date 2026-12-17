import { prisma } from "./db";
import { recordAuditLog } from "./audit";

export const WEBSITE_CONFIG_KEY = "website_cms_config_v1";

export interface WhatsappAgentConfig {
  id: string;
  name: string;
  role: string;
  phone: string;
  greetingMessage: string;
  avatarUrl?: string;
  isActive: boolean;
}

export interface TestimonialConfig {
  id: string;
  initials: string;
  name: string;
  role: string;
  tag: string;
  avatar: string;
  quote: string;
}

export interface FaqConfig {
  id: string;
  num: string;
  category: string;
  q: string;
  a: string;
}

export interface WebsiteConfig {
  // Header & Global Contacts
  headerCtaText: string;
  expertPhone: string;
  showPerformanceNav: boolean;

  // Hero Section
  heroBadge: string;
  heroTitleStart: string;
  heroTitleHighlight: string;
  heroTitleEnd: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroAnalystName: string;
  heroAnalystTitle: string;
  heroAnalystReg: string;

  // About Section
  aboutBadge: string;
  aboutTitleStart: string;
  aboutTitleHighlight: string;
  aboutTitleEnd: string;
  aboutDescription: string;
  aboutHighlightBanner: string;

  // Services & Packages Section Headings
  servicesBadge: string;
  servicesTitleStart: string;
  servicesTitleHighlight: string;
  servicesSubtitle: string;
  packagesBadge: string;
  packagesTitleStart: string;
  packagesTitleHighlight: string;
  packagesSubtitle: string;

  // Contact & Footer
  supportEmail: string;
  complianceEmail: string;
  registeredOffice: string;
  workingOffice: string;
  footerSummary: string;
  mandatoryRiskWarning: string;
  copyrightText: string;

  // Multiple WhatsApp Chat Support
  whatsappWidgetEnabled: boolean;
  whatsappWidgetTitle: string;
  whatsappWidgetSubtitle: string;
  whatsappHeaderAvatarUrl?: string;
  whatsappAgents: WhatsappAgentConfig[];

  // Editable Testimonials & FAQs
  testimonials: TestimonialConfig[];
  faqs: FaqConfig[];
}

export const DEFAULT_WEBSITE_CONFIG: WebsiteConfig = {
  headerCtaText: "7 Days Free Trial",
  expertPhone: "+91 9000000000",
  showPerformanceNav: true,

  heroBadge: "YOUR COMPANY DEMO DESK • LIVE WORKFLOW SANDBOX",
  heroTitleStart: "Trade with a",
  heroTitleHighlight: "Clear Plan,",
  heroTitleEnd: "Not Emotions.",
  heroSubtitle:
    "Explore Your Company's interactive Red & Green market advisory platform — disciplined setups across Nifty, Bank Nifty, and Stock Options with clear entry zones, targets, and strict stop-loss discipline.",
  heroPrimaryCta: "Start Demo Registration",
  heroAnalystName: "Demo Research Desk",
  heroAnalystTitle: "Principal Advisory Lead",
  heroAnalystReg: "Portal: yourcompany.com",

  aboutBadge: "About Your Company",
  aboutTitleStart: "Bullish Momentum,",
  aboutTitleHighlight: "Smart Risk Control",
  aboutTitleEnd: "— Built for Modern Traders.",
  aboutDescription:
    "At Your Company (yourcompany.com), we demonstrate end-to-end research workflows across Nifty Options, Bank Nifty, Stock Derivatives, Futures, Equity Cash, and Commodities. Experience automated KYC, digital agreements, live trade signals, and client portfolio tracking.",
  aboutHighlightBanner: "Institutional Discipline, Clear Execution — Only at Your Company",

  servicesBadge: "POPULAR DEMO SERVICES",
  servicesTitleStart: "Your Company – Your Trusted Platform for",
  servicesTitleHighlight: "Structured Trading!",
  servicesSubtitle:
    "Explore structured demo guidance across Options, Futures, Equity, and Commodities — every plan interactive and ready for instant onboarding.",
  packagesBadge: "EXPLORE ADVISORY PLANS!",
  packagesTitleStart: "Pick Your Edge – Select a",
  packagesTitleHighlight: "Demo Package Today!",
  packagesSubtitle:
    "Choose any advisory tier below to inspect Monthly, Quarterly, Half Yearly, and Yearly demo pricing, then register in one click.",

  supportEmail: "support@yourcompany.com",
  complianceEmail: "desk@yourcompany.com",
  registeredOffice: "Business Tower A, Sector 88, Faridabad, Haryana - 121002",
  workingOffice: "Corporate Hub, Sector 135, Noida, Uttar Pradesh - 201304",
  footerSummary:
    "Your Company (yourcompany.com) showcases structured market research workflows, digital KYC onboarding, client equity journals, and multi-channel advisory delivery in a complete interactive demo.",
  mandatoryRiskWarning:
    "Demo Platform Notice: All research setups, sample transactions, eSign flows, and analytics shown on Your Company (yourcompany.com) are interactive demonstrations. Securities market trading carries market risk — evaluate all disclosures before investing.",
  copyrightText: "© 2025–2026 Your Company (yourcompany.com). All Rights Reserved.",

  whatsappWidgetEnabled: true,
  whatsappWidgetTitle: "Chat with Your Company Desk",
  whatsappWidgetSubtitle: "Select a demo specialist on WhatsApp for instant support",
  whatsappHeaderAvatarUrl: "",
  whatsappAgents: [
    {
      id: "wa-sales",
      name: "Advisory Plan & Demo Desk",
      role: "New Registrations & Plan Pricing",
      phone: "919000000000",
      greetingMessage: "Hello Your Company team, I want details about your Demo Advisory Plans.",
      isActive: true,
    },
    {
      id: "wa-research",
      name: "Research & Market Signals Desk",
      role: "Nifty, BankNifty, F&O & MCX Desk",
      phone: "919000000000",
      greetingMessage: "Hello Your Company team, I have a query regarding live demo Market Signals.",
      isActive: true,
    },
    {
      id: "wa-kyc",
      name: "KYC, eSign & Portal Support",
      role: "Compliance & Onboarding Walkthrough",
      phone: "919000000000",
      greetingMessage: "Hello Your Company Compliance Desk, I need help with demo onboarding.",
      isActive: true,
    },
  ],

  testimonials: [
    {
      id: "t-1",
      initials: "RK",
      name: "Rajesh Kumar",
      role: "Options Trader • Demo Member",
      tag: "Nifty & Bank Nifty",
      avatar: "",
      quote:
        "Your Company has streamlined every step of our research workflow — crisp Red & Green signal clarity, disciplined stop-loss alerts, and instant client journal tracking.",
    },
    {
      id: "t-2",
      initials: "AV",
      name: "Amit Verma",
      role: "F&O Trader • Demo Member",
      tag: "Stock Options & Futures",
      avatar: "",
      quote:
        "I've tested many advisory consoles, and Your Company stands out for clean risk metrics, transparent performance logs, and effortless onboarding.",
    },
    {
      id: "t-3",
      initials: "VS",
      name: "Vikram Singh",
      role: "Index Momentum Trader",
      tag: "Bank Nifty Intraday",
      avatar: "",
      quote:
        "Your Company delivers fast, well-structured trade calls with real-time updates directly reflected inside the client trade journal and equity curve.",
    },
    {
      id: "t-4",
      initials: "NG",
      name: "Neha Gupta",
      role: "Swing Investor • Equity Focus",
      tag: "Equity Cash & Delivery",
      avatar: "",
      quote:
        "From onboarding to tracking profit targets and reviewing past setups, Your Company makes every workflow intuitive and transparent.",
    },
  ],

  faqs: [
    {
      id: "faq-1",
      num: "01",
      category: "Services",
      q: "What services does Your Company offer?",
      a: "Your Company demonstrates comprehensive research workflows covering Nifty Options, Bank Nifty Options, Stock Options, Index & Stock Futures, Equity Cash, Commodities (MCX), and HNI portfolios with clear entry zones, targets, and stop-loss levels.",
    },
    {
      id: "faq-2",
      num: "02",
      category: "Getting Started",
      q: "How do I try the Your Company Demo?",
      a: "Sign in directly with 1-click Demo credentials on the Client, Staff, or Admin Login page — or complete a new registration below to walk through PAN check, KYC verification, eSign, payment links, and signal activation.",
    },
    {
      id: "faq-3",
      num: "03",
      category: "Getting Started",
      q: "Do I need prior trading experience to explore Your Company?",
      a: "No, Your Company is built for both beginners and experienced traders. Every call displays entry range, stop-loss, and T1/T2 targets alongside clear position-sizing notes.",
    },
    {
      id: "faq-4",
      num: "04",
      category: "Services",
      q: "Can I bundle multiple advisory plans together during registration?",
      a: "Yes! You can check multiple plans (such as Nifty Options + Stock Cash + Commodity) and pick 1, 3, 6, or 12 months for each plan. Total fees and 18% GST are calculated automatically.",
    },
    {
      id: "faq-5",
      num: "05",
      category: "Trading & Research",
      q: "How does Your Company support risk management?",
      a: "Every research call strictly includes a pre-defined Stop-Loss (SL) level and staged Targets before entry, enforcing disciplined Risk-to-Reward ratios across intraday and positional trades.",
    },
    {
      id: "faq-6",
      num: "06",
      category: "Trading & Research",
      q: "Are strategies suitable for both intraday and positional traders?",
      a: "Yes. Our demo desk publishes Intraday, BTST, STBT, Delivery, and multi-day positional setups across Cash, Futures, Options, and MCX Commodity.",
    },
    {
      id: "faq-7",
      num: "07",
      category: "Support",
      q: "How do I contact Your Company support or check renewal status?",
      a: "Reach our support desk on +91 9000000000, support@yourcompany.com, or desk@yourcompany.com. You can also test internal client tickets and WhatsApp routing inside the portal.",
    },
    {
      id: "faq-8",
      num: "08",
      category: "Support",
      q: "What makes the Your Company Demo Console complete end-to-end?",
      a: "Everything runs live in sandboxed demo mode: Client CRM, KYC checks, Digital eSign, Cashfree/PineLabs/Bank Wire logs, GST Invoice PDFs, Trade Journal sync, and Staff multi-level chat.",
    },
  ],
};

function mergeWebsiteConfig(raw: Partial<WebsiteConfig> | null | undefined): WebsiteConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_WEBSITE_CONFIG;
  return {
    ...DEFAULT_WEBSITE_CONFIG,
    ...raw,
    whatsappAgents:
      Array.isArray(raw.whatsappAgents) && raw.whatsappAgents.length > 0
        ? raw.whatsappAgents
        : DEFAULT_WEBSITE_CONFIG.whatsappAgents,
    testimonials:
      Array.isArray(raw.testimonials) && raw.testimonials.length > 0
        ? raw.testimonials
        : DEFAULT_WEBSITE_CONFIG.testimonials,
    faqs:
      Array.isArray(raw.faqs) && raw.faqs.length > 0 ? raw.faqs : DEFAULT_WEBSITE_CONFIG.faqs,
  };
}

export async function getWebsiteConfig(): Promise<WebsiteConfig> {
  try {
    const row = await prisma.systemSetting.findUnique({
      where: { key: WEBSITE_CONFIG_KEY },
    });
    if (!row?.valueJson) return DEFAULT_WEBSITE_CONFIG;
    return mergeWebsiteConfig(JSON.parse(row.valueJson) as Partial<WebsiteConfig>);
  } catch {
    return DEFAULT_WEBSITE_CONFIG;
  }
}

export async function saveWebsiteConfig(
  nextConfig: Partial<WebsiteConfig>,
  admin: { adminId: string; email: string }
): Promise<WebsiteConfig> {
  const current = await getWebsiteConfig();
  const merged = mergeWebsiteConfig({ ...current, ...nextConfig });

  await prisma.systemSetting.upsert({
    where: { key: WEBSITE_CONFIG_KEY },
    update: {
      valueJson: JSON.stringify(merged),
      category: "WEBSITE_CMS",
      description: "Live website content, multiple WhatsApp desks, testimonials, FAQs & branding",
    },
    create: {
      key: WEBSITE_CONFIG_KEY,
      valueJson: JSON.stringify(merged),
      category: "WEBSITE_CMS",
      description: "Live website content, multiple WhatsApp desks, testimonials, FAQs & branding",
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: admin.adminId,
    actorEmail: admin.email,
    action: "WEBSITE_CMS_UPDATED",
    entityType: "SystemSetting",
    entityId: WEBSITE_CONFIG_KEY,
    details: {
      whatsappAgentsCount: merged.whatsappAgents.length,
      testimonialsCount: merged.testimonials.length,
      faqsCount: merged.faqs.length,
    },
  });

  return merged;
}
