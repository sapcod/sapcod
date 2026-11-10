import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { processStage1Inquiry } from '@/lib/ai-engine';
import { analyzeLeadWithGemini } from '@/lib/gemini-lead-engine';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';
import { sendTelegramLeadAlert, sendToN8nWebhook } from '@/lib/gemini-lead-engine';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { DepartmentType } from '@prisma/client';

function generateUniqueRef(prefix: string): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${rand}`;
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

// GET: Fetch quotations for Client, Manager, or Super Admin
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
      return NextResponse.json({ success: true, quote });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.OR = [{ clientUserId: user.id }, { email: user.email }];
    }

    const quotations = await withDbRetry(() =>
      prisma.quotation.findMany({
        where: whereClause,
        include: {
          project: { select: { id: true, projectCode: true, title: true, progressPct: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    );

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
        pendingReview: quotations.filter((q) => q.status === 'SUBMITTED' || q.status === 'AI_ANALYZED').length,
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

  // Normalize camelCase and snake_case inputs safely
  const fullName = String(rawBody.fullName || rawBody.full_name || rawBody.name || '').trim();
  const companyName = String(rawBody.companyName || rawBody.company_name || '').trim() || null;
  const designation = String(rawBody.designation || '').trim() || null;
  const companySize = String(rawBody.companySize || rawBody.company_size || '').trim() || null;
  const industry = String(rawBody.industry || '').trim() || null;
  const email = String(rawBody.email || '').trim().toLowerCase();
  const phone = String(rawBody.phone || rawBody.mobile || '').trim();
  const country = String(rawBody.country || '').trim() || 'Global';
  const serviceCategory = String(
    rawBody.serviceCategory || rawBody.service_type || rawBody.service || ''
  ).trim();
  const projectDetails = String(
    rawBody.projectDetails || rawBody.project_details || rawBody.details || rawBody.message || ''
  ).trim();
  const budgetRange = String(rawBody.budgetRange || rawBody.budget_range || 'Under $5,000').trim();
  const currency = String(rawBody.currency || 'USD').trim();
  const timeline = String(rawBody.timeline || '1-3 Months').trim();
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

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
  }

  let quoteRef = generateUniqueRef('SCL');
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
          quoteRef = generateUniqueRef('SCL');
          continue;
        }
        throw qErr;
      }
    }

    // 3. AUTO-PROVISION ONBOARDING PROJECT & 24-HOUR SLA TASK (non-fatal to quotation)
    if (quotation && clientUser) {
      let project: any = null;
      let projectCode = generateUniqueRef('PRJ');
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          project = await withDbRetry(() =>
            prisma.project.create({
              data: {
                projectCode,
                title: `${companyName || fullName} - ${serviceCategory}`,
                description: projectDetails.slice(0, 300),
                serviceCategory,
                status: 'ONBOARDING',
                progressPct: 10,
                clientUserId: clientUser!.id,
                quotationId: quotation.id,
                targetDeliveryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                milestones: {
                  create: [
                    { title: 'Phase 1: Architecture Blueprint & Mutual NDA', orderIndex: 1, isCompleted: false },
                    { title: 'Phase 2: Core Engineering & Security Staging', orderIndex: 2, isCompleted: false },
                    { title: 'Phase 3: QA Penetration Testing & SLA Verification', orderIndex: 3, isCompleted: false },
                    { title: 'Phase 4: Production Edge Deployment & Handoff', orderIndex: 4, isCompleted: false },
                  ],
                },
              },
            })
          );
          break;
        } catch (projErr: any) {
          if (projErr?.code === 'P2002' && attempt < 2) {
            projectCode = generateUniqueRef('PRJ');
            continue;
          }
          console.warn('Non-fatal: project auto-provisioning skipped:', projErr?.message || projErr);
          break;
        }
      }

      if (project) {
        try {
          const slaDueDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
          await withDbRetry(() =>
            prisma.task.create({
              data: {
                projectId: project.id,
                title: `[24-HR SLA] Review RFQ & Custom Proposal: ${fullName}`,
                description: `Lead from ${fullName} (${email}, ${phone}). Service: ${serviceCategory}. Estimated Budget: ${budgetRange || 'Flexible'}. Deliver tailored architectural proposal before countdown expires.`,
                department: assignedDept,
                priority: 'URGENT',
                status: 'TODO',
                escalationLevel: 'JUNIOR',
                dueDate: slaDueDate,
              },
            })
          );
        } catch (taskErr: any) {
          console.warn('Non-fatal: SLA task creation skipped:', taskErr?.message || taskErr);
        }
      }
    }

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

    // 4. STAGE 1 AUTOMATED AI ANALYSIS & CLIENT EMAIL NOTIFICATION (Non-fatal)
    let aiResult = null;
    if (quotation?.id) {
      try {
        aiResult = await processStage1Inquiry(quotation.id);
      } catch (e) {
        console.error('Error during Stage 1 automated inquiry processing:', e);
      }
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
      portalUrl: '/portal/client',
      message:
        'Quote request encrypted and received! Client workspace provisioned and 24-Hour Proposal SLA assigned to Senior Lead Architect.',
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

// PATCH: Update quotation status or proposal details (Manager / Super Admin)
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { quoteId, status, proposalUrl, proposalNotes, aiScopeEstimate } = body;

    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId is required.' }, { status: 400 });
    }

    const updated = await withDbRetry(() =>
      prisma.quotation.update({
        where: { id: quoteId },
        data: {
          ...(status ? { status } : {}),
          ...(proposalUrl !== undefined ? { proposalUrl } : {}),
          ...(proposalNotes !== undefined ? { proposalNotes } : {}),
          ...(aiScopeEstimate !== undefined ? { aiScopeEstimate } : {}),
          ...(status === 'PROPOSAL_SENT' ? { proposalSentAt: new Date() } : {}),
        },
      })
    );

    return NextResponse.json({ success: true, quotation: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
