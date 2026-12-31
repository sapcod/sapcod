import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { getSiteUrl } from './site-url';

export type PasswordResetScope = 'portal' | 'partner' | 'acquisition';

export interface PasswordResetTokenPayload {
  purpose: 'reset-password';
  scope: PasswordResetScope;
  userId: string;
  email: string;
  /** Short hash fingerprint of the user's current password hash so links auto-expire on use */
  fp: string;
}

function getBaseResetSecret(): string {
  return (
    process.env.JWT_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'sapcod-enterprise-jwt-dev-secret-minimum-32-chars-long'
  );
}

/**
 * Generates a deterministic fingerprint of the current password hash.
 * Once the password is changed, this fingerprint changes, making old reset links single-use.
 */
export function getPasswordFingerprint(passwordHash: string): string {
  return crypto
    .createHmac('sha256', getBaseResetSecret())
    .update(passwordHash || 'empty')
    .digest('hex')
    .slice(0, 20);
}

/**
 * Creates a signed, single-use password reset token valid for 30 minutes.
 */
export function signPasswordResetToken(params: {
  scope: PasswordResetScope;
  userId: string;
  email: string;
  currentPasswordHash: string;
}): string {
  const payload: PasswordResetTokenPayload = {
    purpose: 'reset-password',
    scope: params.scope,
    userId: params.userId,
    email: params.email.trim().toLowerCase(),
    fp: getPasswordFingerprint(params.currentPasswordHash),
  };

  return jwt.sign(payload, getBaseResetSecret(), { expiresIn: '30m' });
}

/**
 * Verifies a reset token's signature, expiration, purpose, and scope.
 * Caller MUST also compare `payload.fp` against `getPasswordFingerprint(user.passwordHash)`.
 */
export function verifyPasswordResetToken(
  token: string,
  expectedScope: PasswordResetScope
): PasswordResetTokenPayload | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getBaseResetSecret()) as Partial<PasswordResetTokenPayload>;
    if (
      payload.purpose !== 'reset-password' ||
      payload.scope !== expectedScope ||
      !payload.userId ||
      !payload.fp
    ) {
      return null;
    }
    return payload as PasswordResetTokenPayload;
  } catch {
    return null;
  }
}

/**
 * Safely derives the public origin for building email reset links.
 */
export function getPasswordResetOrigin(req: NextRequest): string {
  const reqOrigin = req.headers.get('origin') || '';
  if (reqOrigin && !reqOrigin.includes('localhost') && !reqOrigin.includes('127.0.0.1')) {
    return reqOrigin.replace(/\/$/, '');
  }
  return getSiteUrl().replace(/\/$/, '');
}
