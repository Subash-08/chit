/**
 * Sliding-window in-memory rate limiter (works in both Node and Edge runtimes).
 */
interface Bucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __chitRateLimitBuckets?: Map<string, Bucket>;
  __chitRateLimitCleanup?: number;
};

const buckets = (globalForRateLimit.__chitRateLimitBuckets ??= new Map<string, Bucket>());

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

function cleanupExpired(now: number, maxWindowMs: number) {
  const lastCleanup = globalForRateLimit.__chitRateLimitCleanup ?? 0;
  if (now - lastCleanup < 60_000) return;
  globalForRateLimit.__chitRateLimitCleanup = now;
  for (const [key, bucket] of buckets.entries()) {
    const fresh = bucket.timestamps.filter((ts) => now - ts < maxWindowMs);
    if (fresh.length === 0) buckets.delete(key);
    else bucket.timestamps = fresh;
  }
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now, windowMs);

  const existing = buckets.get(key) ?? { timestamps: [] };
  const valid = existing.timestamps.filter((ts) => now - ts < windowMs);

  if (valid.length >= limit) {
    const oldest = valid[0] ?? now;
    const resetAt = oldest + windowMs;
    buckets.set(key, { timestamps: valid });
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  valid.push(now);
  buckets.set(key, { timestamps: valid });
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - valid.length),
    resetAt: (valid[0] ?? now) + windowMs,
    retryAfterSeconds: 0,
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || 'unknown';
  return req.headers.get('x-real-ip') || 'local';
}
