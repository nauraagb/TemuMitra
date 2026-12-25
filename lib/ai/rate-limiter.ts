export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 10;

const orgBuckets = new Map<string, number[]>();

/**
 * Sliding-window rate limiter per organisasi di server untuk endpoint AI.
 */
export function checkOrgRateLimit(
  organizationId: string,
  options?: { windowMs?: number; maxRequests?: number; now?: number }
): RateLimitResult {
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const now = options?.now ?? Date.now();

  const existing = orgBuckets.get(organizationId) ?? [];
  const validTimestamps = existing.filter((ts) => now - ts < windowMs);

  if (validTimestamps.length >= maxRequests) {
    const oldest = validTimestamps[0] ?? now;
    const retryAfterMs = Math.max(0, windowMs - (now - oldest));
    orgBuckets.set(organizationId, validTimestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  validTimestamps.push(now);
  orgBuckets.set(organizationId, validTimestamps);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - validTimestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetOrgRateLimiter() {
  orgBuckets.clear();
}
