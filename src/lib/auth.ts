import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import prisma from './prisma';

// Ensure JWT secret is securely configured at runtime; fail closed in production if unset
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET must be set in production!');
  }
  return 'sapcod-enterprise-jwt-dev-secret-minimum-32-chars-long';
}
const TOKEN_COOKIE = 'sapcod_auth_token';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'CLIENT' | 'STAFF' | 'MANAGER' | 'SUPER_ADMIN';
  fullName: string;
  department?: string;
  escalationLevel?: string;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as TokenPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  // Use high-work-factor bcrypt rounds (12) for resistance against offline brute-force attacks
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getCurrentUser(): Promise<(TokenPayload & { id: string }) | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  // Verify user is still active in DB if reachable
  try {
    let user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { staffProfile: true, clientProfile: true },
    });

    // Fallback by email if database was re-seeded with fresh IDs
    if (!user && payload.email) {
      user = await prisma.user.findUnique({
        where: { email: payload.email },
        include: { staffProfile: true, clientProfile: true },
      });
    }

    if (user) {
      if (!user.isActive) return null;
      return {
        ...payload,
        id: user.id,
        department: user.staffProfile?.department,
        escalationLevel: user.staffProfile?.escalationLevel,
      };
    }
  } catch (dbErr) {
    console.warn('DB lookup skipped in getCurrentUser (using verified JWT):', dbErr);
  }

  // Resilient fallback: If database is temporarily busy, verified cryptographically signed JWT payload is trusted
  return {
    ...payload,
    id: payload.userId,
  };
}

export function getAuthCookieName(): string {
  return TOKEN_COOKIE;
}
