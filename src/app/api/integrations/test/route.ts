import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { OFFICIAL_ADMIN_EMAIL, sendBrandedEmail } from '@/lib/email';
import { sendInstantTelegramAlert } from '@/lib/telegram';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const type = body.type === 'email' ? 'email' : 'telegram';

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

    const targetEmail = (typeof body.smtpUser === 'string' && body.smtpUser.trim()) || OFFICIAL_ADMIN_EMAIL;
    const emailRes = await sendBrandedEmail({
      to: targetEmail,
      subject: 'SapCod SMTP Test — Instant Confirmation Active',
      html: `
        <h2>SMTP Email Test Successful</h2>
        <p>Your SapCod transactional email system is configured and sending from <strong>${targetEmail}</strong>.</p>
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
        ? `SMTP App Password not set yet — logged preview for ${OFFICIAL_ADMIN_EMAIL}.`
        : `Test email sent to ${OFFICIAL_ADMIN_EMAIL}!`,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Test failed.' },
      { status: 500 }
    );
  }
}
