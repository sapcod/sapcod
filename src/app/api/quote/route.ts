import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { processStage1Inquiry, processStage3ProjectOnboarding } from '@/lib/ai-engine';
import { analyzeLeadWithGemini } from '@/lib/gemini-lead-engine';
import { sendBrandedEmail, sendAdminLeadAlert, sendQuoteAndAccountEmail } from '@/lib/email';
import { sendTelegramLeadAlert, sendToN8nWebhook } from '@/lib/gemini-lead-engine';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { DepartmentType } from '@prisma/client';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sanitizeText, sanitizeEmail, sanitizePhone } from '@/lib/sanitize';

async function generateSimpleQuoteSeries(): Promise<string> {
  try {
    const count = await prisma.quotation.count();
    let seq = 1001 + count;
    for (let i = 0; i < 10; i++) {
      const candidate = `QT-${seq + i}`;
      const exists = await prisma.quotation.findUnique({ where: { quoteRef: candidate }, select: { id: true } });
      if (!exists) return candidate;
    }
  } catch {
    // Fallback if count fails
  }
  return `QT-${Math.floor(1000 + Math.random() * 9000)}`;
}

function resolveDepartment(serviceCategory: string): DepartmentType {
  const srvLower = serviceCategory.toLowerCase();
  if (srvLower.includes('trading') || srvLower.includes('fintech') || srvLower.includes('algo')) {
    return DepartmentType.AI_TRADING;
  }
  if (srvLower.includes('workflow') || srvLower.includes('automation')) {
    return DepartmentType.OPERATIONS;
  }
  if (srvLower.includes('marketing') || srvLower.includes('geo') || srvLower.includes('branding')) {
    return DepartmentType.MARKETING;
  }
  return DepartmentType.DEVELOPER;
}

function sanitizeQuoteForClient<T extends Record<string, any>>(q: T): T {
  const isPublished = q.status === 'PROPOSAL_SENT' || q.status === 'APPROVED';
  const clientStatus =
    q.status === 'AI_ANALYZED' || q.status === 'QUALIFIED' ? 'UNDER_REVIEW' : q.status;

  return {
    ...q,
    status: clientStatus,
    aiBrief: null,
    aiScopeEstimate: null,
    aiTechStack: null,
    proposalNotes: null,
    proposalUrl: isPublished ? q.proposalUrl : null,
    clientProposalSummary: isPublished ? q.clientProposalSummary : null,
  };
}

// GET: Fetch quotations for Client, Staff, Manager, or Super Admin
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const quoteId = searchParams.get('id');

    if (quoteId) {
      const quote = await withDbRetry(() =>
        prisma.quotation.findUnique({
          where: { id: quoteId },
          include: { project: true, clientUser: { select: { fullName: true, email: true } } },
        })
      );
      if (!quote) {
        return NextResponse.json({ error: 'Quotation not found.' }, { status: 404 });
      }
      if (user.role === 'CLIENT') {
        if (quote.clientUserId !== user.id && quote.email !== user.email) {
          return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
        }
        return NextResponse.json({ success: true, quote: sanitizeQuoteForClient(quote) });
      }
      return NextResponse.json({ success: true, quote });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.OR = [{ clientUserId: user.id }, { email: user.email }];
    }

    const rawQuotations = await withDbRetry(() =>
      prisma.quotation.findMany({
        where: whereClause,
        include: {
          project: { select: { id: true, projectCode: true, title: true, progressPct: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    );

    const quotations =
      user.role === 'CLIENT' ? rawQuotations.map((q) => sanitizeQuoteForClient(q)) : rawQuotations;

    const totalQuotes = quotations.length;
    const approvedQuotes = quotations.filter((q) => q.status === 'APPROVED').length;
    const proposalSentQuotes = quotations.filter((q) => q.status === 'PROPOSAL_SENT').length;

    return NextResponse.json({
      success: true,
      quotations,
      metrics: {
        totalQuotes,
        approvedQuotes,
        proposalSentQuotes,
        pendingReview: quotations.filter((q) => {
          const st = String(q.status);
          return st === 'SUBMITTED' || st === 'UNDER_REVIEW' || st === 'AI_ANALYZED';
        }).length,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('Error fetching quotations:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Submit a new quotation / RFQ with Lead-to-Project Automated Pipeline
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  // Rate limit: 10 quote requests per 10 minutes per IP
  const rateCheck = checkRateLimit(`quote:${ip}`, { limit: 10, windowMs: 10 * 60 * 1000 });
  if (!rateCheck.success) {
    return NextResponse.json(
      { error: 'Too many quote requests from this connection. Please try again later.' },
      { status: 429 }
    );
  }

  let rawBody: Record<string, any> = {};
  try {
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      rawBody = await req.json();
    } else {
      const formData = await req.formData();
      rawBody = Object.fromEntries(formData.entries());
    }
  } catch {
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }
  }

  // Normalize and sanitize inputs safely
  const fullName = sanitizeText(rawBody.fullName || rawBody.full_name || rawBody.name || '', 100);
  const companyName = sanitizeText(rawBody.companyName || rawBody.company_name || '', 120) || null;
  const designation = sanitizeText(rawBody.designation || '', 100) || null;
  const companySize = sanitizeText(rawBody.companySize || rawBody.company_size || '', 50) || null;
  const industry = sanitizeText(rawBody.industry || '', 100) || null;
  const email = sanitizeEmail(rawBody.email || '');
  const phone = sanitizePhone(rawBody.phone || rawBody.mobile || '');
  const country = sanitizeText(rawBody.country || '', 60) || 'Global';
  const serviceCategory = sanitizeText(
    rawBody.serviceCategory || rawBody.service_type || rawBody.service || '',
    120
  );
  const projectDetails = sanitizeText(
    rawBody.projectDetails || rawBody.project_details || rawBody.details || rawBody.message || '',
    4000
  );
  const budgetRange = sanitizeText(rawBody.budgetRange || rawBody.budget_range || '', 50);
  let currency = String(rawBody.currency || '').trim().toUpperCase();
  if (!currency || currency === 'UNDEFINED') {
    if (budgetRange.includes('₹') || /lakh|crore|\binr\b/i.test(budgetRange) || /india/i.test(country)) {
      currency = 'INR';
    } else {
      currency = 'INR';
    }
  } else if (!['USD', 'EUR', 'GBP'].includes(currency)) {
    currency = 'INR';
  }
  const timeline = String(rawBody.timeline || 'To be finalized on call').trim();
  const referralSource = String(rawBody.referralSource || rawBody.referral_source || '').trim() || null;

  if (!fullName || !email || !phone || !serviceCategory || !projectDetails) {
    return NextResponse.json(
      {
        error:
          'Please provide all mandatory fields (Full Name, Corporate Email, Phone, Service Category, and Project Details).',
      },
      { status: 400 }
    );
  }

  if (!budgetRange) {
    return NextResponse.json(
      {
        error: 'Please choose an estimated investment tier (or Flexible / Custom Scope) on Step 3.',
      },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
  }

  let quoteRef = await generateSimpleQuoteSeries();
  const assignedDept = resolveDepartment(serviceCategory);
  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('remote-addr') ||
    '127.0.0.1';

  const runDbPersistence = async () => {
    // 1. AUTO-PROVISION OR RESOLVE CUSTOMER ACCOUNT
    let clientUser = await withDbRetry(() => prisma.user.findUnique({ where: { email } }));
    let isNewClient = false;
    let autoPassword = '';

    if (!clientUser) {
      isNewClient = true;
      autoPassword = `Client@${crypto.randomBytes(2).toString('hex').toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
      const passwordHash = await hashPassword(autoPassword);

      try {
        clientUser = await withDbRetry(() =>
          prisma.user.create({
            data: {
              email,
              fullName,
              phone: phone || null,
              passwordHash,
              role: 'CLIENT',
              isActive: true,
              clientProfile: {
                create: {
                  companyName,
                  designation,
                  companySize,
                  industry,
                  country,
                },
              },
            },
          })
        );
      } catch (userCreateErr: any) {
        if (userCreateErr?.code === 'P2002') {
          clientUser = await prisma.user.findUnique({ where: { email } });
          isNewClient = false;
          autoPassword = '';
        } else {
          throw userCreateErr;
        }
      }
    }

    // 2. CREATE FORMAL QUOTATION RECORD (with P2002 quoteRef collision retry)
    let quotation: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        quotation = await withDbRetry(() =>
          prisma.quotation.create({
            data: {
              quoteRef,
              fullName,
              companyName,
              designation,
              companySize,
              industry,
              email,
              phone,
              country,
              serviceCategory,
              projectDetails,
              budgetRange,
              currency,
              timeline,
              referralSource,
              status: 'SUBMITTED',
              clientUserId: clientUser?.id || null,
              ipAddress,
            },
          })
        );
        break;
      } catch (qErr: any) {
        if (qErr?.code === 'P2002' && attempt < 2) {
          quoteRef = `QT-${Math.floor(1000 + Math.random() * 90000)}`;
          continue;
        }
        throw qErr;
      }
    }

    // Note: Do NOT auto-provision fake/default Project progress, milestones, or invoices on form submission.
    // A real project, milestones, proposal, and billing schedule are provisioned only when Admin / Manager / Concerned Department approves or updates the quote.

    return { quotation, isNewClient, autoPassword };
  };

  try {
    // Guarantee core database schema is bootstrapped and free of legacy column drift
    await ensureCoreDatabaseReady();

    let result;
    try {
      result = await runDbPersistence();
    } catch (firstErr: any) {
      // Self-heal attempt: force schema repair and retry once cleanly
      console.warn('[Quote POST] Primary DB attempt failed, forcing schema repair & retry:', firstErr?.message || firstErr);
      await ensureCoreDatabaseReady(true);
      result = await runDbPersistence();
    }

    const { quotation, isNewClient, autoPassword } = result;

    // 4. STAGE 1 AUTOMATED AI ANALYSIS, CRM SYNC & MULTI-CHANNEL EMAIL DISPATCH (Non-fatal)
    let aiResult: Awaited<ReturnType<typeof processStage1Inquiry>> | null = null;
    if (quotation?.id) {
      try {
        aiResult = (await processStage1Inquiry(quotation.id, {
          isNewClient,
          tempPassword: autoPassword,
          assignedDepartment: assignedDept,
        })) ?? null;
      } catch (e) {
        console.error('Error during Stage 1 automated inquiry processing:', e);
      }
    }

    // Guarantee Client Quote+Credentials Email & Admin Notification to sapcod.com@gmail.com
    const automation = aiResult?.automation ?? {
      aiEngine: 'READY',
      clientEmailSent: false,
      clientEmailSimulated: false,
      adminEmailSent: false,
      telegramSent: false,
      n8nTriggered: false,
      gmailDraftCreated: false,
      crmSynced: false,
    };

    try {
      const [clientMailRes, adminMailRes] = await Promise.allSettled([
        sendQuoteAndAccountEmail({
          to: email,
          fullName,
          quoteRef: quotation?.quoteRef || quoteRef,
          serviceCategory,
          budgetRange,
          currency,
          timeline,
          tempPassword: autoPassword,
          isNewClient,
        }),
        sendAdminLeadAlert({
          type: `New Quote Request [#${quotation?.quoteRef || quoteRef}]`,
          senderName: fullName,
          senderEmail: email,
          senderPhone: phone,
          details: `Quote Series: #${quotation?.quoteRef || quoteRef}\nService: ${serviceCategory}\nBudget: ${budgetRange} (${currency})\nTimeline: ${timeline}\nCompany: ${companyName || 'N/A'}\nPortal Account: ${isNewClient ? 'Auto-Created' : 'Existing Client'}\n\nRequirements:\n${projectDetails}`,
        }),
      ]);
      if (clientMailRes.status === 'fulfilled' && clientMailRes.value?.success) {
        automation.clientEmailSent = true;
        automation.clientEmailSimulated = Boolean(clientMailRes.value.simulated);
      }
      if (adminMailRes.status === 'fulfilled' && adminMailRes.value?.success) {
        automation.adminEmailSent = true;
      }
    } catch (mailErr) {
      console.error('Direct quote confirmation email error:', mailErr);
    }

    return NextResponse.json({
      success: true,
      quoteRef,
      quotation: quotation
        ? { id: quotation.id, quoteRef: quotation.quoteRef, status: quotation.status }
        : { quoteRef, status: 'SUBMITTED' },
      leadStatus: aiResult?.lead_status || 'analyzed',
      clientAccountCreated: isNewClient,
      autoCredentials: isNewClient ? { email, tempPassword: autoPassword } : null,
      assignedDepartment: assignedDept,
      slaCountdownHours: 24,
      portalUrl: '/portal/login',
      quoteDetails: {
        serviceCategory,
        budgetRange,
        currency,
        timeline,
        recommendedTechStack: aiResult?.recommended_tech_stack || null,
      },
      automation,
      message: automation.clientEmailSent
        ? `Quotation confirmed and emailed to ${email}! Client Portal access is ready; proposals and milestones appear once reviewed by our team.`
        : 'Quotation received and logged! Client Portal access is ready; proposals and milestones appear once reviewed by our team.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Quote DB persistence failed even after self-healing; activating emergency dispatch rescue:', message);

    // Emergency lead rescue: run AI analysis + email/Telegram/n8n alerts so inbound lead is NEVER lost
    try {
      const aiResult = await analyzeLeadWithGemini({
        quoteRef,
        fullName,
        companyName,
        designation,
        companySize,
        industry,
        email,
        phone,
        country,
        serviceCategory,
        projectDetails,
        budgetRange,
        currency,
        timeline,
        referralSource,
      });

      await Promise.allSettled([
        sendTelegramLeadAlert(aiResult.telegram_alert_text),
        sendToN8nWebhook({
          event: 'new_quote_submitted_rescue',
          quote_ref: quoteRef,
          lead_status: aiResult.lead_status,
          client: { full_name: fullName, company_name: companyName, email, phone, serviceCategory, budgetRange, projectDetails },
        }),
        sendAdminLeadAlert({
          type: `Quote Request [${quoteRef}] - DB Fallback`,
          senderName: fullName,
          senderEmail: email,
          senderPhone: phone,
          details: `Service: ${serviceCategory}\nBudget: ${budgetRange} (${currency})\nTimeline: ${timeline}\nCompany: ${companyName || 'N/A'}\n\nRequirements:\n${projectDetails}\n\n[Server Warning]: DB write failed (${message})`,
        }),
        sendBrandedEmail({
          to: email,
          subject: `Quote Request Confirmed [Ref: ${quoteRef}] - SapCod Technologies`,
          html: `
            <h2>Thank You for Consulting SapCod</h2>
            <p>Dear ${fullName},</p>
            <p>We have received your project inquiry for <strong>${serviceCategory}</strong> (Ref: <strong>${quoteRef}</strong>).</p>
            <p>Our solutions architecture team is preparing your tailored roadmap and will reach out within 24 hours.</p>
            <p>Best regards,<br/><strong>SapCod Engineering & Solutions Team</strong><br/>info@sapcod.com</p>
          `,
        }),
      ]);

      return NextResponse.json({
        success: true,
        quoteRef,
        quotation: { quoteRef, status: 'SUBMITTED' },
        leadStatus: aiResult.lead_status,
        clientAccountCreated: false,
        autoCredentials: null,
        assignedDepartment: assignedDept,
        slaCountdownHours: 24,
        portalUrl: '/portal/login',
        message: 'Quote request received! Our engineering team has been alerted and will respond within 24 hours.',
      });
    } catch (rescueErr: unknown) {
      console.error('Emergency quote rescue also failed:', rescueErr);
      return NextResponse.json(
        { error: 'Internal server error while processing quotation.' },
        { status: 500 }
      );
    }
  }
}

// PATCH: Update quotation status or publish proposal details (Manager / Super Admin / Sales & Management Staff)
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    const canManageQuote =
      !!user &&
      (user.role === 'MANAGER' ||
        user.role === 'SUPER_ADMIN' ||
        (user.role === 'STAFF' && ['SALES', 'MANAGEMENT'].includes(user.department || '')));

    if (!canManageQuote) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      quoteId,
      status,
      proposalUrl,
      proposalNotes,
      clientProposalSummary,
      aiScopeEstimate,
      createProjectOnApprove,
      createDefaultMilestones,
      crmMeta,
    } = body;

    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId is required.' }, { status: 400 });
    }

    const VALID_QUOTE_STATUSES = ['SUBMITTED', 'AI_ANALYZED', 'QUALIFIED', 'PROPOSAL_SENT', 'APPROVED', 'REJECTED', 'ARCHIVED'];
    const rawStatus = typeof status === 'string' ? status.trim().toUpperCase() : '';
    const normalizedStatus =
      rawStatus === 'UNDER_REVIEW'
        ? 'QUALIFIED'
        : VALID_QUOTE_STATUSES.includes(rawStatus)
        ? rawStatus
        : undefined;

    let resolvedProposalNotes = proposalNotes;
    if (crmMeta && typeof crmMeta === 'object') {
      const existing = await withDbRetry(() =>
        prisma.quotation.findUnique({
          where: { id: quoteId },
          select: { proposalNotes: true },
        })
      );

      let prevObj: Record<string, any> = {};
      if (existing?.proposalNotes) {
        try {
          const parsed = JSON.parse(existing.proposalNotes);
          if (parsed && typeof parsed === 'object') prevObj = parsed;
        } catch {
          prevObj = { notes: existing.proposalNotes };
        }
      }

      const prevHistory = Array.isArray(prevObj.history) ? prevObj.history : [];
      const newEntry = crmMeta.historyEntry
        ? [
            {
              at: new Date().toISOString(),
              by: user.email || user.role,
              action: String(crmMeta.historyEntry),
            },
            ...prevHistory,
          ].slice(0, 40)
        : prevHistory;

      const { historyEntry: _omit, ...restMeta } = crmMeta;
      resolvedProposalNotes = JSON.stringify({
        ...prevObj,
        ...restMeta,
        history: newEntry,
        lastUpdatedAt: new Date().toISOString(),
        lastUpdatedBy: user.email || user.role,
      });
    }

    const updated = await withDbRetry(() =>
      prisma.quotation.update({
        where: { id: quoteId },
        data: {
          ...(normalizedStatus ? { status: normalizedStatus as any } : {}),
          ...(proposalUrl !== undefined ? { proposalUrl } : {}),
          ...(resolvedProposalNotes !== undefined ? { proposalNotes: resolvedProposalNotes } : {}),
          ...(clientProposalSummary !== undefined ? { clientProposalSummary } : {}),
          ...(aiScopeEstimate !== undefined ? { aiScopeEstimate } : {}),
          ...(normalizedStatus === 'PROPOSAL_SENT' ? { proposalSentAt: new Date() } : {}),
        },
        include: {
          project: { select: { id: true, projectCode: true, title: true, progressPct: true, status: true } },
        },
      })
    );

    let createdProject = updated.project || null;
    if (status === 'APPROVED' && createProjectOnApprove !== false && !createdProject) {
      try {
        createdProject = await processStage3ProjectOnboarding(quoteId, {
          initialProgress: 0,
          createDefaultMilestones: Boolean(createDefaultMilestones),
          startProject: false,
        });
      } catch (projErr) {
        console.warn('Non-fatal: Project creation on quote approval failed:', projErr);
      }
    }

    return NextResponse.json({ success: true, quotation: updated, project: createdProject });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
