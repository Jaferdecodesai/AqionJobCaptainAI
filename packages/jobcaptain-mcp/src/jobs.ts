import fs from 'node:fs';
import path from 'node:path';
import { sha256Hex } from './paths.js';
import type { Arrangement, AtsName, JobRecord, JobSource } from './types.js';
import { collapseSpace } from './text.js';

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'gh_jid',
  'gh_src',
  'gh_jid',
  'lever-source',
  'lever-origin',
  'trk',
  'trackingid',
  'refid',
  'mc_eid',
]);

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    url.hash = '';
    url.hostname = url.hostname.toLowerCase();
    const kept = [...url.searchParams.entries()].filter(
      ([key]) => !TRACKING_PARAMS.has(key.toLowerCase()),
    );
    kept.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    url.search = '';
    for (const [key, param] of kept) url.searchParams.append(key, param);
    let href = url.toString();
    if (href.endsWith('/')) href = href.slice(0, -1);
    return href;
  } catch {
    return collapseSpace(trimmed).toLowerCase();
  }
}

export function dedupeKey(input: {
  url?: string;
  ats?: AtsName;
  boardSlug?: string;
  externalId?: string;
  company?: string;
  title?: string;
  location?: string;
}): string {
  if (input.ats && input.externalId) {
    return `ats:${input.ats}:${(input.boardSlug ?? '').toLowerCase()}:${input.externalId}`;
  }
  const url = input.url ? normalizeUrl(input.url) : '';
  if (url) return `url:${url}`;
  const text = [input.company, input.title, input.location]
    .map((part) => collapseSpace(part ?? '').toLowerCase())
    .join('|');
  return `text:${text}`;
}

export function jobIdFor(key: string): string {
  return `job_${sha256Hex(key).slice(0, 16)}`;
}

export function arrangementFrom(location: string, hints?: {
  remote?: boolean | null;
  hybrid?: boolean | null;
  workplace?: string;
}): Arrangement {
  const workplace = (hints?.workplace ?? '').toLowerCase();
  const loc = location.toLowerCase();
  const hybrid = hints?.hybrid === true || workplace.includes('hybrid') || /\bhybrid\b/.test(loc);
  const remote = hints?.remote === true || workplace === 'remote' || /\bremote\b/.test(loc);
  if (hybrid) return 'hybrid';
  if (remote) return 'remote';
  if (workplace.includes('on-site') || workplace.includes('onsite') || workplace.includes('on site')) {
    return 'onsite';
  }
  if (location.trim()) return 'onsite';
  return 'unknown';
}

export function seniorityFrom(title: string, description: string): string {
  const text = `${title} ${description.slice(0, 600)}`.toLowerCase();
  if (/\bintern(ship)?\b/.test(text)) return 'intern';
  if (/\b(principal|staff)\b/.test(text)) return 'staff';
  if (/\b(senior|sr\.?)\b/.test(text)) return 'senior';
  if (/\b(junior|jr\.?|entry[- ]level|graduate)\b/.test(text)) return 'junior';
  if (/\b(lead|head of|director|manager)\b/.test(text)) return 'lead';
  return 'unspecified';
}

export function salaryFrom(text: string): string {
  const match = text.match(
    /(?:USD|EUR|GBP|AED|SAR|QAR|KWD|\$|€|£)\s?\d[\d,]*(?:\s*[-–]\s*(?:USD|EUR|GBP|AED|SAR|QAR|KWD|\$|€|£)?\s?\d[\d,]*)?(?:\s*(?:\/|per)\s*(?:year|yr|month|hour|annum))?/i,
  );
  return match?.[0]?.replace(/\s+/g, ' ').trim() ?? '';
}

export function blankJob(partial: Omit<JobRecord, 'job_id' | 'dedupe_key' | 'dedupe_status' | 'seen_count' | 'status' | 'first_seen' | 'last_update'> & {
  source: JobSource;
}): JobRecord {
  const now = new Date().toISOString();
  const key = dedupeKey({
    url: partial.url,
    ats: partial.ats,
    boardSlug: partial.board_slug,
    externalId: partial.external_id,
    company: partial.company,
    title: partial.title,
    location: partial.location,
  });
  return {
    ...partial,
    description: partial.description.slice(0, 50_000),
    url: partial.url ? normalizeUrl(partial.url) || partial.url : '',
    job_id: jobIdFor(key),
    dedupe_key: key,
    dedupe_status: 'unique',
    seen_count: 1,
    status: 'new',
    first_seen: now,
    last_update: now,
  };
}

export function updateStoredJob(file: string, jobId: string, patch: Partial<JobRecord>): JobRecord {
  const jobs = readJobs(file);
  const index = jobs.findIndex((job) => job.job_id === jobId);
  const existing = jobs[index];
  if (!existing) throw new Error(`No stored job ${jobId}`);
  const next = { ...existing, ...patch, job_id: existing.job_id, last_update: new Date().toISOString() };
  const copy = jobs.slice();
  copy[index] = next;
  writeJobs(file, copy);
  return next;
}

export function readJobs(file: string): JobRecord[] {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter((line) => line.trim());
  const byId = new Map<string, JobRecord>();
  for (const line of lines) {
    const job = JSON.parse(line) as JobRecord;
    byId.set(job.job_id, job);
  }
  return [...byId.values()];
}

export function writeJobs(file: string, jobs: JobRecord[]): void {
  const body = jobs.map((job) => JSON.stringify(job)).join('\n');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, body.length > 0 ? `${body}\n` : '', 'utf8');
  fs.renameSync(tmp, file);
}

export function upsertJob(jobs: JobRecord[], incoming: JobRecord): { jobs: JobRecord[]; duplicate: boolean; job: JobRecord } {
  const index = jobs.findIndex((job) => job.dedupe_key === incoming.dedupe_key || job.job_id === incoming.job_id);
  if (index === -1) return { jobs: [...jobs, incoming], duplicate: false, job: incoming };
  const existing = jobs[index];
  if (!existing) return { jobs: [...jobs, incoming], duplicate: false, job: incoming };
  const merged: JobRecord = {
    ...existing,
    title: existing.title || incoming.title,
    company: existing.company || incoming.company,
    location: existing.location || incoming.location,
    description: incoming.description.length > existing.description.length ? incoming.description : existing.description,
    salary: existing.salary || incoming.salary,
    url: existing.url || incoming.url,
    contact_email: existing.contact_email || incoming.contact_email,
    poster_name: existing.poster_name || incoming.poster_name,
    poster_profile_url: existing.poster_profile_url || incoming.poster_profile_url,
    seen_count: existing.seen_count + 1,
    last_update: new Date().toISOString(),
  };
  const next = jobs.slice();
  next[index] = merged;
  return { jobs: next, duplicate: true, job: merged };
}
