import { db, activityTable } from "@workspace/db";
import { logger } from "./logger";

export type ActivityKind =
  | "run"
  | "match"
  | "approval"
  | "skip"
  | "question"
  | "application"
  | "cv"
  | "profile";

export async function logActivity(
  userId: number,
  kind: ActivityKind,
  message: string,
): Promise<void> {
  try {
    await db.insert(activityTable).values({ userId, kind, message });
  } catch (err) {
    logger.warn({ err }, "Failed to write activity");
  }
}
