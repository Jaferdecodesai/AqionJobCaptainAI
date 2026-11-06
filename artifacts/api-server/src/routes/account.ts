import { Router, type IRouter } from "express";
import { clerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

/** Permanent account deletion (required by the App Store and Google Play for
 * apps that let people create accounts). All user data cascades from the
 * users row; the sign-in account is removed from Clerk too. */
router.delete("/account", async (req, res) => {
  const user = req.user!;
  await db.delete(usersTable).where(eq(usersTable.id, user.id));
  try {
    await clerkClient.users.deleteUser(user.clerkUserId);
  } catch (err) {
    logger.error({ err }, "Could not delete Clerk user");
  }
  res.status(204).end();
});

export default router;
