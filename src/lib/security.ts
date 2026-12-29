import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, type RateLimitResult } from './rate-limit';

export function getAllowedOrigins(requestOrigin: string, req?: Request): Set<string> {
  const raw = process.env.ALLOWED_ORIGINS || '';
  const set = new Set<string>([requestOrigin]);
  if (req) {
    const fwdHost = req.headers.get('x-forwarded-host')?.split(',')[0].trim();
    const fwdProto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim() || 'https';
    if (fwdHost) set.add(`${fwdProto}://${fwdHost}`);
    const host = req.headers.get('host')?.trim();
    if (host) {
      set.add(`https://${host}`);
      set.add(`http://${host}`);
    }
  }
  for (const part of raw.split(',')) {
    const trimmed = part.trim().replace(/\/+$/, '');
    if (trimmed && trimmed !== '*') set.add(trimmed);
  }
  return set;
}

export function isSameOrAllowedOrigin(req: Request, requestOrigin: string): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  return getAllowedOrigins(requestOrigin, req).has(origin.replace(/\/+$/, ''));
}

export function applyCorsHeaders(
  res: NextResponse,
  origin: string | null,
  isAllowed: boolean,
): NextResponse {
  if (origin && isAllowed) {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Access-Control-Allow-Credentials', 'true');
    res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.headers.set('Vary', 'Origin');
  }
  return res;
}

export function applyRateLimitHeaders(res: NextResponse, result: RateLimitResult): NextResponse {
  res.headers.set('X-RateLimit-Limit', String(result.limit));
  res.headers.set('X-RateLimit-Remaining', String(result.remaining));
  res.headers.set('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)));
  return res;
}

export function checkGlobalApiRateLimit(req: Request, limit = 120, windowMs = 60_000): {
  result: RateLimitResult;
  response: NextResponse | null;
} {
  const ip = getClientIp(req);
  const result = checkRateLimit(`api-global:${ip}`, limit, windowMs);
  if (!result.allowed) {
    const res = NextResponse.json(
      { message: `Too many requests. Please wait ${result.retryAfterSeconds} seconds and try again.` },
      { status: 429 },
    );
    res.headers.set('Retry-After', String(result.retryAfterSeconds));
    return { result, response: applyRateLimitHeaders(res, result) };
  }
  return { result, response: null };
}

export function enforceRouteRateLimit(
  req: Request,
  bucketName: string,
  limit: number,
  windowMs: number,
  extraKey = '',
): NextResponse | null {
  const ip = getClientIp(req);
  const key = `${bucketName}:${ip}${extraKey ? `:${extraKey}` : ''}`;
  const result = checkRateLimit(key, limit, windowMs);

  if (!result.allowed) {
    const res = NextResponse.json(
      {
        message: `Rate limit reached (${limit} requests per ${Math.round(windowMs / 1000)}s). Please wait ${result.retryAfterSeconds}s and try again.`,
      },
      { status: 429 },
    );
    res.headers.set('Retry-After', String(result.retryAfterSeconds));
    return applyRateLimitHeaders(res, result);
  }
  return null;
}
