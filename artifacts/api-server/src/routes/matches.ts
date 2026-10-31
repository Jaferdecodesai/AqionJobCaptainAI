import { Router, type IRouter } from "express";
import {
  db,
  answersTable,
  applicationsTable,
  cvsTable,
  jobsTable,
  matchesTable,
  questionsTable,
} from "@workspace/db";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  AnswerQuestionBody,
  AnswerQuestionParams,
  AnswerQuestionResponse,
  ApproveMatchParams,
  ApproveMatchResponse,
  GetMatchParams,
  GetMatchResponse,
  ListMatchesQueryParams,
  ListMatchesResponse,
  ListQuestionsQueryParams,
  ListQuestionsResponse,
  SkipMatchBody,
  SkipMatchParams,
  SkipMatchResponse,
  TailorMatchParams,
  TailorMatchResponse,
} from "@workspace/api-zod";
import {
  serializeApplication,
  serializeMatch,
  serializeQuestion,
} from "../lib/serialize";
import { tailorForJob } from "../lib/ai";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

async function loadMatch(userId: number, id: number) {
  const [row] = await db
    .select({ m: matchesTable, j: jobsTable, cvLabel: cvsTable.label })
    .from(matchesTable)
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .leftJoin(cvsTable, eq(cvsTable.id, matchesTable.cvId))
    .where(and(eq(matchesTable.id, id), eq(matchesTable.userId, userId)));
  return row ?? null;
}

async function matchDetail(userId: number, id: number) {
  const row = await loadMatch(userId, id);
  if (!row) return null;
  const qs = await db
    .select()
    .from(questionsTable)
    .where(and(eq(questionsTable.matchId, id), eq(questionsTable.userId, userId)))
    .orderBy(questionsTable.id);
  return {
    ...serializeMatch(row.m, row.j, row.cvLabel ?? null),
    description: row.j.description,
    tailoredSummary: row.m.tailoredSummary,
    tailoredHighlights: row.m.tailoredHighlights,
    coverNote: row.m.coverNote,
    openQuestions: qs
      .filter((q) => q.status === "open")
      .map((q) => serializeQuestion(q, row.j.company, row.j.title)),
  };
}

router.get("/matches", async (req, res) => {
  const { status } = ListMatchesQueryParams.parse(req.query);
  const userId = req.user!.id;
  const rows = await db
    .select({ m: matchesTable, j: jobsTable, cvLabel: cvsTable.label })
    .from(matchesTable)
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .leftJoin(cvsTable, eq(cvsTable.id, matchesTable.cvId))
    .where(
      status
        ? and(eq(matchesTable.userId, userId), eq(matchesTable.status, status))
        : eq(matchesTable.userId, userId),
    )
    .orderBy(desc(matchesTable.score), desc(matchesTable.createdAt))
    .limit(200);
  res.json(
    ListMatchesResponse.parse(rows.map((r) => serializeMatch(r.m, r.j, r.cvLabel ?? null))),
  );
});

router.get("/matches/:id", async (req, res) => {
  const { id } = GetMatchParams.parse(req.params);
  const detail = await matchDetail(req.user!.id, id);
  if (!detail) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  res.json(GetMatchResponse.parse(detail));
});

router.post("/matches/:id/tailor", async (req, res) => {
  const { id } = TailorMatchParams.parse(req.params);
  const user = req.user!;
  const row = await loadMatch(user.id, id);
  if (!row) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const cvs = await db
    .select()
    .from(cvsTable)
    .where(eq(cvsTable.userId, user.id))
    .orderBy(desc(cvsTable.isDefault));
  const cv = cvs.find((c) => c.id === row.m.cvId) ?? cvs[0];
  if (!cv) {
    res.status(400).json({ error: "Upload a CV first." });
    return;
  }
  const answers = await db.select().from(answersTable).where(eq(answersTable.userId, user.id));
  const t = await tailorForJob(user, cv, answers, row.j);
  await db
    .update(matchesTable)
    .set({
      tailoredSummary: t.summary || null,
      tailoredHighlights: t.highlights,
      coverNote: t.coverNote || null,
      cvId: cv.id,
    })
    .where(eq(matchesTable.id, id));
  await logActivity(user.id, "match", `Wrote a tailored version for ${row.j.title} at ${row.j.company}`);
  res.json(TailorMatchResponse.parse(await matchDetail(user.id, id)));
});

router.post("/matches/:id/approve", async (req, res) => {
  const { id } = ApproveMatchParams.parse(req.params);
  const userId = req.user!.id;
  const row = await loadMatch(userId, id);
  if (!row) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const [updated] = await db
    .update(matchesTable)
    .set({ status: "approved", skipReason: null })
    .where(eq(matchesTable.id, id))
    .returning();
  await db
    .insert(applicationsTable)
    .values({ userId, matchId: id, status: "ready", channel: "company_site" })
    .onConflictDoNothing();
  const [app] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.matchId, id));
  await logActivity(userId, "approval", `Approved ${row.j.title} at ${row.j.company}`);
  res.json(ApproveMatchResponse.parse(serializeApplication(app, updated, row.j)));
});

router.post("/matches/:id/skip", async (req, res) => {
  const { id } = SkipMatchParams.parse(req.params);
  const body = SkipMatchBody.safeParse(req.body ?? {});
  const userId = req.user!.id;
  const row = await loadMatch(userId, id);
  if (!row) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const [updated] = await db
    .update(matchesTable)
    .set({ status: "skipped", skipReason: (body.success && body.data.reason) || "Skipped by you" })
    .where(eq(matchesTable.id, id))
    .returning();
  await logActivity(userId, "skip", `Skipped ${row.j.title} at ${row.j.company}`);
  res.json(SkipMatchResponse.parse(serializeMatch(updated, row.j, row.cvLabel ?? null)));
});

router.get("/questions", async (req, res) => {
  const { status } = ListQuestionsQueryParams.parse(req.query);
  const userId = req.user!.id;
  const rows = await db
    .select({ q: questionsTable, company: jobsTable.company, title: jobsTable.title })
    .from(questionsTable)
    .innerJoin(matchesTable, eq(matchesTable.id, questionsTable.matchId))
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .where(
      status
        ? and(eq(questionsTable.userId, userId), eq(questionsTable.status, status))
        : eq(questionsTable.userId, userId),
    )
    .orderBy(desc(questionsTable.createdAt));
  res.json(ListQuestionsResponse.parse(rows.map((r) => serializeQuestion(r.q, r.company, r.title))));
});

router.post("/questions/:id/answer", async (req, res) => {
  const { id } = AnswerQuestionParams.parse(req.params);
  const parsed = AnswerQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please write an answer." });
    return;
  }
  const userId = req.user!.id;
  const [q] = await db
    .update(questionsTable)
    .set({ status: "answered", answer: parsed.data.answer.trim() })
    .where(and(eq(questionsTable.id, id), eq(questionsTable.userId, userId)))
    .returning();
  if (!q) {
    res.status(404).json({ error: "Question not found" });
    return;
  }
  if (parsed.data.saveToBank) {
    await db.insert(answersTable).values({
      userId,
      question: q.question,
      answer: q.answer!,
      category: "other",
    });
  }
  // The same question often comes up for several jobs; one answer covers all.
  const twins = await db
    .update(questionsTable)
    .set({ status: "answered", answer: q.answer })
    .where(
      and(
        eq(questionsTable.userId, userId),
        eq(questionsTable.status, "open"),
        sql`lower(trim(${questionsTable.question})) = lower(trim(${q.question}))`,
      ),
    )
    .returning({ matchId: questionsTable.matchId });
  // When every question on a match is answered, it goes back to approvals.
  for (const matchId of new Set([q.matchId, ...twins.map((t) => t.matchId)])) {
    const open = await db
      .select({ id: questionsTable.id })
      .from(questionsTable)
      .where(and(eq(questionsTable.matchId, matchId), eq(questionsTable.status, "open")));
    if (!open.length) {
      await db
        .update(matchesTable)
        .set({ status: "new" })
        .where(and(eq(matchesTable.id, matchId), inArray(matchesTable.status, ["needs_answer"])));
    }
  }
  const row = await loadMatch(userId, q.matchId);
  await logActivity(userId, "question", `Answered a question for ${row?.j.company ?? "a job"}`);
  res.json(
    AnswerQuestionResponse.parse(serializeQuestion(q, row?.j.company ?? "", row?.j.title ?? "")),
  );
});

export default router;
