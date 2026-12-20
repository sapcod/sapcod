import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import prisma from './prisma';

export const PARTNER_TOKEN_COOKIE = 'sapcod_partner_token';

function getPartnerJwtSecret(): string {
  return (
    process.env.JWT_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'sapcod-enterprise-jwt-dev-secret-minimum-32-chars-long'
  );
}

export interface PartnerTokenPayload {
  partnerId: string;
  email: string;
  fullName: string;
  partnerCode: string;
}

export const PARTNER_SESSION_MAX_AGE_SECONDS = 14 * 24 * 60 * 60; // 14 days (client enforces 5-min idle logout)

export function signPartnerToken(payload: PartnerTokenPayload): string {
  return jwt.sign(payload, getPartnerJwtSecret(), { expiresIn: PARTNER_SESSION_MAX_AGE_SECONDS });
}

export function verifyPartnerToken(token: string): PartnerTokenPayload | null {
  try {
    return jwt.verify(token, getPartnerJwtSecret()) as PartnerTokenPayload;
  } catch {
    return null;
  }
}

export async function hashPartnerPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePartnerPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getCurrentPartner() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PARTNER_TOKEN_COOKIE)?.value;
  if (!token) return null;

  const payload = verifyPartnerToken(token);
  if (!payload) return null;

  try {
    const partner = await prisma.partner.findUnique({
      where: { id: payload.partnerId },
    });
    if (!partner || partner.status === 'SUSPENDED') return null;
    return partner;
  } catch {
    return null;
  }
}

export function parseUserAgentInfo(ua: string) {
  const lower = ua.toLowerCase();

  let deviceType = 'Desktop';
  if (/ipad|tablet|playbook|silk/i.test(lower)) {
    deviceType = 'Tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(lower)) {
    deviceType = 'Mobile';
  }

  let browser = 'Other';
  if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('chrome/') && !lower.includes('edg/')) browser = 'Chrome';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';
  else if (lower.includes('firefox/')) browser = 'Firefox';
  else if (lower.includes('curl') || lower.includes('bot') || lower.includes('spider')) browser = 'Bot/CLI';

  let os = 'Other';
  if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ios')) os = 'iOS';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('mac os') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('linux')) os = 'Linux';

  return { deviceType, browser, os };
}

export function generatePartnerCode(name: string): string {
  const clean = name
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(3, 'X');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SAP-${clean}${rand}`;
}
