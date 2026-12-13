import { logger } from "./logger";

/** Automatic sending goes through the project's Resend connection (Replit
 * integration). Credentials are fetched at send time and never cached for
 * longer than a minute, so connecting or rotating the key needs no restart. */

interface ResendCreds {
  apiKey: string;
  fromEmail: string;
}

let cache: { at: number; creds: ResendCreds | null } | null = null;

async function loadCreds(): Promise<ResendCreds | null> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();
  if (apiKey && fromEmail) return { apiKey, fromEmail };
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const token = process.env.REPL_IDENTITY
    ? `repl ${process.env.REPL_IDENTITY}`
    : process.env.WEB_REPL_RENEWAL
      ? `depl ${process.env.WEB_REPL_RENEWAL}`
      : null;
  if (!hostname || !token) return null;
  const res = await fetch(
    `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=resend`,
    { headers: { Accept: "application/json", X_REPLIT_TOKEN: token } },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { items?: { settings?: Record<string, unknown> }[] };
  const s = data.items?.[0]?.settings;
  const connectorKey = typeof s?.api_key === "string" ? s.api_key : null;
  const connectorFrom = typeof s?.from_email === "string" ? s.from_email : null;
  return connectorKey && connectorFrom ? { apiKey: connectorKey, fromEmail: connectorFrom } : null;
}

async function getCreds(): Promise<ResendCreds | null> {
  if (cache && Date.now() - cache.at < 60_000) return cache.creds;
  let creds: ResendCreds | null = null;
  try {
    creds = await loadCreds();
  } catch (err) {
    logger.warn({ err }, "Could not load Resend connection");
  }
  cache = { at: Date.now(), creds };
  return creds;
}

export async function autoSendAvailable(): Promise<boolean> {
  return (await getCreds()) !== null;
}

export class MailerUnavailableError extends Error {
  constructor() {
    super("Automatic sending isn't switched on yet. Send it from your own email instead.");
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Strip CR/LF and angle brackets so a name can never inject headers. */
const headerSafe = (s: string) => s.replace(/[\r\n<>"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

/** A short notice to the user. No attachment. Credentials stay in the Resend request only. */
export async function sendUserNotice(input: {
  idempotencyKey: string;
  to: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> {
  const creds = await getCreds();
  if (!creds) throw new MailerUnavailableError();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(45_000),
    headers: {
      Authorization: `Bearer ${creds.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": input.idempotencyKey,
    },
    body: JSON.stringify({
      from: `AqionJobCaptainAI <${creds.fromEmail}>`,
      to: [input.to],
      subject: headerSafe(input.subject),
      text: input.body,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok || !data.id) {
    logger.error({ status: res.status }, "Resend notice failed");
    throw new Error(data.message ? `The email service refused it: ${data.message}` : "The email service did not accept the email.");
  }
  return { id: data.id };
}

export async function sendRecruiterEmail(input: {
  idempotencyKey: string;
  to: string;
  fromName: string;
  replyTo: string | null;
  subject: string;
  body: string;
  attachmentName: string;
  attachment: Uint8Array;
}): Promise<{ id: string }> {
  const creds = await getCreds();
  if (!creds) throw new MailerUnavailableError();
  const footer = `\n\n--\nSent with AqionJobCaptainAI on behalf of ${input.fromName}.${input.replyTo ? ` Reply to this email to reach ${input.fromName} directly.` : ""}`;
  const text = input.body + footer;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#18181a">${input.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("")}<p style="margin:20px 0 0;font-size:12px;color:#8a8a90">${esc(footer.replace(/^\s*--\s*/, ""))}</p></div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(45_000),
    headers: {
      Authorization: `Bearer ${creds.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": input.idempotencyKey,
    },
    body: JSON.stringify({
      from: `${headerSafe(input.fromName)} via AqionJobCaptainAI <${creds.fromEmail}>`,
      to: [input.to],
      reply_to: input.replyTo ?? undefined,
      subject: headerSafe(input.subject),
      text,
      html,
      attachments: [{ filename: input.attachmentName, content: Buffer.from(input.attachment).toString("base64") }],
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok || !data.id) {
    logger.error({ status: res.status, message: data.message }, "Resend send failed");
    throw new Error(data.message ? `The email service refused it: ${data.message}` : "The email service did not accept the email.");
  }
  return { id: data.id };
}
