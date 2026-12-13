import { loadEncryptionKey } from "./crypto";
import {
  GMAIL_DRAFTS_URL,
  OUTLOOK_DRAFTS_URL,
  gmailDraftRequest,
  outlookAttachmentBody,
  outlookMessageBody,
  type DraftMessage,
} from "./mime";
import type { MailboxProviderName } from "./oauthState";

/** Google has no drafts-only scope. gmail.compose is the narrowest scope that can
 * create a draft. This server never calls drafts.send or messages.send.
 * Outlook Mail.ReadWrite can also send; this server never calls /send or sendMail. */
export const GMAIL_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/gmail.compose",
] as const;

export const OUTLOOK_SCOPES = ["offline_access", "User.Read", "Mail.ReadWrite"] as const;

export interface TokenSet {
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number;
  accountEmail: string | null;
  scopes: string[];
}

export interface SavedDraft {
  id: string;
  webUrl: string;
}

export interface ProviderClient {
  authorizationUrl(state: string): string;
  exchangeCode(code: string): Promise<TokenSet>;
  refresh(refreshToken: string): Promise<TokenSet>;
  revoke(token: string): Promise<void>;
  createDraft(accessToken: string, message: DraftMessage): Promise<SavedDraft>;
  updateDraft(accessToken: string, draftId: string, message: DraftMessage): Promise<SavedDraft>;
}

export class ProviderHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ProviderHttpError";
  }
}

/** The request left our server and the provider response was lost or a 5xx came back.
 * A draft might exist. Callers must not create another one. */
export class AmbiguousProviderError extends Error {
  constructor(
    message: string,
    readonly draftId: string | null = null,
  ) {
    super(message);
    this.name = "AmbiguousProviderError";
  }
}

/** The provider created the draft, then the CV attachment upload failed. */
export class PartialDraftError extends Error {
  constructor(
    readonly draftId: string,
    readonly webUrl: string,
    message: string,
  ) {
    super(message);
    this.name = "PartialDraftError";
  }
}

export function isAmbiguousStatus(status: number | null): boolean {
  if (status == null) return true;
  return status === 408 || status >= 500;
}

export interface OAuthAppConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function mailboxSetup(
  provider: MailboxProviderName,
  env: NodeJS.ProcessEnv = process.env,
): { configured: boolean; missing: string[]; app: OAuthAppConfig | null } {
  const missing: string[] = [];
  if (!loadEncryptionKey(env)) missing.push("TOKEN_ENCRYPTION_KEY");
  const idKey = provider === "gmail" ? "GOOGLE_OAUTH_CLIENT_ID" : "MICROSOFT_OAUTH_CLIENT_ID";
  const secretKey = provider === "gmail" ? "GOOGLE_OAUTH_CLIENT_SECRET" : "MICROSOFT_OAUTH_CLIENT_SECRET";
  const redirectKey = provider === "gmail" ? "GOOGLE_OAUTH_REDIRECT_URI" : "MICROSOFT_OAUTH_REDIRECT_URI";
  const clientId = env[idKey]?.trim() ?? "";
  const clientSecret = env[secretKey]?.trim() ?? "";
  const redirectUri = env[redirectKey]?.trim() ?? "";
  if (!clientId) missing.push(idKey);
  if (!clientSecret) missing.push(secretKey);
  if (!redirectUri) missing.push(redirectKey);
  else if (!isAllowedRedirect(redirectUri)) missing.push(`${redirectKey} (must be https, or http://localhost)`);
  return {
    configured: missing.length === 0,
    missing,
    app: missing.length === 0 ? { clientId, clientSecret, redirectUri } : null,
  };
}

function isAllowedRedirect(uri: string): boolean {
  try {
    const url = new URL(uri);
    if (url.username || url.password) return false;
    if (url.protocol === "https:") return true;
    return url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ProviderHttpError(`Mailbox provider responded ${res.status}.`, res.status);
  }
  return data;
}

function tokenFromJson(data: Record<string, unknown>, fallbackRefresh: string | null, fallbackEmail: string | null): TokenSet {
  const accessToken = typeof data.access_token === "string" ? data.access_token : "";
  if (!accessToken) throw new ProviderHttpError("Mailbox provider did not return an access token.", 502);
  const refreshToken = typeof data.refresh_token === "string" ? data.refresh_token : fallbackRefresh;
  const expiresIn = typeof data.expires_in === "number" ? data.expires_in : 3600;
  const scope = typeof data.scope === "string" ? data.scope.split(/\s+/).filter(Boolean) : [];
  return { accessToken, refreshToken, expiresIn, accountEmail: fallbackEmail, scopes: scope };
}

export class GmailProvider implements ProviderClient {
  constructor(
    private readonly app: OAuthAppConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  authorizationUrl(state: string): string {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", this.app.clientId);
    url.searchParams.set("redirect_uri", this.app.redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", GMAIL_SCOPES.join(" "));
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("include_granted_scopes", "false");
    url.searchParams.set("state", state);
    return url.toString();
  }

  async exchangeCode(code: string): Promise<TokenSet> {
    const tokens = await this.tokenRequest({
      code,
      grant_type: "authorization_code",
      redirect_uri: this.app.redirectUri,
    });
    const accountEmail = await this.accountEmail(tokens.accessToken);
    return { ...tokens, accountEmail, scopes: tokens.scopes.length ? tokens.scopes : [...GMAIL_SCOPES] };
  }

  async refresh(refreshToken: string): Promise<TokenSet> {
    const tokens = await this.tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
    return { ...tokens, refreshToken: tokens.refreshToken ?? refreshToken, scopes: tokens.scopes.length ? tokens.scopes : [...GMAIL_SCOPES] };
  }

  async revoke(token: string): Promise<void> {
    const res = await this.fetchImpl("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }).toString(),
    });
    if (!res.ok && res.status !== 400) throw new ProviderHttpError("Revoke failed.", res.status);
  }

  async createDraft(accessToken: string, message: DraftMessage): Promise<SavedDraft> {
    return this.writeDraft(accessToken, message);
  }

  async updateDraft(accessToken: string, draftId: string, message: DraftMessage): Promise<SavedDraft> {
    return this.writeDraft(accessToken, message, draftId);
  }

  private async writeDraft(accessToken: string, message: DraftMessage, draftId?: string): Promise<SavedDraft> {
    const req = gmailDraftRequest(accessToken, message, draftId);
    if (req.url.includes("/send")) throw new Error("Refusing to call a Gmail send endpoint.");
    let res: Response;
    try {
      res = await this.fetchImpl(req.url, { method: req.method, headers: req.headers, body: req.body });
    } catch {
      throw new AmbiguousProviderError("The Gmail connection dropped before a draft id came back.", draftId ?? null);
    }
    if (isAmbiguousStatus(res.status) && !res.ok) {
      throw new AmbiguousProviderError(`Gmail responded ${res.status} without a reliable draft id.`, draftId ?? null);
    }
    const data = await readJson(res);
    const id = typeof data.id === "string" ? data.id : "";
    if (!id) throw new ProviderHttpError("Gmail did not return a draft id.", 502);
    return { id, webUrl: GMAIL_DRAFTS_URL };
  }

  private async tokenRequest(fields: Record<string, string>): Promise<TokenSet> {
    const res = await this.fetchImpl("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.app.clientId,
        client_secret: this.app.clientSecret,
        ...fields,
      }).toString(),
    });
    const data = await readJson(res);
    return tokenFromJson(data, null, null);
  }

  private async accountEmail(accessToken: string): Promise<string> {
    const res = await this.fetchImpl("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await readJson(res);
    const email = typeof data.email === "string" ? data.email : "";
    if (!email) throw new ProviderHttpError("Google did not share the mailbox address.", 502);
    return email;
  }
}

export class OutlookProvider implements ProviderClient {
  constructor(
    private readonly app: OAuthAppConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  authorizationUrl(state: string): string {
    const url = new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
    url.searchParams.set("client_id", this.app.clientId);
    url.searchParams.set("redirect_uri", this.app.redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("response_mode", "query");
    url.searchParams.set("scope", OUTLOOK_SCOPES.join(" "));
    url.searchParams.set("prompt", "select_account");
    url.searchParams.set("state", state);
    return url.toString();
  }

  async exchangeCode(code: string): Promise<TokenSet> {
    const tokens = await this.tokenRequest({
      code,
      grant_type: "authorization_code",
      redirect_uri: this.app.redirectUri,
    });
    const accountEmail = await this.accountEmail(tokens.accessToken);
    return { ...tokens, accountEmail, scopes: [...OUTLOOK_SCOPES] };
  }

  async refresh(refreshToken: string): Promise<TokenSet> {
    const tokens = await this.tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
    return { ...tokens, refreshToken: tokens.refreshToken ?? refreshToken, scopes: [...OUTLOOK_SCOPES] };
  }

  async revoke(_token: string): Promise<void> {
    // Microsoft has no equivalent single-token revoke for this grant.
    // Disconnect deletes the ciphertext. The customer can also remove the app
    // at https://account.live.com/consent/Manage or the Entra portal.
  }

  async createDraft(accessToken: string, message: DraftMessage): Promise<SavedDraft> {
    const created = await this.graph(accessToken, "POST", "https://graph.microsoft.com/v1.0/me/messages", outlookMessageBody(message));
    const id = typeof created.id === "string" ? created.id : "";
    if (!id) throw new ProviderHttpError("Outlook did not return a draft id.", 502);
    const webLink = typeof created.webLink === "string" ? created.webLink : OUTLOOK_DRAFTS_URL;
    try {
      await this.graph(
        accessToken,
        "POST",
        `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(id)}/attachments`,
        outlookAttachmentBody(message),
      );
    } catch {
      throw new PartialDraftError(
        id,
        webLink,
        "Outlook created the draft, but the CV attachment did not upload. Aqion JobHunter AI kept that draft and will not create a second one.",
      );
    }
    return { id, webUrl: webLink };
  }

  async updateDraft(accessToken: string, draftId: string, message: DraftMessage): Promise<SavedDraft> {
    const updated = await this.graph(
      accessToken,
      "PATCH",
      `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(draftId)}`,
      outlookMessageBody(message),
    );
    await this.graph(
      accessToken,
      "POST",
      `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(draftId)}/attachments`,
      outlookAttachmentBody(message),
    );
    const webLink = typeof updated.webLink === "string" ? updated.webLink : OUTLOOK_DRAFTS_URL;
    return { id: draftId, webUrl: webLink };
  }

  private async tokenRequest(fields: Record<string, string>): Promise<TokenSet> {
    const res = await this.fetchImpl("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.app.clientId,
        client_secret: this.app.clientSecret,
        scope: OUTLOOK_SCOPES.join(" "),
        ...fields,
      }).toString(),
    });
    return tokenFromJson(await readJson(res), null, null);
  }

  private async accountEmail(accessToken: string): Promise<string> {
    const data = await this.graph(accessToken, "GET", "https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName");
    const email = (typeof data.mail === "string" && data.mail) || (typeof data.userPrincipalName === "string" ? data.userPrincipalName : "");
    if (!email) throw new ProviderHttpError("Microsoft did not share the mailbox address.", 502);
    return email;
  }

  private async graph(accessToken: string, method: string, url: string, body?: unknown): Promise<Record<string, unknown>> {
    if (/\/send($|\?)/.test(url) || url.includes("/sendMail")) {
      throw new Error("Refusing to call a Microsoft send endpoint.");
    }
    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new AmbiguousProviderError("The Outlook connection dropped.");
    }
    if (res.status === 204) return {};
    if (!res.ok && isAmbiguousStatus(res.status)) {
      throw new AmbiguousProviderError(`Outlook responded ${res.status}.`);
    }
    return readJson(res);
  }
}

export function providerClient(provider: MailboxProviderName, fetchImpl: typeof fetch = fetch): ProviderClient | null {
  const setup = mailboxSetup(provider);
  if (!setup.app) return null;
  return provider === "gmail" ? new GmailProvider(setup.app, fetchImpl) : new OutlookProvider(setup.app, fetchImpl);
}
