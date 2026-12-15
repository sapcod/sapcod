import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readTransactions } from '@/lib/transactions-store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const txnRef = searchParams.get('txnRef');

  const all = await readTransactions();

  // Allow Thank You page lookup by exact txnRef right after checkout
  if (txnRef) {
    const match = all.find((t) => t.txnRef === txnRef);
    return NextResponse.json({ success: true, transaction: match || null });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  if (user.role === 'SUPER_ADMIN' || user.role === 'MANAGER') {
    return NextResponse.json({ success: true, transactions: all });
  }

  const mine = all.filter((t) => t.clientEmail.toLowerCase() === user.email.toLowerCase());
  return NextResponse.json({ success: true, transactions: mine });
}
