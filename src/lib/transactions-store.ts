import { promises as fs } from 'fs';
import path from 'path';

export interface TransactionRecord {
  id: string;
  txnRef: string;
  orderId: string;
  invoiceRef: string;
  projectCode?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  companyName?: string;
  serviceSlug: string;
  serviceName: string;
  billingMonths?: number;
  baseAmount: number;
  discountAmount: number;
  couponCode?: string;
  finalAmount: number;
  currency: string;
  gateway: 'RAZORPAY' | 'CASHFREE';
  gatewayPaymentId?: string;
  paymentMethod?: string;
  failureReason?: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  isPaymentLink?: boolean;
  paidAt?: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'transactions.json');

export async function readTransactions(): Promise<TransactionRecord[]> {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function appendTransaction(txn: TransactionRecord): Promise<TransactionRecord[]> {
  const list = await readTransactions();
  const updated = [txn, ...list];
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

export async function updateTransaction(
  txnRef: string,
  patch: Partial<TransactionRecord>
): Promise<TransactionRecord | null> {
  const list = await readTransactions();
  const idx = list.findIndex((t) => t.txnRef === txnRef);
  if (idx === -1) return null;
  const updatedItem: TransactionRecord = { ...list[idx], ...patch };
  list[idx] = updatedItem;
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(list, null, 2), 'utf-8');
  return updatedItem;
}
