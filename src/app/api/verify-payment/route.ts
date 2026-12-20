import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readIntegrations } from '@/lib/integrations-store';

export async function POST(req: NextRequest) {
  const integrations = await readIntegrations();
  const keySecret = (integrations.razorpay.keySecret || process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) {
    return NextResponse.json(
      { error: 'Razorpay secret key is not configured.' },
      { status: 500 }
    );
  }

  let body: {
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const orderId =
    typeof body?.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
  const paymentId =
    typeof body?.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
  const signature =
    typeof body?.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      {
        success: false,
        verified: false,
        error: 'Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature.',
      },
      { status: 400 }
    );
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const actualBuf = Buffer.from(signature, 'utf8');

  const isValid =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!isValid) {
    return NextResponse.json(
      {
        success: false,
        verified: false,
        error: 'Payment signature verification failed.',
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    verified: true,
    order_id: orderId,
    payment_id: paymentId,
  });
}
