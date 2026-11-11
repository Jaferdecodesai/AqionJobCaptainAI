import { db, runsTable, usersTable } from "@workspace/db";
import { and, eq, gte } from "drizzle-orm";
import { startRun } from "./agent";
import { seedEmployers, refreshEmployers } from "./employers";
import { runDueMailboxJobs } from "./mailbox/jobs";
import { logger } from "./logger";
import { localPreviewEnabled } from "./localPreview";
import {
  classifyScheduleFailure,
  currentSlotKey,
  lastSlot,
  nextRunAt,
  planScheduledUsers,
  readScheduleSlots,
  scheduleErrorMessage,
  type ScheduleSlot,
} from "./scheduleSlots";

export { nextRunAt, currentSlotKey, lastSlot };

export const RUN_HOURS_GST = [9, 18];

async function recordScheduleError(userId: number, message: string): Promise<void> {
  await db.insert(runsTable).values({
    userId,
    trigger: "scheduled",
    slotKey: null,
    status: "failed",
    error: message.slice(0, 300),
    finishedAt: new Date(),
  });
}

/** If the server was asleep during a scheduled slot, run it when the user opens the app. */
export async function catchUpMissedRun(user: {
  id: number;
  onboardingComplete: boolean;
  agentPaused: boolean;
  scheduleSlots?: string[] | null;
}): Promise<void> {
  if (localPreviewEnabled()) return;
  if (!user.onboardingComplete || user.agentPaused) return;
  const parsed = readScheduleSlots(user.scheduleSlots);
  if (parsed.error) {
    logger.warn({ userId: user.id }, "Schedule configuration is invalid");
    return;
  }
  const slot = lastSlot(new Date(), parsed.slots);
  if (!slot) return;
  const [recent] = await db
    .select({ id: runsTable.id })
    .from(runsTable)
    .where(and(eq(runsTable.userId, user.id), gte(runsTable.startedAt, slot.at)))
    .limit(1);
  if (recent) return;
  const run = await startRun(user.id, "scheduled", slot.key);
  if (run) logger.info({ userId: user.id, slot: slot.key }, "Missed scheduled run caught up");
}

export async function runSchedulerTick(now = new Date()): Promise<{
  started: number;
  scheduleErrors: number;
  mailboxJobs: { processed: number; failed: number };
}> {
  const users = await db
    .select({
      id: usersTable.id,
      slots: usersTable.scheduleSlots,
      paused: usersTable.agentPaused,
      onboarded: usersTable.onboardingComplete,
    })
    .from(usersTable);
  const plan = planScheduledUsers(
    now,
    users.map((u) => ({ id: u.id, slots: u.slots, paused: u.paused, onboarded: u.onboarded })),
  );
  let started = 0;
  for (const item of plan.start) {
    try {
      const run = await startRun(item.id, "scheduled", item.slotKey);
      if (run) {
        started += 1;
        logger.info({ userId: item.id, slot: item.slotKey }, "Scheduled run started");
      }
    } catch (err) {
      if (classifyScheduleFailure(err) === "duplicate_slot") continue;
      const message = scheduleErrorMessage(err);
      await recordScheduleError(item.id, `Scheduled run for ${item.slotKey} failed: ${message}`);
      logger.error({ err, userId: item.id, slot: item.slotKey }, "Scheduled run failed to start");
    }
  }
  for (const item of plan.errors) {
    await recordScheduleError(item.id, item.message);
    logger.error({ userId: item.id }, "Scheduled run skipped because the schedule is invalid");
  }
  const mailboxJobs = await runDueMailboxJobs().catch((err) => {
    logger.error({ err }, "Mailbox retry jobs failed");
    return { processed: 0, failed: 0 };
  });
  return { started, scheduleErrors: plan.errors.length, mailboxJobs };
}

export async function startScheduler(): Promise<void> {
  await seedEmployers();
  void refreshEmployers().catch((err) => logger.warn({ err }, "Initial scan failed"));
  setInterval(() => {
    runSchedulerTick().catch((err) => logger.error({ err }, "Scheduler tick failed"));
  }, 60 * 1000);
  const upcoming = nextRunAt(new Date(), ["09:00", "18:00"] as ScheduleSlot[]);
  logger.info({ nextRunAt: upcoming?.toISOString() ?? null }, "Scheduler started");
}
