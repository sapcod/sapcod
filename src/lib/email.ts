import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import { readIntegrations } from './integrations-store';
import { getSiteUrl } from './site-url';
import { escapeTelegramHtml, sendInstantTelegramAlert } from './telegram';

// Branded Transactional Email System for SapCod Innovation Lab

export const OFFICIAL_ADMIN_EMAIL = 'sapcod.com@gmail.com';

export interface EmailAttachment {
  filename: string;
  content: string;
  encoding?: 'base64' | 'utf-8';
  contentType?: string;
}

export interface EmailOverride {
  smtpHost?: string;
  smtpPort?: string;
  smtpUser?: string;
  smtpPass?: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  badge?: string;
  rawHtml?: boolean;
  customAttachments?: EmailAttachment[];
  overrideEmail?: EmailOverride;
}

function normalizeSmtpPassword(host: string, rawPass: string): string {
  const trimmed = rawPass.trim();
  if (!trimmed) return '';
  if (host.toLowerCase().includes('gmail.com')) {
    return trimmed.replace(/\s+/g, '');
  }
  return trimmed;
}

async function getEmailTransporter(overrideEmail?: EmailOverride) {
  const savedCfg = await readIntegrations().catch(() => null);
  const savedEmail = savedCfg?.email;

  const host = (
    overrideEmail?.smtpHost?.trim() ||
    savedEmail?.smtpHost?.trim() ||
    process.env.SMTP_HOST ||
    'smtp.gmail.com'
  ).trim();
  const port = parseInt(
    overrideEmail?.smtpPort?.trim() ||
      savedEmail?.smtpPort?.trim() ||
      process.env.SMTP_PORT ||
      '465',
    10
  );
  const secure = port === 465;
  const user = (
    overrideEmail?.smtpUser?.trim() ||
    savedEmail?.smtpUser?.trim() ||
    process.env.SMTP_USER ||
    OFFICIAL_ADMIN_EMAIL
  ).trim();
  const rawPass =
    overrideEmail?.smtpPass ||
    savedEmail?.smtpPass ||
    process.env.SMTP_PASS ||
    process.env.SMTP_PASSWORD ||
    '';
  const pass = normalizeSmtpPassword(host, rawPass);

  if (!pass) {
    return { transporter: null, fromEmail: user, smtpHost: host };
  }

  return {
    fromEmail: user,
    smtpHost: host,
    transporter: nodemailer.createTransport({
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
      tls: {
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2',
      },
    }),
  };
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

export async function sendBrandedEmail({
  to,
  subject,
  html,
  text,
  replyTo,
  badge = 'Official Notification',
  rawHtml = false,
  customAttachments = [],
  overrideEmail,
}: EmailOptions) {
  const fromEmail = process.env.SMTP_USER || OFFICIAL_ADMIN_EMAIL;
  const legalCompanyName = 'SapCod Innovation Lab';
  const fromHeader = `"${legalCompanyName}" <${fromEmail}>`;
  const siteUrl = getSiteUrl();

  const logoPath = path.join(process.cwd(), 'public', 'assets', 'sapcod_logo.png');
  const hasLocalLogo = fs.existsSync(logoPath);

  const attachments: Array<{ filename: string; path?: string; cid?: string; content?: string; encoding?: string; contentType?: string }> = [];
  let logoImgSrc = `${siteUrl}/assets/sapcod_logo.png`;

  if (!rawHtml && hasLocalLogo) {
    attachments.push({
      filename: 'sapcod_logo.png',
      path: logoPath,
      cid: 'sapcod-logo@cid',
    });
    logoImgSrc = 'cid:sapcod-logo@cid';
  }

  for (const att of customAttachments) {
    if (att?.filename && att?.content) {
      attachments.push({
        filename: att.filename,
        content: att.content,
        encoding: att.encoding || 'base64',
        contentType: att.contentType,
      });
    }
  }

  const brandedTemplate = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { margin: 0; padding: 32px 14px; background-color: #F4FAFB; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #475569; -webkit-font-smoothing: antialiased; }
          .wrapper { max-width: 640px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2ECEF; border-radius: 18px; overflow: hidden; box-shadow: 0 20px 44px -18px rgba(11, 93, 107, 0.16); }
          .top-accent { height: 5px; background: linear-gradient(90deg, #0B5D6B 0%, #45C4D6 60%, #059669 100%); }
          .header { background: linear-gradient(135deg, #0B5D6B 0%, #084853 100%); padding: 30px 28px 26px; text-align: center; }
          .logo-img { max-height: 46px; width: auto; display: block; margin: 0 auto 12px; background: #FFFFFF; padding: 6px 12px; border-radius: 10px; }
          .brand-title { font-size: 20px; font-weight: 800; color: #FFFFFF; margin: 0; letter-spacing: -0.3px; }
          .brand-subtitle { font-size: 11px; text-transform: uppercase; color: #A5F3FC; font-weight: 700; letter-spacing: 1.6px; margin: 5px 0 0; }
          .badge-pill { display: inline-block; background: rgba(69, 196, 214, 0.18); border: 1px solid rgba(69, 196, 214, 0.55); color: #E6F7FA; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 5px 14px; border-radius: 999px; margin-top: 12px; }
          .content { padding: 32px 30px; line-height: 1.68; color: #475569; font-size: 15px; background: #FFFFFF; }
          .content h2 { color: #0F172A; font-size: 21px; font-weight: 800; margin-top: 0; margin-bottom: 14px; border-bottom: 1px solid #E2ECEF; padding-bottom: 12px; letter-spacing: -0.3px; }
          .content p { margin: 0 0 14px; }
          .content strong { color: #0F172A; }
          .info-card { background: #F4FAFB; border: 1px solid #E2ECEF; border-left: 4px solid #0B5D6B; border-radius: 12px; padding: 18px 20px; margin: 18px 0; }
          .cred-card { background: #E6F7FA; border: 1.5px solid #45C4D6; border-radius: 12px; padding: 18px 20px; margin: 18px 0; }
          .cta-btn { display: inline-block; background: #0B5D6B; color: #FFFFFF !important; font-weight: 700; font-size: 14px; text-decoration: none; padding: 13px 26px; border-radius: 10px; margin: 12px 0; }
          .support-strip { background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 10px; padding: 14px 18px; margin-top: 24px; font-size: 13px; color: #059669; font-weight: 500; }
          .footer { background: #F4FAFB; padding: 22px 22px; text-align: center; font-size: 12px; color: #475569; border-top: 1px solid #E2ECEF; line-height: 1.7; }
          .footer a { color: #0B5D6B; text-decoration: none; font-weight: 700; }
          .company-sign { font-weight: 800; color: #0F172A; font-size: 13px; margin-bottom: 4px; }
        </style>
      </head>
      <body>
        <div class="wrapper">
          <div class="top-accent"></div>
          <div class="header">
            <img src="${logoImgSrc}" alt="SapCod Innovation Lab" class="logo-img" />
            <div class="brand-title">${legalCompanyName}</div>
            <div class="brand-subtitle">Enterprise Software &bull; AI Agents &bull; FinTech Lab</div>
            <div class="badge-pill">${badge}</div>
          </div>
          <div class="content">
            ${html}
            <div class="support-strip">
              <strong>Need Assistance?</strong> Reply to this email or contact our support desk at <a href="mailto:${OFFICIAL_ADMIN_EMAIL}" style="color:#0B5D6B; text-decoration:none; font-weight:700;">${OFFICIAL_ADMIN_EMAIL}</a>.
            </div>
          </div>
          <div class="footer">
            <div class="company-sign">&copy; ${new Date().getFullYear()} ${legalCompanyName}. All rights reserved.</div>
            <div>New Delhi, India &bull; Clean FinTech SaaS &amp; Enterprise Engineering</div>
            <div style="margin-top:6px;">
              <a href="${siteUrl}">Website</a> &bull;
              <a href="${siteUrl}/portal/login">Client Portal</a> &bull;
              <a href="mailto:${OFFICIAL_ADMIN_EMAIL}">${OFFICIAL_ADMIN_EMAIL}</a>
            </div>
          </div>
        </div>
      </body>
    </html>
  `;

  const { transporter, fromEmail: resolvedFromEmail, smtpHost } = await getEmailTransporter(overrideEmail);
  const activeFromEmail = resolvedFromEmail || OFFICIAL_ADMIN_EMAIL;
  const activeFromHeader = `"${legalCompanyName}" <${activeFromEmail}>`;

  if (!transporter) {
    console.log(
      `ℹ️ [Email Preview] SMTP_PASS not set. Logged email -> To: ${to} | Subject: "${subject}" | Admin: ${OFFICIAL_ADMIN_EMAIL}`
    );
    return { success: true, simulated: true, to, from: activeFromEmail, subject };
  }

  try {
    const info = await transporter.sendMail({
      from: activeFromHeader,
      to,
      subject,
      html: rawHtml ? html : brandedTemplate,
      text: text || htmlToPlainText(html, subject),
      replyTo: replyTo || OFFICIAL_ADMIN_EMAIL,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    console.log(`✅ [Email Sent] MessageId: ${info.messageId} | To: ${to} | Subject: "${subject}"`);
    return { success: true, messageId: info.messageId, to, from: activeFromEmail, subject };
  } catch (error) {
    console.error('❌ [Email Send Failed]:', error);
    const rawMsg = (error as Error).message || 'Email send failed.';
    const isGmailHost = (smtpHost || '').toLowerCase().includes('gmail.com');
    const friendlyMsg =
      rawMsg.includes('535') || rawMsg.toLowerCase().includes('badcredentials')
        ? isGmailHost
          ? `Gmail rejected the credentials (535 BadCredentials) for ${activeFromEmail}. If this is a custom domain email (e.g. info@sapcod.com), switch to "Personal / Custom SMTP" (such as smtp.hostinger.com). For Gmail accounts, enable 2-Step Verification and use a 16-character App Password from myaccount.google.com/apppasswords.`
          : `SMTP server (${smtpHost}) rejected the credentials (535) for ${activeFromEmail}. Please verify your email address, password, and SMTP host/port, then click "Save All Settings".`
        : rawMsg;
    return { success: false, error: friendlyMsg, to, from: activeFromEmail, subject };
  }
}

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
  const siteUrl = getSiteUrl();
  const receivedAt = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const html = `
    <h2>New Notification: ${type}</h2>
    <p>A new client action was just recorded on <strong>SapCod Innovation Lab</strong>. Details below:</p>
    <div class="info-card">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:6px 0;color:#475569;width:140px;font-weight:600;">Client Name</td>
          <td style="padding:6px 0;color:#0F172A;font-weight:700;">${senderName}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#475569;font-weight:600;">Client Email</td>
          <td style="padding:6px 0;"><a href="mailto:${senderEmail}" style="color:#0B5D6B;font-weight:700;text-decoration:none;">${senderEmail}</a></td>
        </tr>
        ${
          senderPhone
            ? `<tr>
          <td style="padding:6px 0;color:#475569;font-weight:600;">Phone / WhatsApp</td>
          <td style="padding:6px 0;color:#0F172A;font-weight:600;">${senderPhone}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding:6px 0;color:#475569;font-weight:600;">Event Type</td>
          <td style="padding:6px 0;"><span style="background:#E6F7FA;color:#0B5D6B;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;">${type}</span></td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#475569;font-weight:600;">Received (IST)</td>
          <td style="padding:6px 0;color:#475569;">${receivedAt}</td>
        </tr>
      </table>
      <div style="margin-top:14px;padding-top:14px;border-top:1px solid #E2ECEF;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.6px;color:#0B5D6B;font-weight:700;margin-bottom:6px;">Details</div>
        <div style="color:#0F172A;white-space:pre-wrap;line-height:1.6;">${details}</div>
      </div>
    </div>
    <div>
      <a href="mailto:${senderEmail}" class="cta-btn" style="margin-right:10px;">Reply to ${senderName}</a>
      <a href="${siteUrl}/portal/login" style="display:inline-block;background:#0F172A;color:#FFFFFF !important;font-weight:700;font-size:14px;text-decoration:none;padding:13px 22px;border-radius:10px;">Open Admin Portal</a>
    </div>
  `;

  const telegramMsg = [
    `🔔 <b>${escapeTelegramHtml(type)}</b>`,
    `👤 <b>Client:</b> ${escapeTelegramHtml(senderName)}`,
    `📧 <b>Email:</b> ${escapeTelegramHtml(senderEmail)}`,
    senderPhone ? `📱 <b>Phone/WA:</b> ${escapeTelegramHtml(senderPhone)}` : null,
    `🕒 <b>Time (IST):</b> ${escapeTelegramHtml(receivedAt)}`,
    '',
    `📋 <b>Details:</b>\n${escapeTelegramHtml(details).slice(0, 1200)}`,
  ]
    .filter(Boolean)
    .join('\n');

  const [emailResult] = await Promise.all([
    sendBrandedEmail({
      to: OFFICIAL_ADMIN_EMAIL,
      subject: `[SapCod Admin] ${type} — ${senderName}`,
      html,
      replyTo: senderEmail,
      badge: 'Admin Confirmation',
    }),
    sendInstantTelegramAlert(telegramMsg).catch(() => ({ sent: false })),
  ]);

  return emailResult;
}

export async function sendQuoteAndAccountEmail({
  to,
  fullName,
  quoteRef,
  serviceCategory,
  budgetRange,
  currency,
  timeline,
  tempPassword,
  isNewClient,
}: {
  to: string;
  fullName: string;
  quoteRef: string;
  serviceCategory: string;
  budgetRange: string;
  currency: string;
  timeline: string;
  tempPassword?: string;
  isNewClient: boolean;
}) {
  const siteUrl = getSiteUrl();
  const loginUrl = `${siteUrl}/portal/login`;

  const credentialsHtml = isNewClient && tempPassword
    ? `
    <div class="cred-card">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.8px;color:#0B5D6B;font-weight:800;margin-bottom:8px;">Instant Client Portal Account Created</div>
      <p style="margin:0 0 10px;font-size:14px;color:#0F172A;">Use your email ID and temporary password below to track your quote, live project updates, invoices, and support chat:</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:5px 0;color:#475569;width:140px;font-weight:600;">Portal Login URL</td>
          <td style="padding:5px 0;"><a href="${loginUrl}" style="color:#0B5D6B;font-weight:700;">${loginUrl}</a></td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">User ID (Email)</td>
          <td style="padding:5px 0;color:#0F172A;font-weight:700;">${to}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Temporary Password</td>
          <td style="padding:5px 0;"><code style="background:#FFFFFF;border:1px solid #C5ECF2;padding:3px 9px;border-radius:6px;color:#0B5D6B;font-weight:800;font-size:14px;">${tempPassword}</code></td>
        </tr>
      </table>
      <p style="margin:10px 0 0;font-size:12px;color:#475569;">Please change your password anytime from the <strong>My Profile</strong> tab inside your Client Portal.</p>
    </div>`
    : `
    <div class="cred-card">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.8px;color:#0B5D6B;font-weight:800;margin-bottom:6px;">Client Portal Linked</div>
      <p style="margin:0;font-size:14px;color:#0F172A;">Your quote <strong>#${quoteRef}</strong> has been linked to your existing SapCod Client Portal account (<strong>${to}</strong>).</p>
    </div>`;

  const clientHtml = `
    <h2>Quote Request Confirmed — #${quoteRef}</h2>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>Thank you for reaching out to <strong>SapCod Innovation Lab</strong>. Your project quote request has been registered and assigned a dedicated series number.</p>
    <div class="info-card">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:5px 0;color:#475569;width:140px;font-weight:600;">Quote Series No.</td>
          <td style="padding:5px 0;color:#0B5D6B;font-weight:800;">#${quoteRef}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Service Scope</td>
          <td style="padding:5px 0;color:#0F172A;font-weight:700;">${serviceCategory}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Estimated Tier</td>
          <td style="padding:5px 0;color:#0F172A;font-weight:600;">${budgetRange} (${currency})</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Target Timeline</td>
          <td style="padding:5px 0;color:#0F172A;font-weight:600;">${timeline}</td>
        </tr>
      </table>
    </div>
    ${credentialsHtml}
    <a href="${loginUrl}" class="cta-btn">Open Client Portal &rarr;</a>
  `;

  return sendBrandedEmail({
    to,
    subject: `Quote #${quoteRef} Confirmed & Client Portal Access — SapCod`,
    html: clientHtml,
    badge: 'Quote & Portal Access',
  });
}

export async function sendInvoiceEmail({
  to,
  clientName,
  invoiceRef,
  description,
  amount,
  currency,
  status,
  dueDate,
  projectTitle,
}: {
  to: string;
  clientName: string;
  invoiceRef: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  dueDate?: string | null;
  projectTitle?: string | null;
}) {
  const siteUrl = getSiteUrl();
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';
  const isPaid = status === 'PAID';
  const badgeText = isPaid ? 'Payment Approved & Receipt' : 'Invoice Notification';

  const html = `
    <h2>${isPaid ? 'Payment Approved' : 'Invoice Issued'}: #${invoiceRef}</h2>
    <p>Dear <strong>${clientName}</strong>,</p>
    <p>${
      isPaid
        ? 'Your payment has been verified and approved by our Accounts team. Your official receipt summary is below:'
        : 'A billing invoice has been generated / updated on your SapCod Client Portal account:'
    }</p>
    <div class="info-card">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:5px 0;color:#475569;width:140px;font-weight:600;">Invoice Ref</td>
          <td style="padding:5px 0;color:#0B5D6B;font-weight:800;">#${invoiceRef}</td>
        </tr>
        ${projectTitle ? `<tr><td style="padding:5px 0;color:#475569;font-weight:600;">Project</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">${projectTitle}</td></tr>` : ''}
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Description</td>
          <td style="padding:5px 0;color:#0F172A;">${description}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Amount</td>
          <td style="padding:5px 0;color:#0F172A;font-weight:800;font-size:16px;">${symbol}${Number(amount).toLocaleString('en-IN')} (${currency})</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#475569;font-weight:600;">Status</td>
          <td style="padding:5px 0;"><span style="background:${isPaid ? '#ECFDF5' : '#FFF1F2'};color:${isPaid ? '#059669' : '#E11D48'};padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;">${status}</span></td>
        </tr>
        ${dueDate ? `<tr><td style="padding:5px 0;color:#475569;font-weight:600;">Due Date</td><td style="padding:5px 0;color:#475569;">${dueDate}</td></tr>` : ''}
      </table>
    </div>
    <a href="${siteUrl}/portal/client" class="cta-btn">View Invoice in Client Portal &rarr;</a>
  `;

  return Promise.allSettled([
    sendBrandedEmail({
      to,
      subject: `${isPaid ? 'Payment Approved' : 'Invoice'} #${invoiceRef} — SapCod Innovation Lab`,
      html,
      badge: badgeText,
    }),
    sendAdminLeadAlert({
      type: `Invoice ${status} (#${invoiceRef})`,
      senderName: clientName,
      senderEmail: to,
      details: `Invoice: ${invoiceRef}\nAmount: ${symbol}${amount} ${currency}\nStatus: ${status}\nDescription: ${description}`,
    }),
  ]);
}

export async function sendPasswordResetEmail({
  to,
  fullName,
  resetUrl,
  portalName = 'SapCod Client & Team Portal',
}: {
  to: string;
  fullName: string;
  resetUrl: string;
  portalName?: string;
}) {
  const html = `
    <h2>Reset Your ${portalName} Password</h2>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>We received a request to reset the password for your <strong>${portalName}</strong> account (<strong>${to}</strong>).</p>
    <div class="cred-card">
      <p style="margin:0 0 12px;font-size:14px;color:#0F172A;">Click the button below to set a new password. This link is valid for <strong>30 minutes</strong> and can only be used once.</p>
      <a href="${resetUrl}" class="cta-btn" style="margin:0;">Reset My Password &rarr;</a>
    </div>
    <p style="font-size:13px;color:#475569;">If the button doesn&apos;t work, copy and paste this link:<br/><a href="${resetUrl}" style="color:#0B5D6B;word-break:break-all;">${resetUrl}</a></p>
    <p style="font-size:12px;color:#64748B;">If you did not request this, you can safely ignore this email.</p>
  `;

  return sendBrandedEmail({
    to,
    subject: `Reset Your Password — ${portalName}`,
    html,
    badge: 'Security & Password Reset',
  });
}

export async function sendRegistrationEmail({
  to,
  fullName,
  role,
  tempPassword,
}: {
  to: string;
  fullName: string;
  role: string;
  tempPassword?: string;
}) {
  const siteUrl = getSiteUrl();
  const html = `
    <h2>Welcome to SapCod Portal</h2>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>Your <strong>${role}</strong> account has been activated on SapCod Innovation Lab.</p>
    <div class="cred-card">
      <p style="margin:0 0 6px;"><strong>User ID:</strong> ${to}</p>
      ${tempPassword ? `<p style="margin:0;"><strong>Temporary Password:</strong> <code style="background:#FFFFFF;border:1px solid #C5ECF2;padding:2px 8px;border-radius:6px;color:#0B5D6B;font-weight:700;">${tempPassword}</code></p>` : ''}
    </div>
    <a href="${siteUrl}/portal/login" class="cta-btn">Sign In to Portal &rarr;</a>
  `;

  return Promise.allSettled([
    sendBrandedEmail({
      to,
      subject: 'Your SapCod Portal Account is Ready',
      html,
      badge: 'Account Activated',
    }),
    sendAdminLeadAlert({
      type: `New Account Created (${role})`,
      senderName: fullName,
      senderEmail: to,
      details: `User ID: ${to}\nRole: ${role}`,
    }),
  ]);
}
