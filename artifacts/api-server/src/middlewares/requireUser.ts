import type { NextFunction, Request, Response } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { db, usersTable, type User } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";
import { localPreviewUserId } from "../lib/localPreview";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Requires a Clerk session and loads (or creates on first visit) the local
 * AqionJobCaptainAI user row for it. */
export async function requireUser(req: Request, res: Response, next: NextFunction) {
  let clerkUserId: string | undefined;
  try {
    const auth = getAuth(req);
    clerkUserId = (auth?.sessionClaims?.userId as string | undefined) || auth?.userId || undefined;
  } catch {
    clerkUserId = undefined;
  }
  if (!clerkUserId) {
    const previewId = localPreviewUserId(req);
    if (!previewId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    try {
      const [previewUser] = await db.select().from(usersTable).where(eq(usersTable.id, previewId));
      if (!previewUser) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }
      req.user = previewUser;
      next();
    } catch (err) {
      next(err);
    }
    return;
  }
  try {
    let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkUserId, clerkUserId));
    if (!user) {
      let email: string | null = null;
      let fullName: string | null = null;
      try {
        const cu = await clerkClient.users.getUser(clerkUserId);
        email = cu.primaryEmailAddress?.emailAddress ?? cu.emailAddresses[0]?.emailAddress ?? null;
        fullName = [cu.firstName, cu.lastName].filter(Boolean).join(" ") || null;
      } catch (err) {
        logger.warn({ err }, "Could not load Clerk user details");
      }
      [user] = await db
        .insert(usersTable)
        .values({ clerkUserId, email, fullName, targetLocations: ["Dubai"] })
        .onConflictDoNothing()
        .returning();
      if (!user) {
        [user] = await db.select().from(usersTable).where(eq(usersTable.clerkUserId, clerkUserId));
      }
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
