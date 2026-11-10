import { createHmac, timingSafeEqual } from "node:crypto";

export type OAuthClient = "web" | "mobile";
export type MailboxProviderName = "gmail" | "outlook";

export interface OAuthStatePayload {
  u: number;
  p: MailboxProviderName;
  n: string;
  e: number;
  c: OAuthClient;
}

export function signOAuthState(payload: OAuthStatePayload, secret: Buffer): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyOAuthState(state: string, secret: Buffer, now = Date.now()): OAuthStatePayload | null {
  const dot = state.indexOf(".");
  if (dot <= 0) return null;
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  if (!body || !sig || state.slice(dot + 1).includes(".")) return null;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as OAuthStatePayload;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.e < now) return null;
    if (parsed.p !== "gmail" && parsed.p !== "outlook") return null;
    if (parsed.c !== "web" && parsed.c !== "mobile") return null;
    if (!Number.isInteger(parsed.u) || parsed.u <= 0) return null;
    if (typeof parsed.n !== "string" || parsed.n.length < 16) return null;
    return parsed;
  } catch {
    return null;
  }
}
