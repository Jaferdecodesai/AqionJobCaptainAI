import { Router, type IRouter } from "express";
import { db, cvsTable } from "@workspace/db";
import { and, asc, eq, ne } from "drizzle-orm";
import {
  DeleteCvParams,
  ReviewCvParams,
  ReviewCvResponse,
  ListCvsResponse,
  UpdateCvBody,
  UpdateCvParams,
  UpdateCvResponse,
  UploadCvBody,
  UploadCvResponse,
} from "@workspace/api-zod";
import { serializeCv } from "../lib/serialize";
import { CvParseError, extractCvText } from "../lib/cvParse";
import { analyzeCv, reviewCv } from "../lib/ai";
import { computeInsights } from "../lib/insights";
import { logActivity } from "../lib/activity";

const MAX_CVS = 3;
const router: IRouter = Router();

router.get("/cvs", async (req, res) => {
  const rows = await db
    .select()
    .from(cvsTable)
    .where(eq(cvsTable.userId, req.user!.id))
    .orderBy(asc(cvsTable.id));
  res.json(ListCvsResponse.parse(rows.map(serializeCv)));
});

router.post("/cvs", async (req, res) => {
  const parsed = UploadCvBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please choose a file and give the CV a name." });
    return;
  }
  const userId = req.user!.id;
  const existing = await db.select({ id: cvsTable.id }).from(cvsTable).where(eq(cvsTable.userId, userId));
  if (existing.length >= MAX_CVS) {
    res.status(400).json({ error: "You can keep up to 3 CVs. Delete one to upload another." });
    return;
  }
  const { label, fileName, mimeType, fileBase64 } = parsed.data;
  let text: string;
  try {
    text = await extractCvText(fileName, mimeType, Buffer.from(fileBase64, "base64"));
  } catch (err) {
    if (err instanceof CvParseError) {
      res.status(400).json({ error: err.message });
      return;
    }
    req.log.warn({ err }, "CV parsing failed");
    res.status(400).json({ error: "We could not read this file. Try a different PDF or DOCX." });
    return;
  }
  const analysis = await analyzeCv(text);
  const [row] = await db
    .insert(cvsTable)
    .values({
      userId,
      label: label.trim(),
      fileName,
      isDefault: existing.length === 0,
      text,
      summary: analysis.summary || null,
      skills: analysis.skills,
      titles: analysis.titles,
      yearsExperience: analysis.yearsExperience,
    })
    .returning();
  await logActivity(userId, "cv", `Read your CV "${row.label}" and found ${row.skills.length} skills`);
  res.status(201).json(UploadCvResponse.parse(serializeCv(row)));
});

router.patch("/cvs/:id", async (req, res) => {
  const { id } = UpdateCvParams.parse(req.params);
  const body = UpdateCvBody.parse(req.body);
  const userId = req.user!.id;
  const [cv] = await db
    .select()
    .from(cvsTable)
    .where(and(eq(cvsTable.id, id), eq(cvsTable.userId, userId)));
  if (!cv) {
    res.status(404).json({ error: "CV not found" });
    return;
  }
  if (body.isDefault) {
    await db
      .update(cvsTable)
      .set({ isDefault: false })
      .where(and(eq(cvsTable.userId, userId), ne(cvsTable.id, id)));
  }
  const [row] = await db
    .update(cvsTable)
    .set({
      ...(body.label !== undefined ? { label: body.label.trim() } : {}),
      ...(body.isDefault ? { isDefault: true } : {}),
    })
    .where(eq(cvsTable.id, id))
    .returning();
  res.json(UpdateCvResponse.parse(serializeCv(row)));
});

router.post("/cvs/:id/review", async (req, res) => {
  const { id } = ReviewCvParams.parse(req.params);
  const user = req.user!;
  const [cv] = await db
    .select()
    .from(cvsTable)
    .where(and(eq(cvsTable.id, id), eq(cvsTable.userId, user.id)));
  if (!cv) {
    res.status(404).json({ error: "CV not found" });
    return;
  }
  const insights = await computeInsights(user.id);
  const review = await reviewCv(user, cv, insights.topSkills.slice(0, 15).map((s) => s.skill));
  const [row] = await db
    .update(cvsTable)
    .set({ review, reviewedAt: new Date() })
    .where(eq(cvsTable.id, id))
    .returning();
  await logActivity(user.id, "cv", `Checked your CV "${row.label}": ${review.score}/100`);
  res.json(ReviewCvResponse.parse(serializeCv(row)));
});

router.delete("/cvs/:id", async (req, res) => {
  const { id } = DeleteCvParams.parse(req.params);
  const userId = req.user!.id;
  const [deleted] = await db
    .delete(cvsTable)
    .where(and(eq(cvsTable.id, id), eq(cvsTable.userId, userId)))
    .returning();
  if (deleted?.isDefault) {
    const [next] = await db.select().from(cvsTable).where(eq(cvsTable.userId, userId)).orderBy(asc(cvsTable.id)).limit(1);
    if (next) await db.update(cvsTable).set({ isDefault: true }).where(eq(cvsTable.id, next.id));
  }
  res.status(204).end();
});

export default router;
