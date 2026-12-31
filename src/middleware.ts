import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Edge-compatible JWT verification helper using Web Crypto API.
 * Avoids Node crypto dependency inside Edge Middleware.
 */
async function verifyJwtEdge(token: string, secret: string): Promise<any | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const encoder = new TextEncoder();
    const data = encoder.encode(`${headerB64}.${payloadB64}`);

    // Decode base64url signature
    const signatureStr = signatureB64.replace(/-/g, '+').replace(/_/g, '/');
    const binarySignature = Uint8Array.from(atob(signatureStr), (c) => c.charCodeAt(0));

    // Import HMAC key
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const isValid = await crypto.subtle.verify('HMAC', key, binarySignature, data);
    if (!isValid) return null;

    // Decode payload
    const payloadStr = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = decodeURIComponent(
      atob(payloadStr)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonStr);

    // Check expiration
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const res = NextResponse.next();

  // Security Headers for all responses
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('X-XSS-Protection', '1; mode=block');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.nextUrl.protocol === 'https:') {
    res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: https: blob:; font-src 'self' https: data:; connect-src 'self' https:; frame-src 'self' https:; child-src 'self' https: blob:; worker-src 'self' blob: https:; frame-ancestors 'self';"
  );

  const jwtSecret =
    process.env.JWT_SECRET || 'sapcod-enterprise-jwt-dev-secret-minimum-32-chars-long';

  // 1. Protect Acquisition System Routes (/acquisition/*)
  if (pathname.startsWith('/acquisition')) {
    // Whitelist public acquisition auth pages
    if (pathname === '/acquisition/login' || pathname.startsWith('/acquisition/reset-password')) {
      return res;
    }

    const acqToken = req.cookies.get('sapcod_acq_token')?.value;
    if (!acqToken) {
      const loginUrl = new URL('/acquisition/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = await verifyJwtEdge(acqToken, jwtSecret);
    if (!payload) {
      const loginUrl = new URL('/acquisition/login', req.url);
      loginUrl.searchParams.set('error', 'session_expired');
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete('sapcod_acq_token');
      return response;
    }
  }

  // 2. Protect Admin Direct Routes (/admin/*)
  if (pathname.startsWith('/admin')) {
    const portalToken = req.cookies.get('sapcod_auth_token')?.value;
    if (!portalToken) {
      const loginUrl = new URL('/portal/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = await verifyJwtEdge(portalToken, jwtSecret);
    if (!payload || (payload.role !== 'SUPER_ADMIN' && payload.role !== 'MANAGER')) {
      const redirectUrl = new URL('/portal/login', req.url);
      redirectUrl.searchParams.set('error', 'unauthorized_role');
      return NextResponse.redirect(redirectUrl);
    }
  }

  // 3. Protect Portal Routes with Role-Based Access Control (RBAC)
  if (pathname.startsWith('/portal/')) {
    // Whitelist public portal pages
    if (
      pathname === '/portal/login' ||
      pathname === '/portal' ||
      pathname.startsWith('/portal/reset-password')
    ) {
      return res;
    }

    const portalToken = req.cookies.get('sapcod_auth_token')?.value;
    if (!portalToken) {
      const loginUrl = new URL('/portal/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = await verifyJwtEdge(portalToken, jwtSecret);
    if (!payload) {
      const loginUrl = new URL('/portal/login', req.url);
      loginUrl.searchParams.set('error', 'session_expired');
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete('sapcod_auth_token');
      return response;
    }

    const userRole = payload.role;

    // Route-level RBAC enforcement
    if (pathname.startsWith('/portal/super-admin')) {
      if (userRole !== 'SUPER_ADMIN') {
        return NextResponse.redirect(new URL('/portal/client', req.url));
      }
    } else if (pathname.startsWith('/portal/manager')) {
      if (userRole !== 'SUPER_ADMIN' && userRole !== 'MANAGER') {
        return NextResponse.redirect(new URL('/portal/client', req.url));
      }
    } else if (pathname.startsWith('/portal/staff')) {
      if (userRole !== 'SUPER_ADMIN' && userRole !== 'MANAGER' && userRole !== 'STAFF') {
        return NextResponse.redirect(new URL('/portal/client', req.url));
      }
    }
  }

  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt, llms.txt, llms-full.txt
     * - assets/ (public assets like logos and images)
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|llms.txt|llms-full.txt|assets/).*)',
  ],
};
