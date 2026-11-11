import { Router, type IRouter } from "express";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db, portfoliosTable, type PortfolioRow } from "@workspace/db";
import {
  SavePortfolioBody, GeneratePortfolioBody, PublishPortfolioBody,
  GetPublicPortfolioParams, GetPublicPortfolioResponse, SavePortfolioResponse,
  GetPortfolioResponse, type PortfolioContent,
} from "@workspace/api-zod";
import { validatePortfolioContent } from "../lib/career-tools-validation";
import { polishPortfolio } from "../lib/career-tools-ai";

export const portfolioPublicRouter: IRouter = Router();
const router: IRouter = Router();

const owner = (userId: number) => eq(portfoliosTable.userId, userId);
const present = (row: PortfolioRow) => SavePortfolioResponse.parse({
  id: row.id, content: row.content, slug: row.slug,
  published: row.publishedContent !== null && row.publishedAt !== null,
  publishedAt: row.publishedAt, updatedAt: row.updatedAt,
});

async function save(userId: number, content: PortfolioContent) {
  const [row] = await db.insert(portfoliosTable).values({ userId, content })
    .onConflictDoUpdate({ target: portfoliosTable.userId, set: { content, updatedAt: new Date() } }).returning();
  return present(row);
}

portfolioPublicRouter.get("/public/portfolios/:slug", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, noarchive");
  const params = GetPublicPortfolioParams.safeParse(req.params);
  if (!params.success) { res.status(404).json({ error: "Portfolio not available." }); return; }
  const [row] = await db.select({
    slug: portfoliosTable.slug, content: portfoliosTable.publishedContent, publishedAt: portfoliosTable.publishedAt,
  }).from(portfoliosTable).where(and(eq(portfoliosTable.slug, params.data.slug), isNotNull(portfoliosTable.publishedAt), isNotNull(portfoliosTable.publishedContent)));
  if (!row) { res.status(404).json({ error: "Portfolio not available." }); return; }
  res.json(GetPublicPortfolioResponse.parse(row));
});

router.get("/portfolio", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  const [row] = await db.select().from(portfoliosTable).where(owner(req.user!.id));
  res.json(GetPortfolioResponse.parse({ portfolio: row ? present(row) : null }));
});

router.put("/portfolio", async (req, res): Promise<void> => {
  const body = SavePortfolioBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Check your portfolio fields and their lengths." }); return; }
  const error = validatePortfolioContent(body.data);
  if (error) { res.status(400).json({ error }); return; }
  res.json(await save(req.user!.id, body.data));
});

router.post("/portfolio/generate", async (req, res): Promise<void> => {
  const body = GeneratePortfolioBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Enter your name, headline and portfolio information." }); return; }
  const error = validatePortfolioContent(body.data);
  if (error) { res.status(400).json({ error }); return; }
  try {
    const polished = await polishPortfolio(body.data);
    res.json(await save(req.user!.id, polished));
  } catch (err) {
    req.log.warn({ errorType: err instanceof Error ? err.name : "Unknown" }, "Portfolio generation failed");
    res.status(502).json({ error: "We couldn't generate your portfolio summary. Your saved draft hasn't changed. Please try again, or save without AI." });
  }
});

router.post("/portfolio/publish", async (req, res): Promise<void> => {
  const body = PublishPortfolioBody.safeParse(req.body);
  if (!body.success || body.data.consent !== true) {
    res.status(400).json({ error: "Choose a valid address and explicitly consent to publishing the information in your saved draft." });
    return;
  }
  try {
    // Snapshot atomically in SQL; the client cannot publish content belonging to another user.
    const [row] = await db.update(portfoliosTable).set({
      slug: body.data.slug, publishedContent: sql`${portfoliosTable.content}`,
      publishedAt: new Date(), updatedAt: new Date(),
    }).where(owner(req.user!.id)).returning();
    if (!row) { res.status(404).json({ error: "Save a portfolio draft before publishing." }); return; }
    res.json(present(row));
  } catch (err) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError.code === "23505" || pgError.cause?.code === "23505") {
      res.status(409).json({ error: "That portfolio address is already taken. Choose another." });
      return;
    }
    throw err;
  }
});

router.delete("/portfolio/publish", async (req, res): Promise<void> => {
  const [row] = await db.update(portfoliosTable).set({ publishedContent: null, publishedAt: null, updatedAt: new Date() })
    .where(owner(req.user!.id)).returning();
  if (!row) { res.status(404).json({ error: "Portfolio not found." }); return; }
  res.json(present(row));
});

router.delete("/portfolio", async (req, res): Promise<void> => {
  await db.delete(portfoliosTable).where(owner(req.user!.id));
  res.status(204).end();
});

export default router;
