import { db, employersTable, jobsTable } from "@workspace/db";
import { and, eq, lt, notInArray } from "drizzle-orm";
import { sqlCount } from "./sqlDialect";
import { fetchEmployerJobs, type JobSource } from "./sources";
import { dedupeDiscoveredJobs } from "./dedupeJobs";
import { logger } from "./logger";

interface SeedEmployer {
  name: string;
  source: JobSource;
  slug: string;
}

// Every slug below was checked against the live public job-board API and had
// UAE openings at the time it was added.
const SEED_EMPLOYERS: SeedEmployer[] = [
  { name: "Careem", source: "greenhouse", slug: "careem" },
  { name: "Tamara", source: "greenhouse", slug: "tamara" },
  { name: "Binance", source: "greenhouse", slug: "binance" },
  { name: "Bybit", source: "greenhouse", slug: "bybit" },
  { name: "OKX", source: "greenhouse", slug: "okx" },
  { name: "MongoDB", source: "greenhouse", slug: "mongodb" },
  { name: "GitLab", source: "greenhouse", slug: "gitlab" },
  { name: "Scale AI", source: "greenhouse", slug: "scaleai" },
  { name: "Deliveroo", source: "greenhouse", slug: "deliveroo" },
  { name: "Thndr", source: "ashby", slug: "thndr" },
  { name: "Aldar", source: "lever", slug: "aldar" },
  { name: "Crypto.com", source: "lever", slug: "crypto" },
  { name: "Palantir", source: "lever", slug: "palantir" },
  { name: "Ziina", source: "ashby", slug: "ziina" },
  { name: "Lean Technologies", source: "ashby", slug: "leantech" },
  { name: "Airwallex", source: "ashby", slug: "airwallex" },
  { name: "Snowflake", source: "ashby", slug: "snowflake" },
  { name: "OpenAI", source: "ashby", slug: "openai" },
];

function careersUrl(source: JobSource, slug: string): string {
  switch (source) {
    case "greenhouse":
      return `https://job-boards.greenhouse.io/${slug}`;
    case "lever":
      return `https://jobs.lever.co/${slug}`;
    case "ashby":
      return `https://jobs.ashbyhq.com/${slug}`;
  }
}

export async function seedEmployers(): Promise<void> {
  for (const e of SEED_EMPLOYERS) {
    await db
      .insert(employersTable)
      .values({ ...e, careersUrl: careersUrl(e.source, e.slug) })
      .onConflictDoUpdate({
        target: [employersTable.source, employersTable.slug],
        set: { name: e.name },
      });
  }
}

const STALE_MS = 2 * 60 * 60 * 1000;
let scanPromise: Promise<number> | null = null;

/** Refresh every employer whose board was not scanned in the last 2 hours.
 * Returns the number of active UAE jobs after the scan. Concurrent callers
 * share the same in-flight scan. */
export function refreshEmployers(force = false): Promise<number> {
  if (!scanPromise) {
    scanPromise = doRefresh(force).finally(() => {
      scanPromise = null;
    });
  }
  return scanPromise;
}

async function doRefresh(force: boolean): Promise<number> {
  const employers = await db.select().from(employersTable);
  const now = Date.now();
  const due = employers.filter(
    (e) =>
      force ||
      !e.lastScannedAt ||
      now - e.lastScannedAt.getTime() > STALE_MS,
  );

  await Promise.all(
    due.map(async (employer) => {
      try {
        const jobs = dedupeDiscoveredJobs(
          (await fetchEmployerJobs(employer)).map((job) => ({ ...job, source: employer.source })),
        ).kept;
        const seenIds: string[] = [];
        for (const j of jobs) {
          if (!j.url || !j.title) continue;
          seenIds.push(j.externalId);
          await db
            .insert(jobsTable)
            .values({
              employerId: employer.id,
              source: employer.source,
              externalId: j.externalId,
              company: employer.name,
              title: j.title,
              location: j.location,
              department: j.department,
              workMode: j.workMode,
              url: j.url,
              description: j.description.slice(0, 20000),
              postedAt: j.postedAt,
              active: true,
            })
            .onConflictDoUpdate({
              target: [jobsTable.source, jobsTable.externalId],
              set: {
                title: j.title,
                location: j.location,
                department: j.department,
                workMode: j.workMode,
                url: j.url,
                description: j.description.slice(0, 20000),
                active: true,
                lastSeenAt: new Date(),
              },
            });
        }
        // Postings that disappeared from the board are closed.
        const closeCond = seenIds.length
          ? and(
              eq(jobsTable.employerId, employer.id),
              notInArray(jobsTable.externalId, seenIds),
            )
          : eq(jobsTable.employerId, employer.id);
        await db
          .update(jobsTable)
          .set({ active: false })
          .where(closeCond);
        await db
          .update(employersTable)
          .set({ lastScannedAt: new Date(), lastError: null })
          .where(eq(employersTable.id, employer.id));
        logger.info(
          { employer: employer.name, uaeJobs: jobs.length },
          "Scanned employer board",
        );
      } catch (err) {
        logger.warn({ err, employer: employer.name }, "Employer scan failed");
        await db
          .update(employersTable)
          .set({ lastError: String((err as Error).message ?? err) })
          .where(eq(employersTable.id, employer.id));
      }
    }),
  );

  // Safety: very old jobs that were never re-seen are treated as closed.
  await db
    .update(jobsTable)
    .set({ active: false })
    .where(lt(jobsTable.lastSeenAt, new Date(now - 7 * 24 * 3600 * 1000)));

  const [{ count }] = await db
    .select({ count: sqlCount() })
    .from(jobsTable)
    .where(eq(jobsTable.active, true));
  return count;
}
