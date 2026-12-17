import { promises as fs } from 'fs';
import path from 'path';
import { AmcPlan } from './project-phases';

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'amc-plans.json');

export function getDefaultAmcPlans(): AmcPlan[] {
  return [
    {
      id: 'amc-tiered-essential',
      name: 'Essential Care (Tiered Plan)',
      billingModel: 'TIERED',
      badge: 'TIERED • STARTER',
      summary: 'Ideal for business websites & MVPs needing security patches, weekly cloud backups, and 2 hrs/month minor edits.',
      priceInr: 18000,
      percentageRate: 0,
      billingCycle: 'ANNUAL',
      includedHoursPerMonth: 2,
      backupFrequency: 'Weekly Automated Cloud Backup',
      slaResponse: '24-Hour Priority SLA',
      features: [
        'Framework, Plugin & SSL Security Patches',
        'Weekly Encrypted Cloud Backup & Restore',
        '2 Hours/Month Minor UI/Text/Banner Updates',
        '24/7 Uptime & Downtime Alerting',
      ],
      active: true,
      popular: false,
    },
    {
      id: 'amc-tiered-growth',
      name: 'Growth Shield Pro (Tiered Plan)',
      billingModel: 'TIERED',
      badge: 'MOST POPULAR',
      summary: 'Complete protection for live SaaS, FinTech & eCommerce apps with daily backups, malware firewall & 5 hrs/month updates.',
      priceInr: 36000,
      percentageRate: 0,
      billingCycle: 'ANNUAL',
      includedHoursPerMonth: 5,
      backupFrequency: 'Daily Automated Cloud Backup',
      slaResponse: '4-Hour Rapid Response SLA',
      features: [
        'Daily Encrypted Cloud Backups + Instant Recovery',
        'Malware Scanning, Server Hardening & DB Tuning',
        '5 Hours/Month Feature Tweaks, Banners & Forms',
        'Dedicated Slack / WhatsApp / Portal Support',
      ],
      active: true,
      popular: true,
    },
    {
      id: 'amc-percentage-enterprise',
      name: 'Annual Value Shield (18% Percentage Model)',
      billingModel: 'PERCENTAGE',
      badge: 'PERCENTAGE MODEL • 18%/YR',
      summary: 'Calculated at 18% of total project build value per year. Full-stack engineering coverage, daily backups & 8 hrs/month.',
      priceInr: 0,
      percentageRate: 18,
      billingCycle: 'ANNUAL',
      includedHoursPerMonth: 8,
      backupFrequency: 'Daily Multi-Region Backup',
      slaResponse: '2-Hour Critical Incident SLA',
      features: [
        'Auto-Calculated at 18% of Project Value / Year',
        'Full Server, API, Payment & Webhook Monitoring',
        'Daily Cloud Backups + Staging Test Environment',
        '8 Hours/Month Priority Engineering & Updates',
      ],
      active: true,
      popular: false,
    },
    {
      id: 'amc-hourly-retainer',
      name: 'Flexible Engineering Retainer (Hourly Model)',
      billingModel: 'HOURLY',
      badge: 'HOURLY RETAINER',
      summary: 'Pay-as-you-scale 10-hour monthly retainer block for ad-hoc enhancements, security audits, and minor changes.',
      priceInr: 15000,
      percentageRate: 0,
      billingCycle: 'MONTHLY',
      includedHoursPerMonth: 10,
      backupFrequency: 'Daily Cloud Backup',
      slaResponse: 'Same-Day Engineer Allocation',
      features: [
        '10 Dedicated Senior Developer Hours / Month',
        'Security Updates, Dependency Upgrades & Fixes',
        'On-Demand UI/Content/API Modifications',
        'Monthly Utilization & Timesheet Report',
      ],
      active: true,
      popular: false,
    },
  ];
}

export async function readAmcPlans(): Promise<AmcPlan[]> {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // seed defaults
  }
  const defaults = getDefaultAmcPlans();
  await writeAmcPlans(defaults);
  return defaults;
}

export async function writeAmcPlans(plans: AmcPlan[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(plans, null, 2), 'utf-8');
}
