import type { AtsName, JobRecord } from '../types.js';
import { stripHtml, collapseSpace, firstEmail } from '../text.js';
import { arrangementFrom, blankJob, salaryFrom, seniorityFrom } from '../jobs.js';

export interface ParsedAtsUrl {
  ats: AtsName;
  slug: string;
  jobId?: string;
}

export function parseAtsUrl(value: string): ParsedAtsUrl | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);

  if (host === 'boards-api.greenhouse.io') {
    if (parts[0] === 'v1' && parts[1] === 'boards' && parts[2]) {
      const jobId = parts[3] === 'jobs' ? parts[4] : undefined;
      return { ats: 'greenhouse', slug: parts[2], jobId };
    }
  }
  if (host === 'boards.greenhouse.io' || host === 'job-boards.greenhouse.io') {
    const slug = parts[0];
    if (!slug) return null;
    const jobsIndex = parts.indexOf('jobs');
    return { ats: 'greenhouse', slug, jobId: jobsIndex >= 0 ? parts[jobsIndex + 1] : undefined };
  }
  if (host === 'api.lever.co') {
    const slug = parts[2];
    if (parts[0] === 'v0' && parts[1] === 'postings' && slug) {
      return { ats: 'lever', slug, jobId: parts[3] };
    }
  }
  if (host === 'jobs.lever.co') {
    const slug = parts[0];
    if (!slug) return null;
    return { ats: 'lever', slug, jobId: parts[1] };
  }
  if (host === 'api.ashbyhq.com') {
    if (parts[0] === 'posting-api' && parts[1] === 'job-board' && parts[2]) {
      return { ats: 'ashby', slug: parts[2], jobId: parts[3] };
    }
  }
  if (host === 'jobs.ashbyhq.com') {
    const slug = parts[0];
    if (!slug) return null;
    return { ats: 'ashby', slug, jobId: parts[1] };
  }
  if (host === 'api.smartrecruiters.com') {
    if (parts[0] === 'v1' && parts[1] === 'companies' && parts[2]) {
      const jobId = parts[3] === 'postings' ? parts[4] : undefined;
      return { ats: 'smartrecruiters', slug: parts[2], jobId };
    }
  }
  if (host === 'jobs.smartrecruiters.com' || host === 'careers.smartrecruiters.com') {
    const slug = parts[0];
    if (!slug) return null;
    return { ats: 'smartrecruiters', slug, jobId: parts[1] };
  }
  return null;
}

export function greenhouseListUrl(slug: string): string {
  return `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs`;
}

export function greenhouseDetailUrl(slug: string, id: string): string {
  return `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs/${encodeURIComponent(id)}`;
}

export function leverListUrl(slug: string): string {
  return `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`;
}

export function ashbyListUrl(slug: string): string {
  return `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`;
}

export function smartRecruitersListUrl(slug: string): string {
  return `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(slug)}/postings`;
}

export function smartRecruitersDetailUrl(slug: string, id: string): string {
  return `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(slug)}/postings/${encodeURIComponent(id)}`;
}

interface GreenhouseJob {
  id?: number | string;
  title?: string;
  absolute_url?: string;
  content?: string;
  location?: { name?: string };
  company_name?: string;
  metadata?: { name?: string; value?: string | null }[];
}

export function normalizeGreenhouseJob(raw: GreenhouseJob, company: string, slug: string): JobRecord | null {
  const title = collapseSpace(raw.title ?? '');
  if (!title) return null;
  const description = stripHtml(raw.content ?? '');
  const location = collapseSpace(raw.location?.name ?? '');
  const url = raw.absolute_url ?? '';
  return blankJob({
    title,
    company: collapseSpace(raw.company_name || company),
    location,
    arrangement: arrangementFrom(location),
    seniority: seniorityFrom(title, description),
    salary: salaryFrom(`${description}\n${(raw.metadata ?? []).map((item) => `${item.name ?? ''} ${item.value ?? ''}`).join('\n')}`),
    description,
    url,
    source: 'ats',
    ats: 'greenhouse',
    board_slug: slug,
    external_id: raw.id !== undefined ? String(raw.id) : undefined,
    fetched: true,
    contact_email: firstEmail(description),
  });
}

interface LeverJob {
  id?: string;
  text?: string;
  hostedUrl?: string;
  applyUrl?: string;
  descriptionPlain?: string;
  descriptionBodyPlain?: string;
  workplaceType?: string;
  categories?: { location?: string; commitment?: string; team?: string; allLocations?: string[] };
  salaryRange?: { min?: number; max?: number; currency?: string; interval?: string };
}

export function normalizeLeverJob(raw: LeverJob, company: string, slug: string): JobRecord | null {
  const title = collapseSpace(raw.text ?? '');
  if (!title) return null;
  const description = collapseSpace(raw.descriptionPlain || raw.descriptionBodyPlain || '').length > 0
    ? (raw.descriptionPlain || raw.descriptionBodyPlain || '')
    : '';
  const location = collapseSpace(raw.categories?.location || (raw.categories?.allLocations ?? []).join('; '));
  const salary = raw.salaryRange
    ? [raw.salaryRange.currency, raw.salaryRange.min, raw.salaryRange.max, raw.salaryRange.interval].filter((part) => part !== undefined && part !== '').join(' ')
    : salaryFrom(description);
  return blankJob({
    title,
    company,
    location,
    arrangement: arrangementFrom(location, { workplace: raw.workplaceType }),
    seniority: seniorityFrom(title, description),
    salary,
    description,
    url: raw.hostedUrl || raw.applyUrl || '',
    source: 'ats',
    ats: 'lever',
    board_slug: slug,
    external_id: raw.id,
    fetched: true,
    contact_email: firstEmail(description),
  });
}

interface AshbyJob {
  id?: string;
  title?: string;
  location?: string;
  isRemote?: boolean;
  workplaceType?: string;
  descriptionPlain?: string;
  descriptionHtml?: string;
  jobUrl?: string;
  applyUrl?: string;
  address?: { postalAddress?: { addressLocality?: string; addressCountry?: string } };
}

export function normalizeAshbyJob(raw: AshbyJob, company: string, slug: string): JobRecord | null {
  const title = collapseSpace(raw.title ?? '');
  if (!title) return null;
  const description = raw.descriptionPlain || stripHtml(raw.descriptionHtml ?? '');
  const locality = raw.address?.postalAddress?.addressLocality;
  const country = raw.address?.postalAddress?.addressCountry;
  const location = collapseSpace(raw.location || [locality, country].filter(Boolean).join(', '));
  return blankJob({
    title,
    company,
    location,
    arrangement: arrangementFrom(location, { remote: raw.isRemote, workplace: raw.workplaceType }),
    seniority: seniorityFrom(title, description),
    salary: salaryFrom(description),
    description,
    url: raw.jobUrl || raw.applyUrl || '',
    source: 'ats',
    ats: 'ashby',
    board_slug: slug,
    external_id: raw.id,
    fetched: true,
    contact_email: firstEmail(description),
  });
}

interface SmartRecruitersJob {
  id?: string;
  uuid?: string;
  name?: string;
  location?: {
    city?: string;
    region?: string;
    country?: string;
    remote?: boolean;
    hybrid?: boolean;
    fullLocation?: string;
  };
  jobAd?: { sections?: Record<string, { title?: string; text?: string }> };
  postingUrl?: string;
  applyUrl?: string;
  ref?: string;
}

export function normalizeSmartRecruitersJob(raw: SmartRecruitersJob, company: string, slug: string): JobRecord | null {
  const title = collapseSpace(raw.name ?? '');
  if (!title) return null;
  const sections = raw.jobAd?.sections ?? {};
  const description = ['jobDescription', 'qualifications', 'additionalInformation']
    .map((key) => sections[key]?.text ?? '')
    .filter(Boolean)
    .join('\n\n');
  const location = collapseSpace(
    raw.location?.fullLocation ||
      [raw.location?.city, raw.location?.region, raw.location?.country].filter(Boolean).join(', '),
  );
  const id = raw.id || raw.uuid;
  const url = raw.postingUrl || (id ? `https://jobs.smartrecruiters.com/${slug}/${id}` : '');
  return blankJob({
    title,
    company,
    location,
    arrangement: arrangementFrom(location, { remote: raw.location?.remote, hybrid: raw.location?.hybrid }),
    seniority: seniorityFrom(title, description),
    salary: salaryFrom(description),
    description: stripHtml(description),
    url,
    source: 'ats',
    ats: 'smartrecruiters',
    board_slug: slug,
    external_id: id,
    fetched: Boolean(description),
    contact_email: firstEmail(description),
  });
}

export function locationMatches(location: string, filter: string, arrangement: string): boolean {
  const needle = filter.trim().toLowerCase();
  if (!needle) return true;
  if (needle === 'remote') return arrangement === 'remote' || /\bremote\b/i.test(location);
  const aliases: Record<string, string[]> = {
    uae: ['uae', 'united arab emirates', 'dubai', 'abu dhabi', 'sharjah', 'ajman'],
    gcc: ['uae', 'united arab emirates', 'dubai', 'abu dhabi', 'saudi', 'riyadh', 'jeddah', 'qatar', 'doha', 'kuwait', 'bahrain', 'oman', 'muscat'],
    ksa: ['saudi', 'riyadh', 'jeddah', 'dammam'],
  };
  const needles = aliases[needle] ?? [needle];
  const hay = location.toLowerCase();
  return needles.some((item) => new RegExp(`(?:^|[^a-z])${escapeRegExp(item)}(?:[^a-z]|$)`, 'i').test(hay));
}

export function queryMatches(job: Pick<JobRecord, 'title' | 'company' | 'description'>, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return `${job.title}\n${job.company}\n${job.description}`.toLowerCase().includes(needle);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
