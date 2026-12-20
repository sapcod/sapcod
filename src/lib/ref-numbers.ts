import prisma from '@/lib/prisma';
import { readTransactions } from '@/lib/transactions-store';

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export async function nextInvoiceRef(): Promise<string> {
  try {
    const count = await prisma.invoice.count();
    for (let i = 1; i <= 25; i++) {
      const candidate = `INV-${pad3(count + i)}`;
      const exists = await prisma.invoice.findUnique({
        where: { invoiceRef: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
    }
  } catch {
    // fallback below
  }
  return `INV-${pad3(Math.floor(100 + Math.random() * 899))}`;
}

export async function nextProjectCode(): Promise<string> {
  try {
    const count = await prisma.project.count();
    for (let i = 1; i <= 25; i++) {
      const candidate = `PRJ-${pad3(count + i)}`;
      const exists = await prisma.project.findUnique({
        where: { projectCode: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
    }
  } catch {
    // fallback below
  }
  return `PRJ-${pad3(Math.floor(100 + Math.random() * 899))}`;
}

export async function nextQuoteRef(): Promise<string> {
  try {
    const count = await prisma.quotation.count();
    for (let i = 1; i <= 25; i++) {
      const candidate = `QT-${pad3(count + i)}`;
      const exists = await prisma.quotation.findUnique({
        where: { quoteRef: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
    }
  } catch {
    // fallback below
  }
  return `QT-${pad3(Math.floor(100 + Math.random() * 899))}`;
}

export async function nextCheckoutRefs(gateway: 'RAZORPAY' | 'CASHFREE'): Promise<{
  orderId: string;
  txnRef: string;
}> {
  const prefix = gateway === 'RAZORPAY' ? 'RZP' : 'CF';
  try {
    const txns = await readTransactions();
    const usedOrders = new Set(txns.map((t) => t.orderId));
    const usedTxns = new Set(txns.map((t) => t.txnRef));

    let orderId = `ORD-${pad3(txns.length + 1)}`;
    for (let i = 1; i <= 25; i++) {
      const cand = `ORD-${pad3(txns.length + i)}`;
      if (!usedOrders.has(cand)) {
        orderId = cand;
        break;
      }
    }

    let txnRef = `${prefix}-${pad3(txns.length + 1)}`;
    for (let i = 1; i <= 25; i++) {
      const cand = `${prefix}-${pad3(txns.length + i)}`;
      if (!usedTxns.has(cand)) {
        txnRef = cand;
        break;
      }
    }

    return { orderId, txnRef };
  } catch {
    const n = pad3(Math.floor(100 + Math.random() * 899));
    return { orderId: `ORD-${n}`, txnRef: `${prefix}-${n}` };
  }
}
