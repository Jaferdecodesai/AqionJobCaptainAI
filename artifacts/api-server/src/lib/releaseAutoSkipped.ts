import { and, eq, sql } from "drizzle-orm";
import { db, matchesTable } from "@workspace/db";
import { AUTO_SKIP_REASON_PREFIX } from "./fitGate";

/** Puts jobs the agent skipped for a low score back into the review list. */
export async function releaseAutoSkipped(userId: number): Promise<void> {
  await db
    .update(matchesTable)
    .set({ status: "new", skipReason: null })
    .where(
      and(
        eq(matchesTable.userId, userId),
        eq(matchesTable.status, "skipped"),
        sql`${matchesTable.skipReason} like ${AUTO_SKIP_REASON_PREFIX + "%"}`,
      ),
    );
}
