import { NextRequest, NextResponse } from 'next/server';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import {
  getActiveMemories,
  persistMemory,
  deleteMemory,
  clearAllMemoriesForSession,
  isSensitiveMemory,
} from '@/lib/ai-memory-engine';

export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId query parameter is required.' }, { status: 400 });
    }

    const memories = await getActiveMemories(sessionId);
    return NextResponse.json({
      success: true,
      memories,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const body = await req.json();
    const sessionId = body.sessionId?.trim();
    const key = body.key?.trim();
    const value = body.value?.trim();
    const category = body.category?.trim() || 'GENERAL';

    if (!sessionId || !key || !value) {
      return NextResponse.json({ error: 'sessionId, key, and value are required.' }, { status: 400 });
    }

    if (isSensitiveMemory(value) || isSensitiveMemory(key)) {
      return NextResponse.json(
        { error: 'Sensitive credentials, passwords, or tokens cannot be stored in memory.' },
        { status: 422 }
      );
    }

    const saved = await persistMemory(sessionId, key, value, category, 'USER_EXPLICIT');
    if (!saved) {
      return NextResponse.json({ error: 'Failed to persist memory.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      memory: saved,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();
    const id = searchParams.get('id')?.trim();
    const all = searchParams.get('all') === 'true';

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId query parameter is required.' }, { status: 400 });
    }

    if (all) {
      const result = await clearAllMemoriesForSession(sessionId);
      return NextResponse.json({ success: true, cleared: result.count });
    }

    if (!id) {
      return NextResponse.json({ error: 'id or all=true is required to delete.' }, { status: 400 });
    }

    const result = await deleteMemory(id, sessionId);
    return NextResponse.json({ success: true, deleted: result.count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error.' }, { status: 500 });
  }
}

