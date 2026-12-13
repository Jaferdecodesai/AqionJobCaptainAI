import {
  db,
  answersTable,
  applicationsTable,
  cvsTable,
  jobsTable,
  matchesTable,
  type User,
} from "@workspace/db";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { buildKit, prepareInterview, tailorForJob } from "./ai";
import { logActivity } from "./activity";

export async function loadMatch(userId: number, id: number) {
  const [row] = await db
    .select({ m: matchesTable, j: jobsTable, cvLabel: cvsTable.label })
    .from(matchesTable)
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .leftJoin(cvsTable, eq(cvsTable.id, matchesTable.cvId))
    .where(and(eq(matchesTable.id, id), eq(matchesTable.userId, userId)));
  return row ?? null;
}

export type LoadedMatch = NonNullable<Awaited<ReturnType<typeof loadMatch>>>;

export class NoCvError extends Error {
  constructor() {
    super("Upload a CV first.");
  }
}

async function cvFor(userId: number, preferredId: number | null) {
  const cvs = await db
    .select()
    .from(cvsTable)
    .where(eq(cvsTable.userId, userId))
    .orderBy(desc(cvsTable.isDefault));
  const cv = cvs.find((c) => c.id === preferredId) ?? cvs[0];
  if (!cv) throw new NoCvError();
  return cv;
}

/** Tailored CV, highlights, cover letter and ATS keyword check. */
export async function runTailor(user: User, row: LoadedMatch) {
  const cv = await cvFor(user.id, row.m.cvId);
  const answers = await db.select().from(answersTable).where(eq(answersTable.userId, user.id));
  const t = await tailorForJob(user, cv, answers, row.j, row.m.requirements);
  await db
    .update(matchesTable)
    .set({
      tailoredSummary: t.summary || null,
      tailoredHighlights: t.highlights,
      coverNote: t.coverNote || null,
      tailoredCv: t.cv,
      keywords: t.keywords,
      cvId: cv.id,
    })
    .where(eq(matchesTable.id, row.m.id));
}

/** Honest answers to the form questions this application will likely ask. */
export async function runKit(user: User, row: LoadedMatch) {
  const cv = await cvFor(user.id, row.m.cvId);
  const answers = await db.select().from(answersTable).where(eq(answersTable.userId, user.id));
  const kit = await buildKit(user, cv, answers, row.j, row.m.requirements);
  await db.update(matchesTable).set({ formAnswers: kit.answers }).where(eq(matchesTable.id, row.m.id));
  if (kit.usedAnswerIds.length) {
    await db
      .update(answersTable)
      .set({ timesUsed: sql`${answersTable.timesUsed} + 1` })
      .where(and(eq(answersTable.userId, user.id), inArray(answersTable.id, kit.usedAnswerIds)));
  }
}

export async function runInterviewPrep(user: User, row: LoadedMatch) {
  const cv = await cvFor(user.id, row.m.cvId);
  const prep = await prepareInterview(user, cv, row.j, row.m.requirements);
  await db.update(matchesTable).set({ interviewPrep: prep }).where(eq(matchesTable.id, row.m.id));
}

export async function approve(userId: number, matchId: number, auto = false) {
  const [updated] = await db
    .update(matchesTable)
    .set({ status: "approved", skipReason: null, ...(auto ? { autoPrepared: true } : {}) })
    .where(and(eq(matchesTable.id, matchId), eq(matchesTable.userId, userId)))
    .returning();
  await db
    .insert(applicationsTable)
    .values({ userId, matchId, status: "ready", channel: "company_site" })
    .onConflictDoNothing();
  const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.matchId, matchId));
  return { updated, app };
}

/** Saved rule: matches at or above the user's auto-prepare score get the full
 * application pack and are queued as ready to apply. Sending stays manual
 * unless unattended auto-send is explicitly enabled for the scheduled scan. */
export async function autoPrepare(user: User, matchIds: number[], limit = 5): Promise<number> {
  if (user.autoPrepareScore == null || !matchIds.length) return 0;
  const rows = await db
    .select({ id: matchesTable.id })
    .from(matchesTable)
    .where(
      and(
        eq(matchesTable.userId, user.id),
        eq(matchesTable.status, "new"),
        inArray(matchesTable.id, matchIds),
        sql`${matchesTable.score} >= ${user.autoPrepareScore}`,
      ),
    )
    .orderBy(desc(matchesTable.score))
    .limit(limit);
  let done = 0;
  for (const { id } of rows) {
    const row = await loadMatch(user.id, id);
    if (!row) continue;
    try {
      await runTailor(user, row);
      const fresh = (await loadMatch(user.id, id))!;
      await runKit(user, fresh);
      await approve(user.id, id, true);
      await logActivity(user.id, "approval", `Prepared and queued ${row.j.title} at ${row.j.company} (score ${row.m.score}, your auto-prepare rule)`);
      done++;
    } catch {
      // Leave it in approvals for the user if preparation fails.
    }
  }
  return done;
}
