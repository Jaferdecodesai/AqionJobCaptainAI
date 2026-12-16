import { Router, type IRouter, type Request, type Response } from "express";
import {
  db,
  dialect,
  answersTable,
  cvsTable,
  emailsTable,
  outreachTable,
  type EmailRow,
  type JobRow,
  type User,
} from "@workspace/db";
import { and, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { sqlCount, sqlInstant } from "../lib/sqlDialect";
import {
  CreateEmailBody,
  DeleteEmailParams,
  GetEmailParams,
  GetEmailResponse,
  GetEmailStatsResponse,
  ListEmailsResponse,
  MarkEmailSentParams,
  SendEmailParams,
  UpdateEmailBody,
  UpdateEmailParams,
} from "@workspace/api-zod";
import { loadMatch, NoCvError, runTailor } from "../lib/prepare";
import { tailorForJob } from "../lib/ai";
import { attachmentNameFor, renderCvPdf } from "../lib/cvPdf";
import { autoSendAvailable, MailerUnavailableError, sendRecruiterEmail } from "../lib/mailer";
import { logActivity } from "../lib/activity";
import { emailIsFinal, emailStage } from "../lib/emailStage";
import { MailboxError, mailboxHttpStatus } from "../lib/mailbox/service";
import { saveOwnedProviderDraft } from "./mailboxes";
import { SaveEmailProviderDraftBody, SaveEmailProviderDraftParams } from "@workspace/api-zod";

const router: IRouter = Router();

/** Automatic sends per user per Gulf-time day (plan limit, also protects the
 * sending domain's reputation). */
const DAILY_AUTO_LIMIT = 20;

function gulfDayStart(now = new Date()): Date {
  const gulf = new Date(now.getTime() + 4 * 3600_000);
  gulf.setUTCHours(0, 0, 0, 0);
  return new Date(gulf.getTime() - 4 * 3600_000);
}

function fromNameFor(e: Pick<EmailRow, "candidate">) {
  return e.candidate.fullName?.trim() || "A JobCaptain candidate";
}

function summary(e: EmailRow) {
  return {
    id: e.id,
    toEmail: e.toEmail,
    company: e.company,
    role: e.role,
    subject: e.subject,
    preview: e.body.replace(/\s+/g, " ").trim().slice(0, 140),
    attachmentName: e.attachmentName,
    mode: (e.mode as "auto" | "own_email" | null) ?? null,
    status: (["draft", "provider_draft", "submitted", "sent", "failed"].includes(e.status) ? e.status : "draft") as
      | "draft"
      | "provider_draft"
      | "submitted"
      | "sent"
      | "failed",
    stage: emailStage(e.status),
    placement: e.placement === "provider" ? "provider" : "local",
    mailboxProvider: e.mailboxProvider === "gmail" || e.mailboxProvider === "outlook" ? e.mailboxProvider : null,
    providerDraftId: e.providerDraftId,
    providerDraftUrl: e.providerDraftUrl,
    attemptCount: e.attemptCount ?? 0,
    syncUncertain: e.syncUncertain ?? false,
    lastAttemptAt: e.lastAttemptAt?.toISOString() ?? null,
    matchId: e.matchId,
    outreachId: e.outreachId,
    sentAt: e.sentAt?.toISOString() ?? null,
    createdAt: e.createdAt.toISOString(),
  };
}

function detail(e: EmailRow) {
  return {
    ...summary(e),
    body: e.body,
    fromName: fromNameFor(e),
    replyTo: e.candidate.email,
    error: e.error,
    cv: e.cvSnapshot,
    candidate: e.candidate,
  };
}

async function own(req: Request, id: number) {
  const [row] = await db
    .select()
    .from(emailsTable)
    .where(and(eq(emailsTable.id, id), eq(emailsTable.userId, req.user!.id)));
  return row ?? null;
}

function candidateOf(u: User) {
  return { fullName: u.fullName, email: u.email, phone: u.phone, city: u.city };
}

router.get("/emails", async (req, res) => {
  const rows = await db
    .select()
    .from(emailsTable)
    .where(eq(emailsTable.userId, req.user!.id))
    .orderBy(desc(sql`coalesce(${emailsTable.sentAt}, ${emailsTable.createdAt})`))
    .limit(200);
  res.json(ListEmailsResponse.parse(rows.map(summary)));
});

router.get("/emails/stats", async (req, res) => {
  const uid = req.user!.id;
  const today = gulfDayStart();
  const week = new Date(Date.now() - 7 * 86400_000);
  const [s] = await db
    .select({
      sent: sql<number>`cast(count(case when ${emailsTable.status} in ('sent', 'submitted') then 1 end) as int)`,
      sentToday: sql<number>`cast(count(case when ${emailsTable.status} in ('sent', 'submitted') and ${emailsTable.sentAt} >= ${sqlInstant(today)} then 1 end) as int)`,
      sentThisWeek: sql<number>`cast(count(case when ${emailsTable.status} in ('sent', 'submitted') and ${emailsTable.sentAt} >= ${sqlInstant(week)} then 1 end) as int)`,
      drafts: sql<number>`cast(count(case when ${emailsTable.status} in ('draft', 'provider_draft', 'failed') then 1 end) as int)`,
      localDrafts: sql<number>`cast(count(case when ${emailsTable.status} in ('draft', 'failed') then 1 end) as int)`,
      providerDrafts: sql<number>`cast(count(case when ${emailsTable.status} = 'provider_draft' then 1 end) as int)`,
      companies: sql<number>`cast(count(distinct case when ${emailsTable.status} in ('sent', 'submitted') then lower(${emailsTable.company}) end) as int)`,
      autoSent: sql<number>`cast(count(case when ${emailsTable.status} = 'sent' and ${emailsTable.mode} = 'auto' then 1 end) as int)`,
    })
    .from(emailsTable)
    .where(eq(emailsTable.userId, uid));
  res.json(
    GetEmailStatsResponse.parse({
      sent: s?.sent ?? 0,
      sentToday: s?.sentToday ?? 0,
      sentThisWeek: s?.sentThisWeek ?? 0,
      drafts: s?.drafts ?? 0,
      localDrafts: s?.localDrafts ?? 0,
      providerDrafts: s?.providerDrafts ?? 0,
      companies: s?.companies ?? 0,
      autoSent: s?.autoSent ?? 0,
      dailyLimit: DAILY_AUTO_LIMIT,
      autoAvailable: await autoSendAvailable(),
    }),
  );
});

router.post("/emails", async (req, res) => {
  const parsed = CreateEmailBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid recruiter email address." });
    return;
  }
  const { matchId, outreachId } = parsed.data;
  const toEmail = parsed.data.toEmail?.trim().toLowerCase();
  if (!matchId === !outreachId) {
    res.status(400).json({ error: "Pick one job or hiring post to email about." });
    return;
  }
  const user = req.user!;

  // Reuse an open draft for the same job instead of tailoring twice.
  const [existing] = await db
    .select()
    .from(emailsTable)
    .where(
      and(
        eq(emailsTable.userId, user.id),
        matchId ? eq(emailsTable.matchId, matchId) : eq(emailsTable.outreachId, outreachId!),
        inArray(emailsTable.status, ["draft", "provider_draft", "failed"]),
      ),
    );
  if (existing) {
    if (toEmail && toEmail !== existing.toEmail) {
      const [row] = await db.update(emailsTable).set({ toEmail }).where(eq(emailsTable.id, existing.id)).returning();
      res.status(201).json(detail(row));
      return;
    }
    res.status(201).json(detail(existing));
    return;
  }

  try {
    if (matchId) {
      let row = await loadMatch(user.id, matchId);
      if (!row) {
        res.status(404).json({ error: "Job not found." });
        return;
      }
      if (!toEmail) {
        res.status(400).json({ error: "Add the recruiter's email address." });
        return;
      }
      if (!row.m.tailoredCv || !row.m.coverNote) {
        await runTailor(user, row);
        row = (await loadMatch(user.id, matchId))!;
      }
      const [created] = await db
        .insert(emailsTable)
        .values({
          userId: user.id,
          matchId,
          toEmail,
          company: row.j.company,
          role: row.j.title,
          subject: `Application: ${row.j.title}${user.fullName ? ` - ${user.fullName}` : ""}`.slice(0, 160),
          body: row.m.coverNote!,
          cvSnapshot: row.m.tailoredCv!,
          candidate: candidateOf(user),
          attachmentName: attachmentNameFor(user.fullName, row.j.company),
        })
        .returning();
      res.status(201).json(detail(created));
      return;
    }

    const [post] = await db
      .select()
      .from(outreachTable)
      .where(and(eq(outreachTable.id, outreachId!), eq(outreachTable.userId, user.id)));
    if (!post) {
      res.status(404).json({ error: "Hiring post not found." });
      return;
    }
    const to = toEmail ?? post.contactEmail?.toLowerCase();
    if (!to) {
      res.status(400).json({ error: "This post has no email address. Add the recruiter's email." });
      return;
    }
    const cvs = await db.select().from(cvsTable).where(eq(cvsTable.userId, user.id)).orderBy(desc(cvsTable.isDefault));
    if (!cvs.length) throw new NoCvError();
    const answers = await db.select().from(answersTable).where(eq(answersTable.userId, user.id));
    const pseudoJob = {
      company: post.company ?? "the hiring team",
      title: post.role,
      location: user.city ?? "UAE",
      workMode: null,
      department: null,
      description: post.sourceText,
    } as unknown as JobRow;
    const t = await tailorForJob(user, cvs[0], answers, pseudoJob, []);
    const body = post.channel === "email" && post.message ? post.message : t.coverNote;
    if (!body) {
      res.status(400).json({ error: "The message was empty, so no email was saved." });
      return;
    }
    const [created] = await db
      .insert(emailsTable)
      .values({
        userId: user.id,
        outreachId: post.id,
        toEmail: to,
        company: post.company,
        role: post.role,
        subject: (post.subject ?? `Application: ${post.role}${user.fullName ? ` - ${user.fullName}` : ""}`).slice(0, 160),
        body,
        cvSnapshot: t.cv,
        candidate: candidateOf(user),
        attachmentName: attachmentNameFor(user.fullName, post.company),
      })
      .returning();
    res.status(201).json(detail(created));
  } catch (err) {
    if (err instanceof NoCvError) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  }
});

router.get("/emails/:id", async (req, res) => {
  const { id } = GetEmailParams.parse(req.params);
  const row = await own(req, id);
  if (!row) {
    res.status(404).json({ error: "Email not found." });
    return;
  }
  res.json(GetEmailResponse.parse(detail(row)));
});

router.patch("/emails/:id", async (req, res) => {
  const { id } = UpdateEmailParams.parse(req.params);
  const parsed = UpdateEmailBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Check the email address, subject and message." });
    return;
  }
  const row = await own(req, id);
  if (!row) {
    res.status(404).json({ error: "Email not found." });
    return;
  }
  if (emailIsFinal(row.status)) {
    res.status(409).json({ error: "This email is already recorded as submitted." });
    return;
  }
  const { toEmail, subject, body } = parsed.data;
  const [updated] = await db
    .update(emailsTable)
    .set({
      ...(toEmail ? { toEmail: toEmail.trim().toLowerCase() } : {}),
      ...(subject ? { subject } : {}),
      ...(body ? { body } : {}),
    })
    .where(eq(emailsTable.id, id))
    .returning();
  res.json(detail(updated));
});

router.delete("/emails/:id", async (req, res) => {
  const { id } = DeleteEmailParams.parse(req.params);
  const row = await own(req, id);
  if (row && emailIsFinal(row.status)) {
    res.status(409).json({ error: "Submitted emails stay in your outbox." });
    return;
  }
  await db.delete(emailsTable).where(and(eq(emailsTable.id, id), eq(emailsTable.userId, req.user!.id)));
  res.status(204).end();
});

router.get("/emails/:id/cv.pdf", async (req, res) => {
  const { id } = GetEmailParams.parse(req.params);
  const row = await own(req, id);
  if (!row) {
    res.status(404).json({ error: "Email not found." });
    return;
  }
  const pdf = await renderCvPdf(row.cvSnapshot, row.candidate);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${row.attachmentName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.send(Buffer.from(pdf));
});

router.post("/emails/:id/send", async (req: Request, res: Response) => {
  const { id } = SendEmailParams.parse(req.params);
  const userId = req.user!.id;
  // Serialize sends for this customer across processes, including the daily cap.
  // A stable provider key also protects a retry after a lost provider response.
  const result = await db.transaction(async (tx) => {
    if (dialect === "pg") {
      await tx.execute(sql`select pg_advisory_xact_lock(740001, ${userId})`);
    }
    const [row] = await tx.select().from(emailsTable)
      .where(and(eq(emailsTable.id, id), eq(emailsTable.userId, userId)));
    if (!row) return { status: 404, data: { error: "Email not found." }, activity: null };
    if (emailIsFinal(row.status)) return { status: 200, data: detail(row), activity: null };
    const [{ n }] = await tx.select({ n: sqlCount() }).from(emailsTable).where(and(
      eq(emailsTable.userId, userId), eq(emailsTable.mode, "auto"),
      isNotNull(emailsTable.sentAt), gte(emailsTable.sentAt, gulfDayStart()),
    ));
    if (n >= DAILY_AUTO_LIMIT) return { status: 429, data: { error: `You've hit today's limit of ${DAILY_AUTO_LIMIT} automatic emails. It resets at midnight UAE time.` }, activity: null };
    try {
      const pdf = await renderCvPdf(row.cvSnapshot, row.candidate);
      const sent = await sendRecruiterEmail({
        idempotencyKey: `jobcaptain-email-${userId}-${id}`,
        to: row.toEmail, fromName: fromNameFor(row), replyTo: row.candidate.email,
        subject: row.subject, body: row.body, attachmentName: row.attachmentName, attachment: pdf,
      });
      const [updated] = await tx.update(emailsTable)
        .set({ status: "sent", mode: "auto", sentAt: new Date(), providerMessageId: sent.id, error: null })
        .where(and(eq(emailsTable.id, id), eq(emailsTable.userId, userId))).returning();
      return { status: 200, data: detail(updated), activity: `Emailed ${row.company ?? "a recruiter"} about ${row.role} with your tailored CV` };
    } catch (err) {
      if (err instanceof MailerUnavailableError) return { status: 503, data: { error: err.message }, activity: null };
      const message = err instanceof Error ? err.message : "Sending failed.";
      await tx.update(emailsTable).set({ status: "failed", error: message.slice(0, 300) })
        .where(and(eq(emailsTable.id, id), eq(emailsTable.userId, userId)));
      return { status: 502, data: { error: message }, activity: null };
    }
  });
  if (result.activity) {
    // A feed failure must never turn an actually sent email into a failed draft.
    await logActivity(userId, "application", result.activity).catch((err) => {
      req.log.warn({ err }, "Sent email activity could not be recorded");
    });
  }
  res.status(result.status).json(result.data);
});

router.post("/emails/:id/mark-sent", async (req, res) => {
  const { id } = MarkEmailSentParams.parse(req.params);
  const row = await own(req, id);
  if (!row) {
    res.status(404).json({ error: "Email not found." });
    return;
  }
  if (emailIsFinal(row.status)) {
    res.json(detail(row));
    return;
  }
  const [updated] = await db
    .update(emailsTable)
    .set({ status: "submitted", mode: row.mode ?? "own_email", sentAt: new Date(), error: null })
    .where(eq(emailsTable.id, id))
    .returning();
  await logActivity(req.user!.id, "application", `Emailed ${row.company ?? "a recruiter"} about ${row.role} from your own email`);
  res.json(detail(updated));
});

router.post("/emails/:id/provider-draft", async (req, res) => {
  const { id } = SaveEmailProviderDraftParams.parse(req.params);
  const parsed = SaveEmailProviderDraftBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose Gmail or Outlook." });
    return;
  }
  try {
    await saveOwnedProviderDraft(req.user!.id, id, parsed.data.provider, parsed.data.acknowledgeUncertain);
    const row = await own(req, id);
    if (!row) {
      res.status(404).json({ error: "Email not found." });
      return;
    }
    res.json(detail(row));
  } catch (err) {
    if (err instanceof MailboxError) {
      res.status(mailboxHttpStatus(err.code)).json({ error: err.message });
      return;
    }
    throw err;
  }
});

export default router;
