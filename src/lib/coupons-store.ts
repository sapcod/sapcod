import { promises as fs } from 'fs';
import path from 'path';

export interface CouponItem {
  id: string;
  code: string;
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  minAmount: number;
  description: string;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

export const DEFAULT_COUPONS: CouponItem[] = [
  {
    id: 'cpn-welcome10',
    code: 'SAPCOD10',
    discountType: 'PERCENT',
    discountValue: 10,
    minAmount: 1000,
    description: '10% instant launch discount on all services',
    isActive: true,
    usageCount: 0,
    createdAt: new Date().toISOString(),
  },
];

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'coupons.json');

export async function readCoupons(): Promise<CouponItem[]> {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    try {
      await writeCoupons(DEFAULT_COUPONS);
    } catch {
      // ignore
    }
  }
  return [...DEFAULT_COUPONS];
}

export async function writeCoupons(items: CouponItem[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2), 'utf-8');
}
