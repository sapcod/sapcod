import nodemailer from 'nodemailer';

// Branded Transactional Email System for SapCod (From: info@sapcod.com via Hostinger SMTP)

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

/**
 * Creates and returns a nodemailer Transporter.
 * Configured with Hostinger SMTP defaults:
 * Host: smtp.hostinger.com
 * Port: 465 (SSL) or 587 (TLS)
 * User: info@sapcod.com
 */
function getEmailTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.hostinger.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = process.env.SMTP_SECURE !== 'false' && (port === 465); // true for 465, false for 587
  const user = process.env.SMTP_USER || process.env.NEXT_PUBLIC_OFFICIAL_EMAIL || 'info@sapcod.com';
  const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '';

  if (!pass) {
    // When SMTP_PASS is not configured yet, return null so we can log safely without crashing
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user,
      pass,
    },
    // Strict TLS certificate verification for enterprise communication
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
  });
}

function htmlToPlainText(html: string, fallbackSubject: string): string {
  const stripped = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|h4|div|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return stripped || fallbackSubject;
}

export async function sendBrandedEmail({ to, subject, html, text, replyTo }: EmailOptions) {
  const fromEmail = process.env.SMTP_USER || process.env.NEXT_PUBLIC_OFFICIAL_EMAIL || 'info@sapcod.com';
  const companyName = process.env.NEXT_PUBLIC_COMPANY_NAME || 'SapCod';
  const fromHeader = `"${companyName}" <${fromEmail}>`;

  const brandedTemplate = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #040a14; color: #e2e8f0; margin: 0; padding: 24px; }
          .container { max-width: 600px; margin: 0 auto; background: #0b1528; border: 1px solid rgba(0, 102, 255, 0.25); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }
          .header { background: linear-gradient(135deg, #07111f, #0f1d38); padding: 28px; text-align: center; border-bottom: 1px solid rgba(0,102,255,0.2); }
          .header h1 { margin: 0; font-size: 24px; letter-spacing: 1.5px; color: #ffffff; }
          .header span { color: #0066ff; }
          .content { padding: 32px 28px; line-height: 1.6; color: #cbd5e1; }
          .content h2 { color: #ffffff; margin-top: 0; font-size: 20px; }
          .footer { background: #070d18; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid rgba(255,255,255,0.06); }
          .footer a { color: #0066ff; text-decoration: none; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>SAP<span>COD</span></h1>
            <p style="margin:4px 0 0; font-size:12px; color:#94a3b8; text-transform:uppercase; letter-spacing:2px;">AI-Powered IT Solutions & Enterprise Engineering</p>
          </div>
          <div class="content">
            ${html}
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
            <p>Official Contact: <a href="mailto:${fromEmail}">${fromEmail}</a> | <a href="https://sapcod.com">www.sapcod.com</a></p>
            <p>ISO 27001 Certified • GDPR Compliant • 99.9% Uptime SLA</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const transporter = getEmailTransporter();

  if (!transporter) {
    console.log(`ℹ️ [Email Simulation] Hostinger SMTP password not set in .env yet. Logged dispatch: To: ${to} | Subject: "${subject}" | From: ${fromEmail}`);
    return { success: true, simulated: true, to, from: fromEmail, subject };
  }

  try {
    const info = await transporter.sendMail({
      from: fromHeader,
      to,
      subject,
      html: brandedTemplate,
      text: text || htmlToPlainText(html, subject),
      replyTo: replyTo || fromEmail,
    });

    console.log(`✅ [Hostinger SMTP Email Sent] MessageId: ${info.messageId} | To: ${to} | Subject: "${subject}"`);
    return { success: true, messageId: info.messageId, to, from: fromEmail, subject };
  } catch (error) {
    console.error('❌ [Hostinger SMTP Send Failed]:', error);
    // Non-fatal return so API callers don't throw internal server errors
    return { success: false, error: (error as Error).message, to, from: fromEmail, subject };
  }
}

/**
 * Send an internal alert email to info@sapcod.com whenever a new lead, appointment, or contact comes in
 */
export async function sendAdminLeadAlert({
  type,
  senderName,
  senderEmail,
  senderPhone,
  details,
}: {
  type: string;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  details: string;
}) {
  const adminEmail = process.env.ADMIN_ALERT_EMAIL || process.env.NEXT_PUBLIC_OFFICIAL_EMAIL || 'info@sapcod.com';

  const html = `
    <h2>🔔 New Inquiry Alert: ${type}</h2>
    <p>A new visitor submitted a request on <a href="https://sapcod.com">sapcod.com</a>:</p>
    <div style="background:#0f172a; padding:16px; border-radius:10px; border:1px solid rgba(255,255,255,0.08); margin:16px 0;">
      <p style="margin:4px 0;"><strong>Name:</strong> ${senderName}</p>
      <p style="margin:4px 0;"><strong>Email:</strong> <a href="mailto:${senderEmail}" style="color:#38bdf8;">${senderEmail}</a></p>
      ${senderPhone ? `<p style="margin:4px 0;"><strong>Phone:</strong> ${senderPhone}</p>` : ''}
      <p style="margin:4px 0;"><strong>Type:</strong> ${type}</p>
      <div style="margin-top:12px; padding-top:12px; border-top:1px solid rgba(255,255,255,0.08);">
        <strong>Message / Scope:</strong>
        <p style="margin:6px 0 0; color:#cbd5e1; white-space:pre-wrap;">${details}</p>
      </div>
    </div>
    <p>You can reply directly to the client by clicking their email above or manage this via the <a href="https://sapcod.com/portal/login" style="color:#0066ff;">Admin Portal</a>.</p>
  `;

  return sendBrandedEmail({
    to: adminEmail,
    subject: `🚨 [New Lead] ${type} from ${senderName}`,
    html,
    replyTo: senderEmail,
  });
}
