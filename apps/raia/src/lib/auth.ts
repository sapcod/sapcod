import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "./db";

export const ADMIN_COOKIE_NAME = "yc_admin_session";
export const PORTAL_COOKIE_NAME = "yc_portal_session";
export const CLIENT_PORTAL_COOKIE_NAME = "yc_client_portal_session";

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "COMPLIANCE_OFFICER" | "STAFF" | "VIEWER";

const ROLE_WEIGHT: Record<AdminRole, number> = {
  VIEWER: 1,
  STAFF: 2,
  COMPLIANCE_OFFICER: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

function getSessionSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    "8c4b9e3f7a2d1c6e5b0f4a9d8c3e7b1a6f5d2c9e8b4a7f1c3e6d9b2a5f8c1e4d";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface AdminSessionPayload {
  adminId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  staffLevel?: number;
}

export async function signAdminSession(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({ ...payload, typ: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSessionSecret());
}

export async function verifyAdminSessionToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (payload.typ !== "admin" || typeof payload.adminId !== "string") {
      return null;
    }
    return {
      adminId: payload.adminId,
      email: String(payload.email ?? ""),
      fullName: String(payload.fullName ?? ""),
      role: (payload.role as AdminRole) ?? "VIEWER",
      staffLevel:
        typeof payload.staffLevel === "number" ? payload.staffLevel : undefined,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const decoded = await verifyAdminSessionToken(token);
  if (!decoded) return null;

  const admin = await prisma.adminUser.findFirst({
    where: { id: decoded.adminId, isActive: true, deletedAt: null },
    select: { id: true, email: true, fullName: true, role: true, staffLevel: true },
  });
  if (!admin) return null;
  return {
    adminId: admin.id,
    email: admin.email,
    fullName: admin.fullName,
    role: admin.role as AdminRole,
    staffLevel: admin.staffLevel,
  };
}

export function hasRequiredRole(userRole: AdminRole, minimumRole: AdminRole): boolean {
  return (ROLE_WEIGHT[userRole] ?? 0) >= (ROLE_WEIGHT[minimumRole] ?? 99);
}

export async function requireAdmin(minimumRole: AdminRole = "VIEWER"): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  if (!hasRequiredRole(session.role, minimumRole)) {
    throw new AuthError("Insufficient permissions for this action", 403);
  }
  return session;
}

export async function requireAdminRoleIn(allowedRoles: AdminRole[]): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  if (!allowedRoles.includes(session.role)) {
    throw new AuthError("Insufficient permissions for this resource", 403);
  }
  return session;
}

export interface PortalSessionPayload {
  clientId: string;
  tokenId: string;
  verificationId: string;
}

export async function signPortalSession(payload: PortalSessionPayload): Promise<string> {
  return new SignJWT({ ...payload, typ: "portal" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("4h")
    .sign(getSessionSecret());
}

export async function verifyPortalSessionToken(
  token: string
): Promise<PortalSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (payload.typ !== "portal" || typeof payload.clientId !== "string") {
      return null;
    }
    return {
      clientId: payload.clientId,
      tokenId: String(payload.tokenId ?? ""),
      verificationId: String(payload.verificationId ?? ""),
    };
  } catch {
    return null;
  }
}

export async function getPortalSession(expectedClientId?: string): Promise<PortalSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PORTAL_COOKIE_NAME)?.value;
  if (!token) return null;
  const decoded = await verifyPortalSessionToken(token);
  if (!decoded) return null;
  if (expectedClientId && decoded.clientId !== expectedClientId) return null;
  return decoded;
}

export interface ClientPortalSessionPayload {
  clientId: string;
  registrationId: string;
  email: string;
}

export async function signClientPortalSession(
  payload: ClientPortalSessionPayload
): Promise<string> {
  return new SignJWT({ ...payload, typ: "client_portal" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecret());
}

export async function verifyClientPortalSessionToken(
  token: string
): Promise<ClientPortalSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (payload.typ !== "client_portal" || typeof payload.clientId !== "string") {
      return null;
    }
    return {
      clientId: payload.clientId,
      registrationId: String(payload.registrationId ?? ""),
      email: String(payload.email ?? ""),
    };
  } catch {
    return null;
  }
}

export async function getClientPortalSession(): Promise<ClientPortalSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CLIENT_PORTAL_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyClientPortalSessionToken(token);
}

export async function requireClientPortalSession(): Promise<ClientPortalSessionPayload> {
  const session = await getClientPortalSession();
  if (!session) {
    throw new AuthError("Client authentication required.", 401);
  }
  return session;
}

/**
 * Determines whether session cookies should carry the `Secure` attribute.
 * Over plain HTTP localhost / LAN (even under `next start` with NODE_ENV=production),
 * marking cookies `Secure` prevents Safari and HTTP browsers from persisting sessions.
 */
export function shouldUseSecureCookie(req: NextRequest): boolean {
  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === "https";
  }
  return req.nextUrl.protocol === "https:";
}

function isLoopbackHost(hostWithPort: string): boolean {
  const bare = hostWithPort.replace(/:\d+$/, "").replace(/^\[|\]$/g, "").toLowerCase();
  return bare === "localhost" || bare === "127.0.0.1" || bare === "::1";
}

function extractPort(hostWithPort: string): string {
  const m = hostWithPort.match(/:(\d+)$/);
  return m ? m[1] : "";
}

/**
 * CSRF protection: validates Origin / Referer on state-changing requests.
 */
export function assertSameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const origin = req.headers.get("origin");
  if (!origin || origin === "null") {
    return true;
  }
  const host = req.headers.get("host")?.trim().toLowerCase();
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  const originalHost = req.headers.get("x-original-host")?.split(",")[0]?.trim().toLowerCase();
  let envAppHost = "";
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && !/localhost|127\.0\.0\.1/i.test(envUrl)) {
    try {
      envAppHost = new URL(envUrl).host.toLowerCase();
    } catch {
      envAppHost = "";
    }
  }
  try {
    const parsedOrigin = new URL(origin);
    const originHost = parsedOrigin.host.toLowerCase();
    const originHostname = parsedOrigin.hostname.toLowerCase();
    const allowed = [host, forwardedHost, originalHost, envAppHost].filter(Boolean) as string[];
    if (allowed.length === 0) return false;
    return allowed.some((candidate) => {
      if (originHost === candidate) return true;
      if (isLoopbackHost(originHost) && isLoopbackHost(candidate)) {
        return extractPort(originHost) === extractPort(candidate);
      }
      // Only strip port if candidate comes from reverse proxy host without explicit port mismatch on localhost
      if (!isLoopbackHost(candidate)) {
        return originHostname === candidate.split(":")[0];
      }
      return false;
    });
  } catch {
    return false;
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}
