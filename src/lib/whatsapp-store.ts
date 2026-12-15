import { promises as fs } from 'fs';
import path from 'path';
import { DEFAULT_WHATSAPP_AGENTS, WhatsAppAgent } from './whatsapp-data';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'whatsapp-agents.json');

export async function readWhatsAppAgents(): Promise<WhatsAppAgent[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }
  } catch {
    try {
      await writeWhatsAppAgents(DEFAULT_WHATSAPP_AGENTS);
    } catch {
      // ignore
    }
  }
  return [...DEFAULT_WHATSAPP_AGENTS];
}

export async function writeWhatsAppAgents(items: WhatsAppAgent[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const normalized = items
    .map((item, idx) => ({
      ...item,
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx + 1,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  await fs.writeFile(DATA_FILE, JSON.stringify(normalized, null, 2), 'utf-8');
}
