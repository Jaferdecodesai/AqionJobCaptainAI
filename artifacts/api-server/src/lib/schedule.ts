import { db, runsTable, usersTable } from "@workspace/db";
import { and, eq, gte } from "drizzle-orm";
import { startRun } from "./agent";
import { seedEmployers, refreshEmployers } from "./employers";
import { logger } from "./logger";

/** Gulf Standard Time is UTC+4 all year (no daylight saving). */
const GST_OFFSET_MS = 4 * 60 * 60 * 1000;
export const RUN_HOURS_GST = [9, 18];

/** Next scheduled run time (09:00 or 18:00 Gulf time) after `from`. */
export function nextRunAt(from = new Date()): Date {
  const gst = new Date(from.getTime() + GST_OFFSET_MS);
  for (let dayOffset = 0; dayOffset < 2; dayOffset++) {
    for (const h of RUN_HOURS_GST) {
      const candidate = Date.UTC(
        gst.getUTCFullYear(),
        gst.getUTCMonth(),
        gst.getUTCDate() + dayOffset,
        h,
      ) - GST_OFFSET_MS;
      if (candidate > from.getTime()) return new Date(candidate);
    }
  }
  return new Date(from.getTime() + 24 * 3600 * 1000);
}

/** The slot key (e.g. 2026-10-31T09) of the scheduled slot we are inside, if
 * the current Gulf time is within the first 50 minutes after 09:00 or 18:00. */
function currentSlotKey(now = new Date()): string | null {
  const gst = new Date(now.getTime() + GST_OFFSET_MS);
  const h = gst.getUTCHours();
  if (!RUN_HOURS_GST.includes(h) || gst.getUTCMinutes() >= 50) return null;
  return `${gst.toISOString().slice(0, 10)}T${String(h).padStart(2, "0")}`;
}

/** The most recent scheduled slot at or before `now`, with its start time. */
export function lastSlot(now = new Date()): { key: string; at: Date } {
  const gst = new Date(now.getTime() + GST_OFFSET_MS);
  for (let dayOffset = 0; dayOffset >= -1; dayOffset--) {
    for (const h of [...RUN_HOURS_GST].reverse()) {
      const at = Date.UTC(gst.getUTCFullYear(), gst.getUTCMonth(), gst.getUTCDate() + dayOffset, h);
      if (at <= gst.getTime()) {
        const key = `${new Date(at).toISOString().slice(0, 10)}T${String(h).padStart(2, "0")}`;
        return { key, at: new Date(at - GST_OFFSET_MS) };
      }
    }
  }
  return { key: "", at: new Date(0) };
}

/** If the server was asleep or restarted during a scheduled slot, run the
 * missed slot the next time the user opens the app. */
export async function catchUpMissedRun(user: {
  id: number;
  onboardingComplete: boolean;
  agentPaused: boolean;
}): Promise<void> {
  if (!user.onboardingComplete || user.agentPaused) return;
  const slot = lastSlot();
  const [recent] = await db
    .select({ id: runsTable.id })
    .from(runsTable)
    .where(and(eq(runsTable.userId, user.id), gte(runsTable.startedAt, slot.at)))
    .limit(1);
  if (recent) return;
  const run = await startRun(user.id, "scheduled", slot.key);
  if (run) logger.info({ userId: user.id, slot: slot.key }, "Missed scheduled run caught up");
}

async function tick(): Promise<void> {
  const slot = currentSlotKey();
  if (!slot) return;
  const users = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(and(eq(usersTable.onboardingComplete, true), eq(usersTable.agentPaused, false)));
  for (const u of users) {
    // The unique (userId, slotKey) index makes this idempotent across ticks
    // and server restarts.
    const run = await startRun(u.id, "scheduled", slot);
    if (run) logger.info({ userId: u.id, slot }, "Scheduled run started");
  }
}

export async function startScheduler(): Promise<void> {
  await seedEmployers();
  void refreshEmployers().catch((err) => logger.warn({ err }, "Initial scan failed"));
  setInterval(() => {
    tick().catch((err) => logger.error({ err }, "Scheduler tick failed"));
  }, 60 * 1000);
  logger.info({ nextRunAt: nextRunAt().toISOString() }, "Scheduler started");
}
