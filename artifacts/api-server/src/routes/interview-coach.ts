import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, interviewSessionsTable } from "@workspace/db";
import {
  CreateInterviewSessionBody, GetInterviewSessionParams, GetInterviewSessionResponse,
  UpdateInterviewProgressBody, UpdateInterviewProgressParams, DeleteInterviewSessionParams,
  ListInterviewSessionsResponse,
} from "@workspace/api-zod";
import { generateInterviewPack } from "../lib/career-tools-ai";

const router: IRouter = Router();
const generating = new Set<number>();
const owns = (userId: number, id: number) => and(eq(interviewSessionsTable.id, id), eq(interviewSessionsTable.userId, userId));

router.get("/interview-coach", async (req, res): Promise<void> => {
  const rows = await db.select().from(interviewSessionsTable)
    .where(eq(interviewSessionsTable.userId, req.user!.id)).orderBy(desc(interviewSessionsTable.createdAt));
  res.json(ListInterviewSessionsResponse.parse(rows));
});

router.post("/interview-coach", async (req, res): Promise<void> => {
  const body = CreateInterviewSessionBody.safeParse(req.body);
  if (!body.success || !body.data.role.trim() || body.data.jobDescription.trim().length < 50) {
    res.status(400).json({ error: "Enter a job role and a job description of at least 50 characters." });
    return;
  }
  const userId = req.user!.id;
  if (generating.has(userId)) {
    res.status(409).json({ error: "An interview pack is already being prepared. Please wait for it to finish." });
    return;
  }
  generating.add(userId);
  try {
    const pack = await generateInterviewPack({ ...body.data, role: body.data.role.trim(), jobDescription: body.data.jobDescription.trim() });
    const { id: _id, createdAt: _createdAt, ...values } = pack;
    const [row] = await db.insert(interviewSessionsTable).values({ ...values, userId }).returning();
    res.status(201).json(GetInterviewSessionResponse.parse(row));
  } catch (err) {
    req.log.warn({ errorType: err instanceof Error ? err.name : "Unknown" }, "Interview research or generation failed");
    res.status(502).json({ error: "We couldn't finish live research and all 50 questions. Nothing incomplete was saved. Please try again." });
  } finally {
    generating.delete(userId);
  }
});

router.get("/interview-coach/:id", async (req, res): Promise<void> => {
  const params = GetInterviewSessionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid interview session." }); return; }
  const [row] = await db.select().from(interviewSessionsTable).where(owns(req.user!.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Interview session not found." }); return; }
  res.json(GetInterviewSessionResponse.parse(row));
});

router.patch("/interview-coach/:id", async (req, res): Promise<void> => {
  const params = UpdateInterviewProgressParams.safeParse(req.params);
  const body = UpdateInterviewProgressBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: "Invalid practice progress." }); return; }
  const [row] = await db.update(interviewSessionsTable)
    .set({ practicedQuestionIds: [...new Set(body.data.practicedQuestionIds)].sort((a, b) => a - b) })
    .where(owns(req.user!.id, params.data.id)).returning();
  if (!row) { res.status(404).json({ error: "Interview session not found." }); return; }
  res.json(GetInterviewSessionResponse.parse(row));
});

router.delete("/interview-coach/:id", async (req, res): Promise<void> => {
  const params = DeleteInterviewSessionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid interview session." }); return; }
  const [row] = await db.delete(interviewSessionsTable).where(owns(req.user!.id, params.data.id)).returning({ id: interviewSessionsTable.id });
  if (!row) { res.status(404).json({ error: "Interview session not found." }); return; }
  res.status(204).end();
});

export default router;
