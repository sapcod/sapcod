/**
 * SapCod Innovation Lab — Phase 3.3A
 * ApexFlow CRM Sample Fixtures & In-Memory Data Models
 *
 * SPECIFICATION:
 * - 100% synthetic, realistic B2B SaaS sales records.
 * - Zero access to Prisma, real users, or production customer records.
 * - Used as initial seed template for each guest's isolated in-memory session.
 */

export interface CrmLead {
  id: string;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  source: 'Organic Web' | 'LinkedIn Outbound' | 'Referral' | 'Webinar' | 'Google Ads';
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'UNQUALIFIED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  dealValue: number;
  stage: 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
  expectedCloseDate: string;
  notes: string;
  createdAt: string;
}

export interface CrmContact {
  id: string;
  fullName: string;
  company: string;
  role: string;
  email: string;
  phone: string;
  linkedDealValue: number;
}

export interface CrmCompany {
  id: string;
  name: string;
  industry: string;
  employeeCount: string;
  annualRevenue: string;
  activeDeals: number;
}

export interface CrmActivity {
  id: string;
  title: string;
  leadName: string;
  type: 'call' | 'email' | 'meeting' | 'note';
  timestamp: string;
  status: 'COMPLETED' | 'PENDING';
}

export interface ApexCrmState {
  leads: CrmLead[];
  contacts: CrmContact[];
  companies: CrmCompany[];
  activities: CrmActivity[];
}

export function generateInitialApexCrmState(): ApexCrmState {
  const leads: CrmLead[] = [
    {
      id: 'lead-1',
      fullName: 'Vikramaditya Mehta',
      company: 'Zenith Logistics Global',
      email: 'vikram.mehta@zenithlog.com',
      phone: '+91 98201 44820',
      source: 'Organic Web',
      status: 'QUALIFIED',
      priority: 'HIGH',
      dealValue: 48000,
      stage: 'negotiation',
      expectedCloseDate: '2026-11-15',
      notes: 'Interested in enterprise fleet tracking integration and API webhooks.',
      createdAt: '2026-10-24',
    },
    {
      id: 'lead-2',
      fullName: 'Sarah Jenkins',
      company: 'Aura Cloud Technologies',
      email: 'sjenkins@auracloud.io',
      phone: '+1 415 890 2311',
      source: 'LinkedIn Outbound',
      status: 'QUALIFIED',
      priority: 'HIGH',
      dealValue: 72000,
      stage: 'proposal',
      expectedCloseDate: '2026-11-20',
      notes: 'Needs multi-tenant role permissions with custom SLA requirements.',
      createdAt: '2026-10-26',
    },
    {
      id: 'lead-3',
      fullName: 'Ananya Deshmukh',
      company: 'Kavach FinTech Capital',
      email: 'ananya@kavachfin.in',
      phone: '+91 91672 55901',
      source: 'Referral',
      status: 'QUALIFIED',
      priority: 'HIGH',
      dealValue: 125000,
      stage: 'won',
      expectedCloseDate: '2026-10-30',
      notes: 'Turnkey enterprise code license approved by compliance committee.',
      createdAt: '2026-10-18',
    },
    {
      id: 'lead-4',
      fullName: 'Marcus Vance',
      company: 'Vance BioPharma UK',
      email: 'm.vance@vancebiopharm.co.uk',
      phone: '+44 20 7946 0912',
      source: 'Webinar',
      status: 'CONTACTED',
      priority: 'MEDIUM',
      dealValue: 34000,
      stage: 'qualified',
      expectedCloseDate: '2026-11-28',
      notes: 'Evaluating automated WhatsApp follow-ups for clinical inquiry desks.',
      createdAt: '2026-10-28',
    },
    {
      id: 'lead-5',
      fullName: 'Rohan Singhania',
      company: 'HyperRetail Solutions',
      email: 'rohan.s@hyperretail.com',
      phone: '+91 98450 11234',
      source: 'Google Ads',
      status: 'NEW',
      priority: 'MEDIUM',
      dealValue: 22000,
      stage: 'new',
      expectedCloseDate: '2026-12-05',
      notes: 'Requested product walkthrough and quotation tier overview.',
      createdAt: '2026-10-31',
    },
    {
      id: 'lead-6',
      fullName: 'Elena Rostova',
      company: 'Nordic SaaS Labs',
      email: 'elena@nordicsaas.se',
      phone: '+46 8 123 4567',
      source: 'Organic Web',
      status: 'CONTACTED',
      priority: 'LOW',
      dealValue: 18000,
      stage: 'contacted',
      expectedCloseDate: '2026-12-10',
      notes: 'Comparing with Hubspot and Salesforce; loves sub-second response speeds.',
      createdAt: '2026-10-30',
    },
  ];

  const contacts: CrmContact[] = [
    {
      id: 'c-1',
      fullName: 'Vikramaditya Mehta',
      company: 'Zenith Logistics Global',
      role: 'VP Operations',
      email: 'vikram.mehta@zenithlog.com',
      phone: '+91 98201 44820',
      linkedDealValue: 48000,
    },
    {
      id: 'c-2',
      fullName: 'Sarah Jenkins',
      company: 'Aura Cloud Technologies',
      role: 'Chief Revenue Officer',
      email: 'sjenkins@auracloud.io',
      phone: '+1 415 890 2311',
      linkedDealValue: 72000,
    },
    {
      id: 'c-3',
      fullName: 'Ananya Deshmukh',
      company: 'Kavach FinTech Capital',
      role: 'Managing Partner',
      email: 'ananya@kavachfin.in',
      phone: '+91 91672 55901',
      linkedDealValue: 125000,
    },
    {
      id: 'c-4',
      fullName: 'Marcus Vance',
      company: 'Vance BioPharma UK',
      role: 'Director of Procurement',
      email: 'm.vance@vancebiopharm.co.uk',
      phone: '+44 20 7946 0912',
      linkedDealValue: 34000,
    },
  ];

  const companies: CrmCompany[] = [
    {
      id: 'comp-1',
      name: 'Zenith Logistics Global',
      industry: 'Freight & Supply Chain',
      employeeCount: '250 - 500',
      annualRevenue: '$28M ARR',
      activeDeals: 1,
    },
    {
      id: 'comp-2',
      name: 'Aura Cloud Technologies',
      industry: 'B2B SaaS / DevOps',
      employeeCount: '50 - 100',
      annualRevenue: '$14M ARR',
      activeDeals: 1,
    },
    {
      id: 'comp-3',
      name: 'Kavach FinTech Capital',
      industry: 'Financial Technology & Wealth',
      employeeCount: '100 - 250',
      annualRevenue: '$45M AUM',
      activeDeals: 1,
    },
    {
      id: 'comp-4',
      name: 'Vance BioPharma UK',
      industry: 'Life Sciences & Healthcare',
      employeeCount: '500+',
      annualRevenue: '$60M+',
      activeDeals: 1,
    },
  ];

  const activities: CrmActivity[] = [
    {
      id: 'act-1',
      title: 'Demo Walkthrough & Architectural Review',
      leadName: 'Vikramaditya Mehta',
      type: 'meeting',
      timestamp: 'Today, 2:30 PM',
      status: 'COMPLETED',
    },
    {
      id: 'act-2',
      title: 'Sent Proposal & Security Compliance Whitepaper',
      leadName: 'Sarah Jenkins',
      type: 'email',
      timestamp: 'Yesterday, 4:15 PM',
      status: 'COMPLETED',
    },
    {
      id: 'act-3',
      title: 'Follow-up regarding API Rate Limit Specifications',
      leadName: 'Marcus Vance',
      type: 'call',
      timestamp: 'Tomorrow, 11:00 AM',
      status: 'PENDING',
    },
  ];

  return { leads, contacts, companies, activities };
}

