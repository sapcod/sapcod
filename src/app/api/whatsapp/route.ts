import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { DEFAULT_WHATSAPP_AGENTS, WhatsAppAgent } from '@/lib/whatsapp-data';
import { readWhatsAppAgents, writeWhatsAppAgents } from '@/lib/whatsapp-store';

function isAdmin(role?: string) {
  return role === 'SUPER_ADMIN' || role === 'MANAGER';
}

function isValidAvatar(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://')) {
    return url.length <= 2048;
  }
  if (/^data:image\/(png|jpe?g|webp|svg\+xml|gif);base64,/i.test(url)) {
    return url.length <= 700_000;
  }
  return false;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get('all') === 'true';
    const agents = await readWhatsAppAgents();

    if (includeAll) {
      const user = await getCurrentUser();
      if (user && isAdmin(user.role)) {
        return NextResponse.json({ success: true, agents });
      }
    }

    return NextResponse.json({
      success: true,
      agents: agents.filter((a) => a.isActive !== false),
    });
  } catch {
    return NextResponse.json({ success: true, agents: DEFAULT_WHATSAPP_AGENTS });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body?.name || '').trim();
  const roleLabel = String(body?.roleLabel || 'Support Desk').trim();
  const phoneNumber = String(body?.phoneNumber || '').replace(/[^\d]/g, '');
  const welcomeMessage = String(body?.welcomeMessage || 'Hi! I would like to connect.').trim();
  const avatarUrl = String(body?.avatarUrl || '').trim();
  const isOnline = body?.isOnline !== false;
  const isActive = body?.isActive !== false;

  if (!name || !phoneNumber) {
    return NextResponse.json({ error: 'Name and WhatsApp number are required.' }, { status: 400 });
  }
  if (!isValidAvatar(avatarUrl)) {
    return NextResponse.json({ error: 'Invalid profile picture or exceeds 500KB.' }, { status: 400 });
  }

  const existing = await readWhatsAppAgents();
  const maxOrder = existing.reduce((m, x) => Math.max(m, x.sortOrder || 0), 0);

  const created: WhatsAppAgent = {
    id: `wa-${Date.now()}`,
    name,
    roleLabel,
    phoneNumber,
    welcomeMessage,
    avatarUrl,
    isOnline,
    isActive,
    sortOrder: maxOrder + 1,
  };

  const updated = [...existing, created];
  await writeWhatsAppAgents(updated);
  return NextResponse.json({ success: true, agent: created, agents: updated });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const body = await req.json();
  const id = String(body?.id || '').trim();
  if (!id) return NextResponse.json({ error: 'Agent id required.' }, { status: 400 });

  if (body?.avatarUrl !== undefined && !isValidAvatar(String(body.avatarUrl).trim())) {
    return NextResponse.json({ error: 'Invalid profile picture or exceeds 500KB.' }, { status: 400 });
  }

  const existing = await readWhatsAppAgents();
  const idx = existing.findIndex((a) => a.id === id);
  if (idx === -1) return NextResponse.json({ error: 'WhatsApp contact not found.' }, { status: 404 });

  const prev = existing[idx];
  const next: WhatsAppAgent = {
    ...prev,
    name: body?.name !== undefined ? String(body.name).trim() || prev.name : prev.name,
    roleLabel: body?.roleLabel !== undefined ? String(body.roleLabel).trim() : prev.roleLabel,
    phoneNumber:
      body?.phoneNumber !== undefined
        ? String(body.phoneNumber).replace(/[^\d]/g, '') || prev.phoneNumber
        : prev.phoneNumber,
    welcomeMessage:
      body?.welcomeMessage !== undefined ? String(body.welcomeMessage).trim() : prev.welcomeMessage,
    avatarUrl: body?.avatarUrl !== undefined ? String(body.avatarUrl).trim() : prev.avatarUrl,
    isOnline: body?.isOnline !== undefined ? Boolean(body.isOnline) : prev.isOnline,
    isActive: body?.isActive !== undefined ? Boolean(body.isActive) : prev.isActive,
  };

  const updated = [...existing];
  updated[idx] = next;
  await writeWhatsAppAgents(updated);
  return NextResponse.json({ success: true, agent: next, agents: updated });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required.' }, { status: 400 });

  const existing = await readWhatsAppAgents();
  const filtered = existing.filter((a) => a.id !== id);
  await writeWhatsAppAgents(filtered);
  return NextResponse.json({ success: true, agents: filtered });
}
