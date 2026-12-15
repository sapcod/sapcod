import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const body = await req.json();
  const {
    invoiceRef,
    clientName,
    clientEmail,
    companyName,
    currency,
    totalAmount,
    dueDate,
    templateName,
    items,
    notes,
  } = body;

  if (!clientEmail || !clientName || !invoiceRef) {
    return NextResponse.json({ error: 'Client name, email, and invoice ref are required.' }, { status: 400 });
  }

  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';
  const rowsHtml = Array.isArray(items)
    ? items
        .map(
          (it: any) => `
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #E2ECEF;color:#0F172A;">${it.description}</td>
            <td style="padding:8px 0;border-bottom:1px solid #E2ECEF;text-align:center;color:#475569;">${it.qty}</td>
            <td style="padding:8px 0;border-bottom:1px solid #E2ECEF;text-align:right;color:#0F172A;font-weight:700;">${symbol}${Number(it.qty * it.rate).toLocaleString('en-IN')}</td>
          </tr>`
        )
        .join('')
    : '';

  const html = `
    <h2>Invoice #${invoiceRef} (${templateName || 'SapCod Invoice'})</h2>
    <p>Dear <strong>${clientName}</strong>${companyName ? ` (${companyName})` : ''},</p>
    <p>Please find your itemized invoice summary from <strong>SapCod Innovation Lab</strong>:</p>
    <div class="info-card">
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr>
            <th style="text-align:left;padding-bottom:8px;border-bottom:2px solid #0B5D6B;color:#0B5D6B;">Item</th>
            <th style="text-align:center;padding-bottom:8px;border-bottom:2px solid #0B5D6B;color:#0B5D6B;">Qty</th>
            <th style="text-align:right;padding-bottom:8px;border-bottom:2px solid #0B5D6B;color:#0B5D6B;">Amount</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="margin-top:14px;text-align:right;font-size:17px;font-weight:800;color:#0B5D6B;">
        Grand Total: ${symbol}${Number(totalAmount).toLocaleString('en-IN')} (${currency})
      </div>
      ${dueDate ? `<div style="margin-top:6px;text-align:right;font-size:12px;color:#475569;">Due Date: ${dueDate}</div>` : ''}
      ${notes ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid #E2ECEF;font-size:12px;color:#475569;">${notes}</div>` : ''}
    </div>
  `;

  await Promise.allSettled([
    sendBrandedEmail({
      to: clientEmail,
      subject: `Invoice #${invoiceRef} — SapCod Innovation Lab`,
      html,
      badge: 'Official Invoice',
    }),
    sendAdminLeadAlert({
      type: `Manual Invoice Sent (#${invoiceRef})`,
      senderName: clientName,
      senderEmail: clientEmail,
      details: `Invoice: #${invoiceRef}\nTemplate: ${templateName}\nTotal: ${symbol}${totalAmount} ${currency}`,
    }),
  ]);

  return NextResponse.json({ success: true, message: `Invoice #${invoiceRef} emailed to ${clientEmail} & sapcod.com@gmail.com!` });
}
