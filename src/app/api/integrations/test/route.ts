import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { getCurrentUser } from '@/lib/auth';
import { OFFICIAL_ADMIN_EMAIL, sendBrandedEmail } from '@/lib/email';
import { readIntegrations } from '@/lib/integrations-store';
import { sendInstantTelegramAlert } from '@/lib/telegram';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const type =
      body.type === 'email' ? 'email' : body.type === 'razorpay' ? 'razorpay' : 'telegram';

    if (type === 'razorpay') {
      const cfg = await readIntegrations();
      const keyId = (typeof body.keyId === 'string' && body.keyId.trim()) || cfg.razorpay.keyId;
      const keySecret =
        (typeof body.keySecret === 'string' && body.keySecret.trim()) || cfg.razorpay.keySecret;
      const mode = body.mode === 'live' ? 'live' : 'test';

      if (!keyId || !keySecret) {
        return NextResponse.json(
          { success: false, error: 'Razorpay Key ID and Key Secret are required.' },
          { status: 400 }
        );
      }

      if (mode === 'test' && !keyId.startsWith('rzp_test_')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Test Mode requires a Key ID starting with "rzp_test_".',
          },
          { status: 400 }
        );
      }

      if (mode === 'live' && !keyId.startsWith('rzp_live_')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Live Mode requires a Key ID starting with "rzp_live_".',
          },
          { status: 400 }
        );
      }

      try {
        const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const order = await rzp.orders.create({
          amount: 100,
          currency: 'INR',
          receipt: `admin_test_${Date.now()}`,
        });

        return NextResponse.json({
          success: true,
          message: `Razorpay ${mode.toUpperCase()} connection verified! Test order created (${order.id}).`,
        });
      } catch (err: unknown) {
        const rzpErr = err as { statusCode?: number; error?: { description?: string }; message?: string };
        const desc =
          rzpErr?.error?.description ||
          rzpErr?.message ||
          'Razorpay authentication failed. Please check your Key ID and Key Secret.';
        return NextResponse.json(
          { success: false, error: desc },
          { status: rzpErr?.statusCode === 401 ? 401 : 400 }
        );
      }
    }

    if (type === 'telegram') {
      const result = await sendInstantTelegramAlert(
        `🔔 <b>SapCod Test Alert</b>\n\n✅ Your Telegram instant notification bridge is active!\nAdmin Email: <code>${OFFICIAL_ADMIN_EMAIL}</code>\nTime (IST): ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
        {
          skipDedupe: true,
          overrideBotToken: body.botToken,
          overrideChatId: body.chatId,
        }
      );

      if (!result.sent) {
        return NextResponse.json(
          {
            success: false,
            error: result.reason || 'Telegram test failed.',
            botUrl: result.botUrl,
            botUsername: result.botUsername,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Test alert sent to your Telegram!',
      });
    }

    const targetEmail =
      (typeof body.adminEmail === 'string' && body.adminEmail.trim()) ||
      (typeof body.smtpUser === 'string' && body.smtpUser.trim()) ||
      OFFICIAL_ADMIN_EMAIL;
    const emailRes = await sendBrandedEmail({
      to: targetEmail,
      subject: 'SapCod SMTP Test — Instant Confirmation Active',
      html: `
        <h2>SMTP Email Test Successful</h2>
        <p>Your SapCod transactional email system is configured and sending from <strong>${(typeof body.smtpUser === 'string' && body.smtpUser.trim()) || targetEmail}</strong>.</p>
        <p>Triggered by: ${user.email} at ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
      `,
      badge: 'SMTP Test',
      overrideEmail: {
        smtpHost: typeof body.smtpHost === 'string' ? body.smtpHost : undefined,
        smtpPort: typeof body.smtpPort === 'string' ? body.smtpPort : undefined,
        smtpUser: typeof body.smtpUser === 'string' ? body.smtpUser : undefined,
        smtpPass: typeof body.smtpPass === 'string' ? body.smtpPass : undefined,
      },
    });

    if (!emailRes.success) {
      return NextResponse.json(
        { success: false, error: (emailRes as any).error || 'Email test failed.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      simulated: Boolean((emailRes as any).simulated),
      message: (emailRes as any).simulated
        ? `SMTP Password not set yet — logged preview for ${targetEmail}.`
        : `Test email sent successfully to ${targetEmail}!`,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Test failed.' },
      { status: 500 }
    );
  }
}
