import { promises as fs } from 'fs';
import path from 'path';

export interface SupportAttachment {
  name: string;
  type: string;
  dataUrl: string;
}

export interface SupportHistoryEntry {
  id: string;
  ticketId: string;
  action: string;
  actor: string;
  createdAt: string;
}

interface SupportMetaStore {
  attachments: Record<string, SupportAttachment>;
  presence: {
    supportLastSeen?: number;
    supportName?: string;
    clients: Record<string, { name: string; lastSeen: number }>;
  };
  history: Record<string, SupportHistoryEntry[]>;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'support-meta.json');

const EMPTY_STORE: SupportMetaStore = {
  attachments: {},
  presence: { clients: {} },
  history: {},
};

export async function readSupportStore(): Promise<SupportMetaStore> {
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      attachments: parsed.attachments || {},
      presence: parsed.presence || { clients: {} },
      history: parsed.history || {},
    };
  } catch {
    return { attachments: {}, presence: { clients: {} }, history: {} };
  }
}

export async function writeSupportStore(store: SupportMetaStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export async function recordSupportPresence(user: {
  id: string;
  fullName: string;
  role: string;
}) {
  const store = await readSupportStore();
  const now = Date.now();
  if (user.role === 'CLIENT') {
    store.presence.clients[user.id] = { name: user.fullName, lastSeen: now };
  } else {
    store.presence.supportLastSeen = now;
    store.presence.supportName = user.fullName;
  }
  await writeSupportStore(store).catch(() => {});
  return store;
}

export async function addSupportHistory(
  ticketId: string,
  action: string,
  actor: string
) {
  const store = await readSupportStore();
  const list = store.history[ticketId] || [];
  list.push({
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ticketId,
    action,
    actor,
    createdAt: new Date().toISOString(),
  });
  store.history[ticketId] = list.slice(-40);
  await writeSupportStore(store).catch(() => {});
}
