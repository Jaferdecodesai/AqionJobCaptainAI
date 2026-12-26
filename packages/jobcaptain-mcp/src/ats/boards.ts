import { fetchAtsJson, type Fetcher } from './fetch.js';
import {
  ashbyListUrl,
  greenhouseDetailUrl,
  greenhouseListUrl,
  leverListUrl,
  locationMatches,
  normalizeAshbyJob,
  normalizeGreenhouseJob,
  normalizeLeverJob,
  normalizeSmartRecruitersJob,
  queryMatches,
  smartRecruitersDetailUrl,
  smartRecruitersListUrl,
} from './normalize.js';
import type { BoardEntry, JobRecord } from '../types.js';

const DETAIL_LIMIT = 20;

export async function fetchBoard(board: BoardEntry, fetchImpl?: Fetcher): Promise<JobRecord[]> {
  switch (board.ats) {
    case 'greenhouse':
      return fetchGreenhouse(board, fetchImpl);
    case 'lever':
      return fetchLever(board, fetchImpl);
    case 'ashby':
      return fetchAshby(board, fetchImpl);
    case 'smartrecruiters':
      return fetchSmartRecruiters(board, fetchImpl);
    default:
      throw new Error(`Unsupported ATS: ${String(board.ats)}`);
  }
}

async function fetchGreenhouse(board: BoardEntry, fetchImpl?: Fetcher): Promise<JobRecord[]> {
  const list = (await fetchAtsJson(greenhouseListUrl(board.slug), fetchImpl)) as {
    jobs?: { id?: number | string; title?: string; absolute_url?: string; location?: { name?: string } }[];
  };
  const jobs = list.jobs ?? [];
  const detailed: JobRecord[] = [];
  for (const item of jobs.slice(0, DETAIL_LIMIT)) {
    if (item.id === undefined) continue;
    const raw = (await fetchAtsJson(greenhouseDetailUrl(board.slug, String(item.id)), fetchImpl)) as Parameters<
      typeof normalizeGreenhouseJob
    >[0];
    const job = normalizeGreenhouseJob(raw, board.company, board.slug);
    if (job) detailed.push(job);
  }
  if (jobs.length > DETAIL_LIMIT) {
    for (const item of jobs.slice(DETAIL_LIMIT)) {
      const job = normalizeGreenhouseJob(
        { id: item.id, title: item.title, absolute_url: item.absolute_url, location: item.location, content: '' },
        board.company,
        board.slug,
      );
      if (job) detailed.push(job);
    }
  }
  return detailed;
}

async function fetchLever(board: BoardEntry, fetchImpl?: Fetcher): Promise<JobRecord[]> {
  const list = (await fetchAtsJson(leverListUrl(board.slug), fetchImpl)) as Parameters<typeof normalizeLeverJob>[0][];
  return (Array.isArray(list) ? list : [])
    .map((item) => normalizeLeverJob(item, board.company, board.slug))
    .filter((job): job is JobRecord => job !== null);
}

async function fetchAshby(board: BoardEntry, fetchImpl?: Fetcher): Promise<JobRecord[]> {
  const body = (await fetchAtsJson(ashbyListUrl(board.slug), fetchImpl)) as {
    jobs?: Parameters<typeof normalizeAshbyJob>[0][];
  };
  return (body.jobs ?? [])
    .map((item) => normalizeAshbyJob(item, board.company, board.slug))
    .filter((job): job is JobRecord => job !== null);
}

async function fetchSmartRecruiters(board: BoardEntry, fetchImpl?: Fetcher): Promise<JobRecord[]> {
  const list = (await fetchAtsJson(smartRecruitersListUrl(board.slug), fetchImpl)) as {
    content?: Parameters<typeof normalizeSmartRecruitersJob>[0][];
  };
  const postings = list.content ?? [];
  const jobs: JobRecord[] = [];
  for (const [index, posting] of postings.entries()) {
    if (index < DETAIL_LIMIT && posting.id) {
      const detail = (await fetchAtsJson(smartRecruitersDetailUrl(board.slug, posting.id), fetchImpl)) as Parameters<
        typeof normalizeSmartRecruitersJob
      >[0];
      const job = normalizeSmartRecruitersJob(detail, board.company, board.slug);
      if (job) jobs.push(job);
      continue;
    }
    const job = normalizeSmartRecruitersJob(posting, board.company, board.slug);
    if (job) jobs.push(job);
  }
  return jobs;
}

export function filterJobs(
  jobs: JobRecord[],
  filters: { query?: string; location?: string; remote?: boolean },
): JobRecord[] {
  return jobs.filter((job) => {
    if (filters.remote && job.arrangement !== 'remote' && job.arrangement !== 'hybrid') return false;
    if (filters.location && !locationMatches(job.location, filters.location, job.arrangement)) return false;
    if (filters.query && !queryMatches(job, filters.query)) return false;
    return true;
  });
}
