import { promises as fs } from 'fs';
import path from 'path';

export type StaffPermissionKey =
  | 'leads'
  | 'projects'
  | 'invoices'
  | 'tickets'
  | 'chat'
  | 'clients'
  | 'pricing'
  | 'marketing';

export const ALL_STAFF_PERMISSIONS: { key: StaffPermissionKey; label: string }[] = [
  { key: 'leads', label: 'Leads & Quotes CRM' },
  { key: 'projects', label: 'Projects & Tasks' },
  { key: 'invoices', label: 'Invoices & Payment Links' },
  { key: 'tickets', label: 'Support Tickets' },
  { key: 'chat', label: 'Live Support Chat' },
  { key: 'clients', label: 'Client Directory' },
  { key: 'pricing', label: 'Service Pricing' },
  { key: 'marketing', label: 'Marketing & Banners' },
];

export interface LeadAssignmentItem {
  leadId: string; // e.g. "quote:<id>" or "inquiry:<id>" or "apt:<id>"
  leadType: 'QUOTE' | 'INQUIRY' | 'APPOINTMENT';
  assignedToUserId: string;
  assignedToName: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSAL_SENT' | 'CONVERTED' | 'LOST';
  notes?: string;
  updatedAt: string;
}

export interface TeamCrmStore {
  permissionsByUserId: Record<string, StaffPermissionKey[]>;
  leadAssignments: Record<string, LeadAssignmentItem>;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'team-crm.json');

const DEFAULT_STORE: TeamCrmStore = {
  permissionsByUserId: {},
  leadAssignments: {},
};

export async function readTeamCrmStore(): Promise<TeamCrmStore> {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      permissionsByUserId: parsed?.permissionsByUserId || {},
      leadAssignments: parsed?.leadAssignments || {},
    };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

export async function writeTeamCrmStore(store: TeamCrmStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(store, null, 2), 'utf-8');
}
