import { Router, type IRouter } from "express";
import { db, applicationsTable, cvsTable, jobsTable, matchesTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import {
  ListApplicationsResponse,
  UpdateApplicationBody,
  UpdateApplicationParams,
  UpdateApplicationResponse,
} from "@workspace/api-zod";
import { serializeApplication } from "../lib/serialize";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

const STATUS_WORDS: Record<string, string> = {
  ready: "back to ready",
  submitted: "as submitted",
  interview: "as an interview",
  offer: "as an offer",
  rejected: "as rejected",
  withdrawn: "as withdrawn",
};

router.get("/applications", async (req, res) => {
  const rows = await db
    .select({ a: applicationsTable, m: matchesTable, j: jobsTable, cvLabel: cvsTable.label })
    .from(applicationsTable)
    .innerJoin(matchesTable, eq(matchesTable.id, applicationsTable.matchId))
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .leftJoin(cvsTable, eq(cvsTable.id, matchesTable.cvId))
    .where(eq(applicationsTable.userId, req.user!.id))
    .orderBy(desc(applicationsTable.updatedAt));
  res.json(ListApplicationsResponse.parse(rows.map((r) => serializeApplication(r.a, r.m, r.j, r.cvLabel ?? null))));
});

router.patch("/applications/:id", async (req, res) => {
  const { id } = UpdateApplicationParams.parse(req.params);
  const parsed = UpdateApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user!.id;
  const [existing] = await db
    .select()
    .from(applicationsTable)
    .where(and(eq(applicationsTable.id, id), eq(applicationsTable.userId, userId)));
  if (!existing) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  const { status, notes } = parsed.data;
  const submittedAt =
    status && status !== "ready" && !existing.submittedAt
      ? new Date()
      : status === "ready"
        ? null
        : existing.submittedAt;
  const [a] = await db
    .update(applicationsTable)
    .set({
      ...(status ? { status } : {}),
      ...(notes !== undefined ? { notes } : {}),
      submittedAt,
      updatedAt: new Date(),
    })
    .where(eq(applicationsTable.id, id))
    .returning();
  const [row] = await db
    .select({ m: matchesTable, j: jobsTable, cvLabel: cvsTable.label })
    .from(matchesTable)
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .leftJoin(cvsTable, eq(cvsTable.id, matchesTable.cvId))
    .where(eq(matchesTable.id, a.matchId));
  if (status && status !== existing.status) {
    await logActivity(
      userId,
      "application",
      `Marked ${row.j.title} at ${row.j.company} ${STATUS_WORDS[status] ?? status}`,
    );
  }
  res.json(UpdateApplicationResponse.parse(serializeApplication(a, row.m, row.j, row.cvLabel ?? null)));
});

export default router;
