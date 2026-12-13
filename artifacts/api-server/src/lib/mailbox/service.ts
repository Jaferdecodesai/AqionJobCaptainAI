import { randomBytes } from "node:crypto";
import { loadEncryptionKey } from "./crypto";
import { signOAuthState, verifyOAuthState, type MailboxProviderName, type OAuthClient } from "./oauthState";
import { AmbiguousProviderError, mailboxSetup, PartialDraftError, type ProviderClient } from "./providers";
import { draftMessageOf, type MailboxStore, type SaveInput, type StoredConnection } from "./types";

export type MailboxErrorCode =
  | "not_configured"
  | "not_connected"
  | "not_found"
  | "final"
  | "busy"
  | "needs_reauth"
  | "retryable"
  | "provider_rejected"
  | "uncertain"
  | "invalid_state";

export class MailboxError extends Error {
  constructor(
    readonly code: MailboxErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "MailboxError";
  }
}

export function mailboxHttpStatus(code: MailboxErrorCode): number {
  if (code === "not_found") return 404;
  if (code === "not_configured") return 503;
  if (
    code === "final" ||
    code === "busy" ||
    code === "not_connected" ||
    code === "needs_reauth" ||
    code === "uncertain" ||
    code === "invalid_state"
  )
    return 409;
  return 502;
}

export function shouldRetryProviderFailure(status: number | null): boolean {
  if (status == null) return true;
  if (status === 401 || status === 403) return false;
  if (status === 408 || status === 429) return true;
  return status >= 500;
}

export function retryDelayMs(attempt: number): number {
  const table = [30_000, 120_000, 480_000, 1_800_000];
  const index = Math.min(Math.max(attempt, 1), table.length) - 1;
  return table[index] ?? 1_800_000;
}

export function publicAppOrigin(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.PUBLIC_APP_URL?.trim() || "http://localhost:5173";
  try {
    const url = new URL(raw);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
      return "http://localhost:5173";
    }
    return url.origin;
  } catch {
    return "http://localhost:5173";
  }
}

export function connectRedirect(
  client: OAuthClient,
  provider: MailboxProviderName,
  result: "connected" | "error",
  reason?: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const q = new URLSearchParams({ mailbox: provider, result });
  if (reason) q.set("reason", reason);
  if (client === "mobile") return `jobcaptain-mobile://mailbox?${q.toString()}`;
  return `${publicAppOrigin(env)}/app/connections?${q.toString()}`;
}

function clientsOrThrow(provider: MailboxProviderName, clients: Partial<Record<MailboxProviderName, ProviderClient>>): ProviderClient {
  const client = clients[provider];
  if (!client) {
    const setup = mailboxSetup(provider);
    throw new MailboxError(
      "not_configured",
      `Mailbox connection is not configured. Missing: ${setup.missing.join(", ")}.`,
    );
  }
  return client;
}

export async function beginConnect(
  store: MailboxStore,
  clients: Partial<Record<MailboxProviderName, ProviderClient>>,
  input: { userId: number; provider: MailboxProviderName; client: OAuthClient },
): Promise<{ authorizeUrl: string }> {
  const secret = loadEncryptionKey();
  const client = clientsOrThrow(input.provider, clients);
  if (!secret) {
    throw new MailboxError("not_configured", "Mailbox connection is not configured. Missing: TOKEN_ENCRYPTION_KEY.");
  }
  const nonce = randomBytes(16).toString("hex");
  const exp = Date.now() + 10 * 60 * 1000;
  await store.insertState({
    nonce,
    userId: input.userId,
    provider: input.provider,
    client: input.client,
    expiresAt: new Date(exp),
  });
  const state = signOAuthState({ u: input.userId, p: input.provider, n: nonce, e: exp, c: input.client }, secret);
  await store.audit({
    userId: input.userId,
    provider: input.provider,
    action: "connect_started",
    detail: `Started ${input.provider} consent. No mailbox access yet.`,
  });
  return { authorizeUrl: client.authorizationUrl(state) };
}

export async function finishConnect(
  store: MailboxStore,
  clients: Partial<Record<MailboxProviderName, ProviderClient>>,
  input: { provider: MailboxProviderName; code?: string; state?: string; error?: string },
): Promise<string> {
  const secret = loadEncryptionKey();
  const fallback = () => connectRedirect("web", input.provider, "error", "invalid_state");
  if (!secret) return connectRedirect("web", input.provider, "error", "not_configured");
  const parsed = input.state ? verifyOAuthState(input.state, secret) : null;
  if (!parsed || parsed.p !== input.provider) return fallback();
  const clientKind = await store.consumeState(parsed.n, parsed.u, parsed.p);
  if (!clientKind) return connectRedirect(parsed.c, parsed.p, "error", "invalid_state");
  if (input.error || !input.code) {
    await store.audit({
      userId: parsed.u,
      provider: parsed.p,
      action: "connect_failed",
      detail: "Consent was declined or did not return a code. Nothing was connected.",
    });
    return connectRedirect(clientKind, parsed.p, "error", "denied");
  }
  const client = clients[parsed.p];
  if (!client) return connectRedirect(clientKind, parsed.p, "error", "not_configured");
  try {
    const tokens = await client.exchangeCode(input.code);
    if (!tokens.refreshToken) {
      await store.audit({
        userId: parsed.u,
        provider: parsed.p,
        action: "connect_failed",
        detail: "The provider did not return a refresh token. Connect again and accept consent.",
      });
      return connectRedirect(clientKind, parsed.p, "error", "no_refresh");
    }
    const now = new Date();
    await store.upsertConnected({
      userId: parsed.u,
      provider: parsed.p,
      accountEmail: tokens.accountEmail,
      status: "connected",
      scopes: tokens.scopes,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenExpiresAt: new Date(now.getTime() + tokens.expiresIn * 1000),
      connectedAt: now,
      lastError: null,
      draftsSaved: (await store.get(parsed.u, parsed.p))?.draftsSaved ?? 0,
    });
    await store.audit({
      userId: parsed.u,
      provider: parsed.p,
      action: "connected",
      detail: `Connected ${tokens.accountEmail ?? "mailbox"}. Drafts can be saved after you approve an application. Nothing is sent automatically.`,
    });
    return connectRedirect(clientKind, parsed.p, "connected");
  } catch {
    await store.audit({
      userId: parsed.u,
      provider: parsed.p,
      action: "connect_failed",
      detail: "The provider refused the authorization code. Nothing was connected.",
    });
    return connectRedirect(clientKind, parsed.p, "error", "exchange_failed");
  }
}

async function freshAccess(
  store: MailboxStore,
  client: ProviderClient,
  conn: StoredConnection,
): Promise<string> {
  const exp = conn.tokenExpiresAt?.getTime() ?? 0;
  if (conn.accessToken && exp > Date.now() + 60_000) return conn.accessToken;
  if (!conn.refreshToken) {
    await store.markNeedsReauth(conn.userId, conn.provider, "The mailbox connection has no refresh token.");
    throw new MailboxError("needs_reauth", "Connect this mailbox again. JobCaptain did not save a draft.");
  }
  try {
    const next = await client.refresh(conn.refreshToken);
    await store.upsertConnected({
      ...conn,
      accessToken: next.accessToken,
      refreshToken: next.refreshToken ?? conn.refreshToken,
      tokenExpiresAt: new Date(Date.now() + next.expiresIn * 1000),
      accountEmail: next.accountEmail ?? conn.accountEmail,
      status: "connected",
      lastError: null,
      scopes: next.scopes.length ? next.scopes : conn.scopes,
    });
    await store.audit({
      userId: conn.userId,
      provider: conn.provider,
      action: "token_refreshed",
      detail: "Refreshed mailbox access. No message was read or sent.",
    });
    return next.accessToken;
  } catch {
    const message = "The mailbox needs to be connected again. JobCaptain did not save this draft.";
    await store.markNeedsReauth(conn.userId, conn.provider, message);
    await store.audit({
      userId: conn.userId,
      provider: conn.provider,
      action: "refresh_failed",
      detail: message,
    });
    throw new MailboxError("needs_reauth", message);
  }
}

export async function saveProviderDraft(
  store: MailboxStore,
  clients: Partial<Record<MailboxProviderName, ProviderClient>>,
  input: SaveInput,
): Promise<{ draftId: string; webUrl: string; updatedExisting: boolean }> {
  const client = clientsOrThrow(input.provider, clients);
  const conn = await store.get(input.userId, input.provider);
  if (!conn || conn.status !== "connected" || (!conn.accessToken && !conn.refreshToken)) {
    throw new MailboxError("not_connected", `Connect ${input.provider} before saving a draft. Nothing was sent.`);
  }
  const claim = await store.claimSave(input.userId, input.emailId, input.provider);
  if (claim.kind === "missing") throw new MailboxError("not_found", "Email not found.");
  if (claim.kind === "final") {
    throw new MailboxError("final", "This application is already recorded as submitted. JobCaptain will not create another draft.");
  }
  if (claim.kind === "busy") throw new MailboxError("busy", "A save to this mailbox is already in progress.");

  const email = claim.email;
  if (email.syncUncertain && !email.providerDraftId && !input.acknowledgeUncertain) {
    await store.releaseSave(input.userId, input.emailId);
    throw new MailboxError(
      "uncertain",
      "The last save may have reached the mailbox. JobCaptain will not create another draft until you check Drafts and confirm this retry.",
    );
  }
  if (input.acknowledgeUncertain) await store.clearUncertain(input.userId, input.emailId);
  const fromAddress = conn.accountEmail ?? "me";
  const message = draftMessageOf(email, input.attachment, fromAddress);
  const updating = Boolean(email.providerDraftId && email.mailboxProvider === input.provider);
  try {
    const accessToken = await freshAccess(store, client, conn);
    const saved = updating && email.providerDraftId
      ? await client.updateDraft(accessToken, email.providerDraftId, message)
      : await client.createDraft(accessToken, message);
    await store.completeSave({
      userId: input.userId,
      emailId: input.emailId,
      provider: input.provider,
      draftId: saved.id,
      webUrl: saved.webUrl,
      countAsNew: !updating,
    });
    await store.audit({
      userId: input.userId,
      provider: input.provider,
      action: "draft_saved",
      emailId: input.emailId,
      detail: updating
        ? "Updated the draft already in the mailbox. It was not sent."
        : "Saved the cover letter and CV into the mailbox Drafts folder. It was not sent.",
    });
    return { draftId: saved.id, webUrl: saved.webUrl, updatedExisting: updating };
  } catch (err) {
    if (err instanceof PartialDraftError) {
      await store.completeSave({
        userId: input.userId,
        emailId: input.emailId,
        provider: input.provider,
        draftId: err.draftId,
        webUrl: err.webUrl,
        countAsNew: !email.providerDraftId,
      });
      await store.failSave({ userId: input.userId, emailId: input.emailId, message: err.message });
      await store.audit({
        userId: input.userId,
        provider: input.provider,
        action: "draft_attachment_failed",
        emailId: input.emailId,
        detail: err.message,
      });
      throw new MailboxError("retryable", err.message);
    }
    if (err instanceof AmbiguousProviderError) {
      const message = email.providerDraftId || err.draftId
        ? "The mailbox update may or may not have been saved. The existing draft was kept and no second draft was created."
        : "The mailbox connection dropped before a reliable response. A draft might exist. JobCaptain will not create another until you confirm.";
      await store.markUncertain({
        userId: input.userId,
        emailId: input.emailId,
        message,
        draftId: err.draftId ?? email.providerDraftId,
      });
      await store.audit({
        userId: input.userId,
        provider: input.provider,
        action: "draft_uncertain",
        emailId: input.emailId,
        detail: message,
      });
      throw new MailboxError("uncertain", message);
    }
    if (err instanceof MailboxError) {
      await store.failSave({ userId: input.userId, emailId: input.emailId, message: err.message });
      throw err;
    }
    const status = err && typeof err === "object" && "status" in err && typeof err.status === "number" ? err.status : null;
    const retryable = shouldRetryProviderFailure(status);
    const needsReauth = status === 401 || status === 403;
    const message = needsReauth
      ? "The mailbox needs to be connected again. JobCaptain did not save this draft."
      : status === 429
        ? "The mailbox provider asked us to slow down. The draft was not saved. You can retry."
        : retryable
          ? "The mailbox provider could not be reached. Nothing was sent."
          : "The mailbox provider refused the draft. Nothing was sent.";
    await store.failSave({ userId: input.userId, emailId: input.emailId, message });
    if (needsReauth) await store.markNeedsReauth(input.userId, input.provider, message);
    await store.audit({
      userId: input.userId,
      provider: input.provider,
      action: "draft_failed",
      emailId: input.emailId,
      detail: message,
    });
    if (retryable && !input.fromJob) {
      await store.enqueueRetry({
        userId: input.userId,
        emailId: input.emailId,
        provider: input.provider,
        runAt: new Date(Date.now() + retryDelayMs(email.attemptCount)),
      });
    }
    throw new MailboxError(needsReauth ? "needs_reauth" : retryable ? "retryable" : "provider_rejected", message);
  }
}

export async function disconnectMailbox(
  store: MailboxStore,
  clients: Partial<Record<MailboxProviderName, ProviderClient>>,
  input: { userId: number; provider: MailboxProviderName },
): Promise<void> {
  const conn = await store.get(input.userId, input.provider);
  const client = clients[input.provider];
  const token = conn?.refreshToken ?? conn?.accessToken;
  if (client && token) {
    try {
      await client.revoke(token);
    } catch {
      await store.audit({
        userId: input.userId,
        provider: input.provider,
        action: "revoke_failed",
        detail: "The provider did not confirm revoke. Local tokens were still deleted.",
      });
    }
  }
  await store.disconnect(input.userId, input.provider);
  await store.audit({
    userId: input.userId,
    provider: input.provider,
    action: "disconnected",
    detail: "Disconnected. Stored tokens were deleted. Drafts already in the mailbox were left there.",
  });
}

export interface PublicMailbox {
  provider: MailboxProviderName;
  configured: boolean;
  missingConfig: string[];
  status: StoredConnection["status"];
  accountEmail: string | null;
  scopes: string[];
  connectedAt: string | null;
  lastError: string | null;
  draftsSaved: number;
  canCreateDrafts: boolean;
  liveDraftVerified: boolean;
  note: string;
}

export async function publicMailboxes(store: MailboxStore, userId: number): Promise<PublicMailbox[]> {
  const rows = await store.list(userId);
  return (["gmail", "outlook"] as const).map((provider) => {
    const setup = mailboxSetup(provider);
    const row = rows.find((r) => r.provider === provider) ?? null;
    const status = row?.status ?? "disconnected";
    const draftsSaved = row?.draftsSaved ?? 0;
    const canCreateDrafts = setup.configured && status === "connected";
    let note = "Not connected.";
    if (!setup.configured) {
      note = `Not configured on the server. Missing ${setup.missing.join(", ")}.`;
    } else if (status === "needs_reauth") {
      note = "The saved grant expired. Connect again. No draft will be saved until you do.";
    } else if (status === "error") {
      note = row?.lastError ?? "The last mailbox action failed.";
    } else if (status === "connected" && draftsSaved === 0) {
      note = "Authorized. No draft has been saved to this mailbox from JobCaptain yet.";
    } else if (status === "connected") {
      note = `Connected. ${draftsSaved} draft${draftsSaved === 1 ? "" : "s"} saved in the mailbox. Those drafts are not sent. Unattended email is a separate opt-in and is off unless the server enables it.`;
    }
    return {
      provider,
      configured: setup.configured,
      missingConfig: setup.missing,
      status,
      accountEmail: row?.accountEmail ?? null,
      scopes: row?.scopes ?? [],
      connectedAt: row?.connectedAt?.toISOString() ?? null,
      lastError: row?.lastError ?? null,
      draftsSaved,
      canCreateDrafts,
      liveDraftVerified: draftsSaved > 0,
      note,
    };
  });
}
