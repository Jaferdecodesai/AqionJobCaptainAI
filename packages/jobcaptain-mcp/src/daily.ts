import { fetchAtsBoards } from './ingest.js';
import { ensureHome, loadClaims, loadMaster, loadProfile } from './home.js';
import { readJobs } from './jobs.js';
import { layout } from './paths.js';
import { scoreJob } from './scoring.js';
import { searchLinkedInPosts } from './search-posts.js';
import { nextSendDelaySec } from './mail.js';

export async function dailyPlan(options: { home?: string; dryRun?: boolean } = {}): Promise<Record<string, unknown>> {
  ensureHome(options.home);
  const profile = loadProfile(options.home);
  const search = await searchLinkedInPosts({ home: options.home });
  let ats: unknown = { added_count: 0, errors: [] };
  try {
    ats = await fetchAtsBoards({ home: options.home, limit: 20 });
  } catch (error) {
    ats = { added_count: 0, errors: [error instanceof Error ? error.message : 'ATS poll failed'] };
  }
  const jobs = readJobs(layout(options.home).jobsFile);
  const master = loadMaster(options.home);
  const claims = loadClaims(options.home).claims ?? [];
  const scored = jobs.slice(-20).map((job) => {
    const result = scoreJob(job, profile, master, claims);
    return { job_id: job.job_id, title: job.title, company: job.company, score: result.score, verdict: result.verdict };
  });
  return {
    daily_search_time: profile.daily_search_time ?? null,
    desired_keywords: profile.desired_keywords ?? [],
    target_locations: profile.target_locations ?? [],
    search,
    ats,
    scored,
    dry_run: options.dryRun !== false,
    send_spacing_sec: { min: 180, max: 420, example: nextSendDelaySec(() => 0.5) },
    note: 'Daily run stays in dry-run unless JOBCAPTAIN_SEND_ENABLED=true and each send has a fresh approval.',
  };
}
