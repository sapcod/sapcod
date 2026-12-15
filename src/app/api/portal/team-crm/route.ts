import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import {
  ALL_STAFF_PERMISSIONS,
  LeadAssignmentItem,
  readTeamCrmStore,
  StaffPermissionKey,
  writeTeamCrmStore,
} from '@/lib/team-permissions-store';

const VALID_PERMS = new Set<string>(ALL_STAFF_PERMISSIONS.map((p) => p.key));

export async function GET() {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const store = await readTeamCrmStore();

    const staffMembers = await prisma.user.findMany({
      where: { role: { in: ['STAFF', 'MANAGER'] } },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        staffProfile: {
          select: {
            department: true,
            designation: true,
            escalationLevel: true,
          },
        },
        _count: {
          select: {
            assignedTasks: true,
            assignedInquiries: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const [quotes, inquiries, appointments] = await Promise.all([
      prisma.quotation.findMany({
        take: 40,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          quoteRef: true,
          fullName: true,
          email: true,
          phone: true,
          companyName: true,
          serviceCategory: true,
          budgetRange: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.contactInquiry.findMany({
        take: 40,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          subject: true,
          serviceType: true,
          status: true,
          assignedToId: true,
          createdAt: true,
        },
      }),
      prisma.appointment.findMany({
        take: 30,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          appointmentRef: true,
          clientName: true,
          email: true,
          phone: true,
          serviceInterest: true,
          scheduledDate: true,
          istTimeSlot: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    const unifiedLeads = [
      ...quotes.map((q) => {
        const key = `quote:${q.id}`;
        const assigned = store.leadAssignments[key];
        return {
          key,
          leadType: 'QUOTE' as const,
          ref: q.quoteRef,
          name: q.fullName,
          email: q.email,
          phone: q.phone,
          service: q.serviceCategory,
          meta: q.budgetRange || q.companyName || 'Quote Request',
          assignedToUserId: assigned?.assignedToUserId || '',
          assignedToName: assigned?.assignedToName || 'Unassigned',
          status: assigned?.status || 'NEW',
          notes: assigned?.notes || '',
          createdAt: q.createdAt.toISOString(),
        };
      }),
      ...inquiries.map((inq) => {
        const key = `inquiry:${inq.id}`;
        const assigned = store.leadAssignments[key];
        const staffMatch = inq.assignedToId
          ? staffMembers.find((s) => s.id === inq.assignedToId)
          : null;
        return {
          key,
          leadType: 'INQUIRY' as const,
          ref: inq.subject || 'Contact Inquiry',
          name: inq.name,
          email: inq.email,
          phone: inq.phone || '',
          service: inq.serviceType || 'General Inquiry',
          meta: 'Contact Form',
          assignedToUserId: assigned?.assignedToUserId || inq.assignedToId || '',
          assignedToName: assigned?.assignedToName || staffMatch?.fullName || 'Unassigned',
          status: assigned?.status || 'NEW',
          notes: assigned?.notes || '',
          createdAt: inq.createdAt.toISOString(),
        };
      }),
      ...appointments.map((apt) => {
        const key = `apt:${apt.id}`;
        const assigned = store.leadAssignments[key];
        return {
          key,
          leadType: 'APPOINTMENT' as const,
          ref: apt.appointmentRef,
          name: apt.clientName,
          email: apt.email,
          phone: apt.phone,
          service: apt.serviceInterest || 'Consultation',
          meta: `${apt.scheduledDate} • ${apt.istTimeSlot}`,
          assignedToUserId: assigned?.assignedToUserId || '',
          assignedToName: assigned?.assignedToName || 'Unassigned',
          status: assigned?.status || 'NEW',
          notes: assigned?.notes || '',
          createdAt: apt.createdAt.toISOString(),
        };
      }),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'MANAGER';
    const myPermissions: StaffPermissionKey[] = isAdmin
      ? ALL_STAFF_PERMISSIONS.map((p) => p.key)
      : store.permissionsByUserId[user.userId] || ['leads', 'projects', 'tickets', 'chat'];

    const visibleLeads = isAdmin
      ? unifiedLeads
      : unifiedLeads.filter((l) => l.assignedToUserId === user.userId);

    return NextResponse.json({
      success: true,
      staffMembers: staffMembers.map((m) => ({
        ...m,
        permissions: store.permissionsByUserId[m.id] || ['leads', 'projects', 'tickets', 'chat'],
      })),
      leads: visibleLeads,
      myPermissions,
      allPermissions: ALL_STAFF_PERMISSIONS,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load Team CRM.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || '');
    const store = await readTeamCrmStore();

    if (action === 'update_permissions') {
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER') {
        return NextResponse.json({ error: 'Only Admin/Manager can update permissions.' }, { status: 403 });
      }
      const targetUserId = String(body?.userId || '').trim();
      const rawPerms = Array.isArray(body?.permissions) ? body.permissions : [];
      const cleanPerms = rawPerms.filter((p: unknown): p is StaffPermissionKey =>
        typeof p === 'string' && VALID_PERMS.has(p)
      );
      if (!targetUserId) {
        return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
      }
      store.permissionsByUserId[targetUserId] = cleanPerms;
      await writeTeamCrmStore(store);
      return NextResponse.json({ success: true, permissions: cleanPerms });
    }

    if (action === 'assign_lead') {
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER') {
        return NextResponse.json({ error: 'Only Admin/Manager can assign leads.' }, { status: 403 });
      }
      const leadKey = String(body?.leadKey || '').trim();
      const assignedToUserId = String(body?.assignedToUserId || '').trim();
      const status = (body?.status || 'CONTACTED') as LeadAssignmentItem['status'];
      const notes = String(body?.notes || '').trim();

      if (!leadKey) {
        return NextResponse.json({ error: 'leadKey is required.' }, { status: 400 });
      }

      const staff = assignedToUserId
        ? await prisma.user.findUnique({
            where: { id: assignedToUserId },
            select: { id: true, fullName: true },
          })
        : null;

      const leadType: LeadAssignmentItem['leadType'] = leadKey.startsWith('quote:')
        ? 'QUOTE'
        : leadKey.startsWith('apt:')
        ? 'APPOINTMENT'
        : 'INQUIRY';

      store.leadAssignments[leadKey] = {
        leadId: leadKey,
        leadType,
        assignedToUserId: staff?.id || '',
        assignedToName: staff?.fullName || 'Unassigned',
        status,
        notes,
        updatedAt: new Date().toISOString(),
      };
      await writeTeamCrmStore(store);

      if (leadKey.startsWith('inquiry:')) {
        const inqId = leadKey.replace('inquiry:', '');
        await prisma.contactInquiry
          .update({
            where: { id: inqId },
            data: { assignedToId: staff?.id || null },
          })
          .catch(() => {});
      }

      return NextResponse.json({ success: true, assignment: store.leadAssignments[leadKey] });
    }

    if (action === 'update_lead_status') {
      const leadKey = String(body?.leadKey || '').trim();
      const status = (body?.status || 'CONTACTED') as LeadAssignmentItem['status'];
      const notes = String(body?.notes || '').trim();
      if (!leadKey) {
        return NextResponse.json({ error: 'leadKey is required.' }, { status: 400 });
      }

      const existing = store.leadAssignments[leadKey];
      const leadType: LeadAssignmentItem['leadType'] = leadKey.startsWith('quote:')
        ? 'QUOTE'
        : leadKey.startsWith('apt:')
        ? 'APPOINTMENT'
        : 'INQUIRY';

      store.leadAssignments[leadKey] = {
        leadId: leadKey,
        leadType,
        assignedToUserId: existing?.assignedToUserId || user.userId,
        assignedToName: existing?.assignedToName || user.fullName,
        status,
        notes,
        updatedAt: new Date().toISOString(),
      };
      await writeTeamCrmStore(store);
      return NextResponse.json({ success: true, assignment: store.leadAssignments[leadKey] });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Team CRM action failed.' },
      { status: 500 }
    );
  }
}
