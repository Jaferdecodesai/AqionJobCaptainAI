import { db, emailsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { renderCvPdf } from "../cvPdf";
import { logger } from "../logger";
import { drizzleMailboxStore } from "./drizzleStore";
import { providerClient } from "./providers";
import { MailboxError, retryDelayMs, saveProviderDraft } from "./service";

/** Claims due provider-draft retries. Never sends mail. */
export async function runDueMailboxJobs(limit = 5): Promise<{ processed: number; failed: number }> {
  const jobs = await drizzleMailboxStore.claimDueJobs(new Date(), limit);
  let processed = 0;
  let failed = 0;
  for (const job of jobs) {
    try {
      const [row] = await db
        .select()
        .from(emailsTable)
        .where(and(eq(emailsTable.id, job.emailId), eq(emailsTable.userId, job.userId)));
      if (!row) {
        await drizzleMailboxStore.finishJob(job.id, "failed", "Email no longer exists.");
        failed += 1;
        continue;
      }
      const pdf = await renderCvPdf(row.cvSnapshot, row.candidate);
      const client = providerClient(job.provider);
      await saveProviderDraft(drizzleMailboxStore, client ? { [job.provider]: client } : {}, {
        userId: job.userId,
        emailId: job.emailId,
        provider: job.provider,
        attachment: pdf,
        fromJob: true,
      });
      await drizzleMailboxStore.finishJob(job.id, "succeeded", null);
      processed += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Retry failed.";
      const retryable = err instanceof MailboxError && err.code === "retryable";
      if (retryable && job.attempts < job.maxAttempts) {
        await drizzleMailboxStore.rescheduleJob(job.id, new Date(Date.now() + retryDelayMs(job.attempts)), message);
        logger.warn({ jobId: job.id, userId: job.userId }, "Provider draft retry rescheduled");
      } else {
        await drizzleMailboxStore.finishJob(job.id, "failed", message.slice(0, 300));
        failed += 1;
        logger.warn({ jobId: job.id, userId: job.userId }, "Provider draft retry stopped");
      }
    }
  }
  return { processed, failed };
}
