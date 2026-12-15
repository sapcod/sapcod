import { NextResponse } from 'next/server';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { getCurrentPartner } from '@/lib/partner-auth';

export async function GET() {
  await ensureCoreDatabaseReady();
  const partner = await getCurrentPartner();
  if (!partner) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const { passwordHash: _ph, ...safePartner } = partner;
  return NextResponse.json({ authenticated: true, partner: safePartner });
}
