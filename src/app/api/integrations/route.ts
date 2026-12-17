import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readIntegrations, writeIntegrations } from '@/lib/integrations-store';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const isPublic = searchParams.get('public') === 'true';
  const cfg = await readIntegrations();

  if (isPublic) {
    return NextResponse.json({
      success: true,
      gateways: {
        razorpay: {
          enabled: cfg.razorpay.enabled,
          mode: cfg.razorpay.mode,
          keyId: cfg.razorpay.keyId,
        },
        cashfree: {
          enabled: cfg.cashfree.enabled,
          mode: cfg.cashfree.mode,
        },
      },
    });
  }

  const user = await getCurrentUser();
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  return NextResponse.json({ success: true, config: cfg });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const body = await req.json();
  const current = await readIntegrations();
  const nextEmail = { ...current.email, ...(body?.email || {}) };
  if (typeof nextEmail.smtpPass === 'string' && (nextEmail.smtpHost || '').toLowerCase().includes('gmail')) {
    nextEmail.smtpPass = nextEmail.smtpPass.replace(/\s+/g, '');
  }
  const next = {
    razorpay: { ...current.razorpay, ...(body?.razorpay || {}) },
    cashfree: { ...current.cashfree, ...(body?.cashfree || {}) },
    email: nextEmail,
    googleMeet: { ...current.googleMeet, ...(body?.googleMeet || {}) },
    telegram: { ...current.telegram, ...(body?.telegram || {}) },
    raiaDemo: {
      gateEnabled: current.raiaDemo?.gateEnabled ?? true,
      exitFeedbackEnabled: current.raiaDemo?.exitFeedbackEnabled ?? true,
      syncLeadsToSapcod: current.raiaDemo?.syncLeadsToSapcod ?? true,
      ...(body?.raiaDemo || {}),
    },
  };

  await writeIntegrations(next);
  return NextResponse.json({ success: true, config: next });
}
