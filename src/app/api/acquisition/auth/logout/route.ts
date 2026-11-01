import { NextResponse } from 'next/server';
import { ACQ_TOKEN_COOKIE } from '@/lib/acquisition-auth';

export async function POST() {
  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  response.cookies.delete(ACQ_TOKEN_COOKIE);
  return response;
}

