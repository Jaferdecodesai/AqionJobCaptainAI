import { fetchBoard, filterJobs } from './ats/boards.js';
import { fetchAtsJson, type Fetcher } from './ats/fetch.js';
import {
  ashbyListUrl,
  greenhouseDetailUrl,
  greenhouseListUrl,
  leverListUrl,
  normalizeAshbyJob,
  normalizeGreenhouseJob,
  normalizeLeverJob,
  normalizeSmartRecruitersJob,
  parseAtsUrl,
  smartRecruitersDetailUrl,
  smartRecruitersListUrl,
} from './ats/normalize.js';
import { readYaml } from './fsutil.js';
import { isLinkedInUrl } from './guards.js';
import { ensureHome } from './home.js';
import { arrangementFrom, blankJob, readJobs, salaryFrom, seniorityFrom, upsertJob, writeJobs } from './jobs.js';
import { layout } from './paths.js';
import { allEmails, collapseSpace, firstEmail, firstLinkedInProfile } from './text.js';
import type { BoardsFile, JobRecord } from './types.js';

export interface IngestInput {
  source?: 'paste' | 'url' | 'linkedin_post';
  text?: string;
  url?: string;
  company?: string;
  title?: string;
  location?: string;
}

export interface IngestResult {
  job: JobRecord;
  duplicate: boolean;
  duplicate_of?: string;
  fetched: boolean;
  note?: string;
}

export async function ingestJob(input: IngestInput, options?: { home?: string; fetch?: Fetcher }): Promise<IngestResult> {
  const home = options?.home;
  ensureHome(home);
  const url = input.url?.trim() ?? '';
  if (url && isLinkedInUrl(url)) {
    return storeJob(home, jobFromLinkedInLink(input, url), false, 'LinkedIn URLs are stored as links and are never fetched.');
  }
  if (input.text && containsLinkedInUrl(input.text)) {
    // Pasted text may mention a LinkedIn URL. Keep it. Do not fetch it.
  }
  if (url) {
    const parsed = parseAtsUrl(url);
    if (!parsed) {
      return storeJob(
        home,
        jobFromPaste({ ...input, url, text: input.text ?? '' }),
        false,
        'Only public Greenhouse, Lever, Ashby, and SmartRecruiters URLs are fetched. This URL was stored as a reference.',
      );
    }
    const jobs = await fetchAtsJobs(parsed, input.company, options?.fetch);
    const match = parsed.jobId
      ? jobs.find((job) => job.external_id === parsed.jobId) ?? jobs[0]
      : jobs[0];
    if (!match) throw new Error('The ATS board returned no matching job');
    if (input.text) match.description = input.text.length > match.description.length ? input.text : match.description;
    return storeJob(home, match, true);
  }
  const text = input.text ?? '';
  if (!text.trim() && !input.title) throw new Error('Provide job text or a URL');
  const source = input.source === 'linkedin_post' || looksLikeHiringPost(text) ? 'linkedin_post' : 'paste';
  const job = source === 'linkedin_post' ? jobFromHiringPost(input, text) : jobFromPaste({ ...input, text });
  return storeJob(home, job, false);
}

function storeJob(home: string | undefined, job: JobRecord, fetched: boolean, note?: string): IngestResult {
  const paths = layout(home);
  const existing = readJobs(paths.jobsFile);
  const saved = upsertJob(existing, job);
  writeJobs(paths.jobsFile, saved.jobs);
  return {
    job: saved.job,
    duplicate: saved.duplicate,
    duplicate_of: saved.duplicate ? saved.job.job_id : undefined,
    fetched: fetched && saved.job.fetched,
    note,
  };
}

export async function fetchAtsBoards(options: {
  home?: string;
  fetch?: Fetcher;
  query?: string;
  location?: string;
  remote?: boolean;
  boardIds?: string[];
  limit?: number;
}): Promise<{
  added: JobRecord[];
  duplicates: { job_id: string; title: string; company: string }[];
  errors: { board_id: string; message: string }[];
}> {
  ensureHome(options.home);
  const paths = layout(options.home);
  const file = readYaml<BoardsFile>(paths.boards);
  const selected = (file.boards ?? []).filter((board) => {
    if (options.boardIds && options.boardIds.length > 0) return options.boardIds.includes(board.id);
    return board.enabled !== false;
  });
  const errors: { board_id: string; message: string }[] = [];
  let collected: JobRecord[] = [];
  for (const board of selected) {
    try {
      const jobs = await fetchBoard(board, options.fetch);
      collected = collected.concat(jobs);
    } catch (error) {
      errors.push({
        board_id: board.id,
        message: error instanceof Error ? error.message : 'Board request failed',
      });
    }
  }
  const filtered = filterJobs(collected, {
    query: options.query,
    location: options.location,
    remote: options.remote,
  }).slice(0, options.limit ?? 100);
  let stored = readJobs(paths.jobsFile);
  const added: JobRecord[] = [];
  const duplicates: { job_id: string; title: string; company: string }[] = [];
  for (const job of filtered) {
    const result = upsertJob(stored, job);
    stored = result.jobs;
    if (result.duplicate) duplicates.push({ job_id: result.job.job_id, title: result.job.title, company: result.job.company });
    else added.push(result.job);
  }
  writeJobs(paths.jobsFile, stored);
  return { added, duplicates, errors };
}

async function fetchAtsJobs(
  parsed: NonNullable<ReturnType<typeof parseAtsUrl>>,
  company: string | undefined,
  fetchImpl?: Fetcher,
): Promise<JobRecord[]> {
  const label = company || parsed.slug;
  if (parsed.ats === 'greenhouse') {
    if (parsed.jobId) {
      const raw = (await fetchAtsJson(greenhouseDetailUrl(parsed.slug, parsed.jobId), fetchImpl)) as Parameters<
        typeof normalizeGreenhouseJob
      >[0];
      const job = normalizeGreenhouseJob(raw, label, parsed.slug);
      return job ? [job] : [];
    }
    const list = (await fetchAtsJson(greenhouseListUrl(parsed.slug), fetchImpl)) as {
      jobs?: Parameters<typeof normalizeGreenhouseJob>[0][];
    };
    return (list.jobs ?? [])
      .slice(0, 30)
      .map((item) => normalizeGreenhouseJob(item, label, parsed.slug))
      .filter((job): job is JobRecord => job !== null);
  }
  if (parsed.ats === 'lever') {
    const list = (await fetchAtsJson(leverListUrl(parsed.slug), fetchImpl)) as Parameters<typeof normalizeLeverJob>[0][];
    const jobs = (Array.isArray(list) ? list : [])
      .map((item) => normalizeLeverJob(item, label, parsed.slug))
      .filter((job): job is JobRecord => job !== null);
    return parsed.jobId ? jobs.filter((job) => job.external_id === parsed.jobId || job.url.includes(parsed.jobId ?? '')) : jobs.slice(0, 30);
  }
  if (parsed.ats === 'ashby') {
    const body = (await fetchAtsJson(ashbyListUrl(parsed.slug), fetchImpl)) as {
      jobs?: Parameters<typeof normalizeAshbyJob>[0][];
    };
    const jobs = (body.jobs ?? [])
      .map((item) => normalizeAshbyJob(item, label, parsed.slug))
      .filter((job): job is JobRecord => job !== null);
    return parsed.jobId ? jobs.filter((job) => job.external_id === parsed.jobId) : jobs.slice(0, 30);
  }
  if (parsed.jobId) {
    const detail = (await fetchAtsJson(smartRecruitersDetailUrl(parsed.slug, parsed.jobId), fetchImpl)) as Parameters<
      typeof normalizeSmartRecruitersJob
    >[0];
    const job = normalizeSmartRecruitersJob(detail, label, parsed.slug);
    return job ? [job] : [];
  }
  const list = (await fetchAtsJson(smartRecruitersListUrl(parsed.slug), fetchImpl)) as {
    content?: Parameters<typeof normalizeSmartRecruitersJob>[0][];
  };
  return (list.content ?? [])
    .slice(0, 30)
    .map((item) => normalizeSmartRecruitersJob(item, label, parsed.slug))
    .filter((job): job is JobRecord => job !== null);
}

function jobFromPaste(input: IngestInput & { text: string }): JobRecord {
  const text = input.text ?? '';
  const title = input.title || labeled(text, ['role', 'title', 'position']) || firstHeading(text) || 'Untitled role';
  const company = input.company || labeled(text, ['company', 'employer', 'organisation', 'organization']) || 'Unknown company';
  const location = input.location || labeled(text, ['location', 'city']) || '';
  const description = text.trim();
  return blankJob({
    title: collapseSpace(title),
    company: collapseSpace(company),
    location: collapseSpace(location),
    arrangement: arrangementFrom(location || description),
    seniority: seniorityFrom(title, description),
    salary: salaryFrom(description),
    description,
    url: input.url && !isLinkedInUrl(input.url) ? input.url : input.url || '',
    source: 'paste',
    fetched: false,
    contact_email: firstEmail(description),
    recruiter_emails: allEmails(description),
  });
}

function jobFromLinkedInLink(input: IngestInput, url: string): JobRecord {
  const text = input.text ?? '';
  const base = text.trim() ? jobFromHiringPost(input, text) : jobFromPaste({ ...input, text, url });
  return {
    ...base,
    url,
    source: 'linkedin_link',
    fetched: false,
    poster_profile_url: base.poster_profile_url || (url.includes('/in/') ? url : undefined),
  };
}

function jobFromHiringPost(input: IngestInput, text: string): JobRecord {
  const title = input.title || labeled(text, ['role', 'title', 'position']) || hiringTitle(text) || 'Hiring post';
  const company = input.company || labeled(text, ['company', 'employer']) || hiringCompany(text) || 'Unknown company';
  const location = input.location || labeled(text, ['location', 'city']) || '';
  const profile = firstLinkedInProfile(text);
  return blankJob({
    title: collapseSpace(title),
    company: collapseSpace(company),
    location: collapseSpace(location),
    arrangement: arrangementFrom(`${location}\n${text}`),
    seniority: seniorityFrom(title, text),
    salary: salaryFrom(text),
    description: text.trim(),
    url: profile || (input.url && isLinkedInUrl(input.url) ? input.url : ''),
    source: 'linkedin_post',
    fetched: false,
    contact_email: firstEmail(text),
    recruiter_emails: allEmails(text),
    poster_name: labeled(text, ['poster', 'posted by', 'recruiter', 'contact']),
    poster_profile_url: profile,
  });
}

function containsLinkedInUrl(text: string): boolean {
  return /https?:\/\/(?:[\w.-]+\.)?(?:linkedin\.com|lnkd\.in)\b/i.test(text);
}

function looksLikeHiringPost(text: string): boolean {
  return /we(?:'re| are) hiring|i(?:'m| am) hiring|hiring post|linkedin\.com\/in\//i.test(text);
}

function labeled(text: string, labels: string[]): string | undefined {
  for (const label of labels) {
    const match = text.match(new RegExp(`(?:^|\\n)\\s*${label}\\s*[:\\-]\\s*(.+)`, 'i'));
    if (match?.[1]) return match[1].trim();
  }
  return undefined;
}

function firstHeading(text: string): string | undefined {
  const match = text.match(/^\s*#\s+(.+)$/m);
  return match?.[1]?.trim();
}

function hiringTitle(text: string): string | undefined {
  const match = text.match(/hiring(?:\s+for)?(?:\s+a|\s+an)?\s+([^.\n]{3,80})/i);
  return match?.[1]?.replace(/\s+at\s+.+$/i, '').trim();
}

function hiringCompany(text: string): string | undefined {
  const match = text.match(/\bat\s+([A-Z][A-Za-z0-9&.' -]{1,60})/);
  return match?.[1]?.trim();
}

export function listStoredJobs(options: {
  home?: string;
  status?: string;
  minScore?: number;
  company?: string;
  query?: string;
  limit?: number;
}): JobRecord[] {
  ensureHome(options.home);
  let jobs = readJobs(layout(options.home).jobsFile);
  if (options.status) jobs = jobs.filter((job) => job.status === options.status);
  if (options.minScore !== undefined) jobs = jobs.filter((job) => (job.score ?? 0) >= options.minScore!);
  if (options.company) {
    const company = options.company.toLowerCase();
    jobs = jobs.filter((job) => job.company.toLowerCase().includes(company));
  }
  if (options.query) {
    const query = options.query.toLowerCase();
    jobs = jobs.filter((job) => `${job.title} ${job.company} ${job.location}`.toLowerCase().includes(query));
  }
  return jobs.slice(0, options.limit ?? 50);
}
