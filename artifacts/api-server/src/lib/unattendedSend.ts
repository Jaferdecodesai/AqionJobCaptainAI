/**
 * Opt-in unattended recruiter email. The scheduled scan is the only caller.
 * This module never talks to Resend. It decides, and the caller sends.
 */

export interface UnattendedConfig {
  /** AQION_EMAIL_APPLY_AUTO_SEND. Default false. */
  enabled: boolean;
  /** Successful automatic sends allowed per Gulf-time day. */
  dailyCap: number;
  /** Minimum match score (0–100) required before a send. */
  minScore: number;
}

export interface QueuedApplication {
  id: string;
  matchId: number;
  score: number;
  company: string;
  role: string;
  /** Address found on the posting. Null when the posting has none. */
  recipientEmail: string | null;
}

export interface PriorSend {
  company: string;
  role: string;
}

export type SkipReason =
  | "disabled"
  | "below_threshold"
  | "missing_email"
  | "invalid_email"
  | "duplicate_employer"
  | "duplicate_role"
  | "daily_cap";

export type SendPlan =
  | { action: "send"; application: QueuedApplication }
  | { action: "skip"; application: QueuedApplication; reason: SkipReason };

export interface SendLogEntry {
  at: string;
  outcome: "sent" | "skipped" | "failed";
  reason: string;
  matchId: number;
  company: string;
  role: string;
  to: string | null;
  score: number;
  providerMessageId?: string;
}

const ENABLED = new Set(["1", "true", "yes", "on"]);

export function readUnattendedConfig(env: NodeJS.ProcessEnv, fallbackMinScore = 60): UnattendedConfig {
  const enabled = ENABLED.has((env.AQION_EMAIL_APPLY_AUTO_SEND ?? "").trim().toLowerCase());
  return {
    enabled,
    dailyCap: parseCap(env.AQION_EMAIL_APPLY_DAILY_CAP),
    minScore: parseScore(env.AQION_EMAIL_APPLY_MIN_SCORE, fallbackMinScore),
  };
}

function parseCap(value: string | undefined): number {
  if (value == null || value.trim() === "") return 20;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 500) return 20;
  return n;
}

function parseScore(value: string | undefined, fallback: number): number {
  const fb = clampScore(fallback);
  if (value == null || value.trim() === "") return fb;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 100) return fb;
  return n;
}

function clampScore(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 100) return 60;
  return n;
}

export function isValidRecipientEmail(value: string | null | undefined): boolean {
  if (value == null) return false;
  const email = value.trim();
  if (email.length < 3 || email.length > 254) return false;
  if (/[\s<>()[\]\\,;:"]/.test(email)) return false;
  const at = email.indexOf("@");
  if (at <= 0 || at !== email.lastIndexOf("@")) return false;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!domain.includes(".")) return false;
  if (local.startsWith(".") || local.endsWith(".") || domain.startsWith(".") || domain.endsWith(".")) return false;
  if (local.includes("..") || domain.includes("..")) return false;
  return /^[a-z0-9._%+-]+$/i.test(local) && /^[a-z0-9.-]+$/i.test(domain);
}

const ADDRESS = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

/** First valid address in a public job posting. Never invents one. */
export function findRecipientEmail(text: string | null | undefined): string | null {
  if (!text) return null;
  for (const match of text.match(ADDRESS) ?? []) {
    const email = match.trim().toLowerCase();
    if (isValidRecipientEmail(email)) return email;
  }
  return null;
}

function norm(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Walk the queue in the order given (highest score first). A send claims that
 * employer and that role. Later rows with the same employer or the same role
 * are skipped. The cap counts planned sends plus sends already made today.
 */
export function planUnattendedSends(input: {
  config: UnattendedConfig;
  queued: QueuedApplication[];
  sentToday: number;
  alreadySent: PriorSend[];
}): SendPlan[] {
  const cap = Number.isFinite(input.config.dailyCap) ? Math.max(0, Math.floor(input.config.dailyCap)) : 0;
  const already = Math.max(0, Math.floor(input.sentToday) || 0);
  let budget = Math.max(0, cap - already);
  const employers = new Set(input.alreadySent.map((row) => norm(row.company)).filter(Boolean));
  const roles = new Set(input.alreadySent.map((row) => norm(row.role)).filter(Boolean));
  const plans: SendPlan[] = [];

  for (const application of input.queued) {
    if (!input.config.enabled) {
      plans.push({ action: "skip", application, reason: "disabled" });
      continue;
    }
    if (application.score < input.config.minScore) {
      plans.push({ action: "skip", application, reason: "below_threshold" });
      continue;
    }
    const email = application.recipientEmail?.trim() ?? "";
    if (!email) {
      plans.push({ action: "skip", application, reason: "missing_email" });
      continue;
    }
    if (!isValidRecipientEmail(email)) {
      plans.push({ action: "skip", application, reason: "invalid_email" });
      continue;
    }
    const company = norm(application.company);
    const role = norm(application.role);
    if (company && employers.has(company)) {
      plans.push({ action: "skip", application, reason: "duplicate_employer" });
      continue;
    }
    if (role && roles.has(role)) {
      plans.push({ action: "skip", application, reason: "duplicate_role" });
      continue;
    }
    if (budget <= 0) {
      plans.push({ action: "skip", application, reason: "daily_cap" });
      continue;
    }
    budget -= 1;
    if (company) employers.add(company);
    if (role) roles.add(role);
    plans.push({ action: "send", application });
  }
  return plans;
}

export function publicSendError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Send failed";
  return raw.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
}

export function formatSendLog(entry: SendLogEntry): string {
  const { at, outcome, reason, matchId, company, role, to, score, providerMessageId } = entry;
  return JSON.stringify({ at, outcome, reason, matchId, company, role, to, score, providerMessageId });
}

export async function applyUnattendedQueue(input: {
  config: UnattendedConfig;
  queued: QueuedApplication[];
  sentToday: number;
  alreadySent: PriorSend[];
  send: (application: QueuedApplication) => Promise<{ id: string }>;
  now?: Date;
}): Promise<SendLogEntry[]> {
  const plans = planUnattendedSends(input);
  const at = (input.now ?? new Date()).toISOString();
  const entries: SendLogEntry[] = [];
  for (const plan of plans) {
    const base = {
      at,
      matchId: plan.application.matchId,
      company: plan.application.company,
      role: plan.application.role,
      to: isValidRecipientEmail(plan.application.recipientEmail) ? plan.application.recipientEmail!.trim().toLowerCase() : null,
      score: plan.application.score,
    };
    if (plan.action === "skip") {
      entries.push({ ...base, outcome: "skipped", reason: plan.reason });
      continue;
    }
    try {
      const sent = await input.send(plan.application);
      entries.push({ ...base, outcome: "sent", reason: "sent", providerMessageId: sent.id });
    } catch (err) {
      entries.push({ ...base, outcome: "failed", reason: publicSendError(err) });
    }
  }
  return entries;
}

/** Midnight at the start of the current Gulf day, as a UTC Date. */
export function gulfDayStart(now = new Date()): Date {
  const gulf = new Date(now.getTime() + 4 * 3600_000);
  gulf.setUTCHours(0, 0, 0, 0);
  return new Date(gulf.getTime() - 4 * 3600_000);
}
