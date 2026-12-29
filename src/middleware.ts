import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';
import {
  applyCorsHeaders,
  applyRateLimitHeaders,
  checkGlobalApiRateLimit,
  isSameOrAllowedOrigin,
} from '@/lib/security';

/**
 * Unified Edge Middleware matching the cracker shop project architecture:
 * - Strict CORS + Global Rate Limiting (with X-RateLimit-* headers) on ALL /api/** routes
 * - Cookie-based JWT verification & role gating on protected ERP UI routes
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const origin = request.headers.get('origin');
  const requestOrigin = request.nextUrl.origin;

  // 1. Protect ALL /api/** routes with CORS + rate limit
  if (pathname.startsWith('/api/')) {
    const allowedOrigin = isSameOrAllowedOrigin(request, requestOrigin);

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin) {
        return NextResponse.json({ message: 'Origin not permitted by CORS policy.' }, { status: 403 });
      }
      return applyCorsHeaders(new NextResponse(null, { status: 204 }), origin, true);
    }

    if (origin && !allowedOrigin) {
      return NextResponse.json({ message: 'Cross-origin request denied by CORS policy.' }, { status: 403 });
    }

    const { result, response: limitRes } = checkGlobalApiRateLimit(request, 120, 60_000);
    if (limitRes) return applyCorsHeaders(limitRes, origin, allowedOrigin);

    const nextRes = applyRateLimitHeaders(NextResponse.next(), result);
    return applyCorsHeaders(nextRes, origin, allowedOrigin);
  }

  // 2. Protect ERP UI routes at the Edge
  const protectedPrefixes = ['/chits', '/members', '/collection', '/ledger', '/payouts', '/settlement', '/reports', '/users'];
  const isProtected = pathname === '/' || protectedPrefixes.some((p) => pathname.startsWith(p));

  if (isProtected) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    const session = await verifySessionToken(token);
    if (!session) {
      const res = NextResponse.redirect(new URL('/login', request.url));
      res.cookies.set(SESSION_COOKIE_NAME, '', { maxAge: 0, path: '/' });
      return res;
    }

    // Admin-only routes blocked at Edge
    if (session.role !== 'admin' && (pathname.startsWith('/users') || pathname.startsWith('/chits/new'))) {
      return NextResponse.redirect(new URL('/?denied=1', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*', '/', '/chits/:path*', '/members/:path*', '/collection/:path*', '/ledger/:path*', '/payouts/:path*', '/settlement/:path*', '/reports/:path*', '/users/:path*'],
};
