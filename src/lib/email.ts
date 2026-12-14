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
          body { margin: 0; padding: 28px 14px; background-color: #0b1120; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased; }
          .wrapper { max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 50px rgba(2, 6, 23, 0.35); }
          .top-accent { height: 4px; background: linear-gradient(90deg, #0066ff 0%, #0ea5e9 50%, #10b981 100%); }
          .header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 32px 28px 26px; text-align: center; border-bottom: 1px solid rgba(56, 189, 248, 0.2); }
          .logo-img { max-height: 52px; width: auto; display: block; margin: 0 auto 12px; }
          .brand-title { font-size: 20px; font-weight: 800; color: #f8fafc; margin: 0; letter-spacing: -0.3px; }
          .brand-subtitle { font-size: 11px; text-transform: uppercase; color: #38bdf8; font-weight: 700; letter-spacing: 1.8px; margin: 5px 0 0; }
          .badge-pill { display: inline-block; background: rgba(14, 165, 233, 0.14); border: 1px solid rgba(56, 189, 248, 0.35); color: #7dd3fc; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 5px 14px; border-radius: 999px; margin-top: 12px; }
          .content { padding: 34px 30px; line-height: 1.68; color: #334155; font-size: 15px; background: #ffffff; }
          .content h2 { color: #0f172a; font-size: 21px; font-weight: 800; margin-top: 0; margin-bottom: 14px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; letter-spacing: -0.3px; }
          .content p { margin: 0 0 14px; }
          .content strong { color: #0f172a; }
          .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0066ff; border-radius: 12px; padding: 20px; margin: 18px 0; }
          .cta-btn { display: inline-block; background: linear-gradient(135deg, #0066ff 0%, #0284c7 100%); color: #ffffff !important; font-weight: 700; font-size: 14px; text-decoration: none; padding: 12px 26px; border-radius: 10px; margin: 14px 0; box-shadow: 0 6px 18px rgba(0, 102, 255, 0.25); }
          .support-strip { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 14px 18px; margin-top: 24px; font-size: 13px; color: #166534; }
          .footer { background: #f8fafc; padding: 24px 22px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; line-height: 1.7; }
          .footer a { color: #0284c7; text-decoration: none; font-weight: 600; }
          .footer a:hover { text-decoration: underline; }
          .company-sign { font-weight: 700; color: #0f172a; font-size: 13px; margin-bottom: 4px; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="top-accent"></div>
          <div class="header">
            <img src="${logoImgSrc}" alt="SapCod Innovation Lab" class="logo-img" />
            <div class="brand-title">SapCod Innovation Lab Pvt Ltd</div>
            <div class="brand-subtitle">Enterprise Software &bull; AI Agents &bull; FinTech Lab</div>
            <div class="badge-pill">${badge}</div>
          </div>
          <div class="content">
            ${html}
            <div class="support-strip">
              &#128172; <strong>Direct Assistance:</strong> Reply directly to this email or reach our team at <a href="mailto:${fromEmail}" style="color:#0369a1; text-decoration:none; font-weight:600;">${fromEmail}</a>.
            </div>
          </div>
          <div class="footer">
            <div class="company-sign">&copy; ${new Date().getFullYear()} ${legalCompanyName}. All rights reserved.</div>
            <div>New Delhi, India &bull; Serving Global Clients Across 15+ Countries</div>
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
  const adminEmail = process.env.ADMIN_ALERT_EMAIL || 'sapcod.com@gmail.com';
  const receivedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

  const html = `
    <h2>&#128680; Instant Confirmation: ${type}</h2>
    <p>A new client request was just submitted on <a href="https://sapcod.com" style="color:#0284c7;font-weight:600;text-decoration:none;">sapcod.com</a>. Here are the complete details:</p>
    <div class="info-card" style="padding:20px;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:6px 0;color:#64748b;width:130px;font-weight:600;">Client Name</td>
          <td style="padding:6px 0;color:#0f172a;font-weight:700;">${senderName}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#64748b;font-weight:600;">Email</td>
          <td style="padding:6px 0;"><a href="mailto:${senderEmail}" style="color:#0284c7;font-weight:600;text-decoration:none;">${senderEmail}</a></td>
        </tr>
        ${senderPhone ? `
        <tr>
          <td style="padding:6px 0;color:#64748b;font-weight:600;">Phone / WhatsApp</td>
          <td style="padding:6px 0;color:#0f172a;font-weight:600;">${senderPhone}</td>
        </tr>` : ''}
        <tr>
          <td style="padding:6px 0;color:#64748b;font-weight:600;">Request Type</td>
          <td style="padding:6px 0;"><span style="background:#dbeafe;color:#1d4ed8;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;">${type}</span></td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#64748b;font-weight:600;">Received (IST)</td>
          <td style="padding:6px 0;color:#475569;">${receivedAt}</td>
        </tr>
      </table>
      <div style="margin-top:14px;padding-top:14px;border-top:1px solid #e2e8f0;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.6px;color:#64748b;font-weight:700;margin-bottom:6px;">Message / Scope Details</div>
        <div style="color:#1e293b;white-space:pre-wrap;line-height:1.6;">${details}</div>
      </div>
    </div>
    <div style="margin-top:18px;">
      <a href="mailto:${senderEmail}" class="cta-btn" style="margin-right:10px;">Reply to ${senderName} &rarr;</a>
      <a href="https://sapcod.com/portal/login" style="display:inline-block;background:#0f172a;color:#ffffff !important;font-weight:700;font-size:14px;text-decoration:none;padding:12px 22px;border-radius:10px;">Open Admin Portal</a>
    </div>
  `;

  return sendBrandedEmail({
    to: adminEmail,
    subject: `🚨 [SapCod Alert] ${type} — ${senderName}`,
    html,
    replyTo: senderEmail,
    badge: 'Instant Lead & Booking Alert',
  });
}
