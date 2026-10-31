import { Router, type IRouter } from "express";
import { db, answersTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateAnswerBody,
  CreateAnswerResponse,
  DeleteAnswerParams,
  ListAnswersResponse,
  UpdateAnswerBody,
  UpdateAnswerParams,
  UpdateAnswerResponse,
} from "@workspace/api-zod";
import { serializeAnswer } from "../lib/serialize";

const router: IRouter = Router();

router.get("/answers", async (req, res) => {
  const rows = await db
    .select()
    .from(answersTable)
    .where(eq(answersTable.userId, req.user!.id))
    .orderBy(desc(answersTable.updatedAt));
  res.json(ListAnswersResponse.parse(rows.map(serializeAnswer)));
});

router.post("/answers", async (req, res) => {
  const parsed = CreateAnswerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Question and answer are required." });
    return;
  }
  const [row] = await db
    .insert(answersTable)
    .values({ ...parsed.data, userId: req.user!.id })
    .returning();
  res.status(201).json(CreateAnswerResponse.parse(serializeAnswer(row)));
});

router.put("/answers/:id", async (req, res) => {
  const { id } = UpdateAnswerParams.parse(req.params);
  const parsed = UpdateAnswerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Question and answer are required." });
    return;
  }
  const [row] = await db
    .update(answersTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(answersTable.id, id), eq(answersTable.userId, req.user!.id)))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Answer not found" });
    return;
  }
  res.json(UpdateAnswerResponse.parse(serializeAnswer(row)));
});

router.delete("/answers/:id", async (req, res) => {
  const { id } = DeleteAnswerParams.parse(req.params);
  await db
    .delete(answersTable)
    .where(and(eq(answersTable.id, id), eq(answersTable.userId, req.user!.id)));
  res.status(204).end();
});

export default router;
