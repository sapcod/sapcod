import { NextResponse } from 'next/server';
import { PARTNER_TOKEN_COOKIE } from '@/lib/partner-auth';

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(PARTNER_TOKEN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
