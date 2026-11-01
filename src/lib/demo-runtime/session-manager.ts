import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { demoStore, EphemeralDemoSession } from './memory-store';

/**
 * SapCod Innovation Lab — Phase 3 Guest Session Controller
 *
 * SECURITY INVARIANTS:
 * 1. Dedicated DEMO_JWT_SECRET required. Production JWT_SECRET is never used as fallback.
 * 2. Fail-closed: Missing secret throws a controlled server configuration error.
 * 3. Issuer & Audience enforced:
 *    - iss: 'sapcod-demo-authority'
 *    - aud: 'sapcod-demo-sandbox'
 * 4. Dual Validation: A cryptographically valid JWT is REJECTED if the corresponding
 *    server-side session no longer exists in demoStore (e.g., evicted, expired, or revoked).
 * 5. Rate Limiting: Max 5 session creations per 10-minute window per IP.
 */

export const DEMO_COOKIE_NAME = 'sapcod_demo_session';
export const DEMO_SESSION_TTL_MS = 60 * 60 * 1000; // 60 minutes

export interface DemoSessionClaims {
  sessionId: string;
  projectSlug: string;
  fingerprintHash: string;
  tenantSeedId: string;
  role: 'GUEST_DEMO';
  iss: 'sapcod-demo-authority';
  aud: 'sapcod-demo-sandbox';
  iat?: number;
  exp?: number;
}

export interface SessionVerificationResult {
  valid: boolean;
  session: EphemeralDemoSession | null;
  error?: 'SECRET_MISSING' | 'TOKEN_INVALID' | 'EXPIRED' | 'REVOKED' | 'SESSION_NOT_FOUND' | 'AUDIENCE_MISMATCH' | 'ISSUER_MISMATCH';
  message?: string;
}

/**
 * Retrieves the dedicated DEMO_JWT_SECRET.
 * Fails closed if missing. Never defaults to production secrets.
 */
export function getDemoJwtSecret(): string {
  const secret = process.env.DEMO_JWT_SECRET;
  if (!secret || secret.trim() === '') {
    throw new Error('DEMO_JWT_SECRET_UNCONFIGURED: Phase 3 demo sessions require a dedicated DEMO_JWT_SECRET in environment variables.');
  }
  return secret.trim();
}

/**
 * Calculates a SHA-256 fingerprint hash based on client IP and User-Agent.
 */
export function generateClientFingerprint(ip: string, userAgent: string): string {
  return crypto.createHash('sha256').update(`${ip}::${userAgent}`).digest('hex');
}

/**
 * Signs a guest demo session JWT.
 */
export function signDemoToken(claims: Omit<DemoSessionClaims, 'iss' | 'aud' | 'role'>): string {
  const secret = getDemoJwtSecret();

  const payload: DemoSessionClaims = {
    ...claims,
    role: 'GUEST_DEMO',
    iss: 'sapcod-demo-authority',
    aud: 'sapcod-demo-sandbox',
  };

  return jwt.sign(payload, secret, {
    expiresIn: '60m',
    algorithm: 'HS256',
  });
}

/**
 * Decodes and verifies a demo JWT token.
 * Performs strict audience and issuer verification.
 */
export function verifyDemoToken(token: string): { claims: DemoSessionClaims | null; error?: string } {
  try {
    const secret = getDemoJwtSecret();
    const decoded = jwt.verify(token, secret, {
      audience: 'sapcod-demo-sandbox',
      issuer: 'sapcod-demo-authority',
      algorithms: ['HS256'],
    }) as DemoSessionClaims;

    return { claims: decoded };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid token';
    return { claims: null, error: message };
  }
}

/**
 * Validates a guest demo session completely:
 * 1. Verifies JWT cryptographic signature.
 * 2. Checks token expiration.
 * 3. Enforces server-side session existence in memoryStore (Defense-in-depth).
 */
export function validateDemoSession(token: string, now = Date.now()): SessionVerificationResult {
  let claims: DemoSessionClaims | null = null;

  try {
    const result = verifyDemoToken(token);
    if (!result.claims) {
      return { valid: false, session: null, error: 'TOKEN_INVALID', message: result.error };
    }
    claims = result.claims;
  } catch (secretErr: unknown) {
    return {
      valid: false,
      session: null,
      error: 'SECRET_MISSING',
      message: secretErr instanceof Error ? secretErr.message : 'Secret unconfigured',
    };
  }

  // Check server-side store
  const session = demoStore.get(claims.sessionId, now);
  if (!session) {
    return {
      valid: false,
      session: null,
      error: 'SESSION_NOT_FOUND',
      message: 'The demo session has expired or was cleared from the server.',
    };
  }

  if (session.isRevoked) {
    return {
      valid: false,
      session: null,
      error: 'REVOKED',
      message: 'This demo session has been terminated.',
    };
  }

  return { valid: true, session };
}

/**
 * Creates a complete guest session:
 * Generates cryptographic UUIDs, creates memory store entry, and signs JWT.
 */
export function createGuestSession(params: {
  projectSlug: string;
  clientIp: string;
  userAgent: string;
}, now = Date.now()): { token: string | null; session: EphemeralDemoSession | null; error?: string; status?: number } {
  try {
    getDemoJwtSecret(); // Ensure configured before proceeding
  } catch {
    return {
      token: null,
      session: null,
      error: 'SERVER_CONFIGURATION_ERROR: DEMO_JWT_SECRET is missing. Please contact platform administrators.',
      status: 500,
    };
  }

  const sessionId = `demo_${crypto.randomUUID()}`;
  const tenantSeedId = `tenant_${crypto.randomBytes(8).toString('hex')}`;
  const fingerprintHash = generateClientFingerprint(params.clientIp, params.userAgent);

  const { session, error } = demoStore.create({
    sessionId,
    projectSlug: params.projectSlug,
    fingerprintHash,
    tenantSeedId,
    customTtlMs: DEMO_SESSION_TTL_MS,
  }, now);

  if (!session) {
    if (error === 'CAPACITY_REACHED') {
      return {
        token: null,
        session: null,
        error: 'DEMO_CAPACITY_REACHED: Maximum concurrent demo sessions active. Please try again in a few minutes.',
        status: 429,
      };
    }
    return { token: null, session: null, error: 'ALLOCATION_FAILED', status: 500 };
  }

  const token = signDemoToken({
    sessionId,
    projectSlug: params.projectSlug,
    fingerprintHash,
    tenantSeedId,
  });

  return { token, session, status: 201 };
}

/**
 * Revokes a guest session in-memory.
 */
export function terminateGuestSession(token: string): boolean {
  try {
    const { claims } = verifyDemoToken(token);
    if (!claims) return false;
    return demoStore.revoke(claims.sessionId);
  } catch {
    return false;
  }
}

/**
 * IP-based Rate Limiter for Session Creation (5 requests per 10 minutes per IP).
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

export function checkSessionRateLimit(ip: string, now = Date.now()): { allowed: boolean; remaining: number; resetAt: number } {
  const entry = rateLimitMap.get(ip);

  if (!entry || entry.resetAt <= now) {
    const newEntry = { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
    rateLimitMap.set(ip, newEntry);
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1, resetAt: newEntry.resetAt };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - entry.count, resetAt: entry.resetAt };
}

export function clearRateLimitsForTesting(): void {
  rateLimitMap.clear();
}

