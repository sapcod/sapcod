import prisma from './prisma';
import crypto from 'crypto';
import { sendBrandedEmail, sendAdminLeadAlert } from './email';
import { hashPassword } from './auth';
import {
  analyzeLeadWithGemini,
  sendTelegramLeadAlert,
  sendToN8nWebhook,
  createGmailDraftDirectly,
  LeadAnalysisOutput,
} from './gemini-lead-engine';

export interface Stage1Options {
  isNewClient?: boolean;
  tempPassword?: string;
  assignedDepartment?: string;
}

export interface Stage1AutomationResult extends LeadAnalysisOutput {
  automation: {
    aiEngine: string;
    clientEmailSent: boolean;
    clientEmailSimulated: boolean;
    clientEmailError?: string;
    adminEmailSent: boolean;
    telegramSent: boolean;
    n8nTriggered: boolean;
    gmailDraftCreated: boolean;
    crmSynced: boolean;
    crmLeadId?: string;
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseNumericBudgetEstimate(budgetRange: string | null | undefined, currency: string | null | undefined): number | null {
  if (!budgetRange) return null;
  const normalized = budgetRange.replace(/,/g, '');
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  let num = parseFloat(match[0]);
  if (Number.isNaN(num)) return null;
  if (/k\b/i.test(normalized)) {
    num *= 1000;
  }
  if (/l\b|lakh/i.test(normalized) || currency === 'INR') {
    if (/l\b|lakh/i.test(normalized)) {
      num *= 100000;
    }
  }
  return num;
}

/**
 * Stage 1: Automated AI Analysis, CRM Sync & Multi-Channel Dispatch on Quote/Lead Submission
 */
export async function processStage1Inquiry(
  quotationId: string,
  options?: Stage1Options
): Promise<Stage1AutomationResult | undefined> {
  const quote = await prisma.quotation.findUnique({
    where: { id: quotationId },
  });
  if (!quote) return;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://sapcod.com').replace(/\/$/, '');
  const portalLoginUrl = `${siteUrl}/portal/login`;

  // 1. Google Gemini AI Analysis & Proposal Drafting (with local heuristic fallback)
  const aiResult = await analyzeLeadWithGemini({
    quoteRef: quote.quoteRef,
    fullName: quote.fullName,
    companyName: quote.companyName,
    designation: quote.designation,
    companySize: quote.companySize,
    industry: quote.industry,
    email: quote.email,
    phone: quote.phone,
    country: quote.country,
    serviceCategory: quote.serviceCategory,
    projectDetails: quote.projectDetails,
    budgetRange: quote.budgetRange,
    currency: quote.currency,
    timeline: quote.timeline,
    referralSource: quote.referralSource,
  });

  const engineTag = aiResult.source === 'GEMINI_AI' ? 'GEMINI_AI' : 'LOCAL_HEURISTIC_FALLBACK';
  const aiBrief = `[${aiResult.lead_status.toUpperCase()} LEAD | ${engineTag}] ${aiResult.qualification_reason} (Timeline: ${aiResult.estimated_timeline})`;
  const aiScopeEstimate = `Engine: ${engineTag}\nLead Status: ${aiResult.lead_status.toUpperCase()}\nReason: ${aiResult.qualification_reason}\nRecommended Service: ${aiResult.recommended_service}\nEstimated Timeline: ${aiResult.estimated_timeline}\nSubject: ${aiResult.email_subject}`;
  const aiTechStack = aiResult.recommended_tech_stack || suggestTechStack(quote.serviceCategory);

  // 2. Persist AI analysis and drafted proposal in Database
  await prisma.quotation.update({
    where: { id: quote.id },
    data: {
      aiBrief,
      aiScopeEstimate,
      aiTechStack,
      proposalNotes: aiResult.email_draft_html,
      status: aiResult.lead_status === 'hot' ? 'QUALIFIED' : 'AI_ANALYZED',
    },
  });

  // 3. Auto-Sync Website Quote into CustomerLead + AcquisitionLead CRM Pipeline (non-blocking)
  let crmSynced = false;
  let crmLeadId: string | undefined;
  try {
    const normalizedMobile = quote.phone.replace(/\D/g, '') || `EMAIL-${crypto.createHash('md5').update(quote.email).digest('hex').slice(0, 10)}`;
    const customerLead = await prisma.customerLead.upsert({
      where: { normalizedMobile },
      update: {
        fullName: quote.fullName,
        email: quote.email,
        companyName: quote.companyName,
        requirements: quote.projectDetails,
        interestedServices: quote.serviceCategory,
        customerType: aiResult.lead_status === 'hot' ? 'HOT_QUOTE' : 'QUOTE_INQUIRY',
        leadStatus: aiResult.lead_status.toUpperCase(),
        lastInteractionAt: new Date(),
        internalNotes: `Latest Quote Ref: ${quote.quoteRef} | Budget: ${quote.budgetRange} (${quote.currency}) | Timeline: ${quote.timeline}`,
      },
      create: {
        fullName: quote.fullName,
        mobile: quote.phone,
        normalizedMobile,
        email: quote.email,
        companyName: quote.companyName,
        requirements: quote.projectDetails,
        interestedServices: quote.serviceCategory,
        customerType: aiResult.lead_status === 'hot' ? 'HOT_QUOTE' : 'QUOTE_INQUIRY',
        leadStatus: aiResult.lead_status.toUpperCase(),
        source: 'WEBSITE_QUOTE',
        consentGiven: true,
        consentTimestamp: new Date(),
        internalNotes: `Quote Ref: ${quote.quoteRef} | Budget: ${quote.budgetRange} (${quote.currency}) | Timeline: ${quote.timeline}`,
      },
    });

    const leadCustomId = `LEAD-${quote.quoteRef.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const acqLead = await prisma.acquisitionLead.create({
      data: {
        leadCustomId,
        name: quote.fullName,
        companyOrChannel: quote.companyName || null,
        country: quote.country || null,
        prospectType: quote.industry || 'Website Quote',
        serviceInterest: quote.serviceCategory,
        source: quote.referralSource || 'Website Quote Form',
        status: 'NEW_LEAD',
        email: quote.email,
        phone: quote.phone,
        firstContacted: new Date(),
        lastContacted: new Date(),
        estimatedBudget: parseNumericBudgetEstimate(quote.budgetRange, quote.currency),
        currency: quote.currency || 'USD',
        notes: `[Quote Ref: ${quote.quoteRef}] Budget: ${quote.budgetRange || 'Custom'} | Timeline: ${quote.timeline || 'TBD'}\n\nRequirements:\n${quote.projectDetails}`,
        painPoint: aiResult.qualification_reason,
        customerLeadId: customerLead.id,
      },
    });

    await prisma.acquisitionLeadActivity.create({
      data: {
        leadId: acqLead.id,
        type: 'NOTE',
        title: `Website Quotation Submitted (${quote.quoteRef})`,
        description: `Automated capture from Website Quote Form. Tier: ${quote.budgetRange} (${quote.currency}) | AI Priority: ${aiResult.lead_status.toUpperCase()}`,
      },
    });

    crmSynced = true;
    crmLeadId = acqLead.id;
  } catch (crmErr) {
    console.error('[Stage1 Automation] Non-fatal CRM lead sync failed:', crmErr);
  }

  // 4. Build Rich Client Confirmation Email (Receipt + Scope + Portal Login Credentials)
  const credentialsBlockHtml =
    options?.isNewClient && options?.tempPassword
      ? `
      <div style="background:#f0fdf4; padding:18px; border-radius:10px; border:1px solid #bbf7d0; border-left:4px solid #10b981; margin:18px 0; color:#14532d;">
        <p style="margin:0 0 8px; color:#15803d; font-weight:700; font-size:14px;">🔐 Your Client Portal Account Has Been Created</p>
        <p style="margin:0 0 10px; font-size:13px; color:#166534;">Track your quotation review, proposals, project milestones, and invoices from your private portal:</p>
        <p style="margin:4px 0; font-size:13px;"><strong>Portal URL:</strong> <a href="${portalLoginUrl}" style="color:#0284c7; text-decoration:underline;">${portalLoginUrl}</a></p>
        <p style="margin:4px 0; font-size:13px;"><strong>Login Email:</strong> <code style="background:#dcfce7; padding:2px 6px; border-radius:4px; color:#15803d;">${escapeHtml(quote.email)}</code></p>
        <p style="margin:4px 0; font-size:13px;"><strong>Temporary Password:</strong> <code style="background:#dcfce7; padding:2px 6px; border-radius:4px; color:#15803d;">${escapeHtml(options.tempPassword)}</code></p>
        <p style="margin:10px 0 0; font-size:12px; color:#15803d;">Note: Project milestones and invoices will populate automatically after our solutions team reviews your brief.</p>
      </div>`
      : `
      <div style="background:#f8fafc; padding:16px; border-radius:10px; border:1px solid #e2e8f0; border-left:4px solid #0284c7; margin:18px 0; color:#1e293b;">
        <p style="margin:0 0 6px; color:#0369a1; font-weight:700; font-size:14px;">🔐 Client Portal Access</p>
        <p style="margin:0; font-size:13px; color:#334155;">Sign in at <a href="${portalLoginUrl}" style="color:#0284c7; font-weight:600;">${portalLoginUrl}</a> with <strong>${escapeHtml(quote.email)}</strong> to track your quotation status (Ref: <strong>${escapeHtml(quote.quoteRef)}</strong>).</p>
      </div>`;

  const clientEmailHtml = `
    <h2>Project Quotation Received &amp; Registered</h2>
    <p>Dear <strong>${escapeHtml(quote.fullName)}</strong>,</p>
    <p>Thank you for consulting <strong>SapCod Innovation Lab Pvt Ltd</strong> for your upcoming engineering initiative. Our solutions architecture desk has formally logged your project brief under Reference ID <strong>#${escapeHtml(quote.quoteRef)}</strong>.</p>

    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #0066ff; border-radius:12px; padding:20px; color:#1e293b; margin:22px 0;">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:10px; margin-bottom:12px;">
        <span style="font-size:12px; text-transform:uppercase; color:#0369a1; font-weight:700; letter-spacing:1px;">Quotation Summary</span>
        <span style="font-family:monospace; background:#eff6ff; color:#0066ff; border:1px solid #bfdbfe; padding:2px 8px; border-radius:4px; font-weight:700; font-size:12px;">#${escapeHtml(quote.quoteRef)}</span>
      </div>
      <p style="margin:4px 0 8px; font-size:14px;"><strong>Service Category:</strong> ${escapeHtml(quote.serviceCategory)}</p>
      <p style="margin:4px 0 8px; font-size:14px;"><strong>Selected Investment Tier:</strong> ${escapeHtml(quote.budgetRange || 'Custom / Flexible')} (${escapeHtml(quote.currency || 'USD')})</p>
      <p style="margin:4px 0 8px; font-size:14px;"><strong>Target Timeline:</strong> ${escapeHtml(quote.timeline || 'Discuss on Discovery Call')}</p>
      ${options?.assignedDepartment ? `<p style="margin:4px 0 8px; font-size:14px;"><strong>Assigned Fleet:</strong> ${escapeHtml(options.assignedDepartment)}</p>` : ''}
      <div style="margin-top:14px; padding-top:10px; border-top:1px solid #e2e8f0;">
        <strong style="font-size:13px; color:#475569; display:block; margin-bottom:4px;">Submitted Requirements:</strong>
        <p style="margin:0; font-size:13px; color:#334155; line-height:1.6; white-space:pre-wrap;">${escapeHtml(quote.projectDetails.slice(0, 600))}${quote.projectDetails.length > 600 ? '...' : ''}</p>
      </div>
      <div style="margin-top:12px; padding:10px 12px; background:#eff6ff; border:1px solid #dbeafe; border-radius:6px; font-size:12px; color:#0369a1;">
        <strong>Recommended Tech Stack:</strong> ${escapeHtml(aiTechStack)}
      </div>
    </div>

    ${credentialsBlockHtml}

    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:18px; margin:22px 0;">
      <div style="font-weight:700; color:#0f172a; font-size:14px; margin-bottom:8px;">Standard 24-Hour Review &amp; Onboarding Workflow:</div>
      <ol style="margin:0; padding-left:20px; color:#334155; font-size:13px; line-height:1.75;">
        <li><strong>Architecture Scoping:</strong> Our Lead Architect reviews your functional specifications, API needs, and concurrency model.</li>
        <li><strong>Tailored Proposal &amp; Milestone Plan:</strong> Within <strong>24 business hours</strong>, a phased roadmap with commercial estimates is published directly to your Client Workspace.</li>
        <li><strong>Sprint Kickoff:</strong> Upon mutual agreement, our developers and DevOps engineers initiate sprint milestone 1.</li>
      </ol>
    </div>

    <p style="margin-top:20px;">Warm regards,<br/>
    <strong>Solutions Architecture &amp; Delivery Fleet</strong><br/>
    SapCod Innovation Lab Pvt Ltd<br/>
    <a href="${siteUrl}" style="color:#0066ff; text-decoration:none;">${siteUrl}</a></p>
  `;

  // 5. Run All Outbound Automations in Parallel (Client Email, Admin Alert, Telegram, n8n, Gmail Draft, Activity Log)
  const [clientEmailRes, adminAlertRes, telegramRes, n8nRes, gmailRes, activityRes] = await Promise.allSettled([
    sendBrandedEmail({
      to: quote.email,
      subject: `Quotation Received & Confirmed [Ref: ${quote.quoteRef}] - SapCod Innovation Lab`,
      badge: 'Quotation Receipt',
      html: clientEmailHtml,
    }),
    sendAdminLeadAlert({
      type: `New Quote [${quote.quoteRef}] • ${aiResult.lead_status.toUpperCase()}`,
      senderName: quote.fullName,
      senderEmail: quote.email,
      senderPhone: quote.phone,
      details: [
        `Quote Reference: ${quote.quoteRef}`,
        `Service Category: ${quote.serviceCategory}`,
        `Selected Budget: ${quote.budgetRange || 'Custom'} (${quote.currency || 'USD'})`,
        `Target Timeline: ${quote.timeline || 'TBD'}`,
        `Company: ${quote.companyName || 'Individual'}`,
        `Assigned Dept: ${options?.assignedDepartment || 'DEVELOPER'}`,
        `AI Qualification: ${aiResult.lead_status.toUpperCase()} — ${aiResult.qualification_reason}`,
        `CRM Pipeline Sync: ${crmSynced ? `Synced (${crmLeadId})` : 'Pending'}`,
        '',
        'Client Project Requirements:',
        quote.projectDetails,
      ].join('\n'),
    }),
    sendTelegramLeadAlert(aiResult.telegram_alert_text),
    sendToN8nWebhook({
      event: 'new_quote_submitted',
      quotation_id: quote.id,
      quote_ref: quote.quoteRef,
      lead_status: aiResult.lead_status,
      qualification_reason: aiResult.qualification_reason,
      recommended_service: aiResult.recommended_service,
      estimated_timeline: aiResult.estimated_timeline,
      email_subject: aiResult.email_subject,
      email_draft_html: aiResult.email_draft_html,
      telegram_alert_text: aiResult.telegram_alert_text,
      crm_lead_id: crmLeadId || null,
      client: {
        full_name: quote.fullName,
        company_name: quote.companyName,
        email: quote.email,
        phone: quote.phone,
        service_type: quote.serviceCategory,
        project_details: quote.projectDetails,
        budget_range: quote.budgetRange,
        currency: quote.currency,
        timeline: quote.timeline,
      },
      submitted_at: new Date().toISOString(),
    }),
    createGmailDraftDirectly(quote.email, aiResult.email_subject, aiResult.email_draft_html),
    prisma.activityLog.create({
      data: {
        action: 'LEAD_AUTO_QUALIFIED',
        description: `[${engineTag}] Quote ${quote.quoteRef} (${quote.budgetRange} ${quote.currency}) qualified [${aiResult.lead_status.toUpperCase()}] for ${quote.fullName}${crmSynced ? ' & synced to CRM' : ''}`,
      },
    }),
  ]);

  if (activityRes.status === 'rejected') {
    console.error('[Stage1 Automation] ActivityLog error:', activityRes.reason);
  }

  const clientEmailVal = clientEmailRes.status === 'fulfilled' ? clientEmailRes.value : { success: false, error: String(clientEmailRes.reason) };
  const adminAlertVal = adminAlertRes.status === 'fulfilled' ? adminAlertRes.value : { success: false };

  return {
    ...aiResult,
    automation: {
      aiEngine: engineTag,
      clientEmailSent: Boolean(clientEmailVal?.success && !('simulated' in clientEmailVal && clientEmailVal.simulated)),
      clientEmailSimulated: Boolean('simulated' in clientEmailVal && clientEmailVal.simulated),
      clientEmailError: 'error' in clientEmailVal ? clientEmailVal.error : undefined,
      adminEmailSent: Boolean(adminAlertVal?.success && !('simulated' in adminAlertVal && adminAlertVal.simulated)),
      telegramSent: telegramRes.status === 'fulfilled' && Boolean(telegramRes.value),
      n8nTriggered: n8nRes.status === 'fulfilled' && Boolean(n8nRes.value),
      gmailDraftCreated: gmailRes.status === 'fulfilled' && Boolean(gmailRes.value),
      crmSynced,
      crmLeadId,
    },
  };
}

/**
 * AI Lead Evaluation for Contact Form Inquiries
 */
export async function processContactInquiryWithAi(inquiryId: string) {
  const inquiry = await prisma.contactInquiry.findUnique({
    where: { id: inquiryId },
  });
  if (!inquiry) return;

  const aiResult = await analyzeLeadWithGemini({
    fullName: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone || 'Not provided',
    serviceCategory: inquiry.serviceType || inquiry.subject || 'General Technical Inquiry',
    projectDetails: inquiry.message,
    budgetRange: 'Contact Form Lead',
    timeline: 'Standard',
  });

  await prisma.contactInquiry.update({
    where: { id: inquiry.id },
    data: {
      aiSummary: `[${aiResult.lead_status.toUpperCase()}] ${aiResult.qualification_reason}`,
      status: aiResult.lead_status === 'hot' ? 'QUALIFIED' : 'NEW',
    },
  });

  // Telegram alert for contact inquiries
  const alertText = `
📬 <b>NEW CONTACT INQUIRY: ${inquiry.name}</b>
━━━━━━━━━━━━━━━━━━━━
✉️ <b>Email:</b> <code>${inquiry.email}</code>
📞 <b>Phone:</b> <code>${inquiry.phone || 'N/A'}</code>
📝 <b>Subject:</b> ${inquiry.subject || 'General'}
💡 <b>Message:</b> "${inquiry.message.slice(0, 200)}"

🧠 <b>AI Qualification:</b> [${aiResult.lead_status.toUpperCase()}] ${aiResult.qualification_reason}
`.trim();

  await sendTelegramLeadAlert(alertText);

  // Send to n8n if active
  await sendToN8nWebhook({
    event: 'new_contact_inquiry',
    inquiry_id: inquiry.id,
    lead_status: aiResult.lead_status,
    contact: inquiry,
  });
}

/**
 * Stage 2: Sales Qualified -> Auto Client Portal Account + Auto Proposal Email
 */
export async function processStage2ProposalSent(quotationId: string, proposalUrl?: string, notes?: string) {
  const quote = await prisma.quotation.findUnique({
    where: { id: quotationId },
  });
  if (!quote) return;

  // Check if client account exists or auto-create
  let clientUser = await prisma.user.findUnique({
    where: { email: quote.email },
  });

  const generatedPass = `SapCod@${Math.floor(1000 + Math.random() * 9000)}`;

  if (!clientUser) {
    const passwordHash = await hashPassword(generatedPass);
    clientUser = await prisma.user.create({
      data: {
        email: quote.email,
        passwordHash,
        fullName: quote.fullName,
        role: 'CLIENT',
        phone: quote.phone,
        clientProfile: {
          create: {
            companyName: quote.companyName,
            designation: quote.designation,
            companySize: quote.companySize,
            industry: quote.industry,
            country: quote.country,
          },
        },
      },
    });
  }

  // Update Quotation
  await prisma.quotation.update({
    where: { id: quote.id },
    data: {
      status: 'PROPOSAL_SENT',
      proposalUrl: proposalUrl || quote.proposalUrl,
      proposalNotes: notes,
      proposalSentAt: new Date(),
      clientUserId: clientUser.id,
    },
  });

  // Email proposal + login details to client
  await sendBrandedEmail({
    to: quote.email,
    subject: `Your Customized Project Proposal is Ready [${quote.quoteRef}] - SapCod`,
    html: `
      <h2>Your Tailored Project Proposal & Client Workspace</h2>
      <p>Dear ${quote.fullName},</p>
      <p>Our solutions architecture team has completed the technical proposal for your project: <strong>${quote.serviceCategory}</strong>.</p>
      <div style="background:#f8fafc; padding:18px; border-radius:10px; color:#1e293b; margin:18px 0; border:1px solid #e2e8f0; border-left:4px solid #0066ff;">
        <h4 style="margin:0 0 10px; color:#0f172a;">Client Portal Access Details</h4>
        <p style="margin:0 0 6px;"><strong>Portal URL:</strong> https://sapcod.com/portal/login</p>
        <p style="margin:0 0 6px;"><strong>Username / Email:</strong> ${quote.email}</p>
        <p style="margin:0 0 6px;"><strong>Temporary Password:</strong> ${generatedPass}</p>
      </div>
      <p>Please log in to your portal to review milestones, download the signed proposal/agreement, or approve to start development immediately.</p>
      <p>Best regards,<br/><strong>Vikram Mehta</strong><br/>Sales & Solutions Lead | SapCod</p>
    `,
  });

  return { clientUserId: clientUser.id };
}

function resolveDepartmentFromService(serviceCategory: string) {
  const s = (serviceCategory || '').toUpperCase();
  if (s.includes('AI') || s.includes('TRADING') || s.includes('ALGO')) return 'AI_TRADING' as const;
  if (s.includes('MARKETING') || s.includes('SEO') || s.includes('GROWTH')) return 'MARKETING' as const;
  if (s.includes('OPERATIONS') || s.includes('CLOUD') || s.includes('DEVOPS') || s.includes('INFRA')) return 'OPERATIONS' as const;
  return 'DEVELOPER' as const;
}

/**
 * Stage 3: Client Approval -> Project Workspace Creation (Zero Fake Progress / No Unsolicited Milestones)
 */
export async function processStage3ProjectOnboarding(
  quotationId: string,
  options?: { initialProgress?: number; createDefaultMilestones?: boolean; startProject?: boolean }
) {
  const quote = await prisma.quotation.findUnique({
    where: { id: quotationId },
  });
  if (!quote || !quote.clientUserId) return null;

  // Idempotent: if a Project already exists for this quotation, return it instead of throwing P2002
  const existing = await prisma.project.findUnique({
    where: { quotationId: quote.id },
    include: { milestones: { orderBy: { orderIndex: 'asc' } } },
  });
  if (existing) {
    await prisma.quotation.update({
      where: { id: quote.id },
      data: { status: 'APPROVED' },
    });
    return existing;
  }

  const assignedDepartment = resolveDepartmentFromService(quote.serviceCategory);
  const projectCode = `SAP-PRJ-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const project = await prisma.project.create({
    data: {
      projectCode,
      title: `${quote.companyName ? quote.companyName + ' - ' : ''}${quote.serviceCategory}`,
      description: quote.projectDetails,
      serviceCategory: quote.serviceCategory,
      department: assignedDepartment,
      status: options?.startProject ? 'IN_PROGRESS' : 'ONBOARDING',
      progressPct: options?.initialProgress ?? 0,
      currency: quote.currency ? (quote.currency.toUpperCase() === 'USD' ? 'USD' : 'INR') : 'INR',
      budget: parseNumericBudgetEstimate(quote.budgetRange, quote.currency),
      clientUserId: quote.clientUserId,
      quotationId: quote.id,
      startDate: options?.startProject ? new Date() : null,
      targetDeliveryDate: null,
    },
  });

  // Optionally create starter milestone checklist (all unchecked until completed by team)
  if (options?.createDefaultMilestones) {
    const milestones = [
      { title: 'Project Initialization & Technical Spec Architecture', order: 1 },
      { title: 'Core Business Logic & Backend API Integration', order: 2 },
      { title: 'Frontend UI/UX Implementation & High-Performance Optimization', order: 3 },
      { title: 'Quality Assurance, Security Audits & UAT Testing', order: 4 },
      { title: 'Production Deployment, CI/CD Setup & Handover Documentation', order: 5 },
    ];

    for (const m of milestones) {
      await prisma.milestone.create({
        data: {
          projectId: project.id,
          title: m.title,
          orderIndex: m.order,
          isCompleted: false,
        },
      });
    }
  }

  // Auto assign initial internal task to concerned department
  const deptStaff = await prisma.user.findFirst({
    where: {
      role: 'STAFF',
      staffProfile: { department: assignedDepartment },
      isActive: true,
    },
  });

  await prisma.task.create({
    data: {
      projectId: project.id,
      title: 'Initialize Project Milestones, Timeline & Staging Setup',
      description: `Configure official project roadmap, milestones, staging links, and client-facing updates for ${project.title}`,
      department: assignedDepartment,
      priority: 'HIGH',
      status: 'TODO',
      escalationLevel: 'JUNIOR',
      assignedStaffId: deptStaff?.id,
    },
  });

  await prisma.quotation.update({
    where: { id: quote.id },
    data: { status: 'APPROVED' },
  });

  return project;
}

/**
 * Stage 4: Bottom-Up Task Escalation Flow
 * Junior Dev -> Senior QA -> Department Lead -> Manager Admin
 */
export async function processStage4TaskEscalation(taskId: string, staffUserId: string, comment?: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: true },
  });
  if (!task) return;

  const currentLevel = task.escalationLevel;
  let nextLevel = currentLevel;
  let nextStatus = task.status;
  let targetDepartment = task.department;
  let nextReviewerUser = null;

  if (currentLevel === 'JUNIOR') {
    nextLevel = 'SENIOR_QA';
    nextStatus = 'SUBMITTED_FOR_REVIEW';
    // Find Senior QA
    nextReviewerUser = await prisma.user.findFirst({
      where: {
        role: 'STAFF',
        staffProfile: { department: targetDepartment, escalationLevel: 'SENIOR_QA' },
        isActive: true,
      },
    });
  } else if (currentLevel === 'SENIOR_QA') {
    nextLevel = 'DEPT_LEAD';
    nextStatus = 'SUBMITTED_FOR_REVIEW';
    // Find Dept Lead
    nextReviewerUser = await prisma.user.findFirst({
      where: {
        role: 'STAFF',
        staffProfile: { department: targetDepartment, escalationLevel: 'DEPT_LEAD' },
        isActive: true,
      },
    });
  } else if (currentLevel === 'DEPT_LEAD') {
    nextLevel = 'MANAGER_ADMIN';
    nextStatus = 'APPROVED';
    // Escalates to Manager
    nextReviewerUser = await prisma.user.findFirst({
      where: { role: 'MANAGER', isActive: true },
    });
  } else if (currentLevel === 'MANAGER_ADMIN') {
    nextStatus = 'COMPLETED';
  }

  // Update Task
  const updatedTask = await prisma.task.update({
    where: { id: task.id },
    data: {
      escalationLevel: nextLevel,
      status: nextStatus,
      currentReviewerId: nextReviewerUser?.id || task.currentReviewerId,
      completedAt: nextStatus === 'COMPLETED' ? new Date() : null,
    },
  });

  // Verify staffUserId exists in User table before writing TaskEscalationLog FK
  let validFromStaffId: string | null = staffUserId;
  if (staffUserId) {
    const exists = await prisma.user.findUnique({ where: { id: staffUserId }, select: { id: true } }).catch(() => null);
    if (!exists) validFromStaffId = null;
  }

  // Log Escalation
  await prisma.taskEscalationLog.create({
    data: {
      taskId: task.id,
      fromLevel: currentLevel,
      toLevel: nextLevel,
      fromStaffId: validFromStaffId,
      toStaffId: nextReviewerUser?.id,
      action: nextStatus,
      comment: comment || `Auto-escalated from ${currentLevel} to ${nextLevel}`,
    },
  });

  // Calculate project progress percentage based on completed tasks
  const allTasks = await prisma.task.findMany({
    where: { projectId: task.projectId },
  });
  if (allTasks.length > 0) {
    const completedCount = allTasks.filter((t) => t.status === 'COMPLETED' || t.status === 'APPROVED').length;
    if (completedCount > 0) {
      const progress = Math.min(100, Math.round((completedCount / allTasks.length) * 100));
      await prisma.project.update({
        where: { id: task.projectId },
        data: { progressPct: progress },
      });
    }
  }

  return updatedTask;
}

/**
 * Stage 5: Project Handover & AMC Support Ticket Activation
 */
export async function processStage5ProjectDelivery(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { clientUser: true },
  });
  if (!project) return;

  await prisma.project.update({
    where: { id: project.id },
    data: {
      status: 'DELIVERED',
      progressPct: 100,
      deliveredAt: new Date(),
    },
  });

  // Create welcome Support AMC maintenance ticket
  const ticketRef = `SAP-TK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  await prisma.supportTicket.create({
    data: {
      ticketRef,
      title: `Active AMC Maintenance & SLA Support Channel for ${project.title}`,
      category: 'AMC_MAINTENANCE',
      priority: 'HIGH',
      status: 'OPEN',
      clientUserId: project.clientUserId,
      projectId: project.id,
      messages: {
        create: {
          senderUserId: project.clientUserId,
          isStaff: true,
          message: `Congratulations! Your project has been successfully delivered and deployed to production. Your 99.9% Uptime SLA and dedicated AMC Support ticket channel is now active. Feel free to open tickets here 24/7.`,
        },
      },
    },
  });

  // Send delivery email
  await sendBrandedEmail({
    to: project.clientUser.email,
    subject: `Project Successfully Delivered & AMC Channel Activated [${project.projectCode}] - SapCod`,
    html: `
      <h2>Project Handover Completed</h2>
      <p>Dear ${project.clientUser.fullName},</p>
      <p>We are delighted to confirm that your project <strong>${project.title}</strong> has achieved full production milestone completion and passed all QA security checks.</p>
      <p>Your ongoing Maintenance & AMC Support Ticket system is now active in your Client Portal.</p>
      <p>Access your portal at <a href="https://sapcod.com/portal/client">https://sapcod.com/portal/client</a>.</p>
      <p>Warm regards,<br/><strong>SapCod Engineering & Delivery Team</strong></p>
    `,
  });

  return { ticketRef };
}

// Helper AI text generators
function generateAiBrief(serviceCategory: string, details: string): string {
  return `Engineered requirement for ${serviceCategory}: "${details.slice(0, 120)}...". Solution will be architected with high-concurrency microservices, automated API bridges, and zero-trust security.`;
}

function generateAiScope(serviceCategory: string, budget: string): string {
  return `Comprehensive delivery model for ${serviceCategory} (Budget Tier: ${budget || 'Custom'}). Scope includes: 1) System Blueprinting & Database Normalization; 2) Microservice Engine & Cloud Deployment; 3) 24/7 Monitoring & AMC.`;
}

function suggestTechStack(serviceCategory: string): string {
  if (serviceCategory.toLowerCase().includes('trading')) {
    return 'Python 3.12, FastAPI, WebSockets, Redis, PostgreSQL, PineScript, Zerodha/InteractiveBrokers API';
  }
  if (serviceCategory.toLowerCase().includes('ai')) {
    return 'Next.js 15, FastAPI, LangChain, OpenAI / DeepSeek R1, pgvector, Docker';
  }
  return 'Next.js 15 App Router, TypeScript, Prisma ORM, Node.js, Redis, Tailwind/Vanilla CSS';
}
