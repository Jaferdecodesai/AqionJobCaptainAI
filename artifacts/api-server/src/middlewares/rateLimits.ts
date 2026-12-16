import { rateLimit, type IncrementResponse, type Store } from "express-rate-limit";

/**
 * Counts hits in memory for one window. The default store starts a timer during
 * import, which Workers reject outside a request. Expired keys are dropped on
 * the next increment instead.
 */
function windowStore(): Store {
  const hits = new Map<string, { count: number; reset: number }>();
  let windowMs = 60_000;
  return {
    init(options) {
      windowMs = options.windowMs;
    },
    async increment(key): Promise<IncrementResponse> {
      const now = Date.now();
      if (hits.size > 5000) {
        for (const [id, row] of hits) if (row.reset <= now) hits.delete(id);
      }
      const row = hits.get(key);
      if (!row || row.reset <= now) {
        const reset = now + windowMs;
        hits.set(key, { count: 1, reset });
        return { totalHits: 1, resetTime: new Date(reset) };
      }
      row.count += 1;
      return { totalHits: row.count, resetTime: new Date(row.reset) };
    },
    async decrement(key) {
      const row = hits.get(key);
      if (row) row.count = Math.max(0, row.count - 1);
    },
    async resetKey(key) {
      hits.delete(key);
    },
  };
}

/** Broad per-IP ceiling for the whole API (abuse and scraping protection). */
export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: windowStore(),
  message: { error: "Too many requests. Please slow down and try again in a minute." },
});

/** Per-user ceiling for endpoints that call the AI model (cost protection).
 * Must run after requireUser. */
export const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  store: windowStore(),
  keyGenerator: (req) => `u:${req.user?.id ?? "anon"}`,
  validate: { keyGeneratorIpFallback: false },
  message: { error: "That's a lot of AI work in one minute. Give it a moment and try again." },
});
