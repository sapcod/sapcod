import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readWebsiteCms, writeWebsiteCms } from '@/lib/website-cms-store';

export async function GET() {
  const config = await readWebsiteCms();
  return NextResponse.json({ success: true, config });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !['SUPER_ADMIN', 'MANAGER'].includes(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const current = await readWebsiteCms();
  const saved = await writeWebsiteCms({
    ...current,
    ...body,
    seoPages: Array.isArray(body.seoPages) ? body.seoPages : current.seoPages,
  });

  return NextResponse.json({ success: true, config: saved });
}
