import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth, recordAcquisitionAudit } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    const { searchParams } = new URL(req.url);

    const search = (searchParams.get('search') || '').trim();
    const status = searchParams.get('status');
    const service = searchParams.get('service');
    const source = searchParams.get('source');
    const assignedUserId = searchParams.get('assignedUserId');
    const isExport = searchParams.get('export') === 'csv';

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '25', 10)));
    const skip = (page - 1) * limit;

    // Build query filters based on caller permissions
    const where: any = {};

    if (caller.role === 'SALES_EXECUTIVE') {
      where.assignedUserId = caller.userId;
    } else if (caller.role === 'SALES_MANAGER' && caller.teamId) {
      where.teamId = caller.teamId;
    } else if (assignedUserId) {
      where.assignedUserId = assignedUserId;
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (service && service !== 'ALL') {
      where.serviceInterest = { contains: service };
    }

    if (source && source !== 'ALL') {
      where.source = source;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { companyOrChannel: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { leadCustomId: { contains: search } },
        { serviceInterest: { contains: search } },
      ];
    }

    // Export CSV mode
    if (isExport) {
      const exportLeads = await prisma.acquisitionLead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          assignedUser: { select: { fullName: true } },
        },
      });

      let csv = 'Lead ID,Name,Company / Channel,Country,Prospect Type,Service Interest,Source,Status,Profile URL,Email,Phone,First Contacted,Last Contacted,Next Follow-up,Estimated Budget,Currency,Assigned Employee,Notes\n';

      exportLeads.forEach((l) => {
        const escape = (val: any) => `"${String(val || '').replace(/"/g, '""')}"`;
        csv += [
          escape(l.leadCustomId),
          escape(l.name),
          escape(l.companyOrChannel),
          escape(l.country),
          escape(l.prospectType),
          escape(l.serviceInterest),
          escape(l.source),
          escape(l.status),
          escape(l.profileUrl),
          escape(l.email),
          escape(l.phone),
          escape(l.firstContacted ? l.firstContacted.toISOString().split('T')[0] : ''),
          escape(l.lastContacted ? l.lastContacted.toISOString().split('T')[0] : ''),
          escape(l.nextFollowUp ? l.nextFollowUp.toISOString().split('T')[0] : ''),
          escape(l.estimatedBudget || 0),
          escape(l.currency),
          escape(l.assignedUser?.fullName || 'Unassigned'),
          escape(l.notes),
        ].join(',') + '\n';
      });

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename=sapcod-acquisition-leads-${new Date().toISOString().slice(0, 10)}.csv`,
        },
      });
    }

    // Normal Paginated JSON
    const [total, leads] = await Promise.all([
      prisma.acquisitionLead.count({ where }),
      prisma.acquisitionLead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignedUser: { select: { id: true, fullName: true, email: true } },
          _count: { select: { activities: true, followUps: true, proposals: true } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err: unknown) {
    console.error('Error fetching leads:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const caller = auth.user;
    if (caller.role === 'VIEWER') {
      return NextResponse.json({ error: 'Viewers cannot create leads' }, { status: 403 });
    }

    const body = await req.json();
    const name = (body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Lead name is required' }, { status: 400 });
    }

    // Auto-generate next sequential leadCustomId safely (immune to deletions)
    const existingIds = await prisma.acquisitionLead.findMany({
      select: { leadCustomId: true },
    });
    const maxLeadNum = existingIds.reduce((max, row) => {
      const m = row.leadCustomId.match(/^LEAD-(\d+)$/);
      const num = m ? parseInt(m[1], 10) : 0;
      return num > max ? num : max;
    }, 1000);
    let leadCustomId = `LEAD-${maxLeadNum + 1}`;

    // Resolve valid AcquisitionUser IDs for FK fields even if token came from emergency -master fallback
    let resolvedCallerId: string | null = caller.userId;
    if (caller.userId.endsWith('-master')) {
      const dbCaller = await prisma.acquisitionUser.findFirst({
        where: { OR: [{ username: caller.username }, { email: caller.email }] },
        select: { id: true },
      });
      resolvedCallerId = dbCaller?.id || null;
    }

    const assignedUserId =
      caller.role === 'SALES_EXECUTIVE'
        ? resolvedCallerId
        : (body.assignedUserId && !String(body.assignedUserId).endsWith('-master')
            ? body.assignedUserId
            : resolvedCallerId);

    let newLead: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        newLead = await prisma.acquisitionLead.create({
          data: {
            leadCustomId,
            name,
            companyOrChannel: body.companyOrChannel?.trim() || null,
            country: body.country?.trim() || 'India',
            prospectType: body.prospectType?.trim() || 'General Prospect',
            serviceInterest: body.serviceInterest?.trim() || 'Pine Script / TradingView',
            source: body.source?.trim() || 'LinkedIn',
            status: body.status || 'NEW_LEAD',
            profileUrl: body.profileUrl?.trim() || null,
            email: body.email?.trim() || null,
            phone: body.phone?.trim() || null,
            firstContacted: body.firstContacted ? new Date(body.firstContacted) : null,
            lastContacted: body.lastContacted ? new Date(body.lastContacted) : null,
            nextFollowUp: body.nextFollowUp ? new Date(body.nextFollowUp) : null,
            estimatedBudget: body.estimatedBudget ? parseFloat(body.estimatedBudget) : null,
            currency: body.currency || 'INR',
            notes: body.notes?.trim() || null,
            painPoint: body.painPoint?.trim() || null,
            assignedUserId,
            customerLeadId: body.customerLeadId || null,
          },
          include: {
            assignedUser: { select: { id: true, fullName: true } },
          },
        });
        break;
      } catch (createErr: any) {
        if (createErr?.code === 'P2002' && attempt < 2) {
          leadCustomId = `LEAD-${maxLeadNum + 2 + attempt}`;
          continue;
        }
        throw createErr;
      }
    }

    // Create initial activity log
    await prisma.acquisitionLeadActivity.create({
      data: {
        leadId: newLead.id,
        userId: resolvedCallerId,
        type: 'STATUS_CHANGE',
        title: 'Lead Created',
        description: `Lead created with status ${newLead.status} and assigned to ${newLead.assignedUser?.fullName || 'User'}`,
      },
    });

    // If next follow-up is scheduled, create follow-up record
    if (newLead.nextFollowUp) {
      await prisma.acquisitionFollowUp.create({
        data: {
          leadId: newLead.id,
          userId: assignedUserId,
          scheduledDate: newLead.nextFollowUp,
          status: 'PENDING',
          priority: 'MEDIUM',
          notes: 'Initial follow-up scheduled during lead creation.',
        },
      });
    }

    await recordAcquisitionAudit({
      userId: resolvedCallerId,
      userEmail: caller.email,
      action: 'CREATE_LEAD',
      entity: 'LEAD',
      entityId: newLead.id,
      details: `Created lead ${newLead.leadCustomId}: ${newLead.name}`,
    });

    return NextResponse.json({ success: true, lead: newLead });
  } catch (err: unknown) {
    console.error('Error creating lead:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

