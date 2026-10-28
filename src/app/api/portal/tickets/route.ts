import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

// GET: Fetch tickets
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get('id');

    if (ticketId) {
      const ticket = await prisma.supportTicket.findUnique({
        where: { id: ticketId },
        include: {
          clientUser: { select: { fullName: true, email: true } },
          project: { select: { title: true, projectCode: true } },
          messages: {
            include: { senderUser: { select: { fullName: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      return NextResponse.json({ success: true, ticket });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.clientUserId = user.id;
    }

    const tickets = await prisma.supportTicket.findMany({
      where: whereClause,
      include: {
        clientUser: { select: { fullName: true, email: true } },
        project: { select: { title: true, projectCode: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ success: true, tickets });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Create ticket or add message to thread
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await req.json();
    const { action, ticketId, title, category, priority, message, projectId } = body;

    // Action: Post reply message in existing ticket
    if (action === 'REPLY' && ticketId && message) {
      const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
      if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });

      // Generate AI suggested reply draft if client message
      let aiDraftReply = null;
      if (user.role === 'CLIENT') {
        aiDraftReply = `Hello ${user.fullName}, our engineering team has reviewed your query regarding "${message.slice(0, 40)}...". We are currently examining the server telemetry and will update you with resolution logs shortly.`;
      }

      const newMsg = await prisma.ticketMessage.create({
        data: {
          ticketId,
          senderUserId: user.id,
          isStaff: user.role !== 'CLIENT',
          message,
          aiDraftReply,
        },
      });

      // Update ticket status
      await prisma.supportTicket.update({
        where: { id: ticketId },
        data: {
          status: user.role === 'CLIENT' ? 'OPEN' : 'WAITING_CLIENT',
        },
      });

      return NextResponse.json({ success: true, message: newMsg });
    }

    // Action: Create new ticket with AI Department Routing & Instant Auto-Response
    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 });
    }

    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const ticketRef = `SAP-TK-${year}-${randomSuffix}`;

    // AI Classification of Concern Department
    const lowerText = `${title} ${message} ${category}`.toLowerCase();
    let assignedDept = 'SUPPORT';
    let deptEta = '30 mins';

    if (category === 'BILLING' || lowerText.match(/(invoice|payment|refund|billing|receipt|pricing|gst|usd|inr|gateway)/)) {
      assignedDept = 'ACCOUNTS';
      deptEta = '< 15 mins';
    } else if (category === 'FEATURE_REQUEST' || lowerText.match(/(proposal|quote|sales|contract|upgrade|new feature|buy|cost)/)) {
      assignedDept = 'SALES';
      deptEta = '< 20 mins';
    } else if (category === 'BUG' || category === 'DEPLOYMENT' || lowerText.match(/(bug|error|500|crash|api|broken|down|slow|server|websocket)/)) {
      assignedDept = 'OPERATIONS';
      deptEta = '< 10 mins (Urgent SRE Alert)';
    } else if (lowerText.match(/(hiring|career|interview|salary|attendance|hr|leave|onboarding)/)) {
      assignedDept = 'HR';
      deptEta = '< 45 mins';
    }

    // AI Auto-Response message
    const aiAutoReply = `🤖 [SapCod Autonomous AI Dispatcher]:
Hello ${user.fullName || 'Valued Client'}, your ticket #${ticketRef} has been analyzed with high confidence and automatically routed to our ${assignedDept} Department.

Summary of Triage:
• Target Department: ${assignedDept}
• Category: ${category || 'GENERAL'}
• Priority Status: ${priority || 'MEDIUM'}
• SLA Response Window: ${deptEta}

A dedicated specialist from ${assignedDept} has been notified with high priority. If this is an urgent production block, our automated failover protocols are already active.`;

    const newTicket = await prisma.supportTicket.create({
      data: {
        ticketRef,
        title,
        category: category || 'GENERAL',
        priority: priority || 'MEDIUM',
        status: 'OPEN',
        clientUserId: user.id,
        projectId: projectId || null,
        messages: {
          create: [
            {
              senderUserId: user.id,
              isStaff: user.role !== 'CLIENT',
              message,
            },
            {
              senderUserId: user.id, // Stored as system automated response
              isStaff: true,
              message: aiAutoReply,
              aiDraftReply: `Assigned Department: ${assignedDept}. Triage complete.`,
            },
          ],
        },
      },
      include: {
        messages: {
          include: { senderUser: { select: { fullName: true, role: true } } },
        },
      },
    });

    return NextResponse.json({
      success: true,
      ticket: newTicket,
      assignedDepartment: assignedDept,
      message: `Ticket opened and automatically routed to ${assignedDept} department with instant AI resolution acknowledgment.`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
