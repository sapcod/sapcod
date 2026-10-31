/**
 * SapCod Innovation Lab — Phase 3 Milestone 3.5
 * Interactive Portfolio Demo Fixtures & State Generators
 *
 * Covers all 16 remaining interactive portfolio demos across:
 * - SaaS: omni-core-erp, pulse-people-hrms, taskflow-sprint-os
 * - FinTech: lumina-pine-suite, tradecraft-analytics-journal, backtest-matrix-cluster
 * - Web: hyperstore-headless-ecom, schedulux-booking-system, vaultportal-client-collab, enterpriseprime-corp-hub
 * - Mobile: fieldforce-service-app, zenith-wellness-mobile, distribux-mobile-ordering
 * - AI: doculex-ai-intelligence, voxen-conversational-ai, omnisync-autonomous-pipeline
 *
 * ZERO DATABASE DEPENDENCY: Ephemeral in-memory structures only.
 */

// 1. OmniCore ERP State
export interface OmniCoreErpState {
  inventory: Array<{ id: string; sku: string; name: string; stock: number; reorderLevel: number; unitCost: number }>;
  purchaseOrders: Array<{ id: string; supplier: string; itemsCount: number; totalCost: number; status: 'DRAFT' | 'APPROVED' | 'DISPATCHED' }>;
  totalValuationUsd: number;
}

export function generateInitialOmniCoreState(): OmniCoreErpState {
  return {
    inventory: [
      { id: 'inv-1', sku: 'SKU-NX-101', name: 'High-Density Server Chassis', stock: 42, reorderLevel: 15, unitCost: 450 },
      { id: 'inv-2', sku: 'SKU-NX-102', name: 'PCIe Gen5 Controller Module', stock: 8, reorderLevel: 20, unitCost: 280 },
      { id: 'inv-3', sku: 'SKU-NX-103', name: 'Optic Transceiver 100GbE', stock: 125, reorderLevel: 50, unitCost: 95 },
      { id: 'inv-4', sku: 'SKU-NX-104', name: 'Redundant Power Distribution Unit', stock: 19, reorderLevel: 10, unitCost: 320 },
    ],
    purchaseOrders: [
      { id: 'PO-8821', supplier: 'Delta Optics Global', itemsCount: 50, totalCost: 4750, status: 'APPROVED' },
      { id: 'PO-8822', supplier: 'Silicon Core Foundry', itemsCount: 20, totalCost: 5600, status: 'DISPATCHED' },
    ],
    totalValuationUsd: 41250,
  };
}

// 2. PulsePeople HRMS State
export interface PulsePeopleHrmsState {
  employees: Array<{ id: string; name: string; role: string; department: string; status: 'ACTIVE' | 'ON_LEAVE'; avatar: string }>;
  leaveRequests: Array<{ id: string; employeeName: string; type: string; days: number; status: 'PENDING' | 'APPROVED' | 'REJECTED' }>;
  monthlyPayrollUsd: number;
  payrollStatus: 'SCHEDULED' | 'PROCESSED';
}

export function generateInitialPulsePeopleState(): PulsePeopleHrmsState {
  return {
    employees: [
      { id: 'emp-1', name: 'Aarav Patel', role: 'Staff Software Architect', department: 'Engineering', status: 'ACTIVE', avatar: '👨‍💻' },
      { id: 'emp-2', name: 'Elena Rostova', role: 'Head of Product Design', department: 'Design', status: 'ACTIVE', avatar: '👩‍🎨' },
      { id: 'emp-3', name: 'Marcus Chen', role: 'Site Reliability Lead', department: 'DevOps', status: 'ON_LEAVE', avatar: '🧑‍💼' },
      { id: 'emp-4', name: 'Sarah Jenkins', role: 'VP of Customer Success', department: 'Support', status: 'ACTIVE', avatar: '👩‍💻' },
    ],
    leaveRequests: [
      { id: 'LR-101', employeeName: 'Marcus Chen', type: 'Annual Leave', days: 4, status: 'APPROVED' },
      { id: 'LR-102', employeeName: 'Sarah Jenkins', type: 'Conference Travel', days: 2, status: 'PENDING' },
    ],
    monthlyPayrollUsd: 48500,
    payrollStatus: 'SCHEDULED',
  };
}

// 3. TaskFlow Sprint OS State
export interface TaskFlowState {
  sprintName: string;
  daysRemaining: number;
  tasks: Array<{ id: string; title: string; assignee: string; points: number; column: 'todo' | 'in_progress' | 'review' | 'done' }>;
}

export function generateInitialTaskFlowState(): TaskFlowState {
  return {
    sprintName: 'Sprint 24: Core Cloud Resiliency',
    daysRemaining: 6,
    tasks: [
      { id: 'TSK-401', title: 'Implement Redis Cluster auto-failover', assignee: 'Aarav P.', points: 8, column: 'in_progress' },
      { id: 'TSK-402', title: 'Migrate auth service to Next.js App Router', assignee: 'Dev Team', points: 5, column: 'done' },
      { id: 'TSK-403', title: 'Audit OWASP API Top 10 surface', assignee: 'SecOps', points: 3, column: 'review' },
      { id: 'TSK-404', title: 'Build automated nightly stress test suite', assignee: 'QA Bot', points: 5, column: 'todo' },
    ],
  };
}

// 4. Lumina Pine Suite State
export interface LuminaPineState {
  activeSymbol: string;
  timeframe: string;
  signals: Array<{ id: string; timestamp: string; type: 'STRONG_BUY' | 'BUY' | 'SELL' | 'STRONG_SELL'; price: number; rsi: number; note: string }>;
  currentIndicators: {
    ema20: number;
    ema50: number;
    supertrend: 'BULLISH' | 'BEARISH';
    volatilityIndex: number;
  };
}

export function generateInitialLuminaPineState(): LuminaPineState {
  return {
    activeSymbol: 'BTC/USDT',
    timeframe: '15m',
    signals: [
      { id: 'SIG-901', timestamp: '14:30 UTC', type: 'STRONG_BUY', price: 92450, rsi: 34.2, note: 'Triple Confluence SuperTrend + Volume Break' },
      { id: 'SIG-902', timestamp: '11:15 UTC', type: 'BUY', price: 91800, rsi: 41.5, note: 'EMA 20/50 Golden Cross' },
    ],
    currentIndicators: {
      ema20: 92310,
      ema50: 91980,
      supertrend: 'BULLISH',
      volatilityIndex: 18.4,
    },
  };
}

// 5. TradeCraft Analytics State
export interface TradeCraftState {
  trades: Array<{ id: string; symbol: string; direction: 'LONG' | 'SHORT'; pnlUsd: number; returnPct: number; riskReward: string; status: 'CLOSED' | 'OPEN' }>;
  metrics: {
    winRatePct: number;
    profitFactor: number;
    expectancyUsd: number;
    totalClosedPnL: number;
  };
}

export function generateInitialTradeCraftState(): TradeCraftState {
  return {
    trades: [
      { id: 'TRD-501', symbol: 'NVDA', direction: 'LONG', pnlUsd: 1420, returnPct: 4.8, riskReward: '1:3.2', status: 'CLOSED' },
      { id: 'TRD-502', symbol: 'TSLA', direction: 'SHORT', pnlUsd: -380, returnPct: -1.2, riskReward: '1:2.0', status: 'CLOSED' },
      { id: 'TRD-503', symbol: 'BTC/USDT', direction: 'LONG', pnlUsd: 2890, returnPct: 7.1, riskReward: '1:4.1', status: 'CLOSED' },
    ],
    metrics: {
      winRatePct: 66.7,
      profitFactor: 2.85,
      expectancyUsd: 1310,
      totalClosedPnL: 3930,
    },
  };
}

// 6. MatrixCompute Cluster State
export interface MatrixComputeState {
  clusterStatus: 'IDLE' | 'OPTIMIZING' | 'COMPLETED';
  activeNodes: number;
  totalCombinationsTested: number;
  topSharpeRatio: number;
  bestParameters: {
    fastEma: number;
    slowEma: number;
    atrMultiplier: number;
    profitFactor: number;
  };
}

export function generateInitialMatrixComputeState(): MatrixComputeState {
  return {
    clusterStatus: 'COMPLETED',
    activeNodes: 16,
    totalCombinationsTested: 14400,
    topSharpeRatio: 2.42,
    bestParameters: {
      fastEma: 14,
      slowEma: 48,
      atrMultiplier: 2.5,
      profitFactor: 2.15,
    },
  };
}

// 7. HyperStore E-Commerce State
export interface HyperStoreState {
  cart: Array<{ id: string; name: string; price: number; qty: number }>;
  discountCodeApplied?: string;
  orderPlaced: boolean;
  orderNumber?: string;
}

export function generateInitialHyperStoreState(): HyperStoreState {
  return {
    cart: [
      { id: 'prod-1', name: 'Ultra-Carbon Mechanical Keyboard', price: 189, qty: 1 },
      { id: 'prod-2', name: 'Studio USB-C Microphone Arm', price: 79, qty: 1 },
    ],
    orderPlaced: false,
  };
}

// 8. ScheduleLux Booking State
export interface ScheduleLuxState {
  selectedService: string;
  availableSlots: string[];
  bookedAppointments: Array<{ id: string; clientName: string; service: string; time: string; status: 'CONFIRMED' }>;
}

export function generateInitialScheduleLuxState(): ScheduleLuxState {
  return {
    selectedService: 'Enterprise Architecture Strategy Session (60m)',
    availableSlots: ['Tomorrow 10:00 AM UTC', 'Tomorrow 02:30 PM UTC', 'Thursday 11:00 AM UTC'],
    bookedAppointments: [
      { id: 'BK-701', clientName: 'Devin Vance (Apex Labs)', service: 'SaaS Codebase Readiness Audit', time: 'Today 04:00 PM UTC', status: 'CONFIRMED' },
    ],
  };
}

// 9. VaultPortal State
export interface VaultPortalState {
  documents: Array<{ id: string; title: string; category: string; sizeKb: number; uploadedAt: string; securityTier: 'CONFIDENTIAL' | 'RESTRICTED' }>;
  vaultAuditStatus: 'VERIFIED_ENCRYPTED';
}

export function generateInitialVaultPortalState(): VaultPortalState {
  return {
    documents: [
      { id: 'DOC-1', title: 'Master Service Agreement 2026', category: 'Legal', sizeKb: 420, uploadedAt: 'Oct 28, 2026', securityTier: 'RESTRICTED' },
      { id: 'DOC-2', title: 'SOC 2 Type II Compliance Report', category: 'Compliance', sizeKb: 1850, uploadedAt: 'Oct 29, 2026', securityTier: 'CONFIDENTIAL' },
      { id: 'DOC-3', title: 'System Architecture Specification v3.2', category: 'Technical', sizeKb: 920, uploadedAt: 'Oct 30, 2026', securityTier: 'RESTRICTED' },
    ],
    vaultAuditStatus: 'VERIFIED_ENCRYPTED',
  };
}

// 10. EnterprisePrime Corporate Hub State
export interface EnterprisePrimeState {
  articles: Array<{ id: string; title: string; author: string; views: number; tag: string }>;
  announcements: Array<{ id: string; text: string; date: string; priority: 'HIGH' | 'NORMAL' }>;
}

export function generateInitialEnterprisePrimeState(): EnterprisePrimeState {
  return {
    articles: [
      { id: 'KB-1', title: 'Zero Trust Remote Work & SSH Key Rotation Standards', author: 'SecOps', views: 342, tag: 'Security' },
      { id: 'KB-2', title: 'Quarterly OKR Framework & Execution Playbook', author: 'Executive Office', views: 618, tag: 'Strategy' },
    ],
    announcements: [
      { id: 'ANN-1', text: 'Q4 Global Engineering Hackathon Kickoff on Friday', date: 'Oct 31, 2026', priority: 'HIGH' },
    ],
  };
}

// 11. FieldForce Service Mobile State
export interface FieldForceState {
  dispatches: Array<{ id: string; clientName: string; address: string; issue: string; priority: 'URGENT' | 'STANDARD'; status: 'ASSIGNED' | 'EN_ROUTE' | 'COMPLETED' }>;
  technicianStatus: 'AVAILABLE' | 'EN_ROUTE' | 'ON_SITE';
}

export function generateInitialFieldForceState(): FieldForceState {
  return {
    dispatches: [
      { id: 'JOB-901', clientName: 'Beacon Data Center', address: 'Bldg 4, High-Tech Campus', issue: 'Fiber switch redundant power failure', priority: 'URGENT', status: 'EN_ROUTE' },
      { id: 'JOB-902', clientName: 'Horizon Financial', address: 'Floor 18, Commercial Tower', issue: 'Biometric server gateway offline', priority: 'STANDARD', status: 'ASSIGNED' },
    ],
    technicianStatus: 'EN_ROUTE',
  };
}

// 12. ZenithFit Mobile State
export interface ZenithFitState {
  dailyCalories: number;
  calorieTarget: number;
  waterGlasses: number;
  todaysWorkout: string;
  completedExercises: Array<{ name: string; sets: string; reps: string }>;
}

export function generateInitialZenithFitState(): ZenithFitState {
  return {
    dailyCalories: 1840,
    calorieTarget: 2400,
    waterGlasses: 6,
    todaysWorkout: 'Hypertrophy Upper Body & Core',
    completedExercises: [
      { name: 'Incline Dumbbell Press', sets: '4', reps: '10' },
      { name: 'Weighted Pull-Ups', sets: '3', reps: '8' },
    ],
  };
}

// 13. DistribuX Wholesale Ordering Mobile State
export interface DistribuXState {
  catalog: Array<{ id: string; name: string; packSize: string; unitPrice: number; moq: number }>;
  activeOrderItems: Array<{ id: string; name: string; qty: number; lineTotal: number }>;
  orderStatus: 'DRAFT' | 'SUBMITTED';
}

export function generateInitialDistribuXState(): DistribuXState {
  return {
    catalog: [
      { id: 'CAT-1', name: 'Industrial Grade Lubricant 20L', packSize: 'Drum', unitPrice: 110, moq: 5 },
      { id: 'CAT-2', name: 'Precision Ball Bearings #608', packSize: 'Box of 100', unitPrice: 45, moq: 10 },
      { id: 'CAT-3', name: 'NEMA-17 Stepper Motors', packSize: 'Crate of 20', unitPrice: 240, moq: 2 },
    ],
    activeOrderItems: [
      { id: 'CAT-1', name: 'Industrial Grade Lubricant 20L', qty: 5, lineTotal: 550 },
    ],
    orderStatus: 'DRAFT',
  };
}

// 14. DocuLex AI Intelligence State
export interface DocuLexState {
  analyzedContractName: string;
  overallRiskScore: 'LOW' | 'MEDIUM' | 'HIGH';
  findings: Array<{ id: string; clause: string; issue: string; severity: 'HIGH' | 'MEDIUM' | 'LOW'; redlineSuggestion: string }>;
  auditCompleted: boolean;
}

export function generateInitialDocuLexState(): DocuLexState {
  return {
    analyzedContractName: 'Enterprise SaaS Master Subscription Agreement',
    overallRiskScore: 'MEDIUM',
    findings: [
      { id: 'FND-1', clause: 'Section 11.2 — Limitation of Liability', issue: 'Uncapped mutual indemnification for indirect damages.', severity: 'HIGH', redlineSuggestion: 'Cap indirect liability to 12 months fees paid under applicable Order Form.' },
      { id: 'FND-2', clause: 'Section 8.4 — Data Portability', issue: 'Missing statutory 30-day post-termination transition export guarantee.', severity: 'MEDIUM', redlineSuggestion: 'Add requirement for Vendor to provide JSON/CSV raw data backup within 14 calendar days of termination.' },
    ],
    auditCompleted: true,
  };
}

// 15. Voxen Conversational AI State
export interface VoxenState {
  receptionistStatus: 'ONLINE' | 'ACTIVE_CALL';
  activeCall: {
    callerNumber: string;
    intent: string;
    sentiment: 'POSITIVE' | 'NEUTRAL';
    durationSeconds: number;
    transcript: Array<{ speaker: 'Caller' | 'Voxen AI'; text: string }>;
  };
  todayCallsHandled: number;
}

export function generateInitialVoxenState(): VoxenState {
  return {
    receptionistStatus: 'ONLINE',
    activeCall: {
      callerNumber: '+1 (555) 839-2041',
      intent: 'Schedule Enterprise Demo',
      sentiment: 'POSITIVE',
      durationSeconds: 48,
      transcript: [
        { speaker: 'Voxen AI', text: 'Thank you for calling SapCod Innovation Lab. How can I direct your inquiry today?' },
        { speaker: 'Caller', text: 'Hi, I would like to schedule a strategy call regarding the Algo Trading Bridge codebase.' },
        { speaker: 'Voxen AI', text: 'Certainly! I can confirm our Senior Architect has an opening tomorrow at 2:30 PM UTC. Shall I reserve that for you?' },
      ],
    },
    todayCallsHandled: 34,
  };
}

// 16. OmniSync Autonomous Pipeline State
export interface OmniSyncState {
  pipelineStatus: 'RUNNING' | 'IDLE';
  leadsProcessed: number;
  leadsQueue: Array<{ id: string; domain: string; companyName: string; enrichmentScore: number; techStack: string; decisionMaker: string; status: 'ENRICHED' | 'VERIFIED' | 'QUEUED' }>;
}

export function generateInitialOmniSyncState(): OmniSyncState {
  return {
    pipelineStatus: 'RUNNING',
    leadsProcessed: 1842,
    leadsQueue: [
      { id: 'L-1', domain: 'apexfintech.io', companyName: 'Apex FinTech Solutions', enrichmentScore: 94, techStack: 'Next.js, Python, AWS', decisionMaker: 'CTO (Verified)', status: 'ENRICHED' },
      { id: 'L-2', domain: 'cloudscale.ai', companyName: 'CloudScale Intelligence', enrichmentScore: 88, techStack: 'React, GCP, Kafka', decisionMaker: 'VP Engineering', status: 'VERIFIED' },
      { id: 'L-3', domain: 'vortexcapital.co', companyName: 'Vortex Quantitative Capital', enrichmentScore: 91, techStack: 'C++, Rust, Linux', decisionMaker: 'Chief Risk Officer', status: 'QUEUED' },
    ],
  };
}

/**
 * Universal State Initializer for any portfolio project slug
 */
export function getInitialDemoStateForProject(slug: string): Record<string, unknown> {
  switch (slug) {
    case 'omni-core-erp': return generateInitialOmniCoreState() as unknown as Record<string, unknown>;
    case 'pulse-people-hrms': return generateInitialPulsePeopleState() as unknown as Record<string, unknown>;
    case 'taskflow-sprint-os': return generateInitialTaskFlowState() as unknown as Record<string, unknown>;
    case 'lumina-pine-suite': return generateInitialLuminaPineState() as unknown as Record<string, unknown>;
    case 'tradecraft-analytics-journal': return generateInitialTradeCraftState() as unknown as Record<string, unknown>;
    case 'backtest-matrix-cluster': return generateInitialMatrixComputeState() as unknown as Record<string, unknown>;
    case 'hyperstore-headless-ecom': return generateInitialHyperStoreState() as unknown as Record<string, unknown>;
    case 'schedulux-booking-system': return generateInitialScheduleLuxState() as unknown as Record<string, unknown>;
    case 'vaultportal-client-collab': return generateInitialVaultPortalState() as unknown as Record<string, unknown>;
    case 'enterpriseprime-corp-hub': return generateInitialEnterprisePrimeState() as unknown as Record<string, unknown>;
    case 'fieldforce-service-app': return generateInitialFieldForceState() as unknown as Record<string, unknown>;
    case 'zenith-wellness-mobile': return generateInitialZenithFitState() as unknown as Record<string, unknown>;
    case 'distribux-mobile-ordering': return generateInitialDistribuXState() as unknown as Record<string, unknown>;
    case 'doculex-ai-intelligence': return generateInitialDocuLexState() as unknown as Record<string, unknown>;
    case 'voxen-conversational-ai': return generateInitialVoxenState() as unknown as Record<string, unknown>;
    case 'omnisync-autonomous-pipeline': return generateInitialOmniSyncState() as unknown as Record<string, unknown>;
    default: return {};
  }
}
