import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendBrandedEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, sendLiveEmail = false, customNotes } = body;

    if (!leadId) {
      return NextResponse.json({ success: false, error: 'Lead ID is required' }, { status: 400 });
    }

    const lead = await prisma.acquisitionLead.findUnique({
      where: { id: leadId },
      include: {
        activities: true,
        proposals: true,
      },
    });

    if (!lead) {
      return NextResponse.json({ success: false, error: 'Lead not found' }, { status: 404 });
    }

    const companyName = lead.companyOrChannel || lead.name;
    const location = lead.country || 'Global';
    const primaryService = lead.serviceInterest || 'Full-Stack Web Engineering & AI Automation';

    // Count existing proposals to generate clean custom proposal ID
    const propCount = await prisma.acquisitionProposal.count();
    const proposalCustomId = `PROP-${2000 + propCount + 1}`;

    const quotedAmount = lead.estimatedBudget || 75000;
    const currency = lead.currency || 'INR';

    // Synthesize Deep Tailored Proposal Scope
    const scopeSummary = `Strategic Enterprise Modernization for ${companyName}:
1. Bespoke Architecture: Modern Next.js full-stack platform with sub-second response times and zero-downtime scalability.
2. AI-Driven Automation Engine: Autonomous lead qualification and smart response system reducing manual sales triage by 70%.
3. Additional Cross-Functional Ecosystem: Native Mobile Application (iOS/Android) and unified CRM pipeline integration.
4. Comprehensive Cloud Security: Enterprise ISO 27001 standard data handling, automated backups, and 99.9% uptime architecture.`;

    const proposalTitle = `Strategic Engineering & Growth Architecture Proposal — ${companyName}`;

    // Craft Beautiful Branded Proposal Email Body
    const proposalHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 680px; padding: 28px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <!-- Header -->
        <div style="border-bottom: 2px solid #0284c7; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 1.25rem; font-weight: 800; color: #0284c7; letter-spacing: -0.5px;">SapCod Innovation Lab</div>
            <div style="font-size: 0.8rem; color: #64748b; margin-top: 2px;">Official Enterprise Commercial Proposal &bull; Ref: ${proposalCustomId}</div>
          </div>
        </div>

        <p style="font-size: 15px; margin-bottom: 16px;">Dear <strong>${companyName}</strong> Executive Team,</p>

        <p style="font-size: 15px; margin-bottom: 18px;">
          Following our in-depth research on ${companyName}'s digital operations in <strong>${location}</strong>, our senior engineering architecture team at <strong>SapCod Innovation Lab</strong> has formulated this bespoke Strategic Growth &amp; Technology Roadmap.
        </p>

        <!-- Executive Summary & Research Audit -->
        <div style="background: #f8fafc; border-left: 4px solid #0284c7; padding: 16px 20px; border-radius: 6px; margin-bottom: 22px;">
          <h4 style="margin: 0 0 8px 0; font-size: 15px; color: #0f172a;">📊 Strategic Research &amp; Current Bottlenecks</h4>
          <p style="margin: 0; font-size: 13.5px; color: #334155; line-height: 1.5;">
            Our audit reveals high upside potential for ${companyName} by modernizing core customer touchpoints. Transitioning to a high-conversion modern digital stack will accelerate customer capture and eliminate administrative overhead.
          </p>
        </div>

        <!-- Scope & Deliverables -->
        <h3 style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 20px 0 12px 0;">🎯 Recommended Engineering Deliverables</h3>
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
          <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #334155;">
            <li style="margin-bottom: 10px;"><strong>Primary Engagement:</strong> ${primaryService} built on an enterprise Next.js, React, and Node.js architecture.</li>
            <li style="margin-bottom: 10px;"><strong>AI Automation Layer:</strong> 24/7 intelligent customer inquiry routing and autonomous scheduling bot.</li>
            <li style="margin-bottom: 10px;"><strong>Cross-Device Ecosystem:</strong> Ultra-responsive mobile interface ensuring sub-second load speeds on all networks.</li>
            <li style="margin-bottom: 0;"><strong>Dedicated Client Portal:</strong> Self-service client dashboard for real-time tracking, reporting, and secure communications.</li>
          </ul>
        </div>

        <!-- Growth & Additional Services -->
        <h3 style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 20px 0 12px 0;">🚀 Value Multipliers: Additional Services for Business Growth</h3>
        <p style="font-size: 14px; color: #475569; margin-bottom: 14px;">
          Beyond core engineering, SapCod integrates specialized accelerators to scale ${companyName}'s top-line revenue:
        </p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 22px;">
          <div style="background: #f1f5f9; padding: 12px 14px; border-radius: 6px;">
            <strong style="font-size: 13px; color: #0369a1;">📱 Native Mobile Apps</strong>
            <p style="margin: 4px 0 0 0; font-size: 12px; color: #475569;">iOS and Android mobile apps for direct customer retention and instant push alerts.</p>
          </div>
          <div style="background: #f1f5f9; padding: 12px 14px; border-radius: 6px;">
            <strong style="font-size: 13px; color: #0369a1;">⚡ Automated Operations</strong>
            <p style="margin: 4px 0 0 0; font-size: 12px; color: #475569;">End-to-end integration with your internal accounting, CRM, and communication workflows.</p>
          </div>
        </div>

        <!-- Commercial Terms & Milestone-Based Investment (Desirable & Accessible) -->
        <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #ffffff; border-radius: 10px; padding: 20px 24px; margin-bottom: 24px; border: 1px solid #334155;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 12px; margin-bottom: 14px;">
            <div>
              <span style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8; font-weight: 700;">Transparent Milestone Value</span>
              <div style="font-size: 1.35rem; font-weight: 800; color: #38bdf8;">${currency === 'INR' ? '₹' : '$'}${quotedAmount.toLocaleString()} <span style="font-size: 12px; font-weight: 400; color: #94a3b8;">(Pay-per-stage milestone model)</span></div>
            </div>
            <div style="text-align: right;">
              <span style="font-size: 11px; color: #34d399; background: rgba(52, 211, 153, 0.15); border: 1px solid rgba(52, 211, 153, 0.3); padding: 4px 10px; borderRadius: 12px; font-weight: 700;">Zero Hidden Fees</span>
            </div>
          </div>
          <div style="font-size: 13px; color: #cbd5e1; line-height: 1.6;">
            <strong>✦ Stage 1 (Architecture &amp; MVP):</strong> Fast-track prototype ready in 14 days (40%)<br/>
            <strong>✦ Stage 2 (Automation &amp; Full Build):</strong> System integration, AI agent setup &amp; CRM link (30%)<br/>
            <strong>✦ Stage 3 (QA, Deployment &amp; Handover):</strong> Complete code ownership &amp; documentation (30%)
          </div>
        </div>

        <!-- Call to Action -->
        <div style="text-align: center; margin: 24px 0 16px 0;">
          <a href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=SapCod+15-Min+Strategy+Call&add=sapcod.com@gmail.com" style="display: inline-block; background: #0284c7; color: #ffffff; padding: 11px 26px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 14px rgba(2, 132, 199, 0.35);">
            📅 Schedule 15-Minute Technical Walkthrough
          </a>
          <div style="font-size: 12px; color: #64748b; margin-top: 8px;">Explore our services at <a href="https://sapcod.com" style="color: #0284c7; text-decoration: none;">https://sapcod.com</a></div>
        </div>

        <!-- Signoff -->
        <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #e2e8f0; font-size: 12.5px; color: #64748b; line-height: 1.6;">
          <strong>Executive Solutions Directorate</strong> &bull; Sanjeev Kumar<br/>
          <strong>SapCod Innovation Lab</strong><br/>
          🌐 Corporate Portal: <a href="https://sapcod.com" style="color: #0284c7; text-decoration: none;">https://sapcod.com</a> &bull; Direct: <a href="mailto:info@sapcod.com" style="color: #0284c7; text-decoration: none;">info@sapcod.com</a><br/>
          New Delhi, India &bull; Accelerating Growth for Enterprise Partners Worldwide
        </div>
      </div>
    `;

    // 1. Create Proposal Record in Database
    const proposal = await prisma.acquisitionProposal.create({
      data: {
        proposalCustomId,
        leadId: lead.id,
        clientOrCompany: companyName,
        projectName: `${companyName} Digital Modernization`,
        service: primaryService,
        scopeSummary,
        quotedAmount,
        currency,
        sentDate: new Date(),
        validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days validity
        status: sendLiveEmail ? 'SENT' : 'DRAFT',
        notes: customNotes || `AI Strategic Proposal generated for ${companyName} (${location}).`,
      },
    });

    // 2. Dispatch Live Email if requested and email is present
    let emailDispatched = false;
    let mailError = null;

    if (sendLiveEmail && lead.email) {
      try {
        const mailResult = await sendBrandedEmail({
          to: lead.email,
          subject: proposalTitle,
          html: proposalHtml,
          replyTo: 'info@sapcod.com',
          badge: 'Official Strategic Proposal',
        });
        emailDispatched = mailResult.success;
      } catch (err: any) {
        mailError = err.message;
        console.error('[Proposal Mail Dispatch Error]', err);
      }
    }

    // 3. Update Lead Status and Add Activity
    await prisma.acquisitionLead.update({
      where: { id: lead.id },
      data: {
        status: 'PROPOSAL_SENT',
        lastContacted: new Date(),
        estimatedBudget: quotedAmount,
      },
    });

    await prisma.acquisitionLeadActivity.create({
      data: {
        leadId: lead.id,
        type: 'PROPOSAL',
        title: `Strategic Growth Proposal Generated: ${proposalCustomId}`,
        description: `Proposal created for ${primaryService} (${currency} ${quotedAmount.toLocaleString()}). ${emailDispatched ? 'Dispatched via email to ' + lead.email : 'Saved as Draft/Ready for Dispatch.'}`,
      },
    });

    return NextResponse.json({
      success: true,
      message: emailDispatched
        ? `Strategic Proposal ${proposalCustomId} generated and dispatched successfully to ${lead.email}!`
        : `Strategic Proposal ${proposalCustomId} generated and saved to lead record.`,
      proposal: {
        id: proposal.id,
        customId: proposal.proposalCustomId,
        quotedAmount,
        currency,
        status: proposal.status,
        emailDispatched,
        mailError,
      },
      proposalHtml,
    });
  } catch (error: any) {
    console.error('[Generate Proposal Error]', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate strategic proposal' },
      { status: 500 }
    );
  }
}
