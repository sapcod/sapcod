import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken, TokenPayload } from '@/lib/auth';
import { cookies } from 'next/headers';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

async function verifyAdminAuth(req: NextRequest): Promise<{ authorized: boolean; user?: TokenPayload; error?: string; status?: number }> {
  // Check Authorization Bearer header first
  const authHeader = req.headers.get('authorization');
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else {
    // Check cookie
    const cookieStore = await cookies();
    token = cookieStore.get('sapcod_auth_token')?.value;
  }

  if (!token) {
    return { authorized: false, error: 'Authentication required', status: 401 };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return { authorized: false, error: 'Invalid or expired session token', status: 401 };
  }

  if (payload.role !== 'SUPER_ADMIN' && payload.role !== 'MANAGER') {
    return { authorized: false, error: 'Insufficient administrative privileges', status: 403 };
  }

  return { authorized: true, user: payload };
}

// Helper to escape CSV values
function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

// GET: Retrieve customer leads, summary metrics, or export CSV
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const auth = await verifyAdminAuth(req);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';
    const status = searchParams.get('status')?.trim() || 'ALL';
    const service = searchParams.get('service')?.trim() || 'ALL';
    const consent = searchParams.get('consent')?.trim() || 'ALL';
    const followUp = searchParams.get('followUp')?.trim() || 'ALL';
    const isExportCsv = searchParams.get('export') === 'csv';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = isExportCsv ? 5000 : Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '25', 10)));
    const skip = (page - 1) * limit;

    // Build Prisma query filter
    const where: any = {};
    const andFilters: any[] = [];

    if (search) {
      andFilters.push({
        OR: [
          { fullName: { contains: search } },
          { mobile: { contains: search } },
          { normalizedMobile: { contains: search } },
          { email: { contains: search } },
          { companyName: { contains: search } },
          { requirements: { contains: search } },
        ],
      });
    }

    if (status !== 'ALL') {
      where.leadStatus = status;
    }

    if (service !== 'ALL') {
      andFilters.push({
        OR: [
          { interestedServices: { contains: service } },
          { requirements: { contains: service } },
        ],
      });
    }

    if (andFilters.length > 0) {
      where.AND = andFilters;
    }

    if (consent === 'true' || consent === 'CONSENTED') {
      where.consentGiven = true;
    } else if (consent === 'false' || consent === 'NOT_CONSENTED') {
      where.consentGiven = false;
    }

    if (followUp !== 'ALL') {
      where.followUpStatus = followUp;
    }

    // CSV Export Branch
    if (isExportCsv) {
      const allLeads = await prisma.customerLead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { assignedStaff: { select: { fullName: true, email: true } } },
      });

      const headers = [
        'ID',
        'Full Name',
        'Mobile',
        'Normalized Mobile',
        'Email',
        'Company',
        'Requirements',
        'Interested Services',
        'Customer Type',
        'Lead Status',
        'Follow-Up Status',
        'Follow-Up Date',
        'Consent Given',
        'Consent Timestamp',
        'Marketing Consent',
        'Assigned Staff',
        'Created At',
        'Last Interaction',
      ];

      const rows = allLeads.map((lead) => [
        escapeCsv(lead.id),
        escapeCsv(lead.fullName),
        escapeCsv(lead.mobile),
        escapeCsv(lead.normalizedMobile),
        escapeCsv(lead.email || ''),
        escapeCsv(lead.companyName || ''),
        escapeCsv(lead.requirements || ''),
        escapeCsv(lead.interestedServices || ''),
        escapeCsv(lead.customerType),
        escapeCsv(lead.leadStatus),
        escapeCsv(lead.followUpStatus),
        escapeCsv(lead.followUpDate ? lead.followUpDate.toISOString() : ''),
        escapeCsv(lead.consentGiven ? 'YES' : 'NO'),
        escapeCsv(lead.consentTimestamp ? lead.consentTimestamp.toISOString() : ''),
        escapeCsv(lead.marketingConsent ? 'YES' : 'NO'),
        escapeCsv(lead.assignedStaff?.fullName || ''),
        escapeCsv(lead.createdAt.toISOString()),
        escapeCsv(lead.lastInteractionAt.toISOString()),
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="sapcod-customer-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
          'Cache-Control': 'no-cache',
        },
      });
    }

    // Standard JSON Branch with pagination and metrics
    const [totalCount, leads, totalAll, qualifiedCount, pendingFollowUpsCount, convertedCount] = await Promise.all([
      prisma.customerLead.count({ where }),
      prisma.customerLead.findMany({
        where,
        orderBy: { lastInteractionAt: 'desc' },
        skip,
        take: limit,
        include: {
          assignedStaff: { select: { id: true, fullName: true, email: true } },
          memories: {
            orderBy: { updatedAt: 'desc' },
            take: 10,
          },
          sessions: {
            orderBy: { createdAt: 'desc' },
            take: 3,
            select: {
              id: true,
              sessionId: true,
              createdAt: true,
              messages: {
                orderBy: { createdAt: 'asc' },
                take: 20,
                select: { id: true, role: true, content: true, createdAt: true },
              },
            },
          },
        },
      }),
      prisma.customerLead.count(),
      prisma.customerLead.count({ where: { leadStatus: 'QUALIFIED' } }),
      prisma.customerLead.count({ where: { followUpStatus: 'PENDING' } }),
      prisma.customerLead.count({ where: { leadStatus: 'CONVERTED' } }),
    ]);

    // Available staff members for assignment
    const availableStaff = await prisma.user.findMany({
      where: { role: { in: ['STAFF', 'MANAGER', 'SUPER_ADMIN'] } },
      select: { id: true, fullName: true, email: true, role: true },
    });

    return NextResponse.json({
      success: true,
      data: leads,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit) || 1,
      },
      metrics: {
        totalLeads: totalAll,
        qualifiedLeads: qualifiedCount,
        pendingFollowUps: pendingFollowUpsCount,
        convertedLeads: convertedCount,
      },
      staffList: availableStaff,
    });
  } catch (error: any) {
    console.error('Error fetching customer leads:', error);
    return NextResponse.json({ success: false, error: 'Failed to retrieve customer leads.' }, { status: 500 });
  }
}

// PATCH: Update customer lead details (status, staff assignment, notes, follow-up)
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const auth = await verifyAdminAuth(req);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const body = await req.json();
    const { id, leadStatus, assignedStaffId, followUpStatus, followUpDate, internalNotes, requirements, companyName, email, customerType } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Customer Lead ID is required.' }, { status: 400 });
    }

    const existing = await prisma.customerLead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Customer lead not found.' }, { status: 404 });
    }

    const updated = await prisma.customerLead.update({
      where: { id },
      data: {
        ...(leadStatus !== undefined && { leadStatus }),
        ...(assignedStaffId !== undefined && { assignedStaffId: assignedStaffId || null }),
        ...(followUpStatus !== undefined && { followUpStatus }),
        ...(followUpDate !== undefined && { followUpDate: followUpDate ? new Date(followUpDate) : null }),
        ...(internalNotes !== undefined && { internalNotes }),
        ...(requirements !== undefined && { requirements }),
        ...(companyName !== undefined && { companyName }),
        ...(email !== undefined && { email }),
        ...(customerType !== undefined && { customerType }),
        updatedAt: new Date(),
      },
      include: {
        assignedStaff: { select: { id: true, fullName: true, email: true } },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Customer lead updated successfully.',
      data: updated,
    });
  } catch (error: any) {
    console.error('Error updating customer lead:', error);
    return NextResponse.json({ success: false, error: 'Failed to update customer lead.' }, { status: 500 });
  }
}

// DELETE: Remove customer lead and related records (GDPR erasure)
export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const auth = await verifyAdminAuth(req);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id')?.trim();

    if (!id) {
      return NextResponse.json({ success: false, error: 'Customer Lead ID is required.' }, { status: 400 });
    }

    const existing = await prisma.customerLead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Customer lead not found.' }, { status: 404 });
    }

    // Unlink sessions and cascade delete memories
    await prisma.aiVisitorSession.updateMany({
      where: { customerLeadId: id },
      data: { customerLeadId: null },
    });

    await prisma.customerMemory.deleteMany({
      where: { customerLeadId: id },
    });

    await prisma.customerLead.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Customer lead and associated memories permanently deleted.',
    });
  } catch (error: any) {
    console.error('Error deleting customer lead:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete customer lead.' }, { status: 500 });
  }
}

