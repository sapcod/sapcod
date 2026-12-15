import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  DEFAULT_PRESS_LOGOS_CONFIG,
  PressLogoItem,
  readPressLogosConfig,
  writePressLogosConfig,
} from '@/lib/press-logos-store';

function isAdminRole(role?: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'MANAGER';
}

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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get('all') === 'true';
    const cfg = await readPressLogosConfig();

    if (includeAll) {
      const user = await getCurrentUser();
      if (user && isAdminRole(user.role)) {
        return NextResponse.json({ success: true, enabled: cfg.enabled, logos: cfg.logos });
      }
    }

    return NextResponse.json({
      success: true,
      enabled: cfg.enabled,
      logos: cfg.enabled ? cfg.logos.filter((l) => l.isActive !== false) : [],
    });
  } catch {
    return NextResponse.json({
      success: true,
      enabled: true,
      logos: DEFAULT_PRESS_LOGOS_CONFIG.logos,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const cfg = await readPressLogosConfig();

    if (body?.action === 'toggle_strip') {
      const nextCfg = { ...cfg, enabled: Boolean(body.enabled) };
      await writePressLogosConfig(nextCfg);
      return NextResponse.json({ success: true, ...nextCfg });
    }

    if (body?.action === 'reset') {
      await writePressLogosConfig(DEFAULT_PRESS_LOGOS_CONFIG);
      return NextResponse.json({ success: true, ...DEFAULT_PRESS_LOGOS_CONFIG });
    }

    const name = String(body?.name || '').trim();
    const logoUrl = String(body?.logoUrl || '').trim();
    if (!name) {
      return NextResponse.json({ success: false, error: 'Logo name is required.' }, { status: 400 });
    }
    if (!isValidLogoUrl(logoUrl)) {
      return NextResponse.json({ success: false, error: 'Invalid logo image or URL.' }, { status: 400 });
    }

    const newItem: PressLogoItem = {
      id: `press-${Date.now()}`,
      name,
      presetKey: 'custom',
      logoUrl: logoUrl || undefined,
      isActive: body?.isActive !== false,
    };

    const nextCfg = {
      ...cfg,
      logos: [...cfg.logos, newItem],
    };
    await writePressLogosConfig(nextCfg);
    return NextResponse.json({ success: true, ...nextCfg });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to save press logos.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Logo id is required.' }, { status: 400 });
    }

    const cfg = await readPressLogosConfig();
    const nextLogos = cfg.logos.map((l) => {
      if (l.id !== id) return l;
      return {
        ...l,
        ...(body.name ? { name: String(body.name).trim() } : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(body.logoUrl !== undefined && isValidLogoUrl(String(body.logoUrl))
          ? { logoUrl: String(body.logoUrl).trim() || undefined }
          : {}),
      };
    });

    const nextCfg = { ...cfg, logos: nextLogos };
    await writePressLogosConfig(nextCfg);
    return NextResponse.json({ success: true, ...nextCfg });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to update logo.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json({ success: false, error: 'Unauthorized.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Logo id is required.' }, { status: 400 });
    }

    const cfg = await readPressLogosConfig();
    const nextCfg = {
      ...cfg,
      logos: cfg.logos.filter((l) => l.id !== id),
    };
    await writePressLogosConfig(nextCfg);
    return NextResponse.json({ success: true, ...nextCfg });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to delete logo.' },
      { status: 500 }
    );
  }
}
