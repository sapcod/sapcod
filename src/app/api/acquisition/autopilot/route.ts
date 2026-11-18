import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { runAutopilotCampaign, HuntTarget } from '@/lib/acquisition/autopilotEngine';

// GET: Retrieve campaigns, stats, and recent auto-pilot hunt history
export async function GET() {
  try {
    const campaigns = await prisma.acquisitionAutopilotCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const totalAutopilotLeads = await prisma.acquisitionLead.count({
      where: { source: 'AUTOPILOT_AI_HUNT' },
    });

    const recentAutopilotLeads = await prisma.acquisitionLead.findMany({
      where: { source: 'AUTOPILOT_AI_HUNT' },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: {
        id: true,
        leadCustomId: true,
        name: true,
        companyOrChannel: true,
        email: true,
        phone: true,
        status: true,
        serviceInterest: true,
        estimatedBudget: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      campaigns,
      stats: {
        totalCampaigns: campaigns.length,
        totalAutopilotLeads,
        activeRunning: campaigns.filter((c) => c.status === 'RUNNING').length,
      },
      recentLeads: recentAutopilotLeads,
    });
  } catch (error: any) {
    console.error('[Autopilot GET Error]', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch autopilot telemetry' },
      { status: 500 }
    );
  }
}

// POST: Trigger a new Auto-Pilot Hunt Run
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      industry = 'Real Estate',
      location = 'Dubai',
      serviceOffered = 'Full-Stack Web Engineering & AI Automation',
      limit = 5,
      sendLiveEmail = false,
      title,
    } = body;

    const campaignTitle = title || `${industry} in ${location} (${new Date().toLocaleDateString()})`;

    // 1. Create a Campaign Record in database
    const campaign = await prisma.acquisitionAutopilotCampaign.create({
      data: {
        title: campaignTitle,
        industry,
        location,
        serviceOffered,
        dailyLimit: limit,
        status: 'RUNNING',
      },
    });

    // 2. Execute the Auto-Pilot Engine
    const target: HuntTarget = {
      industry,
      location,
      serviceOffered,
      limit: Math.min(Math.max(1, limit), 25), // Safe guard between 1 and 25 per batch
      sendLiveEmail: Boolean(sendLiveEmail),
    };

    const results = await runAutopilotCampaign(target, campaign.id);

    return NextResponse.json({
      success: true,
      message: `Auto-Pilot completed! Hunted ${results.totalFound} businesses, verified ${results.totalVerified} emails, created ${results.totalContacted} new CRM leads.`,
      campaignId: campaign.id,
      results,
    });
  } catch (error: any) {
    console.error('[Autopilot POST Error]', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Auto-Pilot execution encountered an issue' },
      { status: 500 }
    );
  }
}
