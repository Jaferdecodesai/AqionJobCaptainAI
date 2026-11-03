import { Router, type IRouter } from "express";
import { db, answersTable, cvsTable, outreachTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateOutreachBody,
  DeleteOutreachParams,
  GetInsightsResponse,
  ListOutreachResponse,
  UpdateOutreachBody,
  UpdateOutreachParams,
  UpdateOutreachResponse,
} from "@workspace/api-zod";
import { analyseFreelanceJob, analyseHiringPost } from "../lib/ai";
import { serializeOutreach } from "../lib/serialize";
import { logActivity } from "../lib/activity";
import { computeInsights } from "../lib/insights";

const router: IRouter = Router();

router.get("/outreach", async (req, res) => {
  const rows = await db
    .select()
    .from(outreachTable)
    .where(eq(outreachTable.userId, req.user!.id))
    .orderBy(desc(outreachTable.createdAt))
    .limit(100);
  res.json(ListOutreachResponse.parse(rows.map(serializeOutreach)));
});

router.post("/outreach", async (req, res) => {
  const parsed = CreateOutreachBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Paste the full post or job description (at least a few sentences)." });
    return;
  }
  const user = req.user!;
  const cvs = await db
    .select()
    .from(cvsTable)
    .where(eq(cvsTable.userId, user.id))
    .orderBy(desc(cvsTable.isDefault));
  if (!cvs.length) {
    res.status(400).json({ error: "Upload a CV first." });
    return;
  }
  const { kind, text, url } = parsed.data;
  const a =
    kind === "freelance"
      ? await analyseFreelanceJob(user, cvs, text)
      : await analyseHiringPost(
          user,
          cvs,
          await db.select().from(answersTable).where(eq(answersTable.userId, user.id)),
          text,
        );
  const [row] = await db
    .insert(outreachTable)
    .values({
      userId: user.id,
      kind,
      sourceText: text.slice(0, 20000),
      url: url?.trim() || null,
      ...a,
    })
    .returning();
  await logActivity(
    user.id,
    "match",
    kind === "freelance"
      ? `Rated a freelance job "${a.role}" ${a.score}/10${a.channel === "proposal" ? " and drafted a proposal" : ""}`
      : `Scored a hiring post for ${a.role}${a.company ? ` at ${a.company}` : ""} (${a.score})${a.channel === "none" ? "" : `, drafted ${a.channel === "email" ? "an email" : "a message"}`}`,
  );
  res.status(201).json(serializeOutreach(row));
});

router.patch("/outreach/:id", async (req, res) => {
  const { id } = UpdateOutreachParams.parse(req.params);
  const parsed = UpdateOutreachBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { status, subject, message } = parsed.data;
  const [row] = await db
    .update(outreachTable)
    .set({
      ...(status ? { status } : {}),
      ...(subject !== undefined ? { subject } : {}),
      ...(message !== undefined ? { message } : {}),
    })
    .where(and(eq(outreachTable.id, id), eq(outreachTable.userId, req.user!.id)))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(UpdateOutreachResponse.parse(serializeOutreach(row)));
});

router.delete("/outreach/:id", async (req, res) => {
  const { id } = DeleteOutreachParams.parse(req.params);
  await db
    .delete(outreachTable)
    .where(and(eq(outreachTable.id, id), eq(outreachTable.userId, req.user!.id)));
  res.status(204).end();
});

router.get("/insights", async (req, res) => {
  res.json(GetInsightsResponse.parse(await computeInsights(req.user!.id)));
});

export default router;
