import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { ClientLogoItem, DEFAULT_CLIENT_LOGOS } from '@/lib/clients-data';
import { readClientLogos, writeClientLogos } from '@/lib/clients-store';

function isValidLogoUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://')) {
    return url.length <= 2048;
  }
  if (/^data:image\/(png|jpe?g|webp|svg\+xml|gif);base64,/i.test(url)) {
    return url.length <= 700_000;
  }
  return false;
}

function isAdminRole(role?: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'MANAGER';
}

// GET: Public list of active client logos (or all for authenticated admin when ?all=true)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get('all') === 'true';
    const items = await readClientLogos();

    if (includeAll) {
      const user = await getCurrentUser();
      if (user && isAdminRole(user.role)) {
        return NextResponse.json({ success: true, clients: items });
      }
    }

    const active = items.filter((item) => item.isActive !== false);
    return NextResponse.json({ success: true, clients: active });
  } catch (error) {
    console.error('Error reading client logos:', error);
    return NextResponse.json({ success: true, clients: DEFAULT_CLIENT_LOGOS });
  }
}

// POST: Admin-only add new client logo OR reset to defaults
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only Managers and Super Admins can manage client logos.' },
        { status: 403 }
      );
    }

    const body = await req.json();

    if (body?.action === 'reset-defaults') {
      await writeClientLogos(DEFAULT_CLIENT_LOGOS);
      return NextResponse.json({ success: true, clients: DEFAULT_CLIENT_LOGOS });
    }

    const companyName = String(body?.companyName || '').trim();
    const logoUrl = String(body?.logoUrl || '').trim();
    const accentColor = String(body?.accentColor || '#0B5D6B').trim();
    const isActive = body?.isActive !== false;

    if (!companyName) {
      return NextResponse.json({ success: false, error: 'Company name is required.' }, { status: 400 });
    }
    if (!isValidLogoUrl(logoUrl)) {
      return NextResponse.json(
        { success: false, error: 'Invalid logo URL or image exceeds 500KB limit.' },
        { status: 400 }
      );
    }

    const existing = await readClientLogos();
    const slug = companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const maxOrder = existing.reduce((max, item) => Math.max(max, item.sortOrder || 0), 0);

    const newItem: ClientLogoItem = {
      id: `client-${slug || 'brand'}-${Date.now()}`,
      companyName,
      logoUrl,
      brandSlug: slug,
      accentColor,
      isActive,
      sortOrder: maxOrder + 1,
    };

    const updated = [...existing, newItem];
    await writeClientLogos(updated);

    return NextResponse.json({ success: true, client: newItem, clients: updated });
  } catch (error) {
    console.error('Error adding client logo:', error);
    return NextResponse.json({ success: false, error: 'Failed to save client logo.' }, { status: 500 });
  }
}

// PUT: Admin-only update existing client logo (companyName, logoUrl, isActive, sortOrder)
export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only Managers and Super Admins can update client logos.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Client id is required.' }, { status: 400 });
    }

    if (body?.logoUrl !== undefined && !isValidLogoUrl(String(body.logoUrl).trim())) {
      return NextResponse.json(
        { success: false, error: 'Invalid logo URL or image exceeds 500KB limit.' },
        { status: 400 }
      );
    }

    const existing = await readClientLogos();
    const idx = existing.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'Client not found.' }, { status: 404 });
    }

    const prev = existing[idx];
    const nextItem: ClientLogoItem = {
      ...prev,
      companyName:
        body?.companyName !== undefined ? String(body.companyName).trim() || prev.companyName : prev.companyName,
      logoUrl: body?.logoUrl !== undefined ? String(body.logoUrl).trim() : prev.logoUrl,
      accentColor: body?.accentColor !== undefined ? String(body.accentColor).trim() : prev.accentColor,
      isActive: body?.isActive !== undefined ? Boolean(body.isActive) : prev.isActive,
      sortOrder: body?.sortOrder !== undefined ? Number(body.sortOrder) : prev.sortOrder,
    };

    const updated = [...existing];
    updated[idx] = nextItem;
    await writeClientLogos(updated);

    return NextResponse.json({ success: true, client: nextItem, clients: updated });
  } catch (error) {
    console.error('Error updating client logo:', error);
    return NextResponse.json({ success: false, error: 'Failed to update client logo.' }, { status: 500 });
  }
}

// DELETE: Admin-only remove a client logo
export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only Managers and Super Admins can delete client logos.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Client id is required.' }, { status: 400 });
    }

    const existing = await readClientLogos();
    const filtered = existing.filter((c) => c.id !== id);
    await writeClientLogos(filtered);

    return NextResponse.json({ success: true, clients: filtered });
  } catch (error) {
    console.error('Error deleting client logo:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete client logo.' }, { status: 500 });
  }
}
