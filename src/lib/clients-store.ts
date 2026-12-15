import { promises as fs } from 'fs';
import path from 'path';
import { ClientLogoItem, DEFAULT_CLIENT_LOGOS } from './clients-data';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'client-logos.json');

export async function readClientLogos(): Promise<ClientLogoItem[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }
  } catch {
    // Seed initial demo file if missing or unreadable
    try {
      await writeClientLogos(DEFAULT_CLIENT_LOGOS);
    } catch {
      // Ignore write failures on read-only FS
    }
  }
  return [...DEFAULT_CLIENT_LOGOS];
}

export async function writeClientLogos(items: ClientLogoItem[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const normalized = items
    .map((item, idx) => ({
      ...item,
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx + 1,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  await fs.writeFile(DATA_FILE, JSON.stringify(normalized, null, 2), 'utf-8');
}
