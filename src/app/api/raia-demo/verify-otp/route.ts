import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { readIntegrations } from '@/lib/integrations-store';
import { escapeTelegramHtml, sendInstantTelegramAlert } from '@/lib/telegram';

function getOtpSecret(): string {
  return process.env.JWT_SECRET || process.env.SESSION_SECRET || 'sapcod-raia-demo-otp-secret-2026';
}

function verifySignedToken(token: string): {
  fullName: string;
  mobile: string;
  email: string;
  otpHash: string;
  exp: number;
} | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expected = crypto.createHmac('sha256', getOtpSecret()).update(data).digest('base64url');
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const otp = String(body.otp || '').trim();
    if (!/^\d{4}$/.test(otp)) {
      return NextResponse.json({ error: 'Enter the 4-digit verification code.' }, { status: 400 });
    }

    const token = req.cookies.get('raia_otp_token')?.value || '';
    const parsed = verifySignedToken(token);
    if (!parsed || parsed.exp < Date.now()) {
      return NextResponse.json(
        { error: 'Verification code expired. Please request a new OTP.' },
        { status: 400 }
      );
    }

    const expectedHash = crypto
      .createHmac('sha256', getOtpSecret())
      .update(`${parsed.email}:${parsed.mobile}:${otp}`)
      .digest('hex');

    if (expectedHash !== parsed.otpHash) {
      return NextResponse.json(
        { error: 'Incorrect 4-digit OTP. Please try again.' },
        { status: 401 }
      );
    }

    const cfg = await readIntegrations().catch(() => null);
    if (cfg?.raiaDemo?.syncLeadsToSapcod !== false) {
      try {
        await ensureCoreDatabaseReady();
        await prisma.contactInquiry.create({
          data: {
            name: parsed.fullName || 'RA/IA Demo Visitor',
            email: parsed.email,
            phone: parsed.mobile,
            subject: 'RA/IA Live Demo Unlocked (OTP Verified)',
            message: 'Verified 4-digit Email OTP on /raia',
            status: 'NEW',
          },
        });
      } catch (dbErr) {
        console.warn('raia-demo verify-otp DB log warning:', dbErr);
      }

      await sendInstantTelegramAlert(
        `🔓 <b>RA/IA Live Demo Unlocked</b>\n\n👤 <b>${escapeTelegramHtml(parsed.fullName)}</b>\n📧 ${escapeTelegramHtml(parsed.email)}\n📱 +91 ${escapeTelegramHtml(parsed.mobile)}\n🌐 Source: <code>/raia</code>`
      ).catch(() => {});
    }

    const res = NextResponse.json({
      ok: true,
      lead: {
        id: `raia-${Date.now()}`,
        fullName: parsed.fullName,
        email: parsed.email,
        mobile: parsed.mobile,
      },
    });
    res.cookies.delete('raia_otp_token');
    res.cookies.set('raia_demo_verified', '1', {
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed.' },
      { status: 500 }
    );
  }
}
