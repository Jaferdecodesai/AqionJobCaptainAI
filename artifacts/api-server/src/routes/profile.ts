import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetProfileResponse, UpdateProfileBody, UpdateProfileResponse } from "@workspace/api-zod";
import { serializeProfile } from "../lib/serialize";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

router.get("/profile", (req, res) => {
  res.json(GetProfileResponse.parse(serializeProfile(req.user!)));
});

router.put("/profile", async (req, res) => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const body = parsed.data;
  const clean = (arr?: string[]) =>
    arr ? [...new Set(arr.map((s) => s.trim()).filter(Boolean))] : undefined;
  const wasComplete = req.user!.onboardingComplete;
  const wasPaused = req.user!.agentPaused;
  const [updated] = await db
    .update(usersTable)
    .set({
      ...body,
      targetTitles: clean(body.targetTitles),
      targetLocations: clean(body.targetLocations),
      excludedCompanies: clean(body.excludedCompanies),
      excludedTitles: clean(body.excludedTitles),
    })
    .where(eq(usersTable.id, req.user!.id))
    .returning();
  if (!wasComplete && updated.onboardingComplete) {
    await logActivity(updated.id, "profile", "Setup finished. Your agent is live");
  } else if (body.agentPaused !== undefined && body.agentPaused !== wasPaused) {
    await logActivity(
      updated.id,
      "profile",
      updated.agentPaused ? "Agent paused. Scheduled runs are off" : "Agent resumed",
    );
  }
  res.json(UpdateProfileResponse.parse(serializeProfile(updated)));
});

export default router;
