import { isUaeLocation } from "./sources";
import { isLowFitOutreach } from "./fitGate";

/** Public LinkedIn feed posts only. The Jobs tab is a different product. */
const POST_PATH = /^\/(?:posts\/|feed\/update\/)/i;

const HIRING =
  /\b(we(?:'re| are|’re) hiring|now hiring|#hiring|(?:is|are) hiring|hiring (?:a|an|for)\b|send (?:your |a )?cv\b|send (?:your |a )?resume\b|join our team|open roles?|vacancies|vacancy|apply now)\b/i;

const SEEKER =
  /\b(open to work|#opentowork|i(?:'m| am) looking for|looking for (?:a |an )?(?:new )?job|seeking (?:a )?(?:new )?(?:role|opportunit)|job seeker)\b/i;

const NOT_HIRING = /\b(not hiring|no longer hiring|hiring freeze)\b/i;

const ELSEWHERE =
  /\b(london|united kingdom|\buk\b|united states|\busa\b|new york|singapore|berlin|paris|riyadh|doha)\b/i;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const PLACES: ReadonlyArray<readonly [string, string]> = [
  ["abu dhabi", "Abu Dhabi"],
  ["dubai", "Dubai"],
  ["sharjah", "Sharjah"],
  ["ajman", "Ajman"],
  ["ras al khaimah", "Ras Al Khaimah"],
  ["fujairah", "Fujairah"],
  ["umm al quwain", "Umm Al Quwain"],
  ["united arab emirates", "United Arab Emirates"],
  ["uae", "UAE"],
];

export const DISCOVERY_DISABLED_MESSAGE =
  "LinkedIn hiring-post search is turned off. Set BRIGHT_DATA_API_TOKEN and BRIGHT_DATA_SERP_ZONE on the server. JobCaptain searches public posts only and does not use your LinkedIn login.";

export const FIXTURE_DISCOVERY_MESSAGE = "Fixture data. Not a live LinkedIn search.";

export const MAX_DISCOVERED_POSTS = 5;
const MAX_QUERIES = 9;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_PASTE_CHARS = 40;

export class DiscoveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscoveryError";
  }
}

export interface RawLinkedInPost {
  url: string;
  title?: string | null;
  text: string;
  authorName?: string | null;
  postedAt?: string | null;
}

export interface DiscoveredHiringPost {
  posterName: string | null;
  company: string | null;
  role: string | null;
  location: string | null;
  url: string;
  postedAt: string | null;
  contactEmail: string | null;
  text: string;
}

export interface FitJudgement {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
}

export interface ScoredHiringPost extends DiscoveredHiringPost {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  lowFit: boolean;
}

export interface OverlapRequirement {
  skill: string;
  requirement: string;
  type: "must" | "nice";
  status: "met" | "partial" | "gap";
  evidence: string | null;
}

export interface LinkedInPostsProvider {
  readonly id: "brightdata" | "fixture";
  search(input: { query: string; since: Date }): Promise<RawLinkedInPost[]>;
}

export interface DiscoveryAvailability {
  enabled: boolean;
  message: string | null;
  provider: LinkedInPostsProvider | null;
}

function cleanTerm(value: string): string {
  return value
    .replace(/["'\n\r]/g, " ")
    .replace(/\bsite:\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

/** Queries a provider may run. Every query is locked to linkedin.com/posts. */
export function buildDiscoveryQueries(roles: string[], locations: string[]): string[] {
  const cleanRoles = unique(roles.map(cleanTerm).filter(Boolean)).slice(0, 3);
  const places = unique(locations.map(cleanTerm).filter(Boolean)).slice(0, 2);
  const where = places.length ? places : ["UAE"];
  const queries: string[] = [];
  for (const role of cleanRoles) {
    for (const place of where) queries.push(`hiring ${role} ${place}`);
    queries.push(`#hiring UAE ${role}`);
    queries.push(`"send CV to" ${role} ${where[0]}`);
  }
  return unique(queries.map((q) => `${q} site:linkedin.com/posts`)).slice(0, MAX_QUERIES);
}

export function canonicalPostUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  if (host !== "linkedin.com" && !host.endsWith(".linkedin.com")) return null;
  if (url.pathname.toLowerCase().startsWith("/jobs")) return null;
  if (!POST_PATH.test(url.pathname)) return null;
  url.hash = "";
  url.search = "";
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) url.pathname = url.pathname.slice(0, -1);
  return url.toString();
}

export function parsePostedAt(value: string | null | undefined, now: Date): Date | null {
  if (!value) return null;
  const t = value.trim();
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) {
    const abs = Date.parse(t);
    if (!Number.isNaN(abs)) return new Date(abs);
  }
  const rel = t.toLowerCase().match(/^(\d+)\s+(minute|hour|day|week)s?\s+ago$/);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2];
    const ms = unit === "minute" ? 60_000 : unit === "hour" ? 3_600_000 : unit === "day" ? 86_400_000 : WEEK_MS;
    return new Date(now.getTime() - n * ms);
  }
  if (t.toLowerCase() === "yesterday") return new Date(now.getTime() - 86_400_000);
  if (t.toLowerCase() === "today") return now;
  return null;
}

function withinWeek(postedAt: Date | null, now: Date): boolean {
  if (!postedAt) return true;
  return postedAt.getTime() >= now.getTime() - WEEK_MS && postedAt.getTime() <= now.getTime() + 60_000;
}

function contactEmail(text: string): string | null {
  const found = text.match(EMAIL_RE) ?? [];
  for (const email of found) {
    if (/@linkedin\.com$/i.test(email)) continue;
    if (/^noreply@/i.test(email)) continue;
    return email;
  }
  return null;
}

function placeIn(text: string): string | null {
  const hay = text.toLowerCase();
  for (const [needle, label] of PLACES) {
    if (needle === "uae" ? /\buae\b/.test(hay) : hay.includes(needle)) return label;
  }
  return null;
}

function clip(value: string | null, max: number): string | null {
  const t = value?.replace(/\s+/g, " ").trim() ?? "";
  return t ? t.slice(0, max) : null;
}

function roleFrom(text: string): string | null {
  const match = text.match(/\bhiring (?:a |an |for )?(?:our )?(?:new )?([A-Z][^.,\n]{2,80})/);
  if (!match) return null;
  return clip(match[1].split(/\s+(?:in|at|for|with|who|to)\b/)[0] ?? "", 120);
}

function companyFrom(text: string): string | null {
  for (const line of text.split("\n")) {
    const hiring = line.match(/^(.*?)\s+is hiring\b/);
    if (!hiring) continue;
    const words = hiring[1].trim().split(/\s+/).filter(Boolean);
    const company: string[] = [];
    for (let i = words.length - 1; i >= 0 && company.length < 4; i -= 1) {
      if (!/^[A-Z0-9][\w&.'’\-]*$/.test(words[i])) break;
      company.unshift(words[i]);
    }
    if (company.length) return clip(company.join(" "), 120);
  }
  const at = text.match(/\b(?:at|@)\s+([A-Z][\w&.'’\-]*(?:\s+[A-Z][\w&.'’\-]*){0,3})/);
  return at ? clip(at[1], 120) : null;
}

function posterFrom(title: string, authorName: string | null | undefined): string | null {
  const given = clip(authorName ?? null, 120);
  if (given) return given;
  const match = title.match(/^(.{2,80}?)\s+on LinkedIn\b/i);
  return match ? clip(match[1], 120) : null;
}

export function isHiringPostText(text: string): boolean {
  if (SEEKER.test(text) || NOT_HIRING.test(text)) return false;
  return HIRING.test(text);
}

/** Keep hiring posts from the last 7 days, one row per post URL. */
export function selectHiringPosts(rawPosts: readonly RawLinkedInPost[], now = new Date()): DiscoveredHiringPost[] {
  const seen = new Set<string>();
  const kept: DiscoveredHiringPost[] = [];
  for (const raw of rawPosts) {
    const url = canonicalPostUrl(raw.url ?? "");
    if (!url || seen.has(url)) continue;
    const title = raw.title?.trim() ?? "";
    const body = raw.text?.trim() ?? "";
    const combined = [title, body].filter(Boolean).join("\n\n");
    if (combined.length < MIN_PASTE_CHARS) continue;
    if (!isHiringPostText(combined)) continue;
    const posted = parsePostedAt(raw.postedAt, now);
    if (!withinWeek(posted, now)) continue;
    const location = placeIn(combined);
    if (!location && ELSEWHERE.test(combined) && !isUaeLocation(combined)) continue;
    if (location && !isUaeLocation(location)) continue;
    seen.add(url);
    kept.push({
      posterName: posterFrom(title, raw.authorName),
      company: companyFrom(combined),
      role: roleFrom(combined),
      location,
      url,
      postedAt: posted ? posted.toISOString() : null,
      contactEmail: contactEmail(combined),
      text: combined.slice(0, 20000),
    });
  }
  kept.sort((a, b) => {
    if (a.postedAt && b.postedAt) return b.postedAt.localeCompare(a.postedAt);
    if (a.postedAt) return -1;
    if (b.postedAt) return 1;
    return 0;
  });
  return kept.slice(0, MAX_DISCOVERED_POSTS);
}

export function applyFitScores(
  posts: readonly DiscoveredHiringPost[],
  judgements: readonly FitJudgement[],
): ScoredHiringPost[] {
  if (posts.length !== judgements.length) {
    throw new DiscoveryError("Score count does not match posts.");
  }
  return posts.map((post, i) => {
    const judgement = judgements[i];
    const score = Math.max(1, Math.min(100, Math.round(judgement.score)));
    return {
      ...post,
      score,
      verdict: judgement.verdict,
      strengths: judgement.strengths.slice(0, 3),
      gaps: judgement.gaps.slice(0, 3),
      lowFit: isLowFitOutreach(score, 100),
    };
  });
}

/** Requirements the existing rubric can score without a model call. Used for fixture posts. */
export function requirementsFromCvOverlap(text: string, skills: readonly string[]): OverlapRequirement[] {
  const hay = text.toLowerCase();
  const uniqueSkills = unique(skills.map((s) => s.trim()).filter((s) => s.length > 2)).slice(0, 12);
  if (!uniqueSkills.length) {
    return [
      {
        skill: "CV skills",
        requirement: "A skill from the CV appears in the post",
        type: "must",
        status: "gap",
        evidence: null,
      },
    ];
  }
  return uniqueSkills.map((skill) => {
    const met = hay.includes(skill.toLowerCase());
    return {
      skill: skill.slice(0, 60),
      requirement: skill.slice(0, 300),
      type: "must" as const,
      status: met ? ("met" as const) : ("gap" as const),
      evidence: met ? `CV lists ${skill}` : null,
    };
  });
}

type ScoreFn = (
  reqs: OverlapRequirement[],
  flags: { levelAbove: string | null; overqualified: string | null; matchesInterest: string | null; conflicts: string[] },
) => { score: number };

const EMPTY_FLAGS = { levelAbove: null, overqualified: null, matchesInterest: null, conflicts: [] as string[] };

export function judgementsFromOverlap(
  posts: readonly DiscoveredHiringPost[],
  skills: readonly string[],
  compute: ScoreFn,
): FitJudgement[] {
  return posts.map((post) => {
    const reqs = requirementsFromCvOverlap(post.text, skills);
    const { score } = compute(reqs, EMPTY_FLAGS);
    const lowFit = isLowFitOutreach(score, 100);
    const matched = reqs.filter((r) => r.status === "met").map((r) => r.skill);
    const missing = reqs.filter((r) => r.status === "gap").map((r) => r.skill);
    return {
      score,
      verdict: lowFit
        ? "Little of this post shows up on your CV."
        : "Your CV lines up with what this post asks for.",
      strengths: matched.slice(0, 3),
      gaps: missing.slice(0, 3),
    };
  });
}

export async function discoverHiringPosts(input: {
  roles: string[];
  locations: string[];
  provider: LinkedInPostsProvider;
  now?: Date;
}): Promise<DiscoveredHiringPost[]> {
  const now = input.now ?? new Date();
  const since = new Date(now.getTime() - WEEK_MS);
  const queries = buildDiscoveryQueries(input.roles, input.locations);
  if (!queries.length) return [];
  const raw: RawLinkedInPost[] = [];
  let failures = 0;
  for (const query of queries) {
    try {
      const rows = await input.provider.search({ query, since });
      if (Array.isArray(rows)) raw.push(...rows);
    } catch {
      failures += 1;
    }
  }
  if (!raw.length && failures === queries.length) {
    throw new DiscoveryError("LinkedIn post search failed. Nothing was saved.");
  }
  return selectHiringPosts(raw, now);
}

/** What the paste-a-post endpoint already accepts. */
export function pasteInputForPost(post: DiscoveredHiringPost): { kind: "hiring_post"; text: string; url: string } {
  return { kind: "hiring_post", text: post.text, url: post.url };
}

function readOrganic(payload: unknown): RawLinkedInPost[] {
  const root = unwrap(payload);
  const organic = Array.isArray(root.organic)
    ? root.organic
    : Array.isArray(root.organic_results)
      ? root.organic_results
      : [];
  const posts: RawLinkedInPost[] = [];
  for (const item of organic) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const url = typeof row.link === "string" ? row.link : typeof row.url === "string" ? row.url : "";
    const title = typeof row.title === "string" ? row.title : "";
    const description =
      typeof row.description === "string" ? row.description : typeof row.snippet === "string" ? row.snippet : "";
    const postedAt =
      typeof row.date === "string" ? row.date : typeof row.date_utc === "string" ? row.date_utc : null;
    if (!url || !canonicalPostUrl(url)) continue;
    posts.push({ url, title, text: description, postedAt });
  }
  return posts;
}

function unwrap(payload: unknown): Record<string, unknown> {
  if (typeof payload === "string") {
    try {
      return unwrap(JSON.parse(payload));
    } catch {
      throw new DiscoveryError("LinkedIn search returned an unexpected response.");
    }
  }
  if (!payload || typeof payload !== "object") {
    throw new DiscoveryError("LinkedIn search returned an unexpected response.");
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.body === "string") return unwrap(record.body);
  return record;
}

export function createBrightDataProvider(options: {
  token: string;
  zone: string;
  fetchImpl?: typeof fetch;
}): LinkedInPostsProvider {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    id: "brightdata",
    async search({ query }) {
      const locked = query.includes("site:linkedin.com/posts") ? query : `${query} site:linkedin.com/posts`;
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(locked)}&tbs=${encodeURIComponent("qdr:w")}&num=10&hl=en&brd_json=1`;
      if (!searchUrl.includes("site%3Alinkedin.com%2Fposts") || !searchUrl.includes("tbs=qdr%3Aw")) {
        throw new DiscoveryError("LinkedIn post search was not restricted to recent posts.");
      }
      let response: Response;
      try {
        response = await fetchImpl("https://api.brightdata.com/request", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${options.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ zone: options.zone, url: searchUrl, format: "raw" }),
          signal: AbortSignal.timeout(20_000),
        });
      } catch {
        throw new DiscoveryError("LinkedIn post search failed. Nothing was saved.");
      }
      if (!response.ok) {
        throw new DiscoveryError("LinkedIn post search was rejected. Check BRIGHT_DATA_API_TOKEN and BRIGHT_DATA_SERP_ZONE.");
      }
      const rawBody = await response.text();
      let body: unknown = rawBody;
      try {
        body = JSON.parse(rawBody);
      } catch {
        body = rawBody;
      }
      return readOrganic(body);
    },
  };
}

export function createFixtureProvider(posts: readonly RawLinkedInPost[]): LinkedInPostsProvider {
  return {
    id: "fixture",
    async search() {
      return posts.map((post) => ({ ...post }));
    },
  };
}

export function linkedInPostsProvider(
  env: NodeJS.ProcessEnv = process.env,
  fixturePosts: readonly RawLinkedInPost[] = [],
): DiscoveryAvailability {
  const wantsFixture = env.LINKEDIN_POSTS_PROVIDER?.trim().toLowerCase() === "fixture";
  if (wantsFixture && env.NODE_ENV !== "production") {
    return { enabled: true, message: FIXTURE_DISCOVERY_MESSAGE, provider: createFixtureProvider(fixturePosts) };
  }
  const token = env.BRIGHT_DATA_API_TOKEN?.trim() ?? "";
  const zone = env.BRIGHT_DATA_SERP_ZONE?.trim() ?? "";
  if (!token || !zone) {
    return { enabled: false, message: DISCOVERY_DISABLED_MESSAGE, provider: null };
  }
  return { enabled: true, message: null, provider: createBrightDataProvider({ token, zone }) };
}
