import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sendBrandedEmail } from '@/lib/email';
import { sanitizeEmail, sanitizePhone, sanitizeText } from '@/lib/sanitize';

function getOtpSecret(): string {
  return process.env.JWT_SECRET || process.env.SESSION_SECRET || 'sapcod-raia-demo-otp-secret-2026';
}

function signOtpToken(payload: Record<string, unknown>): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getOtpSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const fullName = sanitizeText(body.fullName || '', 100) || 'Demo Visitor';
    const mobile = sanitizePhone(body.mobile || '').replace(/\D/g, '').slice(-10);
    const email = sanitizeEmail(body.email || '');

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const otpCode = String(crypto.randomInt(1000, 10000));
    const exp = Date.now() + 10 * 60 * 1000;
    const otpHash = crypto
      .createHmac('sha256', getOtpSecret())
      .update(`${email}:${mobile}:${otpCode}`)
      .digest('hex');

    const mailRes = await sendBrandedEmail({
      to: email,
      subject: `${otpCode} is your 4-digit SEBI RA/IA Demo Verification Code`,
      badge: '4-Digit Demo Verification',
      html: `
        <h2>Your SEBI RA/IA Live Demo OTP Code</h2>
        <p>Hi <strong>${fullName}</strong>,</p>
        <p>Use the 4-digit verification code below to unlock the live SEBI RA/IA Automation Demo:</p>
        <div class="cred-card" style="text-align:center;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:1.2px;color:#0B5D6B;font-weight:700;">4-Digit Verification Code (Valid for 10 mins)</div>
          <div style="font-size:34px;font-weight:900;letter-spacing:10px;color:#0F172A;margin-top:6px;">${otpCode}</div>
        </div>
        <div class="info-card">
          <div><strong>Registered Email:</strong> ${email}</div>
          <div><strong>Mobile Number:</strong> +91 ${mobile}</div>
        </div>
      `,
    });

    if (!mailRes.success) {
      return NextResponse.json(
        {
          error:
            (mailRes as { error?: string }).error ||
            'Email OTP delivery failed. Check Gmail SMTP settings in SapCod Admin -> Integrations.',
        },
        { status: 502 }
      );
    }

    if ((mailRes as { simulated?: boolean }).simulated) {
      return NextResponse.json(
        {
          error:
            'Email OTP service is not active yet. Please save Gmail App Password in SapCod Admin (/portal/super-admin -> Integrations).',
        },
        { status: 503 }
      );
    }

    const token = signOtpToken({ fullName, mobile, email, otpHash, exp });
    const res = NextResponse.json({ ok: true });
    res.cookies.set('raia_otp_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 10,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to send verification code.' },
      { status: 500 }
    );
  }
}
