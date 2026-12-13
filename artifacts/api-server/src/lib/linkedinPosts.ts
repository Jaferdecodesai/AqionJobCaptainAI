/**
 * LinkedIn hiring posts found on the 09:00 and 18:00 Gulf-time scan.
 * Email-me is the recommended path: Resend emails the user, who sends the DM.
 * Auto-DM is off unless AQION_LINKEDIN_AUTO_DM is set, and never exceeds 5 a day.
 * This module does not call LinkedIn or Resend.
 */

export const LINKEDIN_DM_HARD_CAP = 5;

export const LINKEDIN_AUTO_DM_WARNING =
  "AQION_LINKEDIN_AUTO_DM sends messages from the user's own LinkedIn session. Automated DMs can restrict or ban that account under LinkedIn's terms. Leave it off unless that person truly has no time to send the messages. Prefer AQION_LINKEDIN_EMAIL_ME, which only emails them the post and a draft DM to send themselves.";

const ENABLED = new Set(["1", "true", "yes", "on"]);
const DISABLED = new Set(["0", "false", "no", "off"]);

export interface LinkedInConfig {
  /** AQION_LINKEDIN_LI_AT is set. The value itself is never stored here. */
  configured: boolean;
  /** Email the user a draft DM. On when LinkedIn is configured, unless explicitly disabled. */
  emailMe: boolean;
  /** DM the poster. Off unless explicitly enabled. */
  autoDm: boolean;
  /** 0–5. Values above 5 are clamped. Default 5. */
  dmDailyCap: number;
  minScore: number;
}

export interface LinkedInPost {
  postId: string;
  postUrl: string;
  posterId: string;
  posterProfileUrl: string;
  role: string;
  company: string;
  score: number;
}

export interface LinkedInMemory {
  emailedPostIds: string[];
  dmedPostIds: string[];
  dmedPosterIds: string[];
}

export type LinkedInAction =
  | { action: "email"; post: LinkedInPost }
  | { action: "dm"; post: LinkedInPost }
  | { action: "dry_run"; post: LinkedInPost; reason: "missing_credentials" }
  | { action: "skip"; post: LinkedInPost; channel: "email" | "dm"; reason: string };

export interface LinkedInLogEntry {
  at: string;
  outcome: "sent" | "skipped" | "dry_run" | "failed";
  channel: "email" | "dm";
  reason: string;
  postId: string;
  posterId: string;
  role: string;
  company: string;
}

export function readLinkedInConfig(env: NodeJS.ProcessEnv, fallbackMinScore = 60): LinkedInConfig {
  const configured = Boolean(env.AQION_LINKEDIN_LI_AT?.trim());
  return {
    configured,
    emailMe: readEmailMe(env.AQION_LINKEDIN_EMAIL_ME, configured),
    autoDm: ENABLED.has((env.AQION_LINKEDIN_AUTO_DM ?? "").trim().toLowerCase()),
    dmDailyCap: parseDmCap(env.AQION_LINKEDIN_DM_DAILY_CAP),
    minScore: parseScore(env.AQION_LINKEDIN_MIN_SCORE, fallbackMinScore),
  };
}

function readEmailMe(value: string | undefined, configured: boolean): boolean {
  const raw = (value ?? "").trim().toLowerCase();
  if (ENABLED.has(raw)) return true;
  if (DISABLED.has(raw)) return false;
  return configured;
}

/** Default 5. Anything above the hard cap becomes 5. A lower non-negative integer is kept. */
export function parseDmCap(value: string | undefined): number {
  if (value == null || value.trim() === "") return LINKEDIN_DM_HARD_CAP;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) return LINKEDIN_DM_HARD_CAP;
  return Math.min(n, LINKEDIN_DM_HARD_CAP);
}

function parseScore(value: string | undefined, fallback: number): number {
  const fb = Number.isInteger(fallback) && fallback >= 0 && fallback <= 100 ? fallback : 60;
  if (value == null || value.trim() === "") return fb;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 100) return fb;
  return n;
}

export function suggestedDm(role: string, company: string): string {
  const title = role.trim() || "the role";
  const where = company.trim() ? ` at ${company.trim()}` : "";
  return `Hi — I saw your post about ${title}${where}. I would like to be considered and can send a CV that only lists experience I actually have. Would you be open to a short note?`;
}

export function scoreLinkedInPost(text: string, targets: string[]): number {
  const hay = text.toLowerCase();
  let best = 0;
  for (const target of targets) {
    const tokens = target
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((token) => token.length > 2);
    if (!tokens.length) continue;
    const hits = tokens.filter((token) => hay.includes(token)).length;
    best = Math.max(best, Math.round((hits / tokens.length) * 100));
  }
  return best;
}

function norm(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Highest score first, in the order given. Email-me dedupes per post.
 * Auto-DM dedupes per post and per poster, then stops at the daily cap.
 * With auto-DM on but no session, the action is dry-run and nothing is sent.
 */
export function planLinkedInActions(input: {
  config: LinkedInConfig;
  posts: LinkedInPost[];
  sentToday: number;
  memory: LinkedInMemory;
}): LinkedInAction[] {
  const cap = Math.min(Math.max(0, Math.floor(input.config.dmDailyCap) || 0), LINKEDIN_DM_HARD_CAP);
  let budget = Math.max(0, cap - Math.max(0, Math.floor(input.sentToday) || 0));
  const emailed = new Set(input.memory.emailedPostIds.map(norm));
  const dmedPosts = new Set(input.memory.dmedPostIds.map(norm));
  const dmedPosters = new Set(input.memory.dmedPosterIds.map(norm));
  const actions: LinkedInAction[] = [];

  for (const post of input.posts) {
    const postId = norm(post.postId);
    const posterId = norm(post.posterId);
    if (!postId) continue;
    if (input.config.emailMe) {
      if (post.score < input.config.minScore) {
        actions.push({ action: "skip", post, channel: "email", reason: "below_threshold" });
      } else if (emailed.has(postId)) {
        actions.push({ action: "skip", post, channel: "email", reason: "duplicate_post" });
      } else {
        emailed.add(postId);
        actions.push({ action: "email", post });
      }
    }
    if (!input.config.autoDm) continue;
    if (post.score < input.config.minScore) {
      actions.push({ action: "skip", post, channel: "dm", reason: "below_threshold" });
      continue;
    }
    if (!input.config.configured) {
      actions.push({ action: "dry_run", post, reason: "missing_credentials" });
      continue;
    }
    if (dmedPosts.has(postId)) {
      actions.push({ action: "skip", post, channel: "dm", reason: "duplicate_post" });
      continue;
    }
    if (posterId && dmedPosters.has(posterId)) {
      actions.push({ action: "skip", post, channel: "dm", reason: "duplicate_poster" });
      continue;
    }
    if (budget <= 0) {
      actions.push({ action: "skip", post, channel: "dm", reason: "daily_cap" });
      continue;
    }
    budget -= 1;
    dmedPosts.add(postId);
    if (posterId) dmedPosters.add(posterId);
    actions.push({ action: "dm", post });
  }
  return actions;
}

export function redactSecrets(text: string, secrets: string[]): string {
  let out = text.replace(/[\r\n]+/g, " ");
  for (const secret of secrets) {
    const trimmed = secret.trim();
    if (trimmed.length >= 6) out = out.split(trimmed).join("[redacted]");
  }
  return out.replace(/\s+/g, " ").trim().slice(0, 180);
}

export function formatLinkedInLog(entry: LinkedInLogEntry): string {
  const { at, outcome, channel, reason, postId, posterId, role, company } = entry;
  return JSON.stringify({ at, outcome, channel, reason, postId, posterId, role, company });
}

/** Pull post and profile URLs out of a LinkedIn search payload. No network. */
export function parseLinkedInSearchPayload(body: unknown): Array<Omit<LinkedInPost, "score">> {
  const found: Array<Omit<LinkedInPost, "score">> = [];
  const seen = new Set<string>();
  walk(body, 0, (node) => {
    const postUrl = directUrl(node, /linkedin\.com\/(posts|feed\/update)\//i);
    if (!postUrl || seen.has(postUrl)) return;
    const blob = collectText(node);
    const profileUrl = blob.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s"']+/i)?.[0]?.split("?")[0] ?? "";
    const role = guessRole(blob);
    const company = companyFrom(blob);
    const postId = idFrom(postUrl);
    const posterId = profileUrl ? idFrom(profileUrl) : "";
    if (!postId) return;
    seen.add(postUrl);
    found.push({
      postId,
      postUrl,
      posterId: posterId || postId,
      posterProfileUrl: profileUrl,
      role: role || "Open role",
      company,
    });
  });
  return found;
}

function directUrl(node: unknown, pattern: RegExp): string | null {
  if (!node || typeof node !== "object" || Array.isArray(node)) return null;
  for (const value of Object.values(node as Record<string, unknown>)) {
    if (typeof value === "string" && pattern.test(value) && /^https?:\/\//i.test(value)) return value.split("?")[0];
  }
  return null;
}

function collectText(node: unknown, depth = 0): string {
  if (depth > 6 || node == null) return "";
  if (typeof node === "string") return node;
  if (typeof node !== "object") return "";
  return Object.values(node as Record<string, unknown>)
    .map((value) => collectText(value, depth + 1))
    .join(" ");
}

function companyFrom(text: string): string {
  const match = text.match(/\bat\s+([A-Z][\w&.' -]{1,60})/);
  return match?.[1]?.trim() ?? "";
}

function idFrom(url: string): string {
  try {
    const path = new URL(url).pathname.replace(/\/+$/, "");
    const last = path.split("/").filter(Boolean).pop() ?? "";
    return last.slice(0, 200);
  } catch {
    return "";
  }
}

function guessRole(text: string): string {
  const match = text.match(/\b(?:hiring|looking for|seeking)\s+(?:an?\s+)?([^.\n]{3,80})/i);
  return match?.[1]?.trim() ?? "";
}

function walk(node: unknown, depth: number, visit: (value: unknown) => void): void {
  if (depth > 8 || node == null) return;
  visit(node);
  if (Array.isArray(node)) {
    for (const item of node) walk(item, depth + 1, visit);
    return;
  }
  if (typeof node === "object") {
    for (const value of Object.values(node as Record<string, unknown>)) walk(value, depth + 1, visit);
  }
}
