import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { sendInvoiceEmail } from '@/lib/email';
import { InvoiceStatus } from '@prisma/client';
import { nextInvoiceRef } from '@/lib/ref-numbers';
import { readTransactions, updateTransaction } from '@/lib/transactions-store';
import { readIntegrations } from '@/lib/integrations-store';

function canManageBilling(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>): boolean {
  if (user.role === 'SUPER_ADMIN' || user.role === 'MANAGER') return true;
  if (user.role === 'STAFF' && ['ACCOUNTS', 'SALES', 'MANAGEMENT'].includes(user.department || '')) {
    return true;
  }
  return false;
}

export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const clientUserId = searchParams.get('clientUserId');
    const projectId = searchParams.get('projectId');
    const syncGateway = searchParams.get('syncGateway') === 'true';

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.clientUserId = user.id;
      whereClause.verifiedByAdmin = true;
    } else {
      if (clientUserId) whereClause.clientUserId = clientUserId;
      if (projectId) whereClause.projectId = projectId;
    }

    let invoices = await withDbRetry(() =>
      prisma.invoice.findMany({
        where: whereClause,
        include: {
          clientUser: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              clientProfile: true,
            },
          },
          project: { select: { id: true, projectCode: true, title: true, currency: true, budget: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
    );

    // Auto-sync missing transaction IDs & PAID status from Razorpay / Cashfree ledger
    if (user.role !== 'CLIENT') {
      try {
        const txns = await readTransactions();
        const integrations = syncGateway ? await readIntegrations() : null;
        let syncedAny = false;

        for (const inv of invoices) {
          const matchingTxns = txns.filter((t) => t.invoiceRef === inv.invoiceRef);
          const successTxn = matchingTxns.find((t) => t.status === 'SUCCESS') || matchingTxns[0];
          if (!successTxn) continue;

          let gatewayPaymentId = successTxn.gatewayPaymentId || '';

          // If explicitly syncing & payment ID is still missing, query Razorpay / Cashfree API
          if (syncGateway && !gatewayPaymentId && integrations) {
            if (successTxn.gateway === 'RAZORPAY' && integrations.razorpay.keyId && integrations.razorpay.keySecret) {
              try {
                const auth = Buffer.from(
                  `${integrations.razorpay.keyId}:${integrations.razorpay.keySecret}`
                ).toString('base64');
                const rzpRes = await fetch(
                  `https://api.razorpay.com/v1/payments?count=20`,
                  { headers: { Authorization: `Basic ${auth}` } }
                );
                if (rzpRes.ok) {
                  const rzpData = await rzpRes.json();
                  const hit = Array.isArray(rzpData?.items)
                    ? rzpData.items.find(
                        (p: any) =>
                          p.status === 'captured' &&
                          (p.notes?.txnRef === successTxn.txnRef || p.order_id === successTxn.orderId)
                      )
                    : null;
                  if (hit?.id) {
                    gatewayPaymentId = hit.id;
                    await updateTransaction(successTxn.txnRef, {
                      status: 'SUCCESS',
                      gatewayPaymentId: hit.id,
                      paidAt: new Date().toISOString(),
                    });
                  }
                }
              } catch {
                // ignore gateway network errors
              }
            } else if (successTxn.gateway === 'CASHFREE' && integrations.cashfree.appId && integrations.cashfree.secretKey) {
              try {
                const cfBase =
                  integrations.cashfree.mode === 'production'
                    ? 'https://api.cashfree.com/pg/orders'
                    : 'https://sandbox.cashfree.com/pg/orders';
                const cfRes = await fetch(`${cfBase}/${encodeURIComponent(successTxn.txnRef)}/payments`, {
                  headers: {
                    'x-client-id': integrations.cashfree.appId,
                    'x-client-secret': integrations.cashfree.secretKey,
                    'x-api-version': '2023-08-01',
                  },
                });
                if (cfRes.ok) {
                  const cfPayments = await cfRes.json();
                  const hit = Array.isArray(cfPayments)
                    ? cfPayments.find((p: any) => p.payment_status === 'SUCCESS')
                    : null;
                  if (hit?.cf_payment_id) {
                    gatewayPaymentId = String(hit.cf_payment_id);
                    await updateTransaction(successTxn.txnRef, {
                      status: 'SUCCESS',
                      gatewayPaymentId,
                      paidAt: new Date().toISOString(),
                    });
                  }
                }
              } catch {
                // ignore gateway network errors
              }
            }
          }

          const effectiveRef = gatewayPaymentId || successTxn.txnRef;
          const needsRefSync = !inv.transactionRef || (gatewayPaymentId && inv.transactionRef !== gatewayPaymentId);
          const needsPaidSync = successTxn.status === 'SUCCESS' && inv.status !== 'PAID';

          if (needsRefSync || needsPaidSync) {
            await prisma.invoice.update({
              where: { id: inv.id },
              data: {
                ...(needsRefSync ? { transactionRef: effectiveRef, paymentRail: successTxn.gateway } : {}),
                ...(needsPaidSync ? { status: 'PAID', paidAt: new Date() } : {}),
              },
            });
            syncedAny = true;
          }
        }

        if (syncedAny) {
          invoices = await withDbRetry(() =>
            prisma.invoice.findMany({
              where: whereClause,
              include: {
                clientUser: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true,
                    phone: true,
                    clientProfile: true,
                  },
                },
                project: { select: { id: true, projectCode: true, title: true, currency: true, budget: true } },
              },
              orderBy: { createdAt: 'desc' },
            })
          );
        }
      } catch {
        // non-fatal sync fallback
      }
    }

    return NextResponse.json({ success: true, invoices });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !canManageBilling(user)) {
      return NextResponse.json({ error: 'Forbidden. Billing permissions required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      clientUserId,
      projectId,
      description,
      amount,
      currency,
      status,
      dueDate,
      notes,
      paymentRail,
      transactionRef,
      verifiedByAdmin,
      billingSnapshot,
      lineItems,
    } = body;

    if (!clientUserId || !description?.trim()) {
      return NextResponse.json(
        { error: 'clientUserId and milestone/invoice description are required.' },
        { status: 400 }
      );
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json({ error: 'Invoice amount must be greater than 0.' }, { status: 400 });
    }

    const client = await prisma.user.findUnique({
      where: { id: clientUserId },
      include: { clientProfile: true },
    });
    if (!client) {
      return NextResponse.json({ error: 'Client account not found.' }, { status: 404 });
    }

    const isVerified = verifiedByAdmin === true;
    const autoBillingSnapshot = billingSnapshot || {
      fullName: client.fullName,
      email: client.email,
      phone: client.phone || '',
      companyName: client.clientProfile?.companyName || '',
      gstin: client.clientProfile?.gstin || '',
      panNumber: client.clientProfile?.panNumber || '',
      billingAddress: client.clientProfile?.billingAddress || '',
      billingCity: client.clientProfile?.billingCity || '',
      billingState: client.clientProfile?.billingState || '',
      billingPincode: client.clientProfile?.billingPincode || '',
      country: client.clientProfile?.country || 'India',
    };

    const validStatus: InvoiceStatus =
      status && Object.values(InvoiceStatus).includes(status) ? status : InvoiceStatus.UNPAID;

    let resolvedCurrency = 'INR';
    if (currency) {
      resolvedCurrency = ['USD', 'EUR', 'GBP'].includes(String(currency).toUpperCase())
        ? String(currency).toUpperCase()
        : 'INR';
    } else if (projectId) {
      const p = await prisma.project.findUnique({
        where: { id: projectId },
        select: { currency: true, quotation: { select: { currency: true } } },
      });
      if (p?.currency) resolvedCurrency = p.currency.toUpperCase() === 'USD' ? 'USD' : 'INR';
      else if (p?.quotation?.currency) resolvedCurrency = p.quotation.currency.toUpperCase() === 'USD' ? 'USD' : 'INR';
    }

    let invoice = null;
    let invoiceRef = await nextInvoiceRef();

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        invoice = await withDbRetry(() =>
          prisma.invoice.create({
            data: {
              invoiceRef,
              clientUserId,
              projectId: projectId || null,
              description: String(description).trim(),
              amount: numericAmount,
              currency: resolvedCurrency,
              status: validStatus,
              dueDate: dueDate ? new Date(dueDate) : null,
              paidAt: validStatus === InvoiceStatus.PAID ? new Date() : null,
              paymentRail: paymentRail ? String(paymentRail).trim() : null,
              transactionRef: transactionRef ? String(transactionRef).trim() : null,
              notes: notes ? String(notes).trim() : null,
              createdByEmail: user.email,
              verifiedByAdmin: isVerified,
              verifiedAt: isVerified ? new Date() : null,
              verifiedByEmail: isVerified ? user.email : null,
              billingSnapshotJson: JSON.stringify(autoBillingSnapshot),
              lineItemsJson: Array.isArray(lineItems) ? JSON.stringify(lineItems) : null,
            },
            include: {
              clientUser: { select: { id: true, fullName: true, email: true, phone: true, clientProfile: true } },
              project: { select: { id: true, projectCode: true, title: true, currency: true, budget: true } },
            },
          })
        );
        break;
      } catch (err: any) {
        if (err?.code === 'P2002' && attempt < 2) {
          invoiceRef = await nextInvoiceRef();
          continue;
        }
        throw err;
      }
    }

    if (invoice) {
      await prisma.activityLog
        .create({
          data: {
            userId: user.id,
            action: 'INVOICE_ISSUED',
            description: `${user.fullName} issued invoice ${invoice.invoiceRef} (${invoice.currency} ${invoice.amount}) to ${client.fullName}`,
          },
        })
        .catch(() => null);

      if (isVerified) {
        await sendInvoiceEmail({
          to: client.email,
          clientName: client.fullName,
          invoiceRef: invoice.invoiceRef,
          description: invoice.description,
          amount: invoice.amount,
          currency: invoice.currency,
          status: invoice.status,
          dueDate: invoice.dueDate ? invoice.dueDate.toISOString().slice(0, 10) : null,
          projectTitle: invoice.project?.title || null,
        }).catch(() => null);
      }
    }

    return NextResponse.json({ success: true, invoice }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json();
    const { invoiceId, action } = body;
    if (!invoiceId) {
      return NextResponse.json({ error: 'invoiceId is required.' }, { status: 400 });
    }

    const existing = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
    }

    // Client submits payment proof -> pending verification (cannot self-mark PAID)
    if (user.role === 'CLIENT') {
      if (action !== 'SUBMIT_PAYMENT' || existing.clientUserId !== user.id) {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }
      if (existing.status !== 'UNPAID') {
        return NextResponse.json(
          { error: 'Only unpaid invoices can accept a payment submission.' },
          { status: 400 }
        );
      }

      const paymentRail = String(body.paymentRail || 'PORTAL_TRANSFER').trim();
      const transactionRef =
        String(body.transactionRef || '').trim() ||
        `TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

      const updated = await withDbRetry(() =>
        prisma.invoice.update({
          where: { id: existing.id },
          data: {
            status: InvoiceStatus.PAYMENT_SUBMITTED,
            paymentRail,
            transactionRef,
          },
          include: {
            clientUser: { select: { id: true, fullName: true, email: true } },
            project: { select: { id: true, projectCode: true, title: true } },
          },
        })
      );

      await prisma.activityLog
        .create({
          data: {
            userId: user.id,
            action: 'INVOICE_PAYMENT_SUBMITTED',
            description: `Client submitted payment (${paymentRail} • ${transactionRef}) for invoice ${existing.invoiceRef}. Awaiting Accounts/Admin verification.`,
          },
        })
        .catch(() => null);

      if (updated.clientUser?.email) {
        await sendInvoiceEmail({
          to: updated.clientUser.email,
          clientName: updated.clientUser.fullName,
          invoiceRef: updated.invoiceRef,
          description: updated.description,
          amount: updated.amount,
          currency: updated.currency,
          status: updated.status,
          projectTitle: updated.project?.title || null,
        }).catch(() => null);
      }

      return NextResponse.json({ success: true, invoice: updated });
    }

    if (!canManageBilling(user)) {
      return NextResponse.json({ error: 'Forbidden. Billing permissions required.' }, { status: 403 });
    }

    const {
      status,
      description,
      amount,
      currency,
      dueDate,
      paymentRail,
      transactionRef,
      notes,
      projectId,
      verifiedByAdmin,
    } = body;
    const updateData: Record<string, unknown> = {};

    if (action === 'verify' || verifiedByAdmin === true) {
      updateData.verifiedByAdmin = true;
      updateData.verifiedAt = new Date();
      updateData.verifiedByEmail = user.email;
    } else if (verifiedByAdmin === false) {
      updateData.verifiedByAdmin = false;
      updateData.verifiedAt = null;
      updateData.verifiedByEmail = null;
    }

    if (description !== undefined) updateData.description = String(description).trim();
    if (amount !== undefined && Number.isFinite(Number(amount)) && Number(amount) > 0) {
      updateData.amount = Number(amount);
    }
    if (currency !== undefined) {
      updateData.currency = ['USD', 'EUR', 'GBP'].includes(String(currency).toUpperCase())
        ? String(currency).toUpperCase()
        : 'INR';
    }
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
    if (paymentRail !== undefined) updateData.paymentRail = paymentRail ? String(paymentRail).trim() : null;
    if (transactionRef !== undefined)
      updateData.transactionRef = transactionRef ? String(transactionRef).trim() : null;
    if (notes !== undefined) updateData.notes = notes ? String(notes).trim() : null;
    if (projectId !== undefined) updateData.projectId = projectId || null;

    if (status && Object.values(InvoiceStatus).includes(status)) {
      updateData.status = status;
      if (status === InvoiceStatus.PAID) {
        updateData.paidAt = existing.paidAt || new Date();
      } else {
        updateData.paidAt = null;
      }
    }

    const invoice = await withDbRetry(() =>
      prisma.invoice.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          project: { select: { id: true, projectCode: true, title: true, currency: true } },
        },
      })
    );

    await prisma.activityLog
      .create({
        data: {
          userId: user.id,
          action: 'INVOICE_UPDATED',
          description: `${user.fullName} updated invoice ${invoice.invoiceRef} -> ${invoice.status}`,
        },
      })
      .catch(() => null);

    if (invoice.clientUser?.email && status) {
      await sendInvoiceEmail({
        to: invoice.clientUser.email,
        clientName: invoice.clientUser.fullName,
        invoiceRef: invoice.invoiceRef,
        description: invoice.description,
        amount: invoice.amount,
        currency: invoice.currency,
        status: invoice.status,
        dueDate: invoice.dueDate ? invoice.dueDate.toISOString().slice(0, 10) : null,
        projectTitle: invoice.project?.title || null,
      }).catch(() => null);
    }

    return NextResponse.json({ success: true, invoice });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !canManageBilling(user)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const invoiceId = searchParams.get('id');
    if (!invoiceId) {
      return NextResponse.json({ error: 'Invoice ID required' }, { status: 400 });
    }

    await prisma.invoice.delete({ where: { id: invoiceId } });
    return NextResponse.json({ success: true, message: 'Invoice removed.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

