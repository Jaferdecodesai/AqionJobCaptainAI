import { rateLimit } from "express-rate-limit";

/** Broad per-IP ceiling for the whole API (abuse and scraping protection). */
export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down and try again in a minute." },
});

/** Per-user ceiling for endpoints that call the AI model (cost protection).
 * Must run after requireUser. */
export const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => `u:${req.user?.id ?? "anon"}`,
  message: { error: "That's a lot of AI work in one minute. Give it a moment and try again." },
});
