import { USER_AGENT } from './constants.js';
import { assertSearchFetchAllowed, isLinkedInUrl } from './guards.js';
import { ensureHome, loadProfile } from './home.js';
import { blankJob, normalizeUrl, readJobs, upsertJob, writeJobs } from './jobs.js';
import { layout } from './paths.js';
import { allEmails } from './text.js';
import { trackerList } from './tracker.js';
import { buildXrayQuery, leadKey } from './xray.js';
import type { JobRecord } from './types.js';

export type SearchFetcher = (url: string, init?: RequestInit) => Promise<Response>;

export interface SearchHit {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchPostsResult {
  query: string;
  google_url: string;
  window: 'past_24h';
  provider: 'none' | 'serper' | 'brave' | 'google_cse';
  fetched_linkedin: false;
  leads: Array<{
    post_url: string;
    recruiter_email: string;
    title: string;
    snippet: string;
    duplicate: boolean;
    job_id?: string;
  }>;
  note: string;
}

export async function searchLinkedInPosts(options: {
  home?: string;
  keywords?: string[];
  locations?: string[];
  pastedResults?: string;
  fetch?: SearchFetcher;
  env?: NodeJS.ProcessEnv;
}): Promise<SearchPostsResult> {
  ensureHome(options.home);
  const profile = loadProfile(options.home);
  const keywords = options.keywords?.length ? options.keywords : profile.desired_keywords ?? profile.targets?.roles ?? [];
  const locations = options.locations?.length ? options.locations : profile.target_locations ?? profile.targets?.locations ?? [];
  const plan = buildXrayQuery({ keywords, locations });
  const env = options.env ?? process.env;
  const provider = detectProvider(env);
  let hits: SearchHit[] = [];
  if (options.pastedResults?.trim()) {
    hits = hitsFromPaste(options.pastedResults);
  } else if (provider !== 'none') {
    hits = await runProviderSearch(provider, plan.query, env, options.fetch ?? globalThis.fetch);
  }
  const leads = ingestHits(hits, options.home);
  const note = provider === 'none' && !options.pastedResults
    ? 'No search API key is configured. Open the Google URL, then paste the results back. LinkedIn URLs are stored and never fetched.'
    : 'Search results were read from a public search API or from pasted text. linkedin.com was not fetched.';
  return {
    query: plan.query,
    google_url: plan.google_url,
    window: plan.window,
    provider: options.pastedResults?.trim() ? 'none' : provider,
    fetched_linkedin: false,
    leads,
    note,
  };
}

export function detectProvider(env: NodeJS.ProcessEnv): SearchPostsResult['provider'] {
  if (env.SERPER_API_KEY) return 'serper';
  if (env.BRAVE_SEARCH_API_KEY) return 'brave';
  if (env.GOOGLE_CSE_API_KEY && env.GOOGLE_CSE_CX) return 'google_cse';
  return 'none';
}

async function runProviderSearch(
  provider: Exclude<SearchPostsResult['provider'], 'none'>,
  query: string,
  env: NodeJS.ProcessEnv,
  fetchImpl: SearchFetcher,
): Promise<SearchHit[]> {
  if (provider === 'serper') {
    const url = 'https://google.serper.dev/search';
    assertSearchFetchAllowed(url);
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.SERPER_API_KEY ?? '',
        'user-agent': USER_AGENT,
      },
      body: JSON.stringify({ q: query, tbs: 'qdr:d' }),
    });
    if (!response.ok) throw new Error(`Search API failed with HTTP ${response.status}`);
    const body = await response.json() as { organic?: Array<{ title?: string; link?: string; snippet?: string }> };
    return (body.organic ?? []).map((item) => ({
      title: item.title ?? '',
      url: item.link ?? '',
      snippet: item.snippet ?? '',
    }));
  }
  if (provider === 'brave') {
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&freshness=pd`;
    assertSearchFetchAllowed(url);
    const response = await fetchImpl(url, {
      headers: {
        accept: 'application/json',
        'x-subscription-token': env.BRAVE_SEARCH_API_KEY ?? '',
        'user-agent': USER_AGENT,
      },
    });
    if (!response.ok) throw new Error(`Search API failed with HTTP ${response.status}`);
    const body = await response.json() as { web?: { results?: Array<{ title?: string; url?: string; description?: string }> } };
    return (body.web?.results ?? []).map((item) => ({
      title: item.title ?? '',
      url: item.url ?? '',
      snippet: item.description ?? '',
    }));
  }
  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(env.GOOGLE_CSE_API_KEY ?? '')}&cx=${encodeURIComponent(env.GOOGLE_CSE_CX ?? '')}&q=${encodeURIComponent(query)}&dateRestrict=d1`;
  assertSearchFetchAllowed(url);
  const response = await fetchImpl(url, { headers: { 'user-agent': USER_AGENT } });
  if (!response.ok) throw new Error(`Search API failed with HTTP ${response.status}`);
  const body = await response.json() as { items?: Array<{ title?: string; link?: string; snippet?: string }> };
  return (body.items ?? []).map((item) => ({
    title: item.title ?? '',
    url: item.link ?? '',
    snippet: item.snippet ?? '',
  }));
}

function hitsFromPaste(text: string): SearchHit[] {
  const blocks = text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  if (blocks.length === 0) return [{ title: 'Pasted results', url: '', snippet: text }];
  return blocks.map((block) => {
    const url = block.match(/https?:\/\/\S+/)?.[0] ?? '';
    return { title: block.split('\n')[0] ?? 'Pasted post', url, snippet: block };
  });
}

function ingestHits(hits: SearchHit[], home?: string): SearchPostsResult['leads'] {
  const tracker = trackerList({ home, tab: 'all' }).records;
  const paths = layout(home);
  let jobs = readJobs(paths.jobsFile);
  const seen = collectSeenLeads(tracker, jobs);
  const leads: SearchPostsResult['leads'] = [];
  for (const hit of hits) {
    const emails = allEmails(`${hit.title}\n${hit.snippet}\n${hit.url}`);
    const postUrl = hit.url;
    if (postUrl && isLinkedInUrl(postUrl)) {
      // Store the link. Do not fetch it.
    }
    for (const email of emails) {
      const keys = leadKeys(postUrl || hit.snippet.slice(0, 80), email);
      const duplicate = keys.some((key) => seen.has(key));
      let jobId: string | undefined;
      if (!duplicate) {
        const job = jobFromHit(hit, email);
        const saved = upsertJob(jobs, job);
        jobs = saved.jobs;
        jobId = saved.job.job_id;
        for (const key of keys) seen.add(key);
      } else {
        const existing = findStoredLead(jobs, postUrl, email);
        jobId = existing?.job_id;
      }
      leads.push({
        post_url: postUrl,
        recruiter_email: email,
        title: hit.title,
        snippet: hit.snippet.slice(0, 500),
        duplicate,
        job_id: jobId,
      });
    }
  }
  writeJobs(paths.jobsFile, jobs);
  return leads;
}

function collectSeenLeads(
  tracker: ReturnType<typeof trackerList>['records'],
  jobs: JobRecord[],
): Set<string> {
  const seen = new Set<string>();
  for (const row of tracker) {
    const postUrl = row.post_url || row.link || '';
    const email = row.recruiter_email || '';
    for (const key of leadKeys(postUrl, email)) seen.add(key);
  }
  for (const job of jobs) {
    const emails = [...(job.recruiter_emails ?? []), job.contact_email ?? ''].filter(Boolean);
    if (emails.length === 0 && job.url) {
      for (const key of leadKeys(job.url, '')) seen.add(key);
    }
    for (const email of emails) {
      for (const key of leadKeys(job.url, email)) seen.add(key);
    }
  }
  return seen;
}

function leadKeys(postUrl: string, email: string): string[] {
  const url = normalizeLeadUrl(postUrl);
  const mail = email.trim().toLowerCase();
  const keys: string[] = [];
  if (url && mail) keys.push(leadKey(url, mail));
  if (url) keys.push(`url:${url}`);
  if (!url && mail) keys.push(leadKey(postUrl, mail));
  return keys;
}

function normalizeLeadUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return (normalizeUrl(trimmed) || trimmed).toLowerCase();
}

function findStoredLead(jobs: JobRecord[], postUrl: string, email: string): JobRecord | undefined {
  const url = normalizeLeadUrl(postUrl);
  const mail = email.trim().toLowerCase();
  return jobs.find((job) => {
    const jobUrl = normalizeLeadUrl(job.url);
    const emails = [...(job.recruiter_emails ?? []), job.contact_email ?? ''].map((item) => item.trim().toLowerCase());
    if (url && jobUrl && url === jobUrl && (!mail || emails.includes(mail) || emails.length === 0)) return true;
    return Boolean(mail && emails.includes(mail) && url && jobUrl === url);
  });
}

function jobFromHit(hit: SearchHit, email: string): JobRecord {
  const description = `${hit.title}\n${hit.snippet}`.trim();
  return blankJob({
    title: hit.title || 'Hiring post',
    company: 'Unknown company',
    location: '',
    arrangement: 'unknown',
    seniority: 'unspecified',
    salary: '',
    description,
    url: hit.url,
    source: hit.url && isLinkedInUrl(hit.url) ? 'linkedin_link' : 'linkedin_post',
    fetched: false,
    contact_email: email,
    recruiter_emails: [email],
  });
}
