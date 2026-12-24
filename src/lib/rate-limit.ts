type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * In-memory fixed-window rate limiter.
 * RATE_LIMIT_FACTOR (default 1) can raise all limits for automated E2E runs only;
 * it must stay unset (or 1) in production.
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const factor = Math.max(1, Number(process.env.RATE_LIMIT_FACTOR) || 1);
  const effectiveLimit = Math.round(limit * factor);
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: effectiveLimit - 1, retryAfterSeconds: 0 };
  }
  bucket.count += 1;
  if (bucket.count > effectiveLimit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  return { ok: true, remaining: effectiveLimit - bucket.count, retryAfterSeconds: 0 };
}

export function resetRateLimit(key?: string) {
  if (key) buckets.delete(key);
  else buckets.clear();
}
