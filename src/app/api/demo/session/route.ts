import { NextRequest, NextResponse } from 'next/server';
import {
  createGuestSession,
  validateDemoSession,
  terminateGuestSession,
  checkSessionRateLimit,
  DEMO_COOKIE_NAME,
} from '@/lib/demo-runtime/session-manager';
import { getProjectBySlug } from '@/lib/portfolio-data';

/**
 * SapCod Innovation Lab — Phase 3 Demo Session Endpoint
 *
 * SPECIFICATIONS:
 * - POST: Creates an ephemeral guest session for a valid portfolio project.
 * - GET: Retrieves the status and remaining lifetime of the active session.
 * - DELETE: Terminates and clears the session cookie and in-memory state.
 *
 * SECURITY INVARIANTS:
 * - Mutating requests (POST, DELETE) enforce strict Origin/Referer matching.
 * - Rate limited to 5 creations per 10 minutes per IP on POST.
 * - Uses secure, HttpOnly, SameSite=Strict cookies with Path=/.
 * - Zero database access (No Prisma imports).
 */

function validateOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');
  const host = req.headers.get('host');

  if (!host) return false;

  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host !== host) return false;
    } catch {
      return false;
    }
  }

  if (referer && !origin) {
    try {
      const refererUrl = new URL(referer);
      if (refererUrl.host !== host) return false;
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * GET: Retrieve status of the caller's active guest demo session
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { active: false, message: 'No demo session cookie found.' },
      { status: 200 }
    );
  }

  const { valid, session, error, message } = validateDemoSession(token);

  if (!valid || !session) {
    const res = NextResponse.json(
      { active: false, error: error || 'SESSION_INVALID', message: message || 'Session is invalid or expired.' },
      { status: 200 }
    );
    // Clear stale cookie
    res.cookies.set(DEMO_COOKIE_NAME, '', { path: '/', maxAge: 0 });
    return res;
  }

  const now = Date.now();
  const remainingSeconds = Math.max(0, Math.floor((session.expiresAt - now) / 1000));

  return NextResponse.json({
    active: true,
    sessionId: session.sessionId,
    projectSlug: session.projectSlug,
    remainingSeconds,
    expiresAt: session.expiresAt,
    simulatedOutboxCount: session.simulatedOutbox.length,
  });
}

/**
 * POST: Create a new guest demo session
 */
export async function POST(req: NextRequest) {
  // 1. Origin verification
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: 'FORBIDDEN_ORIGIN: Cross-origin request rejected.' }, { status: 403 });
  }

  // 2. IP Rate Limiting
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
  const userAgent = req.headers.get('user-agent') || 'UnknownClient';

  const rateCheck = checkSessionRateLimit(clientIp);
  if (!rateCheck.allowed) {
    const retryAfter = Math.ceil((rateCheck.resetAt - Date.now()) / 1000);
    return NextResponse.json(
      {
        error: 'RATE_LIMIT_EXCEEDED: You have exceeded demo session creations (Max 5 per 10 mins).',
        retryAfterSeconds: retryAfter,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(retryAfter) },
      }
    );
  }

  // 3. Payload validation
  let body: { projectSlug?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_PAYLOAD: JSON body expected.' }, { status: 400 });
  }

  const projectSlug = body.projectSlug?.trim();
  if (!projectSlug) {
    return NextResponse.json({ error: 'MISSING_PARAM: projectSlug is required.' }, { status: 400 });
  }

  // Verify project exists in the portfolio catalog
  const project = getProjectBySlug(projectSlug);
  if (!project) {
    return NextResponse.json(
      { error: `PROJECT_NOT_FOUND: No portfolio architecture matches slug "${projectSlug}".` },
      { status: 404 }
    );
  }

  // 4. Create Session
  const { token, session, error, status } = createGuestSession({
    projectSlug,
    clientIp,
    userAgent,
  });

  if (!token || !session) {
    return NextResponse.json({ error: error || 'Failed to create demo session.' }, { status: status || 500 });
  }

  // 5. Construct Response & Set Secure Cookie
  const response = NextResponse.json(
    {
      success: true,
      sessionId: session.sessionId,
      projectSlug: session.projectSlug,
      expiresAt: session.expiresAt,
      remainingSeconds: Math.floor((session.expiresAt - Date.now()) / 1000),
    },
    { status: 201 }
  );

  response.cookies.set(DEMO_COOKIE_NAME, token, {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 3600, // 60 minutes
  });

  return response;
}

/**
 * DELETE: Explicitly end/terminate the active guest session
 */
export async function DELETE(req: NextRequest) {
  if (!validateOrigin(req)) {
    return NextResponse.json({ error: 'FORBIDDEN_ORIGIN: Cross-origin request rejected.' }, { status: 403 });
  }

  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;

  if (token) {
    terminateGuestSession(token);
  }

  const res = NextResponse.json({ success: true, message: 'Demo session terminated successfully.' });
  res.cookies.set(DEMO_COOKIE_NAME, '', { path: '/', maxAge: 0 });
  return res;
}

