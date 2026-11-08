import type { MailboxProviderName, OAuthClient } from "./oauthState";
import type {
  AuditEvent,
  ClaimResult,
  EmailRecord,
  MailboxStore,
  RetryJob,
  StoredConnection,
} from "./types";

interface StateRow {
  userId: number;
  provider: MailboxProviderName;
  client: OAuthClient;
  expiresAt: number;
  used: boolean;
}

interface JobRow extends RetryJob {
  status: "pending" | "running" | "succeeded" | "failed";
  runAt: number;
  idempotencyKey: string;
}

/** In-memory store used by tests. Production uses the database store. */
export class MemoryMailboxStore implements MailboxStore {
  connections = new Map<string, StoredConnection>();
  states = new Map<string, StateRow>();
  emails = new Map<number, EmailRecord>();
  audits: AuditEvent[] = [];
  jobs: JobRow[] = [];
  locks = new Set<number>();
  private auditSeq = 1;
  private jobSeq = 1;

  private key(userId: number, provider: MailboxProviderName) {
    return `${userId}:${provider}`;
  }

  async get(userId: number, provider: MailboxProviderName) {
    return this.connections.get(this.key(userId, provider)) ?? null;
  }

  async list(userId: number) {
    return [...this.connections.values()].filter((c) => c.userId === userId);
  }

  async upsertConnected(conn: StoredConnection) {
    this.connections.set(this.key(conn.userId, conn.provider), { ...conn });
  }

  async markNeedsReauth(userId: number, provider: MailboxProviderName, message: string) {
    const row = await this.get(userId, provider);
    if (!row) return;
    row.status = "needs_reauth";
    row.lastError = message;
    row.accessToken = null;
  }

  async disconnect(userId: number, provider: MailboxProviderName) {
    const row = await this.get(userId, provider);
    if (!row) return;
    row.status = "disconnected";
    row.accessToken = null;
    row.refreshToken = null;
    row.tokenExpiresAt = null;
    row.scopes = [];
    row.lastError = null;
  }

  async insertState(row: { nonce: string; userId: number; provider: MailboxProviderName; client: OAuthClient; expiresAt: Date }) {
    this.states.set(row.nonce, {
      userId: row.userId,
      provider: row.provider,
      client: row.client,
      expiresAt: row.expiresAt.getTime(),
      used: false,
    });
  }

  async consumeState(nonce: string, userId: number, provider: MailboxProviderName) {
    const row = this.states.get(nonce);
    if (!row || row.used || row.userId !== userId || row.provider !== provider || row.expiresAt < Date.now()) return null;
    row.used = true;
    return row.client;
  }

  async claimSave(userId: number, emailId: number, provider: MailboxProviderName): Promise<ClaimResult> {
    const email = this.emails.get(emailId);
    if (!email || email.userId !== userId) return { kind: "missing" };
    if (email.status === "sent" || email.status === "submitted") return { kind: "final" };
    if (this.locks.has(emailId)) return { kind: "busy" };
    this.locks.add(emailId);
    email.attemptCount += 1;
    return { kind: "proceed", email: { ...email } };
  }

  async completeSave(input: { userId: number; emailId: number; provider: MailboxProviderName; draftId: string; webUrl: string; countAsNew: boolean }) {
    const email = this.emails.get(input.emailId);
    if (!email || email.userId !== input.userId) return;
    email.status = "provider_draft";
    email.mailboxProvider = input.provider;
    email.providerDraftId = input.draftId;
    email.syncUncertain = false;
    this.locks.delete(input.emailId);
    const conn = await this.get(input.userId, input.provider);
    if (conn && input.countAsNew) conn.draftsSaved += 1;
  }

  async failSave(input: { userId: number; emailId: number; message: string }) {
    const email = this.emails.get(input.emailId);
    this.locks.delete(input.emailId);
    if (!email || email.userId !== input.userId) return;
    if (!email.providerDraftId) email.status = "failed";
  }

  async markUncertain(input: { userId: number; emailId: number; message: string; draftId?: string | null }) {
    const email = this.emails.get(input.emailId);
    this.locks.delete(input.emailId);
    if (!email || email.userId !== input.userId) return;
    email.syncUncertain = true;
    if (input.draftId) email.providerDraftId = input.draftId;
    if (!email.providerDraftId) email.status = "failed";
  }

  async clearUncertain(userId: number, emailId: number) {
    const email = this.emails.get(emailId);
    if (!email || email.userId !== userId) return;
    email.syncUncertain = false;
  }

  async releaseSave(userId: number, emailId: number) {
    const email = this.emails.get(emailId);
    if (!email || email.userId !== userId) return;
    this.locks.delete(emailId);
  }

  async audit(event: { userId: number; provider: MailboxProviderName | null; action: string; detail: string; emailId?: number | null }) {
    if (/token|secret|bearer/i.test(event.detail) && event.detail.length > 180) {
      throw new Error("Audit detail looks like it contains a secret.");
    }
    this.auditOwners.push(event.userId);
    this.audits.push({
      id: this.auditSeq++,
      provider: event.provider,
      action: event.action,
      detail: event.detail,
      emailId: event.emailId ?? null,
      createdAt: new Date(),
    });
  }

  private auditOwners: number[] = [];

  async listAudit(userId: number, limit: number) {
    return this.audits.filter((_, i) => this.auditOwners[i] === userId).slice(0, limit);
  }

  async enqueueRetry(input: { userId: number; emailId: number; provider: MailboxProviderName; runAt: Date }) {
    const idempotencyKey = `provider-draft-retry:${input.userId}:${input.emailId}:${input.provider}`;
    if (this.jobs.some((j) => j.idempotencyKey === idempotencyKey && (j.status === "pending" || j.status === "running"))) {
      return "already" as const;
    }
    this.jobs.push({
      id: this.jobSeq++,
      userId: input.userId,
      emailId: input.emailId,
      provider: input.provider,
      attempts: 0,
      maxAttempts: 4,
      status: "pending",
      runAt: input.runAt.getTime(),
      idempotencyKey,
    });
    return "queued" as const;
  }

  async claimDueJobs(now: Date, limit: number) {
    const due = this.jobs.filter((j) => j.status === "pending" && j.runAt <= now.getTime()).slice(0, limit);
    for (const job of due) {
      job.status = "running";
      job.attempts += 1;
    }
    return due.map((j) => ({ ...j }));
  }

  async finishJob(id: number, status: "succeeded" | "failed", _lastError: string | null) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) return;
    job.status = status;
    job.idempotencyKey = "";
  }

  async rescheduleJob(id: number, runAt: Date, _lastError: string) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) return;
    job.status = "pending";
    job.runAt = runAt.getTime();
  }
}
