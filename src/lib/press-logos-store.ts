import { promises as fs } from 'fs';
import path from 'path';
import {
  DEFAULT_PRESS_LOGOS_CONFIG,
  type PressLogoItem,
  type PressLogosConfig,
} from '@/lib/press-logos-data';

export { DEFAULT_PRESS_LOGOS_CONFIG };
export type { PressLogoItem, PressLogosConfig };

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'press-logos.json');

export async function readPressLogosConfig(): Promise<PressLogosConfig> {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed?.enabled === 'boolean' ? parsed.enabled : true,
      logos: Array.isArray(parsed?.logos) ? parsed.logos : DEFAULT_PRESS_LOGOS_CONFIG.logos,
    };
  } catch {
    return DEFAULT_PRESS_LOGOS_CONFIG;
  }
}

export async function writePressLogosConfig(config: PressLogosConfig): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(config, null, 2), 'utf-8');
}
