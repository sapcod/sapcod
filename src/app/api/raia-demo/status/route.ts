import { NextResponse } from 'next/server';
import { readIntegrations } from '@/lib/integrations-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cfg = await readIntegrations();
  const rawPass = cfg.email.smtpPass || process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '';
  const smtpHost = cfg.email.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com';
  const cleanPass = smtpHost.toLowerCase().includes('gmail')
    ? rawPass.replace(/\s+/g, '')
    : rawPass.trim();

  return NextResponse.json({
    gateEnabled: cfg.raiaDemo?.gateEnabled ?? true,
    exitFeedbackEnabled: cfg.raiaDemo?.exitFeedbackEnabled ?? true,
    emailConfigured: Boolean(cleanPass),
  });
}
