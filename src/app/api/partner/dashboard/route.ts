import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { getCurrentPartner } from '@/lib/partner-auth';

async function ensureDefaultMaterials() {
  const count = await prisma.partnerPromoMaterial.count();
  if (count > 0) return;

  await prisma.partnerPromoMaterial.createMany({
    data: [
      {
        title: 'SEBI RA/IA Autopilot — 48H Launch Banner',
        description: 'Promote India’s #1 SEBI RA/IA compliance, KRA, Aadhaar eSign & Telegram/WhatsApp automation suite.',
        category: 'SEBI RA/IA',
        sizeLabel: '1200x628',
        imageUrl: '/assets/sapcod_logo.png',
        targetPath: '/sebi-ra-ia-automation',
        ctaText: 'Start 15-Day Free Trial',
        isActive: true,
      },
      {
        title: '30-Day SaaS MVP Engineering Banner',
        description: 'High-converting banner for founders looking to build Next.js SaaS MVPs with Indian GST & Razorpay billing.',
        category: 'Web & SaaS',
        sizeLabel: '728x90',
        imageUrl: '/assets/sapcod_logo.png',
        targetPath: '/services/web-saas-development',
        ctaText: 'Launch Your SaaS MVP',
        isActive: true,
      },
      {
        title: '24/7 AI Voice & WhatsApp Agents',
        description: 'Enterprise AI agents banner for businesses automating lead qualification, RAG search, and invoices.',
        category: 'Applied AI',
        sizeLabel: '1200x628',
        imageUrl: '/assets/sapcod_logo.png',
        targetPath: '/services/ai-integration-agents',
        ctaText: 'Deploy AI Agents',
        isActive: true,
      },
      {
        title: 'Algo Trading & Sub-80ms Strategy Bots',
        description: 'Institutional Python/C++ algo execution, TradingView bridges & multi-account copy trading banner.',
        category: 'FinTech Algo',
        sizeLabel: '300x250',
        imageUrl: '/assets/sapcod_logo.png',
        targetPath: '/services/auto-trading-strategy',
        ctaText: 'Automate Strategy',
        isActive: true,
      },
    ],
  });
}

export async function GET() {
  try {
    await ensureCoreDatabaseReady();
    const partner = await getCurrentPartner();
    if (!partner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureDefaultMaterials();

    const [events, materials, payouts] = await Promise.all([
      prisma.partnerEvent.findMany({
        where: { partnerId: partner.id },
        orderBy: { createdAt: 'desc' },
        take: 250,
      }),
      prisma.partnerPromoMaterial.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.partnerPayout.findMany({
        where: { partnerId: partner.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const impressions = events.filter((e) => e.eventType === 'IMPRESSION').length;
    const clicks = events.filter((e) => e.eventType === 'CLICK').length;
    const conversions = events.filter((e) => e.eventType === 'CONVERSION').length;
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;

    // Breakdowns
    const deviceMap: Record<string, number> = {};
    const browserMap: Record<string, number> = {};
    const sourceMap: Record<string, number> = {};

    for (const ev of events) {
      if (ev.eventType === 'CLICK' || ev.eventType === 'IMPRESSION') {
        const dev = ev.deviceType || 'Desktop';
        deviceMap[dev] = (deviceMap[dev] || 0) + 1;

        const br = ev.browser || 'Other';
        browserMap[br] = (browserMap[br] || 0) + 1;

        const src = ev.sourceUrl || 'Direct / Unknown';
        sourceMap[src] = (sourceMap[src] || 0) + 1;
      }
    }

    const { passwordHash: _ph, ...safePartner } = partner;

    return NextResponse.json({
      success: true,
      partner: safePartner,
      stats: {
        impressions,
        clicks,
        conversions,
        ctr,
        totalEarnings: partner.totalEarnings,
        pendingPayout: partner.pendingPayout,
        paidOut: partner.paidOut,
      },
      breakdowns: {
        devices: Object.entries(deviceMap).map(([name, count]) => ({ name, count })),
        browsers: Object.entries(browserMap).map(([name, count]) => ({ name, count })),
        sources: Object.entries(sourceMap)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([name, count]) => ({ name, count })),
      },
      recentEvents: events.slice(0, 100),
      materials,
      payouts,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load partner dashboard.' },
      { status: 500 }
    );
  }
}
