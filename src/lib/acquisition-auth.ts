import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import prisma from './prisma';

function getAcquisitionJwtSecret(): string {
  return (
    process.env.JWT_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'sapcod-acquisition-enterprise-jwt-dev-secret-32-chars'
  );
}
export const ACQ_TOKEN_COOKIE = 'sapcod_acq_token';

export type AcquisitionRoleType =
  | 'SUPER_ADMIN'
  | 'ACQUISITION_ADMIN'
  | 'SALES_MANAGER'
  | 'SALES_EXECUTIVE'
  | 'VIEWER';

export interface AcquisitionTokenPayload {
  userId: string;
  username: string;
  email: string;
  fullName: string;
  role: AcquisitionRoleType;
  teamId?: string | null;
}

export const ACQ_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days (client enforces 5-min idle logout)

export function signAcquisitionToken(payload: AcquisitionTokenPayload): string {
  return jwt.sign(payload, getAcquisitionJwtSecret(), { expiresIn: ACQ_SESSION_MAX_AGE_SECONDS });
}

export function verifyAcquisitionToken(token: string): AcquisitionTokenPayload | null {
  try {
    return jwt.verify(token, getAcquisitionJwtSecret()) as AcquisitionTokenPayload;
  } catch {
    return null;
  }
}

export async function getAcquisitionCurrentUser(): Promise<AcquisitionTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACQ_TOKEN_COOKIE)?.value;
  if (!token) return null;

  const payload = verifyAcquisitionToken(token);
  if (!payload) return null;

  if (payload.userId.endsWith('-master')) {
    return payload;
  }

  try {
    const user = await prisma.acquisitionUser.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        teamId: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return null;
    }

    return {
      userId: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role as AcquisitionRoleType,
      teamId: user.teamId,
    };
  } catch (err) {
    console.warn('Acquisition DB auth lookup skipped, using verified JWT:', err);
    return payload;
  }
}

// Server API guard with RBAC
export async function requireAcquisitionAuth(
  req: NextRequest,
  allowedRoles?: AcquisitionRoleType[]
): Promise<{ user: AcquisitionTokenPayload } | { errorResponse: NextResponse }> {
  // Guarantee acquisition schema is bootstrapped
  try {
    const { ensureAcquisitionSystemReady } = await import('./acquisition-bootstrap');
    await ensureAcquisitionSystemReady();
  } catch {
    // non-fatal
  }

  // Read token from cookie or Authorization header
  let token = req.cookies.get(ACQ_TOKEN_COOKIE)?.value;
  if (!token) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return {
      errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }

  const payload = verifyAcquisitionToken(token);
  if (!payload) {
    return {
      errorResponse: NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 }),
    };
  }

  // Check if role is allowed
  if (allowedRoles && allowedRoles.length > 0) {
    // SUPER_ADMIN always has access
    if (payload.role !== 'SUPER_ADMIN' && !allowedRoles.includes(payload.role)) {
      return {
        errorResponse: NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 }),
      };
    }
  }

  return { user: payload };
}

// Helper to record audit logs
export async function recordAcquisitionAudit(params: {
  userId?: string | null;
  userEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
}) {
  try {
    await prisma.acquisitionAuditLog.create({
      data: {
        userId: params.userId || null,
        userEmail: params.userEmail || null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId || null,
        details: params.details || null,
        ipAddress: params.ipAddress || null,
      },
    });
  } catch (err) {
    console.warn('Failed to record acquisition audit log:', err);
  }
}

