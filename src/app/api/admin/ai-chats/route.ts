import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken, TokenPayload } from '@/lib/auth';
import { cookies } from 'next/headers';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

async function verifyAdminAuth(req: NextRequest): Promise<{ authorized: boolean; user?: TokenPayload; error?: string; status?: number }> {
  const authHeader = req.headers.get('authorization');
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else {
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

// GET: Retrieve all chat conversations or a specific session transcript
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const auth = await verifyAdminAuth(req);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();
    const search = searchParams.get('search')?.trim() || '';
    const hasLead = searchParams.get('hasLead')?.trim() || 'ALL';
    const language = searchParams.get('language')?.trim() || 'ALL';
    const quality = searchParams.get('quality')?.trim() || 'ALL';
    const isExport = searchParams.get('export');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '30', 10)));
    const skip = (page - 1) * limit;

    // 1. If specific session transcript is requested
    if (sessionId) {
      const session = await prisma.aiVisitorSession.findUnique({
        where: { sessionId },
        include: {
          customerLead: {
            include: { memories: true },
          },
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!session) {
        return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        session,
        messages: session.messages,
        customerLead: session.customerLead,
      });
    }

    // 2. Query filter building
    const where: any = {};

    if (search) {
      where.OR = [
        { visitorName: { contains: search } },
        { visitorPhone: { contains: search } },
        { visitorEmail: { contains: search } },
        { sessionId: { contains: search } },
        { messages: { some: { content: { contains: search } } } },
      ];
    }

    if (hasLead === 'true') {
      where.leadCaptured = true;
    } else if (hasLead === 'false') {
      where.leadCaptured = false;
    }

    if (language !== 'ALL') {
      where.language = language;
    }

    if (quality !== 'ALL') {
      if (quality === 'UNRATED') {
        where.qualityRating = null;
      } else {
        where.qualityRating = quality;
      }
    }

    // Export JSON Branch
    if (isExport === 'json') {
      const allSessions = await prisma.aiVisitorSession.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          customerLead: true,
          messages: { orderBy: { createdAt: 'asc' } },
        },
      });

      return new Response(JSON.stringify(allSessions, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="sapcod-ai-chats-${new Date().toISOString().slice(0, 10)}.json"`,
        },
      });
    }

    // Query list of sessions with message previews
    const [totalCount, sessions, totalSessionsCount, totalMessagesCount, leadsCapturedCount] = await Promise.all([
      prisma.aiVisitorSession.count({ where }),
      prisma.aiVisitorSession.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        include: {
          customerLead: {
            select: {
              id: true,
              fullName: true,
              mobile: true,
              normalizedMobile: true,
              leadStatus: true,
              requirements: true,
            },
          },
          _count: {
            select: { messages: true },
          },
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            select: { role: true, content: true, createdAt: true },
          },
        },
      }),
      prisma.aiVisitorSession.count(),
      prisma.aiVisitorMessage.count(),
      prisma.aiVisitorSession.count({ where: { leadCaptured: true } }),
    ]);

    // Format list items
    const formattedSessions = sessions.map((s) => ({
      id: s.id,
      sessionId: s.sessionId,
      visitorName: s.visitorName || s.customerLead?.fullName || 'Guest Visitor',
      visitorPhone: s.visitorPhone || s.customerLead?.normalizedMobile || null,
      visitorEmail: s.visitorEmail || null,
      language: s.language,
      leadCaptured: s.leadCaptured,
      onboardingStep: s.onboardingStep,
      consentGiven: s.consentGiven,
      qualityRating: s.qualityRating,
      qualityNotes: s.qualityNotes,
      messageCount: s._count.messages,
      lastMessage: s.messages[0] || null,
      customerLead: s.customerLead,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      sessions: formattedSessions,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit) || 1,
      },
      metrics: {
        totalSessions: totalSessionsCount,
        totalMessages: totalMessagesCount,
        leadsCaptured: leadsCapturedCount,
      },
    });
  } catch (error: any) {
    console.error('Error in /api/admin/ai-chats GET:', error);
    return NextResponse.json({ success: false, error: 'Failed to retrieve AI conversations.' }, { status: 500 });
  }
}

// PATCH: Update quality rating, quality notes, or archive status
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const auth = await verifyAdminAuth(req);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const body = await req.json();
    const { sessionId, qualityRating, qualityNotes, isArchived } = body;

    if (!sessionId) {
      return NextResponse.json({ success: false, error: 'sessionId is required' }, { status: 400 });
    }

    const updated = await prisma.aiVisitorSession.update({
      where: { sessionId },
      data: {
        ...(qualityRating !== undefined && { qualityRating }),
        ...(qualityNotes !== undefined && { qualityNotes }),
        ...(isArchived !== undefined && { isArchived }),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Conversation quality review saved.',
      session: updated,
    });
  } catch (error: any) {
    console.error('Error in /api/admin/ai-chats PATCH:', error);
    return NextResponse.json({ success: false, error: 'Failed to update conversation review.' }, { status: 500 });
  }
}

// DELETE: Remove test or spam conversation
export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const auth = await verifyAdminAuth(req);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();

    if (!sessionId) {
      return NextResponse.json({ success: false, error: 'sessionId is required' }, { status: 400 });
    }

    await prisma.aiVisitorSession.delete({
      where: { sessionId },
    });

    return NextResponse.json({
      success: true,
      message: 'Session and message history deleted.',
    });
  } catch (error: any) {
    console.error('Error in /api/admin/ai-chats DELETE:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete conversation.' }, { status: 500 });
  }
}

