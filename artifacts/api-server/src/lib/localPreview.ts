import type { Request } from "express";

/** Loopback-only owner preview. Never honors a public client, and the
 * Cloudflare Worker does not run this process. Unset LOCAL_PREVIEW_USER_ID
 * in every deployed environment. */
export function localPreviewUserId(req: Request): number | null {
  if (!localPreviewEnabled()) return null;
  const raw = process.env.LOCAL_PREVIEW_USER_ID?.trim() ?? "";
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const addr = req.socket.remoteAddress ?? "";
  const loopback = addr === "127.0.0.1" || addr === "::1" || addr === "::ffff:127.0.0.1";
  if (!loopback) return null;
  return Number(raw);
}

export function localPreviewEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && /^[1-9]\d*$/.test(process.env.LOCAL_PREVIEW_USER_ID?.trim() ?? "");
}
