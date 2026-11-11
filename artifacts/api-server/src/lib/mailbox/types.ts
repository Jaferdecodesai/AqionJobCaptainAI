import type { DraftMessage } from "./mime";
import type { MailboxProviderName, OAuthClient } from "./oauthState";

export type MailboxStatus = "disconnected" | "connected" | "needs_reauth" | "error";

export interface StoredConnection {
  userId: number;
  provider: MailboxProviderName;
  accountEmail: string | null;
  status: MailboxStatus;
  scopes: string[];
  accessToken: string | null;
  refreshToken: string | null;
  tokenExpiresAt: Date | null;
  connectedAt: Date | null;
  lastError: string | null;
  draftsSaved: number;
}

export interface EmailRecord {
  id: number;
  userId: number;
  toEmail: string;
  subject: string;
  body: string;
  attachmentName: string;
  status: string;
  mailboxProvider: MailboxProviderName | null;
  providerDraftId: string | null;
  attemptCount: number;
  /** True when a provider call may have succeeded but no reliable response came back. */
  syncUncertain: boolean;
}

export interface AuditEvent {
  id: number;
  provider: MailboxProviderName | null;
  action: string;
  detail: string;
  emailId: number | null;
  createdAt: Date;
}

export interface RetryJob {
  id: number;
  userId: number;
  emailId: number;
  provider: MailboxProviderName;
  attempts: number;
  maxAttempts: number;
}

export type ClaimResult =
  | { kind: "missing" }
  | { kind: "final" }
  | { kind: "busy" }
  | { kind: "proceed"; email: EmailRecord };

export interface MailboxStore {
  get(userId: number, provider: MailboxProviderName): Promise<StoredConnection | null>;
  list(userId: number): Promise<StoredConnection[]>;
  upsertConnected(conn: StoredConnection): Promise<void>;
  markNeedsReauth(userId: number, provider: MailboxProviderName, message: string): Promise<void>;
  disconnect(userId: number, provider: MailboxProviderName): Promise<void>;
  insertState(row: { nonce: string; userId: number; provider: MailboxProviderName; client: OAuthClient; expiresAt: Date }): Promise<void>;
  consumeState(nonce: string, userId: number, provider: MailboxProviderName): Promise<OAuthClient | null>;
  claimSave(userId: number, emailId: number, provider: MailboxProviderName): Promise<ClaimResult>;
  completeSave(input: {
    userId: number;
    emailId: number;
    provider: MailboxProviderName;
    draftId: string;
    webUrl: string;
    countAsNew: boolean;
  }): Promise<void>;
  failSave(input: { userId: number; emailId: number; message: string }): Promise<void>;
  markUncertain(input: { userId: number; emailId: number; message: string; draftId?: string | null; webUrl?: string | null }): Promise<void>;
  clearUncertain(userId: number, emailId: number): Promise<void>;
  releaseSave(userId: number, emailId: number): Promise<void>;
  audit(event: { userId: number; provider: MailboxProviderName | null; action: string; detail: string; emailId?: number | null }): Promise<void>;
  listAudit(userId: number, limit: number): Promise<AuditEvent[]>;
  enqueueRetry(input: { userId: number; emailId: number; provider: MailboxProviderName; runAt: Date }): Promise<"queued" | "already">;
  claimDueJobs(now: Date, limit: number): Promise<RetryJob[]>;
  finishJob(id: number, status: "succeeded" | "failed", lastError: string | null): Promise<void>;
  rescheduleJob(id: number, runAt: Date, lastError: string): Promise<void>;
}

export interface SaveInput {
  userId: number;
  emailId: number;
  provider: MailboxProviderName;
  attachment: Uint8Array;
  fromJob?: boolean;
  /** Customer checked the mailbox and accepts one more create after an uncertain attempt. */
  acknowledgeUncertain?: boolean;
}

export function draftMessageOf(email: EmailRecord, attachment: Uint8Array, fromAddress: string): DraftMessage {
  return {
    fromAddress,
    to: email.toEmail,
    subject: email.subject,
    text: email.body,
    filename: email.attachmentName,
    pdf: attachment,
  };
}
