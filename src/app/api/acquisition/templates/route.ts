import { NextRequest, NextResponse } from 'next/server';
import { requireAcquisitionAuth } from '@/lib/acquisition-auth';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const templates = await prisma.acquisitionTemplate.findMany({
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ success: true, templates });
  } catch (err: unknown) {
    console.error('Error fetching templates:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAcquisitionAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const { id, useCase, channel, content, personalizationReminder, category } = body;

    if (!useCase || !content) {
      return NextResponse.json({ error: 'useCase and content are required' }, { status: 400 });
    }

    if (id) {
      const updated = await prisma.acquisitionTemplate.update({
        where: { id },
        data: {
          useCase,
          channel: channel || 'LinkedIn / Email',
          content,
          personalizationReminder,
          category: category || 'OUTREACH',
        },
      });
      return NextResponse.json({ success: true, template: updated });
    } else {
      const created = await prisma.acquisitionTemplate.create({
        data: {
          useCase,
          channel: channel || 'LinkedIn / Email',
          content,
          personalizationReminder,
          category: category || 'OUTREACH',
          isDefault: false,
        },
      });
      return NextResponse.json({ success: true, template: created });
    }
  } catch (err: unknown) {
    console.error('Error saving template:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

