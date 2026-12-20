import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { nextInvoiceRef } from '@/lib/ref-numbers';
import { getSiteUrl } from '@/lib/site-url';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { sendBrandedEmail } from '@/lib/email';
import { readTeamCrmStore } from '@/lib/team-permissions-store';
import { sanitizeEmail, sanitizePhone, sanitizeText } from '@/lib/sanitize';

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const caller = await getCurrentUser();
    let hasInvoicePerm = caller ? ['SUPER_ADMIN', 'MANAGER'].includes(caller.role) : false;
    if (caller && caller.role === 'STAFF') {
      const crm = await readTeamCrmStore();
      const perms = crm.permissionsByUserId[caller.userId] || [];
      if (perms.includes('invoices')) hasInvoicePerm = true;
    }
    if (!caller || !hasInvoicePerm) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const clientEmail = sanitizeEmail(body?.clientEmail || '');
    const clientName = sanitizeText(body?.clientName || '', 100);
    const clientPhone = sanitizePhone(body?.clientPhone || '');
    const description = sanitizeText(body?.description || '', 240);
    const amount = Number(body?.amount || 0);
    const currency = ['USD', 'EUR', 'GBP'].includes(String(body?.currency || '').toUpperCase())
      ? String(body.currency).toUpperCase()
      : 'INR';
    const sendEmail = body?.sendEmail !== false;

    if (!clientEmail || !description || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'Valid client email, service description, and positive amount are required.' },
        { status: 400 }
      );
    }

    let clientUser = await prisma.user.findUnique({ where: { email: clientEmail } });
    let tempPassword = '';

    if (!clientUser) {
      tempPassword = `SapCod@${Math.floor(1000 + Math.random() * 8999)}`;
      const passwordHash = await hashPassword(tempPassword);
      clientUser = await prisma.user.create({
        data: {
          email: clientEmail,
          fullName: clientName || clientEmail.split('@')[0],
          phone: clientPhone || null,
          passwordHash,
          role: 'CLIENT',
          isActive: true,
        },
      });
    }

    const invoiceRef = await nextInvoiceRef();
    const invoice = await prisma.invoice.create({
      data: {
        invoiceRef,
        clientUserId: clientUser.id,
        description,
        amount,
        currency,
        status: 'UNPAID',
        createdByEmail: caller.email,
        notes: 'Admin Payment Link generated',
      },
    });

    const siteUrl = getSiteUrl();
    const paymentUrl = `${siteUrl}/checkout?invoiceRef=${encodeURIComponent(invoiceRef)}`;
    const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';

    if (sendEmail) {
      await sendBrandedEmail({
        to: clientEmail,
        subject: `Payment Link [#${invoiceRef}] — ${description} | SapCod Innovation Lab`,
        badge: 'Payment Link Ready',
        html: `
          <h2>Your Custom Payment Link is Ready</h2>
          <p>Dear <strong>${clientUser.fullName}</strong>,</p>
          <p>SapCod Innovation Lab has generated an invoice &amp; instant payment link for your service:</p>
          <div class="info-card">
            <table style="width:100%;border-collapse:collapse;font-size:14px;">
              <tr><td style="padding:5px 0;color:#475569;width:140px;font-weight:600;">Invoice Ref</td><td style="padding:5px 0;color:#0F172A;font-weight:800;">#${invoiceRef}</td></tr>
              <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Service / Item</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">${description}</td></tr>
              <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Payable Amount</td><td style="padding:5px 0;color:#0B5D6B;font-weight:800;font-size:16px;">${symbol}${amount.toLocaleString('en-IN')} (${currency})</td></tr>
            </table>
          </div>
          ${
            tempPassword
              ? `<div class="cred-card">
                  <div style="font-size:12px;font-weight:800;color:#0B5D6B;text-transform:uppercase;margin-bottom:6px;">Client Portal Account Created</div>
                  <p style="margin:0 0 4px;"><strong>User ID:</strong> ${clientEmail}</p>
                  <p style="margin:0;"><strong>Temporary Password:</strong> <code style="background:#FFF;padding:2px 8px;border-radius:5px;border:1px solid #C5ECF2;color:#0B5D6B;font-weight:800;">${tempPassword}</code></p>
                </div>`
              : ''
          }
          <a href="${paymentUrl}" class="cta-btn">Pay ${symbol}${amount.toLocaleString('en-IN')} Now &rarr;</a>
        `,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      invoice,
      paymentUrl,
      relativeUrl: `/checkout?invoiceRef=${encodeURIComponent(invoiceRef)}`,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create payment link.' },
      { status: 500 }
    );
  }
}
