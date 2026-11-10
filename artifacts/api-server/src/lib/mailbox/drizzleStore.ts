import {
  backgroundJobsTable,
  db,
  emailsTable,
  mailboxAuditTable,
  mailboxConnectionsTable,
  oauthStatesTable,
} from "@workspace/db";
import { and, desc, eq, isNull, lt, notInArray, or, sql } from "drizzle-orm";
import { decryptString, encryptString, loadEncryptionKey } from "./crypto";
import type { MailboxProviderName, OAuthClient } from "./oauthState";
import type {
  AuditEvent,
  ClaimResult,
  EmailRecord,
  MailboxStore,
  RetryJob,
  StoredConnection,
} from "./types";

function asProvider(value: string | null): MailboxProviderName | null {
  return value === "gmail" || value === "outlook" ? value : null;
}

function openConnection(row: typeof mailboxConnectionsTable.$inferSelect): StoredConnection {
  const provider = asProvider(row.provider) ?? "gmail";
  const key = loadEncryptionKey();
  let accessToken: string | null = null;
  let refreshToken: string | null = null;
  let status = (row.status as StoredConnection["status"]) ?? "disconnected";
  let lastError = row.lastError;
  if (row.accessTokenCipher || row.refreshTokenCipher) {
    if (!key) {
      status = "error";
      lastError = "TOKEN_ENCRYPTION_KEY is not configured. Saved tokens stay encrypted and are not used.";
    } else {
      try {
        accessToken = row.accessTokenCipher ? decryptString(row.accessTokenCipher, key) : null;
        refreshToken = row.refreshTokenCipher ? decryptString(row.refreshTokenCipher, key) : null;
      } catch {
        accessToken = null;
        refreshToken = null;
        status = "needs_reauth";
        lastError = "Stored mailbox tokens could not be read. Connect the mailbox again.";
      }
    }
  }
  return {
    userId: row.userId,
    provider,
    accountEmail: row.accountEmail,
    status,
    scopes: row.scopes,
    accessToken,
    refreshToken,
    tokenExpiresAt: row.tokenExpiresAt,
    connectedAt: row.connectedAt,
    lastError,
    draftsSaved: row.draftsSaved,
  };
}

function cipher(value: string | null): string | null {
  if (!value) return null;
  const key = loadEncryptionKey();
  if (!key) throw new Error("TOKEN_ENCRYPTION_KEY is not configured.");
  return encryptString(value, key);
}

function toEmail(row: typeof emailsTable.$inferSelect): EmailRecord {
  return {
    id: row.id,
    userId: row.userId,
    toEmail: row.toEmail,
    subject: row.subject,
    body: row.body,
    attachmentName: row.attachmentName,
    status: row.status,
    mailboxProvider: asProvider(row.mailboxProvider),
    providerDraftId: row.providerDraftId,
    attemptCount: row.attemptCount,
    syncUncertain: row.syncUncertain,
  };
}

export const drizzleMailboxStore: MailboxStore = {
  async get(userId, provider) {
    const [row] = await db
      .select()
      .from(mailboxConnectionsTable)
      .where(and(eq(mailboxConnectionsTable.userId, userId), eq(mailboxConnectionsTable.provider, provider)));
    return row ? openConnection(row) : null;
  },

  async list(userId) {
    const rows = await db.select().from(mailboxConnectionsTable).where(eq(mailboxConnectionsTable.userId, userId));
    return rows.map(openConnection);
  },

  async upsertConnected(conn) {
    const now = new Date();
    await db
      .insert(mailboxConnectionsTable)
      .values({
        userId: conn.userId,
        provider: conn.provider,
        accountEmail: conn.accountEmail,
        status: conn.status,
        scopes: conn.scopes,
        accessTokenCipher: cipher(conn.accessToken),
        refreshTokenCipher: cipher(conn.refreshToken),
        tokenExpiresAt: conn.tokenExpiresAt,
        connectedAt: conn.connectedAt ?? now,
        lastRefreshAt: now,
        lastError: conn.lastError,
        draftsSaved: conn.draftsSaved,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [mailboxConnectionsTable.userId, mailboxConnectionsTable.provider],
        set: {
          accountEmail: conn.accountEmail,
          status: conn.status,
          scopes: conn.scopes,
          accessTokenCipher: cipher(conn.accessToken),
          refreshTokenCipher: cipher(conn.refreshToken),
          tokenExpiresAt: conn.tokenExpiresAt,
          lastRefreshAt: now,
          lastError: conn.lastError,
          updatedAt: now,
        },
      });
  },

  async markNeedsReauth(userId, provider, message) {
    await db
      .update(mailboxConnectionsTable)
      .set({ status: "needs_reauth", accessTokenCipher: null, lastError: message.slice(0, 300), updatedAt: new Date() })
      .where(and(eq(mailboxConnectionsTable.userId, userId), eq(mailboxConnectionsTable.provider, provider)));
  },

  async disconnect(userId, provider) {
    await db
      .update(mailboxConnectionsTable)
      .set({
        status: "disconnected",
        accessTokenCipher: null,
        refreshTokenCipher: null,
        tokenExpiresAt: null,
        scopes: [],
        lastError: null,
        updatedAt: new Date(),
      })
      .where(and(eq(mailboxConnectionsTable.userId, userId), eq(mailboxConnectionsTable.provider, provider)));
  },

  async insertState(row) {
    await db.insert(oauthStatesTable).values({
      nonce: row.nonce,
      userId: row.userId,
      provider: row.provider,
      client: row.client,
      expiresAt: row.expiresAt,
    });
  },

  async consumeState(nonce, userId, provider) {
    const [row] = await db
      .update(oauthStatesTable)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(oauthStatesTable.nonce, nonce),
          eq(oauthStatesTable.userId, userId),
          eq(oauthStatesTable.provider, provider),
          isNull(oauthStatesTable.usedAt),
          sql`${oauthStatesTable.expiresAt} > now()`,
        ),
      )
      .returning();
    return row ? (row.client as OAuthClient) : null;
  },

  async claimSave(userId, emailId, provider): Promise<ClaimResult> {
    const now = new Date();
    const [claimed] = await db
      .update(emailsTable)
      .set({
        savingUntil: new Date(now.getTime() + 120_000),
        attemptCount: sql`${emailsTable.attemptCount} + 1`,
        lastAttemptAt: now,
        idempotencyKey: `mailbox-draft:${userId}:${emailId}:${provider}`,
      })
      .where(
        and(
          eq(emailsTable.id, emailId),
          eq(emailsTable.userId, userId),
          notInArray(emailsTable.status, ["sent", "submitted"]),
          or(isNull(emailsTable.savingUntil), lt(emailsTable.savingUntil, now)),
        ),
      )
      .returning();
    if (claimed) return { kind: "proceed", email: toEmail(claimed) };
    const [row] = await db
      .select()
      .from(emailsTable)
      .where(and(eq(emailsTable.id, emailId), eq(emailsTable.userId, userId)));
    if (!row) return { kind: "missing" };
    if (row.status === "sent" || row.status === "submitted") return { kind: "final" };
    return { kind: "busy" };
  },

  async completeSave(input) {
    await db
      .update(emailsTable)
      .set({
        status: "provider_draft",
        placement: "provider",
        mailboxProvider: input.provider,
        providerDraftId: input.draftId,
        providerDraftUrl: input.webUrl,
        mode: "own_email",
        error: null,
        savingUntil: null,
        syncUncertain: false,
      })
      .where(and(eq(emailsTable.id, input.emailId), eq(emailsTable.userId, input.userId)));
    if (input.countAsNew) {
      await db
        .update(mailboxConnectionsTable)
        .set({
          draftsSaved: sql`${mailboxConnectionsTable.draftsSaved} + 1`,
          lastError: null,
          updatedAt: new Date(),
        })
        .where(and(eq(mailboxConnectionsTable.userId, input.userId), eq(mailboxConnectionsTable.provider, input.provider)));
    }
  },

  async failSave(input) {
    await db
      .update(emailsTable)
      .set({
        status: sql`case when ${emailsTable.providerDraftId} is null then 'failed' else ${emailsTable.status} end`,
        error: input.message.slice(0, 300),
        savingUntil: null,
      })
      .where(and(eq(emailsTable.id, input.emailId), eq(emailsTable.userId, input.userId)));
  },

  async markUncertain(input) {
    await db
      .update(emailsTable)
      .set({
        syncUncertain: true,
        error: input.message.slice(0, 300),
        savingUntil: null,
        status: input.draftId ? "provider_draft" : "failed",
        ...(input.draftId ? { providerDraftId: input.draftId, placement: "provider" } : {}),
      })
      .where(and(eq(emailsTable.id, input.emailId), eq(emailsTable.userId, input.userId)));
  },

  async clearUncertain(userId, emailId) {
    await db
      .update(emailsTable)
      .set({ syncUncertain: false })
      .where(and(eq(emailsTable.id, emailId), eq(emailsTable.userId, userId)));
  },

  async releaseSave(userId, emailId) {
    await db
      .update(emailsTable)
      .set({ savingUntil: null })
      .where(and(eq(emailsTable.id, emailId), eq(emailsTable.userId, userId)));
  },

  async audit(event) {
    await db.insert(mailboxAuditTable).values({
      userId: event.userId,
      provider: event.provider,
      action: event.action,
      detail: event.detail.slice(0, 300),
      emailId: event.emailId ?? null,
    });
  },

  async listAudit(userId, limit) {
    const rows = await db
      .select()
      .from(mailboxAuditTable)
      .where(eq(mailboxAuditTable.userId, userId))
      .orderBy(desc(mailboxAuditTable.createdAt))
      .limit(limit);
    return rows.map(
      (row): AuditEvent => ({
        id: row.id,
        provider: asProvider(row.provider),
        action: row.action,
        detail: row.detail,
        emailId: row.emailId,
        createdAt: row.createdAt,
      }),
    );
  },

  async enqueueRetry(input) {
    const idempotencyKey = `provider-draft-retry:${input.userId}:${input.emailId}:${input.provider}`;
    try {
      await db.insert(backgroundJobsTable).values({
        userId: input.userId,
        kind: "provider_draft_retry",
        payload: { emailId: input.emailId, provider: input.provider },
        status: "pending",
        runAt: input.runAt,
        idempotencyKey,
      });
      return "queued";
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String((err as { code?: unknown }).code) : "";
      if (code === "23505") return "already";
      throw err;
    }
  },

  async claimDueJobs(now, limit) {
    const due = await db
      .select()
      .from(backgroundJobsTable)
      .where(
        and(
          eq(backgroundJobsTable.kind, "provider_draft_retry"),
          eq(backgroundJobsTable.status, "pending"),
          sql`${backgroundJobsTable.runAt} <= ${now.toISOString()}`,
        ),
      )
      .limit(limit);
    const claimed: RetryJob[] = [];
    for (const row of due) {
      const [locked] = await db
        .update(backgroundJobsTable)
        .set({ status: "running", lockedAt: now, attempts: sql`${backgroundJobsTable.attempts} + 1` })
        .where(and(eq(backgroundJobsTable.id, row.id), eq(backgroundJobsTable.status, "pending")))
        .returning();
      if (!locked?.userId) continue;
      const payload = locked.payload ?? {};
      const provider = payload.provider === "outlook" ? "outlook" : "gmail";
      const emailId = typeof payload.emailId === "number" ? payload.emailId : 0;
      if (!emailId) continue;
      claimed.push({
        id: locked.id,
        userId: locked.userId,
        emailId,
        provider,
        attempts: locked.attempts,
        maxAttempts: locked.maxAttempts,
      });
    }
    return claimed;
  },

  async finishJob(id, status, lastError) {
    await db
      .update(backgroundJobsTable)
      .set({
        status,
        lastError,
        finishedAt: new Date(),
        idempotencyKey: null,
      })
      .where(eq(backgroundJobsTable.id, id));
  },

  async rescheduleJob(id, runAt, lastError) {
    await db
      .update(backgroundJobsTable)
      .set({ status: "pending", runAt, lastError, lockedAt: null })
      .where(eq(backgroundJobsTable.id, id));
  },
};
