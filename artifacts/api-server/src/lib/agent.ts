import {
  db,
  usersTable,
  cvsTable,
  answersTable,
  jobsTable,
  matchesTable,
  questionsTable,
  runsTable,
  type JobRow,
  type RunRow,
  type User,
  type CvRow,
} from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { batchProcess } from "@workspace/integrations-openai-ai-server/batch";
import { scoreJob } from "./ai";
import { reviewDecision } from "./fitGate";
import { releaseAutoSkipped } from "./releaseAutoSkipped";
import { refreshEmployers } from "./employers";
import { logActivity } from "./activity";
import { logger } from "./logger";
import { keepAlive } from "./background";
import { autoPrepare } from "./prepare";
import { runScheduledLinkedIn } from "./linkedinApply";
import { runScheduledUnattendedSends } from "./unattendedApply";

/** Max jobs the AI scores per run, per user. Keeps cost and time bounded. */
const MAX_SCORED_PER_RUN = 25;

const running = new Set<number>();

export function isRunInProgress(userId: number): boolean {
  return running.has(userId);
}

const STOP = new Set([
  "and", "or", "the", "of", "a", "an", "in", "for", "to", "with", "at", "on",
  "senior", "junior", "sr", "jr", "lead", "head", "ii", "iii", "i", "-", "&",
]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/** Cheap keyword relevance used only to choose which jobs the AI should
 * score first; it never decides the match score itself. */
export function relevance(user: User, cvs: CvRow[], job: JobRow): number {
  const titleToks = new Set(tokens(`${job.title} ${job.department ?? ""}`));
  const desc = job.description.toLowerCase();
  let score = 0;
  const targets = [...user.targetTitles, ...cvs.flatMap((c) => c.titles)];
  for (const t of targets) {
    const tt = tokens(t);
    if (!tt.length) continue;
    const hits = tt.filter((x) => titleToks.has(x)).length;
    score += (hits / tt.length) * 10;
    if (job.title.toLowerCase().includes(t.toLowerCase())) score += 10;
  }
  const skills = new Set(cvs.flatMap((c) => c.skills.map((s) => s.toLowerCase())));
  for (const s of skills) if (s.length > 2 && desc.includes(s)) score += 1;
  if (user.excludedCompanies.some((c) => c && job.company.toLowerCase().includes(c.toLowerCase())))
    return -1;
  if (user.excludedTitles.some((t) => t && job.title.toLowerCase().includes(t.toLowerCase())))
    return -1;
  if (user.targetLocations.length) {
    const loc = job.location.toLowerCase();
    const wantsLoc = user.targetLocations.some((l) => loc.includes(l.toLowerCase()));
    if (wantsLoc) score += 2;
  }
  if (user.workModes.length && job.workMode && !user.workModes.includes(job.workMode))
    score -= 3;
  return score;
}

export async function startRun(
  userId: number,
  trigger: "manual" | "scheduled",
  slotKey?: string,
): Promise<RunRow | null> {
  if (running.has(userId)) return null;
  let run: RunRow;
  try {
    [run] = await db
      .insert(runsTable)
      .values({ userId, trigger, slotKey: slotKey ?? null, status: "running" })
      .returning();
  } catch (err) {
    // Unique (userId, slotKey) — this scheduled slot already ran.
    if (slotKey) return null;
    throw err;
  }
  running.add(userId);
  const task = executeRun(userId, run.id, trigger)
    .catch((err) => logger.error({ err, userId }, "Agent run crashed"))
    .finally(() => running.delete(userId));
  keepAlive(task);
  return run;
}

async function executeRun(userId: number, runId: number, trigger: "manual" | "scheduled"): Promise<void> {
  let jobsScanned = 0;
  let newMatches = 0;
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    if (!user) throw new Error("User not found");
    const cvs = await db
      .select()
      .from(cvsTable)
      .where(eq(cvsTable.userId, userId))
      .orderBy(desc(cvsTable.isDefault), cvsTable.id);
    if (!cvs.length) throw new Error("Upload at least one CV before the agent can score jobs.");
    const answers = await db.select().from(answersTable).where(eq(answersTable.userId, userId));
    await releaseAutoSkipped(userId);

    jobsScanned = await refreshEmployers();

    const activeJobs = await db.select().from(jobsTable).where(eq(jobsTable.active, true));
    const existing = await db
      .select({ jobId: matchesTable.jobId })
      .from(matchesTable)
      .where(eq(matchesTable.userId, userId));
    const seen = new Set(existing.map((m) => m.jobId));

    const hasTargets = user.targetTitles.length > 0;
    const candidates = activeJobs
      .filter((j) => !seen.has(j.id))
      .map((j) => ({ job: j, rel: relevance(user, cvs, j) }))
      .filter((c) => c.rel >= 0 && (!hasTargets || c.rel > 0))
      .sort((a, b) => b.rel - a.rel)
      .slice(0, MAX_SCORED_PER_RUN)
      .map((c) => c.job);

    let failures = 0;
    const passedIds: number[] = [];
    await batchProcess(
      candidates,
      async (job) => {
        try {
          const s = await scoreJob(user, cvs, answers, job);
          const decision = reviewDecision(s.score, user.minMatchScore, s.questions.length);
          const [m] = await db
            .insert(matchesTable)
            .values({
              userId,
              jobId: job.id,
              cvId: s.cvId,
              score: s.score,
              verdict: s.verdict,
              strengths: s.strengths,
              gaps: s.gaps,
              requirements: s.requirements,
              adjustments: s.adjustments,
              status: decision.status,
              scoredBy: "ai",
              skipReason: decision.skipReason,
            })
            .onConflictDoNothing()
            .returning();
          if (!m) return;
          newMatches++;
          if (decision.includeInAutoPrepare) passedIds.push(m.id);
          if (s.questions.length) {
            await db.insert(questionsTable).values(
              s.questions.map((q) => ({
                userId,
                matchId: m.id,
                question: q.question,
                why: q.why || "This application asks for it and it is not in your CV or answers.",
              })),
            );
          }
        } catch (err) {
          failures++;
          logger.warn({ err, jobId: job.id }, "Scoring failed");
        }
      },
      { concurrency: 3, retries: 3 },
    );

    const prepared = await autoPrepare(user, passedIds);
    const unattended = trigger === "scheduled" ? await runScheduledUnattendedSends(user, passedIds) : null;
    const linkedin = trigger === "scheduled" ? await runScheduledLinkedIn(user) : null;

    const failNote =
      failures && failures === candidates.length
        ? `Scoring failed for all ${failures} jobs`
        : null;
    await db
      .update(runsTable)
      .set({
        status: failNote ? "failed" : "completed",
        jobsScanned,
        newMatches,
        error: failNote,
        finishedAt: new Date(),
      })
      .where(eq(runsTable.id, runId));
    await logActivity(
      userId,
      "run",
      candidates.length
        ? `Scanned ${jobsScanned} UAE openings, scored ${candidates.length - failures} new ones${prepared ? `, ${prepared} prepared automatically` : ""}${unattended?.sent ? `, ${unattended.sent} emailed to recruiters` : ""}${linkedin?.emailed ? `, ${linkedin.emailed} LinkedIn post${linkedin.emailed === 1 ? "" : "s"} emailed to you` : ""}`
        : `Scanned ${jobsScanned} UAE openings. Nothing new that fits your targets this time`,
    );
  } catch (err) {
    const message = (err as Error).message ?? String(err);
    await db
      .update(runsTable)
      .set({ status: "failed", jobsScanned, newMatches, error: message, finishedAt: new Date() })
      .where(and(eq(runsTable.id, runId)));
    await logActivity(userId, "run", `Run stopped: ${message}`);
  }
}
