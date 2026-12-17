import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { readTransactions, updateTransaction } from '@/lib/transactions-store';
import { readIntegrations } from '@/lib/integrations-store';
import { updateProjectAmc } from '@/lib/project-phases-store';
import { sendAdminLeadAlert, sendBrandedEmail } from '@/lib/email';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const body = await req.json().catch(() => ({}));
    const txnRef = String(body?.txnRef || '').trim();
    let resultStatus: 'SUCCESS' | 'FAILED' =
      String(body?.status || '').toUpperCase() === 'FAILED' ? 'FAILED' : 'SUCCESS';
    const paymentMethod = String(body?.paymentMethod || 'UPI / Card').trim();
    let failureReason = String(body?.failureReason || 'Bank declined / Payment cancelled by user').trim();
    const tempPassword = body?.tempPassword ? String(body.tempPassword) : null;

    if (!txnRef) {
      return NextResponse.json({ error: 'txnRef is required.' }, { status: 400 });
    }

    const all = await readTransactions();
    const existing = all.find((t) => t.txnRef === txnRef);
    if (!existing) {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }

    const integrations = await readIntegrations();

    // Verify Razorpay HMAC signature if provided
    if (body?.razorpay_order_id && body?.razorpay_payment_id && body?.razorpay_signature) {
      const secret = integrations.razorpay.keySecret;
      if (secret) {
        const expectedSig = crypto
          .createHmac('sha256', secret)
          .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
          .digest('hex');
        if (expectedSig !== body.razorpay_signature) {
          resultStatus = 'FAILED';
          failureReason = 'Razorpay signature verification failed.';
        } else {
          resultStatus = 'SUCCESS';
        }
      }
    }

    // Verify Cashfree order status if cashfreeOrderId is provided
    if (body?.cashfreeOrderId && integrations.cashfree.appId && integrations.cashfree.secretKey) {
      try {
        const cfBaseUrl =
          integrations.cashfree.mode === 'production'
            ? 'https://api.cashfree.com/pg/orders'
            : 'https://sandbox.cashfree.com/pg/orders';
        const cfRes = await fetch(`${cfBaseUrl}/${encodeURIComponent(String(body.cashfreeOrderId))}`, {
          headers: {
            'x-client-id': integrations.cashfree.appId,
            'x-client-secret': integrations.cashfree.secretKey,
            'x-api-version': '2023-08-01',
          },
        });
        if (cfRes.ok) {
          const cfOrder = await cfRes.json();
          if (cfOrder?.order_status === 'PAID') {
            resultStatus = 'SUCCESS';
          } else if (cfOrder?.order_status) {
            resultStatus = 'FAILED';
            failureReason = `Cashfree order status: ${cfOrder.order_status}`;
          }
        }
      } catch {
        // Keep passed resultStatus if Cashfree API unreachable
      }
    }

    const gatewayPaymentId =
      String(body?.razorpay_payment_id || body?.gatewayPaymentId || '').trim() ||
      `${existing.gateway === 'RAZORPAY' ? 'pay_' : 'cfpay_'}${crypto.randomBytes(5).toString('hex')}`;

    const isSuccess = resultStatus === 'SUCCESS';

    const updatedTxn = await updateTransaction(txnRef, {
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      gatewayPaymentId,
      paymentMethod,
      failureReason: isSuccess ? undefined : failureReason,
      paidAt: isSuccess ? new Date().toISOString() : undefined,
    });

    // Automatically sync Invoice & Project status in Prisma
    const invoice = await prisma.invoice.findUnique({ where: { invoiceRef: existing.invoiceRef } });
    if (invoice) {
      await prisma.invoice.update({
        where: { invoiceRef: existing.invoiceRef },
        data: isSuccess
          ? {
              status: 'PAID',
              paidAt: new Date(),
              paymentRail: existing.gateway,
              transactionRef: gatewayPaymentId,
              notes: `Auto-verified PAID via ${existing.gateway} (${paymentMethod})`,
            }
          : {
              status: 'FAILED',
              paidAt: null,
              paymentRail: existing.gateway,
              transactionRef: gatewayPaymentId,
              notes: `PAYMENT FAILED via ${existing.gateway}: ${failureReason}`,
            },
      });
      if (isSuccess && invoice.invoiceRef.startsWith('SAP-AMC-') && invoice.projectId) {
        const now = new Date();
        const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
        await updateProjectAmc({
          projectId: invoice.projectId,
          amcPatch: {
            status: 'ACTIVE',
            startDate: now.toISOString(),
            endDate: oneYearLater.toISOString(),
            invoiceRef: invoice.invoiceRef,
          },
        }).catch(() => {});
      }
    }

    if (existing.projectCode) {
      await prisma.project
        .updateMany({
          where: { projectCode: existing.projectCode },
          data: isSuccess
            ? {
                status: 'IN_PROGRESS',
                progressPct: 15,
                clientUpdateNote: `Payment confirmed (${gatewayPaymentId}). Our engineering desk has initiated your setup.`,
              }
            : {
                status: 'ON_HOLD',
                progressPct: 0,
                clientUpdateNote: `Payment failed (${failureReason}). Please retry payment from your invoice or checkout link.`,
              },
        })
        .catch(() => {});
    }

    // Send Confirmation or Failure Email to Client & Admin
    const symbol =
      existing.currency === 'USD'
        ? '$'
        : existing.currency === 'EUR'
        ? '€'
        : existing.currency === 'GBP'
        ? '£'
        : '₹';
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

    if (isSuccess) {
      const clientHtml = `
        <h2>Payment Confirmed — Thank You for Choosing SapCod!</h2>
        <p>Dear <strong>${existing.clientName}</strong>,</p>
        <p>We have received your payment for <strong>${existing.serviceName}</strong>. Your project workspace &amp; invoice are now marked <strong>PAID</strong>.</p>
        <div class="info-card">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:5px 0;color:#475569;width:150px;font-weight:600;">Transaction ID</td><td style="padding:5px 0;color:#0B5D6B;font-weight:800;">${existing.txnRef}</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Gateway Payment ID</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">${gatewayPaymentId}</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Invoice Number</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">#${existing.invoiceRef} (PAID)</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Service</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">${existing.serviceName}</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Gateway &amp; Method</td><td style="padding:5px 0;color:#0F172A;">${existing.gateway} (${paymentMethod})</td></tr>
            ${existing.couponCode ? `<tr><td style="padding:5px 0;color:#475569;font-weight:600;">Coupon Applied</td><td style="padding:5px 0;color:#059669;font-weight:700;">${existing.couponCode} (-${symbol}${existing.discountAmount.toLocaleString('en-IN')})</td></tr>` : ''}
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Amount Paid</td><td style="padding:5px 0;color:#059669;font-weight:800;font-size:16px;">${symbol}${existing.finalAmount.toLocaleString('en-IN')} (${existing.currency})</td></tr>
          </table>
        </div>
        ${
          tempPassword
            ? `<div class="cred-card">
                <div style="font-size:12px;font-weight:800;color:#0B5D6B;text-transform:uppercase;margin-bottom:6px;">Your Client Portal Login Details</div>
                <p style="margin:0 0 4px;"><strong>User ID:</strong> ${existing.clientEmail}</p>
                <p style="margin:0;"><strong>Temporary Password:</strong> <code style="background:#FFF;padding:2px 8px;border-radius:5px;border:1px solid #C5ECF2;color:#0B5D6B;font-weight:800;">${tempPassword}</code></p>
              </div>`
            : ''
        }
        <a href="${siteUrl}/portal/login" class="cta-btn">Open Client Portal &rarr;</a>
      `;

      await Promise.allSettled([
        sendBrandedEmail({
          to: existing.clientEmail,
          subject: `Payment Confirmed [#${existing.invoiceRef}] — SapCod Innovation Lab`,
          html: clientHtml,
          badge: 'Payment Confirmed',
        }),
        sendAdminLeadAlert({
          type: `Payment SUCCESS (${existing.gateway}) — #${existing.invoiceRef}`,
          senderName: existing.clientName,
          senderEmail: existing.clientEmail,
          senderPhone: existing.clientPhone,
          details: `Service: ${existing.serviceName}\nAmount Paid: ${symbol}${existing.finalAmount} ${existing.currency}\nTransaction ID: ${existing.txnRef}\nGateway Payment ID: ${gatewayPaymentId}\nInvoice: #${existing.invoiceRef} (PAID)`,
        }),
      ]);
    } else {
      const failHtml = `
        <h2>Payment Failed — Action Required</h2>
        <p>Dear <strong>${existing.clientName}</strong>,</p>
        <p>Your payment attempt for <strong>${existing.serviceName}</strong> did not complete.</p>
        <div class="info-card">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:5px 0;color:#475569;width:150px;font-weight:600;">Invoice Number</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">#${existing.invoiceRef} (UNPAID)</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Service</td><td style="padding:5px 0;color:#0F172A;font-weight:700;">${existing.serviceName}</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Amount</td><td style="padding:5px 0;color:#E11D48;font-weight:800;">${symbol}${existing.finalAmount.toLocaleString('en-IN')} (${existing.currency})</td></tr>
            <tr><td style="padding:5px 0;color:#475569;font-weight:600;">Failure Reason</td><td style="padding:5px 0;color:#E11D48;font-weight:700;">${failureReason}</td></tr>
          </table>
        </div>
        <a href="${siteUrl}/checkout/gateway?txn=${encodeURIComponent(existing.txnRef)}" class="cta-btn">Retry Payment Now &rarr;</a>
      `;

      await Promise.allSettled([
        sendBrandedEmail({
          to: existing.clientEmail,
          subject: `Payment Failed [#${existing.invoiceRef}] — Retry Your Order`,
          html: failHtml,
          badge: 'Payment Failed',
        }),
        sendAdminLeadAlert({
          type: `Payment FAILED (${existing.gateway}) — #${existing.invoiceRef}`,
          senderName: existing.clientName,
          senderEmail: existing.clientEmail,
          senderPhone: existing.clientPhone,
          details: `Service: ${existing.serviceName}\nAmount: ${symbol}${existing.finalAmount} ${existing.currency}\nReason: ${failureReason}\nInvoice: #${existing.invoiceRef} (UNPAID)`,
        }),
      ]);
    }

    return NextResponse.json({
      success: true,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      transaction: updatedTxn,
      invoiceStatus: isSuccess ? 'PAID' : 'FAILED',
      redirectUrl: `/checkout/success?txn=${encodeURIComponent(existing.txnRef)}&status=${isSuccess ? 'paid' : 'failed'}`,
    });
  } catch (err: unknown) {
    console.error('Payment verify error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment verification failed.' },
      { status: 500 }
    );
  }
}
