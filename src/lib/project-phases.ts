export type PhaseStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type AmcBillingModel = 'PERCENTAGE' | 'TIERED' | 'HOURLY';
export type AmcContractStatus = 'INACTIVE' | 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED';

export interface ProjectPhaseDef {
  phaseNumber: number;
  key: string;
  title: string;
  localTitle: string;
  description: string;
  deliverables: string[];
}

export interface ProjectPhaseState {
  phaseNumber: number;
  key: string;
  title: string;
  localTitle: string;
  description: string;
  status: PhaseStatus;
  startedAt: string | null;
  endedAt: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
  note: string;
}

export interface ProjectAmcState {
  status: AmcContractStatus;
  planId: string | null;
  planName: string | null;
  billingModel: AmcBillingModel | null;
  amountInr: number | null;
  warrantyEndsAt: string | null;
  startDate: string | null;
  endDate: string | null;
  hoursIncluded: number | null;
  hoursUsed: number;
  invoiceRef: string | null;
  notes: string;
}

export interface ProjectLifecycleRecord {
  projectId: string;
  phases: ProjectPhaseState[];
  amc: ProjectAmcState;
  updatedAt: string;
}

export interface AmcPlan {
  id: string;
  name: string;
  billingModel: AmcBillingModel;
  badge: string;
  summary: string;
  priceInr: number; // Used for TIERED (annual/monthly price) or HOURLY (hourly rate)
  percentageRate: number; // Used for PERCENTAGE (e.g. 18 = 18% of project cost/year)
  billingCycle: 'ANNUAL' | 'QUARTERLY' | 'MONTHLY' | 'HOURLY';
  includedHoursPerMonth: number;
  backupFrequency: string;
  slaResponse: string;
  features: string[];
  active: boolean;
  popular?: boolean;
}

export const EIGHT_PROJECT_PHASES: ProjectPhaseDef[] = [
  {
    phaseNumber: 1,
    key: 'planning_analysis',
    title: 'Phase 1: Planning & Requirement Analysis',
    localTitle: 'प्लानिंग और रिक्वायरमेंट एनालिसिस',
    description:
      'Project objective, target audience, budget boundaries, and complete feature specification lock.',
    deliverables: ['Scope Blueprint', 'Feature Matrix', 'Budget & Timeline Sign-off'],
  },
  {
    phaseNumber: 2,
    key: 'feasibility_study',
    title: 'Phase 2: Feasibility Study',
    localTitle: 'फिजिबिलिटी स्टडी',
    description:
      'Technical architecture, financial ROI, third-party APIs, and legal/regulatory compliance validation.',
    deliverables: ['Tech Stack Selection', 'API & Compliance Check', 'Risk Assessment'],
  },
  {
    phaseNumber: 3,
    key: 'system_design_ui',
    title: 'Phase 3: System Design & UI/UX',
    localTitle: 'सिस्टम डिज़ाइन और UI/UX',
    description:
      'Interactive wireframes, high-converting UI/UX screens, database schema, and cloud system architecture.',
    deliverables: ['UI/UX Screens', 'Database Schema', 'API Contracts'],
  },
  {
    phaseNumber: 4,
    key: 'development_coding',
    title: 'Phase 4: Development & Coding',
    localTitle: 'कोडिंग और इम्प्लीमेंटेशन',
    description:
      'Core full-stack engineering in Next.js, React, Node/Python, payment gateways, and AI workflows.',
    deliverables: ['Frontend & Backend Modules', 'Payment & CRM Wiring', 'Admin/Client Portals'],
  },
  {
    phaseNumber: 5,
    key: 'testing_qa',
    title: 'Phase 5: Testing & Quality Assurance (QA)',
    localTitle: 'टेस्टिंग और क्वालिटी एश्योरेंस',
    description:
      'End-to-end functional testing, security hardening, mobile responsiveness, and bug resolution.',
    deliverables: ['QA Test Pass', 'Security & Speed Audit', 'Staging UAT Sign-off'],
  },
  {
    phaseNumber: 6,
    key: 'deployment_launch',
    title: 'Phase 6: Deployment & Go-Live Launch',
    localTitle: 'डिप्लॉयमेंट और लॉन्च',
    description:
      'Production cloud/VPS deployment, domain & SSL setup, live payment verification, and launch.',
    deliverables: ['Production Live URL', 'SSL & Domain Live', 'Source Code Handover'],
  },
  {
    phaseNumber: 7,
    key: 'maintenance_warranty',
    title: 'Phase 7: Maintenance & Updates (Free Warranty)',
    localTitle: 'मेंटेनेंस और अपडेट्स (फ्री वारंटी)',
    description:
      'Post-launch bug fixes, security patches, feedback enhancements, and stability monitoring during warranty.',
    deliverables: ['Security Patches', 'Feedback Tweaks', 'Performance Monitoring'],
  },
  {
    phaseNumber: 8,
    key: 'paid_amc',
    title: 'Phase 8: Paid AMC Contract Phase',
    localTitle: 'पेड AMC कॉन्ट्रैक्ट फेज़',
    description:
      'Ongoing Annual Maintenance Contract covering 24/7 uptime, cloud backups, security updates, and minor edits.',
    deliverables: ['Security & Uptime SLA', 'Automated Cloud Backups', 'Monthly Change Hours'],
  },
];

export const AMC_BENEFIT_CATEGORIES = [
  {
    id: 'security_updates',
    title: '1. Technical Maintenance & Security',
    localTitle: 'टेक्निकल मेंटेनेंस और सुरक्षा',
    points: [
      'Regular updates for frameworks, plugins, dependencies, and cloud server packages',
      'Malware protection, SSL renewal checks, and critical security patches',
      '24/7 downtime monitoring with rapid crash recovery & incident resolution',
    ],
  },
  {
    id: 'backup_recovery',
    title: '2. Backup & Data Management',
    localTitle: 'बैकअप और डेटा मैनेजमेंट',
    points: [
      'Automated Daily or Weekly encrypted cloud database & media backups',
      'Instant point-in-time disaster recovery in case of hardware or accidental failure',
      'Periodic restore verification & database health optimization',
    ],
  },
  {
    id: 'minor_changes',
    title: '3. Minor Changes & Content Updates',
    localTitle: 'माइनर बदलाव और कंटेंट अपडेट्स',
    points: [
      'Dedicated monthly engineering hours (2 to 10+ hrs/month based on plan)',
      'Fast updates for copy, images, promotional banners, pricing, or small forms',
      'Priority support ticket SLA directly inside your SapCod Client Portal',
    ],
  },
];

export function createDefaultProjectLifecycle(projectId: string, existingProgressPct = 0): ProjectLifecycleRecord {
  const nowIso = new Date().toISOString();
  const completedCount = Math.min(7, Math.floor((existingProgressPct / 100) * 7));
  const phases: ProjectPhaseState[] = EIGHT_PROJECT_PHASES.map((def, idx) => {
    let status: PhaseStatus = 'PENDING';
    if (idx < completedCount) status = 'COMPLETED';
    else if (idx === completedCount && existingProgressPct > 0 && idx < 7) status = 'IN_PROGRESS';

    return {
      phaseNumber: def.phaseNumber,
      key: def.key,
      title: def.title,
      localTitle: def.localTitle,
      description: def.description,
      status,
      startedAt: status !== 'PENDING' ? nowIso : null,
      endedAt: status === 'COMPLETED' ? nowIso : null,
      updatedAt: status !== 'PENDING' ? nowIso : null,
      updatedBy: null,
      note: '',
    };
  });

  return {
    projectId,
    phases,
    amc: {
      status: 'INACTIVE',
      planId: null,
      planName: null,
      billingModel: null,
      amountInr: null,
      warrantyEndsAt: null,
      startDate: null,
      endDate: null,
      hoursIncluded: null,
      hoursUsed: 0,
      invoiceRef: null,
      notes: '',
    },
    updatedAt: nowIso,
  };
}
