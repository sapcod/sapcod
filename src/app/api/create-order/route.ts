import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { readIntegrations } from '@/lib/integrations-store';

export async function POST(req: NextRequest) {
  const integrations = await readIntegrations();
  const keyId = (integrations.razorpay.keyId || process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (integrations.razorpay.keySecret || process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: 'Razorpay credentials are not configured.' },
      { status: 401 }
    );
  }

  let body: { amount?: unknown; currency?: unknown; receipt?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const amountPaise = Number(body?.amount);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    return NextResponse.json(
      { error: 'Amount must be at least 100 paise (INR 1.00).' },
      { status: 400 }
    );
  }

  const currency =
    typeof body?.currency === 'string' && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : 'INR';

  const receipt =
    typeof body?.receipt === 'string' && body.receipt.trim()
      ? body.receipt.trim().slice(0, 40)
      : `rcpt_${Date.now()}`;

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: Math.round(amountPaise),
      currency,
      receipt,
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err: unknown) {
    const rzpErr = err as { statusCode?: number; error?: { description?: string }; message?: string };
    const statusCode = rzpErr?.statusCode;
    const message =
      rzpErr?.error?.description || rzpErr?.message || 'Failed to create Razorpay order.';

    if (statusCode === 401) {
      return NextResponse.json({ error: message }, { status: 401 });
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
