import { Router, type IRouter } from "express";
import { db, answersTable, cvsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { analyseHiringPost, computeScore } from "../lib/ai";
import { FIXTURE_RAW_POSTS } from "../lib/linkedinPosts.fixtures";
import {
  DiscoveryError,
  applyFitScores,
  discoverHiringPosts,
  judgementsFromOverlap,
  linkedInPostsProvider,
  type FitJudgement,
} from "../lib/linkedinPosts";

const router: IRouter = Router();

function unavailable(message: string) {
  return { enabled: false, message, posts: [] as const };
}

router.get("/linkedin-posts", (req, res) => {
  const availability = linkedInPostsProvider(process.env, FIXTURE_RAW_POSTS);
  if (!availability.enabled || !availability.provider) {
    res.json(unavailable(availability.message ?? "LinkedIn hiring-post search is turned off."));
    return;
  }
  const roles = req.user?.targetTitles ?? [];
  const locations = req.user?.targetLocations?.length ? req.user.targetLocations : ["UAE"];
  res.json({
    enabled: true,
    message: availability.message,
    provider: availability.provider.id,
    roles,
    locations,
    posts: [],
  });
});

router.post("/linkedin-posts/discover", async (req, res) => {
  const user = req.user!;
  const availability = linkedInPostsProvider(process.env, FIXTURE_RAW_POSTS);
  if (!availability.enabled || !availability.provider) {
    res.json(unavailable(availability.message ?? "LinkedIn hiring-post search is turned off."));
    return;
  }
  if (!user.targetTitles.length) {
    res.status(400).json({ error: "Add at least one target role on your profile." });
    return;
  }
  const cvs = await db.select().from(cvsTable).where(eq(cvsTable.userId, user.id)).orderBy(desc(cvsTable.isDefault));
  if (!cvs.length) {
    res.status(400).json({ error: "Upload a CV first." });
    return;
  }
  const locations = user.targetLocations.length ? user.targetLocations : ["UAE"];
  try {
    const posts = await discoverHiringPosts({
      roles: user.targetTitles,
      locations,
      provider: availability.provider,
    });
    let judgements: FitJudgement[];
    if (availability.provider.id === "fixture") {
      const skills = cvs.flatMap((cv) => cv.skills);
      judgements = judgementsFromOverlap(posts, skills, computeScore);
    } else {
      const answers = await db.select().from(answersTable).where(eq(answersTable.userId, user.id));
      judgements = [];
      for (const post of posts) {
        const analysis = await analyseHiringPost(user, cvs, answers, post.text);
        judgements.push({
          score: analysis.score,
          verdict: analysis.verdict,
          strengths: analysis.strengths,
          gaps: analysis.gaps,
        });
      }
    }
    res.json({
      enabled: true,
      message: availability.message,
      provider: availability.provider.id,
      roles: user.targetTitles,
      locations,
      posts: applyFitScores(posts, judgements),
    });
  } catch (err) {
    if (err instanceof DiscoveryError) {
      res.status(502).json({ error: err.message });
      return;
    }
    throw err;
  }
});

export default router;
