import prisma from './prisma';
import crypto from 'crypto';
import { sendBrandedEmail } from './email';
import { hashPassword } from './auth';
import {
  analyzeLeadWithGemini,
  sendTelegramLeadAlert,
  sendToN8nWebhook,
  createGmailDraftDirectly,
  LeadAnalysisOutput,
} from './gemini-lead-engine';

/**
 * Stage 1: Automated AI Analysis & Tailored Proposal Generator on Quote/Lead Submission
 * Powered by Google Gemini 2.0 Flash (Free Tier) + Telegram Alerts + Gmail Drafts
 */
export async function processStage1Inquiry(quotationId: string): Promise<LeadAnalysisOutput | undefined> {
  const quote = await prisma.quotation.findUnique({
    where: { id: quotationId },
  });
  if (!quote) return;

  // 1. Google Gemini 2.0 Flash AI Deep Analysis & Proposal Generation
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

  // Find Sales Lead staff to auto-assign
  const salesStaff = await prisma.user.findFirst({
    where: {
      role: 'STAFF',
      staffProfile: { department: 'SALES' },
      isActive: true,
    },
  });

  // 2. Persist AI analysis and drafted proposal in Database
  await prisma.quotation.update({
    where: { id: quote.id },
    data: {
      aiBrief,
      aiScopeEstimate,
      aiTechStack,
      proposalNotes: aiResult.email_draft_html, // Full HTML draft proposal stored for instant founder 1-click review
      status: aiResult.lead_status === 'hot' ? 'QUALIFIED' : 'AI_ANALYZED',
    },
  });

  // 3. Instant Mobile Notification to Founder via Telegram Bot API (₹0 Free)
  try {
    await sendTelegramLeadAlert(aiResult.telegram_alert_text);
  } catch (tgErr) {
    console.error('Telegram notification dispatch failed:', tgErr);
  }

  // 4. Dispatch to n8n Webhook Node (Self-Hosted / Local - ₹0)
  try {
    await sendToN8nWebhook({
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
      client: {
        full_name: quote.fullName,
        company_name: quote.companyName,
        email: quote.email,
        phone: quote.phone,
        service_type: quote.serviceCategory,
        project_details: quote.projectDetails,
        budget_range: quote.budgetRange,
        timeline: quote.timeline,
      },
      submitted_at: new Date().toISOString(),
    });
  } catch (n8nErr) {
    console.error('n8n Webhook dispatch failed:', n8nErr);
  }

  // 5. Create Draft in Gmail if Direct OAuth Credentials are Provided
  try {
    await createGmailDraftDirectly(quote.email, aiResult.email_subject, aiResult.email_draft_html);
  } catch (gmailErr) {
    console.error('Direct Gmail Draft creation skipped or failed:', gmailErr);
  }

  // 6. Log Activity in Audit Trail
  await prisma.activityLog.create({
    data: {
      action: 'LEAD_AUTO_QUALIFIED',
      description: `[${engineTag}] qualified Quote ${quote.quoteRef} as [${aiResult.lead_status.toUpperCase()}] for ${quote.fullName} (${quote.companyName || 'Individual'})`,
    },
  });

  // 7. Send Branded Client Acknowledgment Email
  await sendBrandedEmail({
    to: quote.email,
    subject: `Quote Request Confirmed [Ref: ${quote.quoteRef}] - SapCod Technologies`,
    html: `
      <h2>Thank You for Consulting SapCod</h2>
      <p>Dear ${quote.fullName},</p>
      <p>We have successfully received your project inquiry for <strong>${quote.serviceCategory}</strong>.</p>
      <div style="background:#0f172a; padding:16px; border-radius:8px; color:#e2e8f0; margin:16px 0; border: 1px solid #1e293b;">
        <p style="margin:0 0 8px;"><strong>Reference ID:</strong> ${quote.quoteRef}</p>
        <p style="margin:0 0 8px;"><strong>Understood Focus:</strong></p>
        <p style="margin:0; font-size:0.9em; color:#94a3b8;">${quote.projectDetails.slice(0, 200)}...</p>
        <p style="margin:8px 0 0; font-size:0.85em; color:#38bdf8;"><strong>Recommended Architecture:</strong> ${aiTechStack}</p>
      </div>
      <p>Our solutions architecture team has drafted your tailored milestone plan. You will receive the comprehensive engineering roadmap within 24 hours.</p>
      <p>Best regards,<br/><strong>SapCod Engineering & Solutions Team</strong><br/>info@sapcod.com</p>
    `,
  });

  return aiResult;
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
      <div style="background:#0f172a; padding:18px; border-radius:10px; color:#e2e8f0; margin:18px 0; border:1px solid #0066ff;">
        <h4 style="margin:0 0 10px; color:#38bdf8;">Client Portal Access Details</h4>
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
