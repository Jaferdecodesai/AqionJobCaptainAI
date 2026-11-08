import { Router, type IRouter } from "express";
import { cronAuthorized } from "../lib/mailbox/cronAuth";
import {
  DisconnectMailboxParams,
  DisconnectMailboxResponse,
  ListMailboxAuditResponse,
  ListMailboxesResponse,
  StartMailboxConnectBody,
  StartMailboxConnectParams,
  StartMailboxConnectResponse,
} from "@workspace/api-zod";
import { db, emailsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { renderCvPdf } from "../lib/cvPdf";
import { runSchedulerTick } from "../lib/schedule";
import { drizzleMailboxStore } from "../lib/mailbox/drizzleStore";
import { providerClient } from "../lib/mailbox/providers";
import {
  MailboxError,
  beginConnect,
  disconnectMailbox,
  finishConnect,
  mailboxHttpStatus,
  publicMailboxes,
  saveProviderDraft,
} from "../lib/mailbox/service";
import type { MailboxProviderName } from "../lib/mailbox/oauthState";

function providerOf(value: string): MailboxProviderName | null {
  return value === "gmail" || value === "outlook" ? value : null;
}

function clients() {
  return {
    gmail: providerClient("gmail") ?? undefined,
    outlook: providerClient("outlook") ?? undefined,
  };
}

const publicRouter: IRouter = Router();

publicRouter.get("/mailboxes/:provider/callback", async (req, res) => {
  const provider = providerOf(String(req.params.provider));
  if (!provider) {
    res.status(400).json({ error: "Unknown mailbox." });
    return;
  }
  const code = typeof req.query.code === "string" ? req.query.code : undefined;
  const state = typeof req.query.state === "string" ? req.query.state : undefined;
  const error = typeof req.query.error === "string" ? req.query.error : undefined;
  const location = await finishConnect(drizzleMailboxStore, clients(), { provider, code, state, error });
  res.redirect(302, location);
});

publicRouter.post("/internal/jobs/tick", async (req, res) => {
  if (!process.env.CRON_SECRET) {
    res.status(503).json({ error: "Scheduler hook is not configured. Set CRON_SECRET on the server." });
    return;
  }
  if (!cronAuthorized(req.header("x-cron-secret") ?? undefined, process.env.CRON_SECRET)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const result = await runSchedulerTick();
  res.json({
    started: result.started,
    scheduleErrors: result.scheduleErrors,
    mailboxJobsProcessed: result.mailboxJobs.processed,
    mailboxJobsFailed: result.mailboxJobs.failed,
  });
});

const authed: IRouter = Router();

authed.get("/mailboxes", async (req, res) => {
  const rows = await publicMailboxes(drizzleMailboxStore, req.user!.id);
  res.json(ListMailboxesResponse.parse(rows));
});

authed.get("/mailboxes/audit", async (req, res) => {
  const rows = await drizzleMailboxStore.listAudit(req.user!.id, 40);
  res.json(
    ListMailboxAuditResponse.parse(
      rows.map((row) => ({
        id: row.id,
        provider: row.provider,
        action: row.action,
        detail: row.detail,
        emailId: row.emailId,
        createdAt: row.createdAt.toISOString(),
      })),
    ),
  );
});

authed.post("/mailboxes/:provider/connect", async (req, res) => {
  const { provider } = StartMailboxConnectParams.parse(req.params);
  const parsed = StartMailboxConnectBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Choose web or mobile." });
    return;
  }
  try {
    const started = await beginConnect(drizzleMailboxStore, clients(), {
      userId: req.user!.id,
      provider,
      client: parsed.data.client,
    });
    res.json(StartMailboxConnectResponse.parse({ authorizeUrl: started.authorizeUrl, provider }));
  } catch (err) {
    if (err instanceof MailboxError) {
      res.status(mailboxHttpStatus(err.code)).json({ error: err.message });
      return;
    }
    throw err;
  }
});

authed.post("/mailboxes/:provider/disconnect", async (req, res) => {
  const { provider } = DisconnectMailboxParams.parse(req.params);
  await disconnectMailbox(drizzleMailboxStore, clients(), { userId: req.user!.id, provider });
  const rows = await publicMailboxes(drizzleMailboxStore, req.user!.id);
  const row = rows.find((item) => item.provider === provider);
  res.json(DisconnectMailboxResponse.parse(row));
});

export async function saveOwnedProviderDraft(
  userId: number,
  emailId: number,
  provider: MailboxProviderName,
  acknowledgeUncertain = false,
) {
  const [row] = await db
    .select()
    .from(emailsTable)
    .where(and(eq(emailsTable.id, emailId), eq(emailsTable.userId, userId)));
  if (!row) throw new MailboxError("not_found", "Email not found.");
  const pdf = await renderCvPdf(row.cvSnapshot, row.candidate);
  await saveProviderDraft(drizzleMailboxStore, clients(), {
    userId,
    emailId,
    provider,
    attachment: pdf,
    acknowledgeUncertain,
  });
}

export const mailboxPublicRouter = publicRouter;
export const mailboxRouter = authed;
