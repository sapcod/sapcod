import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { processStage1Inquiry } from '@/lib/ai-engine';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { DepartmentType } from '@prisma/client';

// GET: Fetch quotations for Client, Manager, or Super Admin
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const quoteId = searchParams.get('id');

    if (quoteId) {
      const quote = await prisma.quotation.findUnique({
        where: { id: quoteId },
        include: { project: true, clientUser: { select: { fullName: true, email: true } } },
      });
      return NextResponse.json({ success: true, quote });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.OR = [
        { clientUserId: user.id },
        { email: user.email },
      ];
    }

    const quotations = await prisma.quotation.findMany({
      where: whereClause,
      include: {
        project: { select: { id: true, projectCode: true, title: true, progressPct: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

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
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Submit a new quotation / RFQ with Lead-to-Project Automated Pipeline
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();

    // Normalize camelCase and snake_case from Next.js or PHP forms
    const fullName = rawBody.fullName || rawBody.full_name;
    const companyName = rawBody.companyName || rawBody.company_name;
    const designation = rawBody.designation;
    const companySize = rawBody.companySize || rawBody.company_size;
    const industry = rawBody.industry;
    const email = rawBody.email?.trim().toLowerCase();
    const phone = rawBody.phone;
    const country = rawBody.country;
    const serviceCategory = rawBody.serviceCategory || rawBody.service_type || rawBody.service;
    const projectDetails = rawBody.projectDetails || rawBody.project_details || rawBody.details;
    const budgetRange = rawBody.budgetRange || rawBody.budget_range;
    const currency = rawBody.currency || 'USD';
    const timeline = rawBody.timeline;
    const referralSource = rawBody.referralSource || rawBody.referral_source;

    if (!fullName || !email || !phone || !serviceCategory || !projectDetails) {
      return NextResponse.json(
        { error: 'Please provide all mandatory fields (fullName, email, phone, serviceCategory, projectDetails).' },
        { status: 400 }
      );
    }

    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    // Standard Silicon Valley reference code: SCL-2026-XXXX
    const quoteRef = `SCL-${year}-${randomSuffix}`;
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('remote-addr') || '127.0.0.1';

    // 1. AUTO-PROVISION CUSTOMER ACCOUNT
    let clientUser = await prisma.user.findUnique({ where: { email } });
    let isNewClient = false;
    let autoPassword = '';

    if (!clientUser) {
      isNewClient = true;
      autoPassword = `Client@${Math.floor(1000 + Math.random() * 9000)}`;
      const passwordHash = await hashPassword(autoPassword);

      clientUser = await prisma.user.create({
        data: {
          email,
          fullName,
          phone: phone || null,
          passwordHash,
          role: 'CLIENT',
          isActive: true,
          clientProfile: {
            create: {
              companyName: companyName || null,
              designation: designation || null,
              companySize: companySize || null,
              industry: industry || null,
              country: country || 'Global',
            },
          },
        },
      });
    }

    // 2. CREATE FORMAL QUOTATION RECORD
    const quotation = await prisma.quotation.create({
      data: {
        quoteRef,
        fullName,
        companyName: companyName || null,
        designation: designation || null,
        companySize: companySize || null,
        industry: industry || null,
        email,
        phone,
        country: country || 'India',
        serviceCategory,
        projectDetails,
        budgetRange: budgetRange || 'Under $5,000',
        currency: currency || 'USD',
        timeline: timeline || '1-3 Months',
        referralSource: referralSource || null,
        status: 'SUBMITTED',
        clientUserId: clientUser.id,
        ipAddress,
      },
    });

    // 3. AUTO-ASSIGN SPECIALIST DEPARTMENT & INITIATE 24-HOUR PROPOSAL SLA
    let assignedDept: DepartmentType = DepartmentType.DEVELOPER;
    const srvLower = serviceCategory.toLowerCase();
    if (srvLower.includes('trading') || srvLower.includes('fintech') || srvLower.includes('algo')) {
      assignedDept = DepartmentType.AI_TRADING;
    } else if (srvLower.includes('ai') || srvLower.includes('agent') || srvLower.includes('rag')) {
      assignedDept = DepartmentType.DEVELOPER;
    } else if (srvLower.includes('workflow') || srvLower.includes('automation')) {
      assignedDept = DepartmentType.OPERATIONS;
    } else if (srvLower.includes('marketing') || srvLower.includes('geo') || srvLower.includes('branding')) {
      assignedDept = DepartmentType.MARKETING;
    }

    // 4. AUTO-PROVISION ONBOARDING PROJECT IN CUSTOMER WORKSPACE
    const projectCode = `PRJ-${year}-${randomSuffix}`;
    const project = await prisma.project.create({
      data: {
        projectCode,
        title: `${companyName || fullName} - ${serviceCategory}`,
        description: projectDetails.slice(0, 300),
        serviceCategory,
        status: 'ONBOARDING',
        progressPct: 10,
        clientUserId: clientUser.id,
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
    });

    // 5. DISPATCH 24-HOUR PROPOSAL SLA TASK IN STAFF QUEUE
    const slaDueDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.task.create({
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
    });

    // 6. STAGE 1 AUTOMATED AI ANALYSIS & CLIENT EMAIL NOTIFICATION
    let aiResult = null;
    try {
      aiResult = await processStage1Inquiry(quotation.id);
    } catch (e) {
      console.error('Error during Stage 1 automated inquiry processing:', e);
    }

    return NextResponse.json({
      success: true,
      quoteRef,
      leadStatus: aiResult?.lead_status || 'analyzed',
      clientAccountCreated: isNewClient,
      autoCredentials: isNewClient ? { email, tempPassword: autoPassword } : null,
      assignedDepartment: assignedDept,
      slaCountdownHours: 24,
      portalUrl: '/portal/client',
      message: 'Quote request encrypted and received! Client workspace provisioned and 24-Hour Proposal SLA assigned to Senior Lead Architect.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Quote submission error:', message);
    return NextResponse.json(
      { error: 'Internal server error while processing quotation.' },
      { status: 500 }
    );
  }
}

// PATCH: Update quotation status or proposal details (Manager / Super Admin)
export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { quoteId, status, proposalUrl, proposalNotes, aiScopeEstimate } = body;

    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId is required.' }, { status: 400 });
    }

    const updated = await prisma.quotation.update({
      where: { id: quoteId },
      data: {
        ...(status ? { status } : {}),
        ...(proposalUrl !== undefined ? { proposalUrl } : {}),
        ...(proposalNotes !== undefined ? { proposalNotes } : {}),
        ...(aiScopeEstimate !== undefined ? { aiScopeEstimate } : {}),
        ...(status === 'PROPOSAL_SENT' ? { proposalSentAt: new Date() } : {}),
      },
    });

    return NextResponse.json({ success: true, quotation: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
