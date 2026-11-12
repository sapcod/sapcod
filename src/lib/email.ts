import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';

// Branded Transactional Email System for SapCod Innovation Lab Pvt Ltd (From: info@sapcod.com via Hostinger SMTP)

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  badge?: string;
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

export async function sendBrandedEmail({ to, subject, html, text, replyTo, badge = 'Official Notification' }: EmailOptions) {
  const fromEmail = process.env.SMTP_USER || process.env.NEXT_PUBLIC_OFFICIAL_EMAIL || 'info@sapcod.com';
  const legalCompanyName = 'SapCod Innovation Lab Pvt Ltd';
  const fromHeader = `"${legalCompanyName}" <${fromEmail}>`;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sapcod.com').replace(/\/$/, '');

  // Check if logo exists locally for CID inline attachment
  const logoPath = path.join(process.cwd(), 'public', 'assets', 'sapcod_logo.png');
  const hasLocalLogo = fs.existsSync(logoPath);

  const attachments: Array<{ filename: string; path: string; cid: string }> = [];
  let logoImgSrc = `${siteUrl}/assets/sapcod_logo.png`;

  if (hasLocalLogo) {
    attachments.push({
      filename: 'sapcod_logo.png',
      path: logoPath,
      cid: 'sapcod-logo@cid',
    });
    logoImgSrc = 'cid:sapcod-logo@cid';
  }

  const brandedTemplate = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { margin: 0; padding: 24px 12px; background-color: #050b14; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0; }
          .wrapper { max-width: 620px; margin: 0 auto; background: #0c1527; border: 1px solid rgba(0, 102, 255, 0.28); border-radius: 18px; overflow: hidden; box-shadow: 0 16px 48px rgba(0,0,0,0.6); }
          .header { background: radial-gradient(circle at 50% 0%, #0d2347 0%, #081120 100%); padding: 32px 28px 24px; text-align: center; border-bottom: 1px solid rgba(0,102,255,0.22); }
          .logo-img { max-height: 52px; width: auto; display: block; margin: 0 auto 12px; }
          .brand-title { font-size: 21px; font-weight: 800; color: #ffffff; margin: 0; letter-spacing: 0.5px; }
          .brand-subtitle { font-size: 11px; text-transform: uppercase; color: #38bdf8; font-weight: 700; letter-spacing: 2px; margin: 4px 0 0; }
          .badge-pill { display: inline-block; background: rgba(0, 102, 255, 0.16); border: 1px solid #0066ff; color: #60a5fa; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 12px; border-radius: 999px; margin-top: 12px; }
          .content { padding: 36px 32px; line-height: 1.65; color: #cbd5e1; font-size: 15px; }
          .content h2 { color: #ffffff; font-size: 22px; font-weight: 700; margin-top: 0; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 10px; }
          .content p { margin: 0 0 16px; }
          .content strong { color: #ffffff; }
          .info-card { background: #081120; border: 1px solid #1e293b; border-left: 4px solid #0066ff; border-radius: 10px; padding: 18px; margin: 20px 0; }
          .cta-btn { display: inline-block; background: linear-gradient(135deg, #0066ff, #0284c7); color: #ffffff !important; font-weight: 700; font-size: 14px; text-decoration: none; padding: 12px 26px; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,102,255,0.35); margin: 12px 0; }
          .support-strip { background: rgba(56, 189, 248, 0.05); border: 1px dashed rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 14px 18px; margin-top: 24px; font-size: 13px; color: #94a3b8; }
          .footer { background: #060b13; padding: 26px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid rgba(255,255,255,0.06); line-height: 1.7; }
          .footer a { color: #38bdf8; text-decoration: none; font-weight: 600; }
          .footer a:hover { text-decoration: underline; }
          .company-sign { font-weight: 700; color: #94a3b8; font-size: 13px; margin-bottom: 6px; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="header">
            <img src="${logoImgSrc}" alt="SapCod Innovation Lab" class="logo-img" />
            <div class="brand-title">SapCod Innovation Lab Pvt Ltd</div>
            <div class="brand-subtitle">Enterprise Software &bull; AI Agents &bull; FinTech Lab</div>
            <div class="badge-pill">${badge}</div>
          </div>
          <div class="content">
            ${html}
            <div class="support-strip">
              &#128172; <strong>Direct Assistance:</strong> Reply directly to this email or reach our solutions team at <a href="mailto:${fromEmail}" style="color:#38bdf8; text-decoration:none;">${fromEmail}</a>.
            </div>
          </div>
          <div class="footer">
            <div class="company-sign">&copy; ${new Date().getFullYear()} ${legalCompanyName}. All rights reserved.</div>
            <div>Registered Enterprise: New Delhi, India &bull; Serving Global Clients Across 15+ Countries</div>
            <div style="margin-top:6px;">
              <a href="${siteUrl}">Official Website</a> &bull; 
              <a href="${siteUrl}/portal/login">Client Workspace Portal</a> &bull; 
              <a href="mailto:${fromEmail}">${fromEmail}</a>
            </div>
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
      attachments: attachments.length > 0 ? attachments : undefined,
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
