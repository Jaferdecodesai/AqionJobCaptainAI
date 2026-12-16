import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import {
  db,
  applicationsTable,
  emailsTable,
  jobsTable,
  matchesTable,
  type User,
} from "@workspace/db";
import { and, eq, gte, inArray, isNotNull } from "drizzle-orm";
import { sqlCount } from "./sqlDialect";
import { logActivity } from "./activity";
import { attachmentNameFor, renderCvPdf } from "./cvPdf";
import { logger } from "./logger";
import { autoSendAvailable, sendRecruiterEmail } from "./mailer";
import { loadMatch, runTailor } from "./prepare";
import {
  applyUnattendedQueue,
  findRecipientEmail,
  formatSendLog,
  gulfDayStart,
  publicSendError,
  readUnattendedConfig,
  type QueuedApplication,
  type SendLogEntry,
} from "./unattendedSend";

export interface UnattendedReport {
  sent: number;
  skipped: number;
  failed: number;
}

/**
 * Scheduled scans call this after scoring. Manual runs do not.
 * Off unless AQION_EMAIL_APPLY_AUTO_SEND is enabled. Resend is the only sender.
 */
export async function runScheduledUnattendedSends(user: User, freshMatchIds: number[]): Promise<UnattendedReport> {
  const config = readUnattendedConfig(process.env, user.minMatchScore);
  if (!config.enabled) return { sent: 0, skipped: 0, failed: 0 };
  try {
    const queued = await loadQueue(user.id, freshMatchIds);
    const alreadySent = await loadPriorSends(user.id);
    const sentToday = await countAutoSendsToday(user.id);
    if (!(await autoSendAvailable())) {
      const at = new Date().toISOString();
      for (const item of queued) {
        recordSendLog({
          at,
          outcome: "skipped",
          reason: "resend_not_configured",
          matchId: item.matchId,
          company: item.company,
          role: item.role,
          to: item.recipientEmail,
          score: item.score,
        });
      }
      return { sent: 0, skipped: queued.length, failed: 0 };
    }
    const entries = await applyUnattendedQueue({
      config,
      queued,
      sentToday,
      alreadySent,
      send: (item) => deliverOne(user, item),
    });
    for (const entry of entries) recordSendLog(entry);
    return {
      sent: entries.filter((entry) => entry.outcome === "sent").length,
      skipped: entries.filter((entry) => entry.outcome === "skipped").length,
      failed: entries.filter((entry) => entry.outcome === "failed").length,
    };
  } catch (err) {
    logger.error({ err, userId: user.id }, "Unattended email apply stopped");
    return { sent: 0, skipped: 0, failed: 1 };
  }
}

async function loadQueue(userId: number, freshMatchIds: number[]): Promise<QueuedApplication[]> {
  const sentRows = await db
    .select({ matchId: emailsTable.matchId })
    .from(emailsTable)
    .where(and(eq(emailsTable.userId, userId), eq(emailsTable.status, "sent"), isNotNull(emailsTable.matchId)));
  const alreadyMailed = new Set(sentRows.map((row) => row.matchId).filter((id): id is number => id != null));

  const ready = await db
    .select({
      matchId: matchesTable.id,
      score: matchesTable.score,
      company: jobsTable.company,
      role: jobsTable.title,
      description: jobsTable.description,
    })
    .from(applicationsTable)
    .innerJoin(matchesTable, eq(matchesTable.id, applicationsTable.matchId))
    .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
    .where(and(eq(applicationsTable.userId, userId), eq(applicationsTable.status, "ready")));

  const fresh = freshMatchIds.length
    ? await db
        .select({
          matchId: matchesTable.id,
          score: matchesTable.score,
          company: jobsTable.company,
          role: jobsTable.title,
          description: jobsTable.description,
        })
        .from(matchesTable)
        .innerJoin(jobsTable, eq(jobsTable.id, matchesTable.jobId))
        .where(and(eq(matchesTable.userId, userId), inArray(matchesTable.id, freshMatchIds)))
    : [];

  const byId = new Map<number, (typeof ready)[number]>();
  for (const row of [...ready, ...fresh]) {
    if (alreadyMailed.has(row.matchId)) continue;
    byId.set(row.matchId, row);
  }
  return [...byId.values()]
    .sort((a, b) => b.score - a.score || a.matchId - b.matchId)
    .map((row) => ({
      id: String(row.matchId),
      matchId: row.matchId,
      score: row.score,
      company: row.company,
      role: row.role,
      recipientEmail: findRecipientEmail(row.description),
    }));
}

async function loadPriorSends(userId: number) {
  const rows = await db
    .select({ company: emailsTable.company, role: emailsTable.role })
    .from(emailsTable)
    .where(and(eq(emailsTable.userId, userId), inArray(emailsTable.status, ["sent", "submitted"])));
  return rows
    .filter((row) => row.company || row.role)
    .map((row) => ({ company: row.company ?? "", role: row.role }));
}

async function countAutoSendsToday(userId: number): Promise<number> {
  const [row] = await db
    .select({ n: sqlCount() })
    .from(emailsTable)
    .where(
      and(
        eq(emailsTable.userId, userId),
        eq(emailsTable.mode, "auto"),
        eq(emailsTable.status, "sent"),
        isNotNull(emailsTable.sentAt),
        gte(emailsTable.sentAt, gulfDayStart()),
      ),
    );
  return row?.n ?? 0;
}

async function deliverOne(user: User, item: QueuedApplication): Promise<{ id: string }> {
  const to = item.recipientEmail?.trim().toLowerCase();
  if (!to) throw new Error("No recipient email");
  let row = await loadMatch(user.id, item.matchId);
  if (!row) throw new Error("Match not found");
  if (!row.m.tailoredCv || !row.m.coverNote?.trim()) {
    await runTailor(user, row);
    row = (await loadMatch(user.id, item.matchId)) ?? row;
  }
  if (!row.m.tailoredCv || !row.m.coverNote?.trim()) {
    throw new Error("No tailored CV or email body to send");
  }
  const candidate = { fullName: user.fullName, email: user.email, phone: user.phone, city: user.city };
  const pdf = await renderCvPdf(row.m.tailoredCv, candidate);
  const attachmentName = attachmentNameFor(user.fullName, row.j.company);
  const subject = `Application: ${row.j.title}${user.fullName ? ` - ${user.fullName}` : ""}`.slice(0, 160);
  const draft = await upsertDraft(user.id, item.matchId, {
    toEmail: to,
    company: row.j.company,
    role: row.j.title,
    subject,
    body: row.m.coverNote,
    cvSnapshot: row.m.tailoredCv,
    candidate,
    attachmentName,
  });
  if (draft.alreadySent) return { id: draft.providerMessageId ?? `aqion-unattended-${user.id}-${item.matchId}` };
  const emailId = draft.id;
  try {
    const sent = await sendRecruiterEmail({
      idempotencyKey: `aqion-unattended-${user.id}-${item.matchId}`,
      to,
      fromName: user.fullName?.trim() || "An AqionJobCaptainAI candidate",
      replyTo: user.email,
      subject,
      body: row.m.coverNote,
      attachmentName,
      attachment: pdf,
    });
    await db
      .update(emailsTable)
      .set({ status: "sent", mode: "auto", sentAt: new Date(), providerMessageId: sent.id, error: null })
      .where(and(eq(emailsTable.id, emailId), eq(emailsTable.userId, user.id)));
    await db
      .insert(applicationsTable)
      .values({ userId: user.id, matchId: item.matchId, status: "submitted", channel: "email", submittedAt: new Date() })
      .onConflictDoNothing();
    await db
      .update(applicationsTable)
      .set({ status: "submitted", channel: "email", submittedAt: new Date() })
      .where(and(eq(applicationsTable.matchId, item.matchId), eq(applicationsTable.userId, user.id)));
    await db
      .update(matchesTable)
      .set({ status: "approved", autoPrepared: true, skipReason: null })
      .where(and(eq(matchesTable.id, item.matchId), eq(matchesTable.userId, user.id)));
    await logActivity(user.id, "application", `Emailed ${row.j.company} about ${row.j.title} with your tailored CV`);
    return sent;
  } catch (err) {
    const message = publicSendError(err);
    await db
      .update(emailsTable)
      .set({ status: "failed", error: message })
      .where(and(eq(emailsTable.id, emailId), eq(emailsTable.userId, user.id)));
    throw err;
  }
}

async function upsertDraft(
  userId: number,
  matchId: number,
  fields: {
    toEmail: string;
    company: string;
    role: string;
    subject: string;
    body: string;
    cvSnapshot: NonNullable<Awaited<ReturnType<typeof loadMatch>>>["m"]["tailoredCv"];
    candidate: { fullName: string | null; email: string | null; phone: string | null; city: string | null };
    attachmentName: string;
  },
): Promise<{ id: number; alreadySent: boolean; providerMessageId: string | null }> {
  const idempotencyKey = `aqion-unattended-${userId}-${matchId}`;
  const [existing] = await db.select().from(emailsTable).where(eq(emailsTable.idempotencyKey, idempotencyKey));
  if (existing?.status === "sent") {
    return { id: existing.id, alreadySent: true, providerMessageId: existing.providerMessageId };
  }
  const values = {
    toEmail: fields.toEmail,
    company: fields.company,
    role: fields.role,
    subject: fields.subject,
    body: fields.body,
    cvSnapshot: fields.cvSnapshot!,
    candidate: fields.candidate,
    attachmentName: fields.attachmentName,
    mode: "auto" as const,
    status: "draft",
    error: null,
  };
  if (existing) {
    const [updated] = await db.update(emailsTable).set(values).where(eq(emailsTable.id, existing.id)).returning();
    return { id: updated.id, alreadySent: false, providerMessageId: null };
  }
  const [created] = await db
    .insert(emailsTable)
    .values({ userId, matchId, idempotencyKey, ...values })
    .returning();
  return { id: created.id, alreadySent: false, providerMessageId: null };
}

export function recordSendLog(entry: SendLogEntry): void {
  logger.info(
    { emailApply: { outcome: entry.outcome, reason: entry.reason, matchId: entry.matchId, company: entry.company, role: entry.role } },
    "unattended email apply",
  );
  const path = process.env.AQION_EMAIL_APPLY_LOG_PATH?.trim();
  if (!path) return;
  try {
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, `${formatSendLog(entry)}\n`, { mode: 0o600 });
  } catch (err) {
    logger.warn({ err }, "Could not append the email apply log");
  }
}
