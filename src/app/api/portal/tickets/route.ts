import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { sendAdminLeadAlert, sendBrandedEmail } from '@/lib/email';
import {
  addSupportHistory,
  readSupportStore,
  recordSupportPresence,
  writeSupportStore,
} from '@/lib/support-store';

const ONLINE_WINDOW_MS = 65_000;

export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const store = await recordSupportPresence({
      id: user.id,
      fullName: user.fullName,
      role: user.role,
    });

    const now = Date.now();
    const supportOnline = Boolean(
      store.presence.supportLastSeen && now - store.presence.supportLastSeen < ONLINE_WINDOW_MS
    );

    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get('id');

    if (ticketId) {
      const ticket = await prisma.supportTicket.findUnique({
        where: { id: ticketId },
        include: {
          clientUser: { select: { id: true, fullName: true, email: true } },
          project: { select: { title: true, projectCode: true } },
          messages: {
            include: { senderUser: { select: { fullName: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!ticket) {
        return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
      }
      if (user.role === 'CLIENT' && ticket.clientUserId !== user.id) {
        return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
      }

      const clientPresence = store.presence.clients[ticket.clientUserId];
      const clientOnline = Boolean(clientPresence && now - clientPresence.lastSeen < ONLINE_WINDOW_MS);

      const enrichedMessages = ticket.messages.map((m) => ({
        ...m,
        attachment: store.attachments[m.id] || null,
      }));

      return NextResponse.json({
        success: true,
        ticket: { ...ticket, messages: enrichedMessages },
        history: store.history[ticket.id] || [],
        presence: {
          supportOnline,
          supportName: store.presence.supportName || 'SapCod Support Desk',
          clientOnline,
        },
      });
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.clientUserId = user.id;
    }

    const tickets = await prisma.supportTicket.findMany({
      where: whereClause,
      include: {
        clientUser: { select: { id: true, fullName: true, email: true } },
        project: { select: { title: true, projectCode: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const enrichedTickets = tickets.map((t) => {
      const cp = store.presence.clients[t.clientUserId];
      return {
        ...t,
        clientOnline: Boolean(cp && now - cp.lastSeen < ONLINE_WINDOW_MS),
        historyCount: (store.history[t.id] || []).length,
      };
    });

    return NextResponse.json({
      success: true,
      tickets: enrichedTickets,
      presence: {
        supportOnline,
        supportName: store.presence.supportName || 'SapCod Support Desk',
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    await recordSupportPresence({
      id: user.id,
      fullName: user.fullName,
      role: user.role,
    });

    const dbUser =
      (await prisma.user.findUnique({ where: { id: user.id }, select: { id: true } })) ||
      (user.email ? await prisma.user.findUnique({ where: { email: user.email }, select: { id: true } }) : null);
    const actingUserId = dbUser?.id || user.id;

    const body = await req.json();
    const {
      action,
      ticketId,
      title,
      category,
      priority,
      message,
      projectId,
      attachmentName,
      attachmentType,
      attachmentData,
    } = body;

    const hasAttachment =
      typeof attachmentData === 'string' &&
      attachmentData.startsWith('data:') &&
      attachmentData.length <= 1_100_000;

    // 1. RESOLVE or REOPEN ticket
    if ((action === 'RESOLVE' || action === 'REOPEN') && ticketId) {
      const ticket = await prisma.supportTicket.findUnique({
        where: { id: ticketId },
        include: { clientUser: { select: { email: true, fullName: true } } },
      });
      if (!ticket) return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });

      const nextStatus = action === 'RESOLVE' ? 'RESOLVED' : 'OPEN';
      const updated = await prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: nextStatus },
      });

      const sysMsg =
        action === 'RESOLVE'
          ? `Ticket marked as RESOLVED by ${user.fullName}.`
          : `Ticket REOPENED by ${user.fullName}.`;

      await prisma.ticketMessage.create({
        data: {
          ticketId,
          senderUserId: actingUserId,
          isStaff: user.role !== 'CLIENT',
          message: sysMsg,
        },
      });

      await addSupportHistory(ticketId, sysMsg, user.fullName);

      if (action === 'RESOLVE' && ticket.clientUser?.email) {
        await sendBrandedEmail({
          to: ticket.clientUser.email,
          subject: `Support Ticket Resolved [#${ticket.ticketRef}] — SapCod`,
          badge: 'Support Resolved',
          html: `
            <h2>Support Ticket Resolved</h2>
            <p>Dear <strong>${ticket.clientUser.fullName}</strong>,</p>
            <p>Your support request <strong>#${ticket.ticketRef}</strong> (${ticket.title}) has been marked as <strong>Resolved</strong> by ${user.fullName}.</p>
            <p>If you need anything else, you can reply or reopen the ticket anytime in your Client Portal.</p>
          `,
        }).catch(() => null);
      }

      return NextResponse.json({ success: true, ticket: updated });
    }

    // 2. REPLY in existing ticket (with optional attachment)
    if (action === 'REPLY' && ticketId && (message || hasAttachment)) {
      const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
      if (!ticket) return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });

      const textMsg = String(message || '').trim() || `Sent attachment: ${attachmentName || 'file'}`;

      const newMsg = await prisma.ticketMessage.create({
        data: {
          ticketId,
          senderUserId: actingUserId,
          isStaff: user.role !== 'CLIENT',
          message: textMsg,
        },
        include: {
          senderUser: { select: { fullName: true, role: true } },
        },
      });

      if (hasAttachment) {
        const store = await readSupportStore();
        store.attachments[newMsg.id] = {
          name: String(attachmentName || 'attachment'),
          type: String(attachmentType || 'application/octet-stream'),
          dataUrl: attachmentData,
        };
        await writeSupportStore(store).catch(() => {});
      }

      const nextStatus = user.role === 'CLIENT' ? 'OPEN' : 'IN_PROGRESS';
      await prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: nextStatus },
      });

      await addSupportHistory(
        ticketId,
        `${user.role === 'CLIENT' ? 'Client' : 'Support Team'} sent a message${hasAttachment ? ` with attachment (${attachmentName})` : ''}`,
        user.fullName
      );

      return NextResponse.json({
        success: true,
        message: {
          ...newMsg,
          attachment: hasAttachment
            ? {
                name: String(attachmentName || 'attachment'),
                type: String(attachmentType || 'application/octet-stream'),
                dataUrl: attachmentData,
              }
            : null,
        },
      });
    }

    // 3. CREATE new ticket
    if (!title || !message) {
      return NextResponse.json({ error: 'Subject and message are required.' }, { status: 400 });
    }

    const year = new Date().getFullYear();
    let randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
    let ticketRef = `SUP-${year}-${randomHex}`;

    let newTicket: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        newTicket = await prisma.supportTicket.create({
          data: {
            ticketRef,
            title: String(title).trim(),
            category: category || 'GENERAL',
            priority: priority || 'MEDIUM',
            status: 'OPEN',
            clientUserId: actingUserId,
            projectId: projectId || null,
            messages: {
              create: [
                {
                  senderUserId: actingUserId,
                  isStaff: user.role !== 'CLIENT',
                  message: String(message).trim(),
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
        break;
      } catch (tErr: any) {
        if (tErr?.code === 'P2002' && attempt < 2) {
          randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
          ticketRef = `SUP-${year}-${randomHex}`;
          continue;
        }
        throw tErr;
      }
    }

    if (newTicket && hasAttachment && newTicket.messages?.[0]?.id) {
      const store = await readSupportStore();
      store.attachments[newTicket.messages[0].id] = {
        name: String(attachmentName || 'attachment'),
        type: String(attachmentType || 'application/octet-stream'),
        dataUrl: attachmentData,
      };
      await writeSupportStore(store).catch(() => {});
    }

    if (newTicket) {
      await addSupportHistory(newTicket.id, `Support ticket #${newTicket.ticketRef} created`, user.fullName);
      await sendAdminLeadAlert({
        type: `New Support Ticket [#${newTicket.ticketRef}]`,
        senderName: user.fullName,
        senderEmail: user.email,
        details: `Subject: ${title}\nPriority: ${priority || 'MEDIUM'}\nMessage:\n${message}`,
      }).catch(() => null);
    }

    return NextResponse.json({
      success: true,
      ticket: newTicket,
      message: 'Support ticket created.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
