import { Router, type IRouter } from "express";
import {
  db,
  answersTable,
  cvsTable,
  usersTable,
  jobsTable,
  matchesTable,
  questionsTable,
} from "@workspace/db";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  AnswerQuestionBody,
  AnswerQuestionParams,
  AnswerQuestionResponse,
  BuildApplicationKitParams,
  BuildApplicationKitResponse,
  PrepareInterviewParams,
  PrepareInterviewResponse,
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
import { logActivity } from "../lib/activity";
import { releaseAutoSkipped } from "../lib/releaseAutoSkipped";
import {
  approve,
  loadMatch,
  NoCvError,
  runInterviewPrep,
  runKit,
  runTailor,
  type LoadedMatch,
} from "../lib/prepare";
import type { User } from "@workspace/db";
import type { Request, Response } from "express";

const router: IRouter = Router();

async function matchDetail(userId: number, id: number) {
  const row = await loadMatch(userId, id);
  const [u] = await db
    .select({ fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone, city: usersTable.city })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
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
    requirements: row.m.requirements,
    adjustments: row.m.adjustments,
    tailoredCv: row.m.tailoredCv ?? null,
    keywords: row.m.keywords,
    formAnswers: row.m.formAnswers,
    interviewPrep: row.m.interviewPrep ?? null,
    candidate: {
      fullName: u?.fullName ?? null,
      email: u?.email ?? null,
      phone: u?.phone ?? null,
      city: u?.city ?? null,
    },
  };
}

router.get("/matches", async (req, res) => {
  const { status } = ListMatchesQueryParams.parse(req.query);
  const userId = req.user!.id;
  await releaseAutoSkipped(userId);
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

/** Shared wrapper for the AI preparation endpoints. */
async function prepareEndpoint(
  req: Request,
  res: Response,
  id: number,
  work: (user: User, row: LoadedMatch) => Promise<void>,
  activity: (row: LoadedMatch) => string,
) {
  const user = req.user!;
  const row = await loadMatch(user.id, id);
  if (!row) {
    res.status(404).json({ error: "Match not found" });
    return null;
  }
  try {
    await work(user, row);
  } catch (err) {
    if (err instanceof NoCvError) {
      res.status(400).json({ error: err.message });
      return null;
    }
    throw err;
  }
  await logActivity(user.id, "match", activity(row));
  return matchDetail(user.id, id);
}

router.post("/matches/:id/tailor", async (req, res) => {
  const { id } = TailorMatchParams.parse(req.params);
  const out = await prepareEndpoint(req, res, id, runTailor, (r) => `Tailored your CV and cover letter for ${r.j.title} at ${r.j.company}`);
  if (out) res.json(TailorMatchResponse.parse(out));
});

router.post("/matches/:id/kit", async (req, res) => {
  const { id } = BuildApplicationKitParams.parse(req.params);
  const out = await prepareEndpoint(req, res, id, runKit, (r) => `Prepared form answers for ${r.j.title} at ${r.j.company}`);
  if (out) res.json(BuildApplicationKitResponse.parse(out));
});

router.post("/matches/:id/interview-prep", async (req, res) => {
  const { id } = PrepareInterviewParams.parse(req.params);
  const out = await prepareEndpoint(req, res, id, runInterviewPrep, (r) => `Wrote interview prep for ${r.j.title} at ${r.j.company}`);
  if (out) res.json(PrepareInterviewResponse.parse(out));
});

router.post("/matches/:id/approve", async (req, res) => {
  const { id } = ApproveMatchParams.parse(req.params);
  const userId = req.user!.id;
  const row = await loadMatch(userId, id);
  if (!row) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  const { updated, app } = await approve(userId, id);
  await logActivity(userId, "approval", `Approved ${row.j.title} at ${row.j.company}`);
  res.json(ApproveMatchResponse.parse(serializeApplication(app, updated, row.j, row.cvLabel ?? null)));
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
