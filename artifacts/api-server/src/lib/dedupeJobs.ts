/** Identity used by the jobs table unique index (source, external id). */
export function jobIdentity(source: string, externalId: string): string {
  return `${source}\u0000${externalId}`;
}

/** Drops repeated postings before upsert so one board page cannot double-count a role. */
export function dedupeDiscoveredJobs<T extends { source: string; externalId: string }>(
  jobs: readonly T[],
): { kept: T[]; duplicates: number } {
  const seen = new Set<string>();
  const kept: T[] = [];
  let duplicates = 0;
  for (const job of jobs) {
    const key = jobIdentity(job.source, job.externalId);
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);
    kept.push(job);
  }
  return { kept, duplicates };
}
