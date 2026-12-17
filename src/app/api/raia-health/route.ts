import { NextResponse } from 'next/server';
import { ensureRaiaServerStarted, getRaiaSupervisorStatus } from '@/lib/raia-supervisor';

export const dynamic = 'force-dynamic';

export async function GET() {
  await ensureRaiaServerStarted();
  const status = await getRaiaSupervisorStatus();
  return NextResponse.json(status);
}
