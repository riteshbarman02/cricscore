/** Simple in-memory limiter: at most `max` hits per `windowMs` for each key. */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return {
    check(key: string, now = Date.now()): { ok: boolean; retryAfterSeconds: number } {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return { ok: false, retryAfterSeconds: Math.ceil((recent[0] + windowMs - now) / 1000) };
      }
      recent.push(now);
      hits.set(key, recent);
      return { ok: true, retryAfterSeconds: 0 };
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
