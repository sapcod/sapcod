import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { DEFAULT_SERVICE_PRICING } from '@/lib/pricing-data';
import { readCoupons, writeCoupons } from '@/lib/coupons-store';
import { appendTransaction, TransactionRecord } from '@/lib/transactions-store';
import { readIntegrations } from '@/lib/integrations-store';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { sanitizeEmail, sanitizePhone, sanitizeText } from '@/lib/sanitize';

// GET: Fetch pre-filled payment link / unpaid invoice details for checkout
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const { searchParams } = new URL(req.url);
    const invoiceRef = searchParams.get('invoiceRef')?.trim();
    if (!invoiceRef) {
      return NextResponse.json({ error: 'invoiceRef is required.' }, { status: 400 });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { invoiceRef },
      include: {
        clientUser: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            clientProfile: { select: { companyName: true } },
          },
        },
        project: {
          select: { projectCode: true, serviceCategory: true, title: true },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Payment link / invoice not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      paymentLink: {
        invoiceRef: invoice.invoiceRef,
        amount: invoice.amount,
        currency: invoice.currency,
        status: invoice.status,
        description: invoice.description,
        serviceCategory: invoice.project?.serviceCategory || 'custom-core-software',
        projectCode: invoice.project?.projectCode || null,
        clientName: invoice.clientUser.fullName,
        clientEmail: invoice.clientUser.email,
        clientPhone: invoice.clientUser.phone || '',
        companyName: invoice.clientUser.clientProfile?.companyName || '',
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load payment link.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const body = await req.json().catch(() => ({}));

    const existingInvoiceRef = String(body?.invoiceRef || '').trim();
    const serviceSlug = String(body?.serviceSlug || 'web-saas-development').trim();
    const fullName = sanitizeText(body?.fullName || '', 100);
    const email = sanitizeEmail(body?.email || '');
    const phone = sanitizePhone(body?.phone || '');
    const companyName = sanitizeText(body?.companyName || '', 120) || null;
    const currency = ['USD', 'EUR', 'GBP'].includes(String(body?.currency || '').toUpperCase())
      ? String(body.currency).toUpperCase()
      : 'INR';
    const gateway: 'RAZORPAY' | 'CASHFREE' =
      String(body?.gateway || '').toUpperCase() === 'CASHFREE' ? 'CASHFREE' : 'RAZORPAY';
    const couponCode = String(body?.couponCode || '').trim().toUpperCase();
    const billingMonths = [3, 6, 12].includes(Number(body?.billingMonths))
      ? Number(body?.billingMonths)
      : 1;

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        { error: 'Full Name, Email Address, and Phone Number are required.' },
        { status: 400 }
      );
    }

    // Check Admin-configured active payment gateways
    const integrations = await readIntegrations();
    if (gateway === 'RAZORPAY' && !integrations.razorpay.enabled) {
      return NextResponse.json({ error: 'Razorpay is currently disabled by administrator.' }, { status: 400 });
    }
    if (gateway === 'CASHFREE' && !integrations.cashfree.enabled) {
      return NextResponse.json({ error: 'Cashfree is currently disabled by administrator.' }, { status: 400 });
    }

    const gatewayMode =
      gateway === 'RAZORPAY' ? integrations.razorpay.mode : integrations.cashfree.mode;

    let serviceName = '';
    let baseAmount = 0;
    let discountAmount = 0;
    let appliedCoupon = '';
    let finalAmount = 0;
    let invoiceRef = existingInvoiceRef;
    let projectCode = '';

    // Check if paying an existing Admin-generated Payment Link / Invoice
    const existingInvoice = existingInvoiceRef
      ? await prisma.invoice.findUnique({
          where: { invoiceRef: existingInvoiceRef },
          include: { project: true },
        })
      : null;

    if (existingInvoice) {
      if (existingInvoice.status === 'PAID') {
        return NextResponse.json(
          { error: `Invoice #${existingInvoice.invoiceRef} is already paid.` },
          { status: 400 }
        );
      }
      serviceName = existingInvoice.description;
      baseAmount = existingInvoice.amount;
      finalAmount = existingInvoice.amount;
      projectCode = existingInvoice.project?.projectCode || '';
    } else {
      const dbPricing = await prisma.servicePricing.findUnique({ where: { serviceSlug } }).catch(() => null);
      const fallbackPricing = DEFAULT_SERVICE_PRICING[serviceSlug] || DEFAULT_SERVICE_PRICING['web-saas-development'];
      serviceName = dbPricing?.serviceName || fallbackPricing.serviceName;

      const unitAmount =
        currency === 'USD'
          ? dbPricing?.startingPriceUsd ?? fallbackPricing.startingPriceUsd
          : dbPricing?.startingPriceInr ?? fallbackPricing.startingPriceInr;

      const rawBase = unitAmount * billingMonths;
      baseAmount = billingMonths === 12 ? Math.round(rawBase * 0.85) : rawBase;

      if (couponCode) {
        const coupons = await readCoupons();
        const idx = coupons.findIndex((c) => c.code.toUpperCase() === couponCode && c.isActive);
        if (idx !== -1 && baseAmount >= (coupons[idx].minAmount || 0)) {
          const c = coupons[idx];
          discountAmount =
            c.discountType === 'PERCENT'
              ? Math.round((baseAmount * c.discountValue) / 100)
              : Math.min(baseAmount, c.discountValue);
          appliedCoupon = c.code;
          coupons[idx].usageCount = (coupons[idx].usageCount || 0) + 1;
          await writeCoupons(coupons).catch(() => {});
        }
      }

      finalAmount = Math.max(1, baseAmount - discountAmount);
    }

    // 1. Auto-create or locate Client Account
    let clientUser = await prisma.user.findUnique({ where: { email } });
    let isNewClient = false;
    let tempPassword = '';

    if (!clientUser) {
      isNewClient = true;
      tempPassword = `SapCod@${Math.floor(1000 + Math.random() * 8999)}`;
      const passwordHash = await hashPassword(tempPassword);
      clientUser = await prisma.user.create({
        data: {
          email,
          fullName,
          phone,
          passwordHash,
          role: 'CLIENT',
          isActive: true,
          clientProfile: {
            create: {
              companyName,
              country: currency === 'INR' ? 'India' : 'Global',
            },
          },
        },
      });
    }

    // 2. Create PENDING Project & UNPAID Invoice (or reuse existing Invoice)
    const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
    const txnRef = `${gateway === 'RAZORPAY' ? 'RZP' : 'CF'}-${rand}${Date.now().toString().slice(-4)}`;
    const orderId = `ORD-${Date.now().toString().slice(-6)}`;

    if (!existingInvoice) {
      projectCode = `PRJ-${Math.floor(1001 + Math.random() * 8999)}`;
      invoiceRef = `INV-${Math.floor(1001 + Math.random() * 8999)}`;

      const project = await prisma.project.create({
        data: {
          projectCode,
          title: `${serviceName}${companyName ? ` — ${companyName}` : ''}`,
          description: `Checkout initiated via ${gateway} (${txnRef})`,
          serviceCategory: serviceName,
          clientUserId: clientUser.id,
          status: 'ONBOARDING',
          progressPct: 5,
          budget: finalAmount,
          currency,
          clientUpdateNote: 'Checkout initiated — awaiting payment confirmation from gateway.',
        },
      });

      await prisma.invoice.create({
        data: {
          invoiceRef,
          clientUserId: clientUser.id,
          projectId: project.id,
          description: `${serviceName}${appliedCoupon ? ` (Coupon: ${appliedCoupon})` : ''}`,
          amount: finalAmount,
          currency,
          status: 'UNPAID',
          paymentRail: gateway,
          transactionRef: txnRef,
          notes: `Awaiting ${gateway} (${gatewayMode}) payment completion.`,
        },
      });
    } else {
      await prisma.invoice.update({
        where: { invoiceRef },
        data: {
          paymentRail: gateway,
          transactionRef: txnRef,
          notes: `Payment initiated via ${gateway} (${gatewayMode}).`,
        },
      });
    }

    const transaction: TransactionRecord = {
      id: `txn-${Date.now()}`,
      txnRef,
      orderId,
      invoiceRef,
      projectCode: projectCode || undefined,
      clientName: fullName,
      clientEmail: email,
      clientPhone: phone,
      companyName: companyName || undefined,
      serviceSlug,
      serviceName,
      billingMonths: existingInvoice ? undefined : billingMonths,
      baseAmount,
      discountAmount,
      couponCode: appliedCoupon || undefined,
      finalAmount,
      currency,
      gateway,
      status: 'PENDING',
      isPaymentLink: Boolean(existingInvoice),
      createdAt: new Date().toISOString(),
    };

    await appendTransaction(transaction);

    // Attempt real Razorpay / Cashfree Sandbox or Live Order creation if keys are configured
    let gatewayFlow: 'SANDBOX_HOSTED' | 'RAZORPAY_SDK' | 'CASHFREE_SDK' = 'SANDBOX_HOSTED';
    let razorpayOrder: { orderId: string; keyId: string; amountPaise: number; currency: string } | null = null;
    let cashfreeSession: { orderId: string; paymentSessionId: string; mode: 'sandbox' | 'production' } | null = null;

    if (gateway === 'RAZORPAY' && integrations.razorpay.keyId && integrations.razorpay.keySecret) {
      try {
        const authHeader = Buffer.from(
          `${integrations.razorpay.keyId}:${integrations.razorpay.keySecret}`
        ).toString('base64');
        const amountSubunits = Math.round(finalAmount * 100);
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountSubunits,
            currency,
            receipt: invoiceRef,
            notes: { txnRef, serviceSlug, clientEmail: email },
          }),
        });
        if (rzpRes.ok) {
          const rzpData = await rzpRes.json();
          if (rzpData?.id) {
            gatewayFlow = 'RAZORPAY_SDK';
            razorpayOrder = {
              orderId: rzpData.id,
              keyId: integrations.razorpay.keyId,
              amountPaise: amountSubunits,
              currency,
            };
          }
        }
      } catch {
        // Fallback to Sandbox Hosted Gateway if Razorpay API unreachable
      }
    } else if (gateway === 'CASHFREE' && integrations.cashfree.appId && integrations.cashfree.secretKey) {
      try {
        const cfMode = integrations.cashfree.mode === 'production' ? 'production' : 'sandbox';
        const cfBaseUrl =
          cfMode === 'production'
            ? 'https://api.cashfree.com/pg/orders'
            : 'https://sandbox.cashfree.com/pg/orders';
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
        const cfRes = await fetch(cfBaseUrl, {
          method: 'POST',
          headers: {
            'x-client-id': integrations.cashfree.appId,
            'x-client-secret': integrations.cashfree.secretKey,
            'x-api-version': '2023-08-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            order_id: txnRef,
            order_amount: finalAmount,
            order_currency: currency,
            customer_details: {
              customer_id: clientUser.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'cust_1',
              customer_name: fullName,
              customer_email: email,
              customer_phone: phone.replace(/[^0-9+]/g, '').slice(-10) || '9999999999',
            },
            order_meta: {
              return_url: `${siteUrl}/checkout/success?txn=${encodeURIComponent(txnRef)}&cf_order_id={order_id}`,
            },
            order_note: `${serviceName} (#${invoiceRef})`,
          }),
        });
        if (cfRes.ok) {
          const cfData = await cfRes.json();
          if (cfData?.payment_session_id) {
            gatewayFlow = 'CASHFREE_SDK';
            cashfreeSession = {
              orderId: cfData.order_id || txnRef,
              paymentSessionId: cfData.payment_session_id,
              mode: cfMode,
            };
          }
        }
      } catch {
        // Fallback to Sandbox Hosted Gateway if Cashfree API unreachable
      }
    }

    return NextResponse.json({
      success: true,
      transaction,
      gatewayMode,
      gatewayFlow,
      razorpayOrder,
      cashfreeSession,
      redirectUrl: `/checkout/gateway?txn=${encodeURIComponent(txnRef)}`,
      credentials: {
        email,
        tempPassword: isNewClient ? tempPassword : null,
        isNewClient,
      },
    });
  } catch (err: unknown) {
    console.error('Checkout error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout initiation failed.' },
      { status: 500 }
    );
  }
}
