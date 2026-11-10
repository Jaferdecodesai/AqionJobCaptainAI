import { createHmac, timingSafeEqual } from "node:crypto";

/** Separate from OAuth state. A fixture session is not a customer Clerk session. */
export interface FixtureSession {
  userId: number;
  label: "test-fixture";
  exp: number;
}

export function signFixtureSession(userId: number, secret: string, now = Date.now()): string {
  const payload: FixtureSession = { userId, label: "test-fixture", exp: now + 2 * 60 * 60 * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(`fixture.${body}`).digest("base64url");
  return `${body}.${sig}`;
}

export function readFixtureSession(token: string, secret: string, now = Date.now()): FixtureSession | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(`fixture.${body}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as FixtureSession;
    if (parsed.label !== "test-fixture") return null;
    if (!Number.isInteger(parsed.userId) || parsed.userId <= 0) return null;
    if (parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}
