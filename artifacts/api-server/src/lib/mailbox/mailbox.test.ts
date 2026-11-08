import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { decryptString, encryptString, loadEncryptionKey } from "./crypto";
import { cronAuthorized } from "./cronAuth";
import { emailStage } from "../emailStage";
import { buildRfc822, gmailDraftRequest, outlookAttachmentBody, outlookMessageBody } from "./mime";
import { MemoryMailboxStore } from "./memoryStore";
import { readFixtureSession, signFixtureSession } from "./fixtureSession";
import { signOAuthState, verifyOAuthState } from "./oauthState";
import { AmbiguousProviderError, GMAIL_SCOPES, GmailProvider, OUTLOOK_SCOPES, OutlookProvider, PartialDraftError, ProviderHttpError, type ProviderClient, type TokenSet } from "./providers";
import { beginConnect, finishConnect, saveProviderDraft } from "./service";
import type { DraftMessage } from "./mime";
import type { EmailRecord, StoredConnection } from "./types";

const PDF = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x01, 0x02, 0x03]);
const LETTER = "I led checkout work at Northwind.\n\nThe CV attached is the one tailored for this role.";

function connection(userId: number, overrides: Partial<StoredConnection> = {}): StoredConnection {
  return {
    userId,
    provider: "gmail",
    accountEmail: "person@example.com",
    status: "connected",
    scopes: [...GMAIL_SCOPES],
    accessToken: "access-token",
    refreshToken: "refresh-token",
    tokenExpiresAt: new Date(Date.now() + 3600_000),
    connectedAt: new Date(),
    lastError: null,
    draftsSaved: 0,
    ...overrides,
  };
}

function email(userId: number, id = 10): EmailRecord {
  return {
    id,
    userId,
    toEmail: "recruiter@employer.ae",
    subject: "Application: Product manager",
    body: LETTER,
    attachmentName: 'CV "Name".pdf',
    status: "draft",
    mailboxProvider: null,
    providerDraftId: null,
    attemptCount: 0,
    syncUncertain: false,
  };
}

class FakeProvider implements ProviderClient {
  creates: DraftMessage[] = [];
  updates: { id: string; message: DraftMessage }[] = [];
  refreshed = 0;
  failRefresh = false;
  failStatus: number | null = null;
  failMode: "none" | "ambiguous" | "partial" = "none";
  authorizationUrl(state: string) {
    return `https://provider.test/consent?state=${encodeURIComponent(state)}`;
  }
  async exchangeCode(): Promise<TokenSet> {
    return { accessToken: "new-access", refreshToken: "new-refresh", expiresIn: 3600, accountEmail: "person@example.com", scopes: [...GMAIL_SCOPES] };
  }
  async refresh(): Promise<TokenSet> {
    this.refreshed += 1;
    if (this.failRefresh) throw new ProviderHttpError("expired", 401);
    return { accessToken: "refreshed-access", refreshToken: "refresh-token", expiresIn: 3600, accountEmail: "person@example.com", scopes: [...GMAIL_SCOPES] };
  }
  async revoke() {}
  async createDraft(_token: string, message: DraftMessage) {
    if (this.failMode === "ambiguous") throw new AmbiguousProviderError("connection dropped");
    if (this.failMode === "partial") {
      this.creates.push(message);
      throw new PartialDraftError("draft-partial", "https://outlook.office.com/mail/drafts", "attachment failed");
    }
    if (this.failStatus) throw new ProviderHttpError("fail", this.failStatus);
    this.creates.push(message);
    return { id: "draft-1", webUrl: "https://mail.google.com/mail/u/0/#drafts" };
  }
  async updateDraft(_token: string, id: string, message: DraftMessage) {
    if (this.failStatus) throw new ProviderHttpError("fail", this.failStatus);
    this.updates.push({ id, message });
    return { id, webUrl: "https://mail.google.com/mail/u/0/#drafts" };
  }
}

test("encryption round-trips and rejects tampering", () => {
  const key = randomBytes(32);
  const cipher = encryptString("refresh-token-value", key);
  assert.equal(decryptString(cipher, key), "refresh-token-value");
  assert.equal(loadEncryptionKey({ TOKEN_ENCRYPTION_KEY: key.toString("base64") })?.length, 32);
  assert.equal(loadEncryptionKey({ TOKEN_ENCRYPTION_KEY: "not-32-bytes" }), null);
  const buf = Buffer.from(cipher, "base64");
  buf[buf.length - 1] ^= 0xff;
  assert.throws(() => decryptString(buf.toString("base64"), key));
});

test("oauth state is signed, expires, and is bound to one user", () => {
  const secret = randomBytes(32);
  const state = signOAuthState({ u: 7, p: "gmail", n: "n".repeat(16), e: Date.now() + 60_000, c: "web" }, secret);
  assert.equal(verifyOAuthState(state, secret)?.u, 7);
  assert.equal(verifyOAuthState(`${state}x`, secret), null);
  assert.equal(verifyOAuthState(state, randomBytes(32)), null);
  const expired = signOAuthState({ u: 7, p: "outlook", n: "n".repeat(16), e: Date.now() - 1000, c: "mobile" }, secret);
  assert.equal(verifyOAuthState(expired, secret), null);
});

test("gmail draft payload contains the cover letter and the CV attachment and does not send", () => {
  const message: DraftMessage = {
    fromAddress: "person@example.com",
    to: "recruiter@employer.ae",
    subject: "Application: Product manager",
    text: LETTER,
    filename: 'CV "Name".pdf',
    pdf: PDF,
  };
  const req = gmailDraftRequest("token", message);
  assert.equal(req.url, "https://gmail.googleapis.com/gmail/v1/users/me/drafts");
  assert.equal(req.url.includes("/send"), false);
  const raw = JSON.parse(req.body).message.raw as string;
  const rfc = Buffer.from(raw, "base64url").toString("utf8");
  assert.match(rfc, /I led checkout work at Northwind/);
  assert.match(rfc, /Content-Type: application\/pdf/);
  assert.match(rfc, /filename="CV Name.pdf"/);
  assert.match(rfc, new RegExp(Buffer.from(PDF).toString("base64").slice(0, 16)));
  const update = gmailDraftRequest("token", message, "draft-9");
  assert.equal(update.method, "PUT");
  assert.match(update.url, /\/drafts\/draft-9$/);
});

test("outlook draft is a message plus file attachment, never sendMail", () => {
  const message: DraftMessage = {
    fromAddress: "person@example.com",
    to: "recruiter@employer.ae",
    subject: "Application",
    text: LETTER,
    filename: "Ada_CV.pdf",
    pdf: PDF,
  };
  const body = outlookMessageBody(message);
  assert.equal((body.body as { content: string }).content, LETTER);
  assert.equal(outlookAttachmentBody(message).contentBytes, Buffer.from(PDF).toString("base64"));
  const calls: string[] = [];
  const fetchImpl: typeof fetch = async (url, init) => {
    calls.push(`${init?.method ?? "GET"} ${String(url)}`);
    if (String(url).includes("/attachments")) return new Response("{}", { status: 201 });
    if (String(url).includes("/me?")) return new Response(JSON.stringify({ mail: "person@example.com" }), { status: 200 });
    return new Response(JSON.stringify({ id: "msg-1", webLink: "https://outlook.office.com/mail/drafts/id/msg-1" }), { status: 201 });
  };
  const provider = new OutlookProvider(
    { clientId: "id", clientSecret: "secret", redirectUri: "http://localhost:8080/api/mailboxes/outlook/callback" },
    fetchImpl,
  );
  return provider.createDraft("access", message).then((saved) => {
    assert.equal(saved.id, "msg-1");
    assert.equal(calls.some((c) => c.includes("/send") || c.includes("sendMail")), false);
    assert.match(calls[0], /^POST https:\/\/graph\.microsoft\.com\/v1\.0\/me\/messages$/);
    assert.match(calls[1], /\/messages\/msg-1\/attachments$/);
  });
});

test("scopes stay at compose and Mail.ReadWrite, with no inbox read scope", () => {
  assert.equal(GMAIL_SCOPES.includes("https://www.googleapis.com/auth/gmail.readonly" as never), false);
  assert.equal(GMAIL_SCOPES.includes("https://www.googleapis.com/auth/gmail.compose"), true);
  assert.equal(OUTLOOK_SCOPES.includes("Mail.Send" as never), false);
  assert.equal(OUTLOOK_SCOPES.includes("Mail.ReadWrite"), true);
});

test("provider draft save is tenant scoped, idempotent, and does not send when auth fails", async () => {
  const store = new MemoryMailboxStore();
  const fake = new FakeProvider();
  await store.upsertConnected(connection(1));
  await store.upsertConnected(connection(2, { accountEmail: "other@example.com" }));
  store.emails.set(10, email(1));
  store.emails.set(11, email(2, 11));
  await assert.rejects(
    () => saveProviderDraft(store, { gmail: fake }, { userId: 2, emailId: 10, provider: "gmail", attachment: PDF }),
    /Email not found/,
  );
  assert.equal(fake.creates.length, 0);
  assert.equal((await store.listAudit(2, 10)).length, 0);

  const first = await saveProviderDraft(store, { gmail: fake }, { userId: 1, emailId: 10, provider: "gmail", attachment: PDF });
  assert.equal(first.updatedExisting, false);
  assert.equal(fake.creates.length, 1);
  assert.equal(fake.creates[0].text, LETTER);
  assert.deepEqual(fake.creates[0].pdf, PDF);
  assert.equal(store.emails.get(10)?.status, "provider_draft");

  const second = await saveProviderDraft(store, { gmail: fake }, { userId: 1, emailId: 10, provider: "gmail", attachment: PDF });
  assert.equal(second.updatedExisting, true);
  assert.equal(fake.creates.length, 1);
  assert.equal(fake.updates.length, 1);
  assert.equal((await store.get(1, "gmail"))?.draftsSaved, 1);

  store.emails.get(10)!.status = "submitted";
  await assert.rejects(
    () => saveProviderDraft(store, { gmail: fake }, { userId: 1, emailId: 10, provider: "gmail", attachment: PDF }),
    /already recorded as submitted/,
  );
  assert.equal(fake.updates.length, 1);

  const expired = new MemoryMailboxStore();
  const refreshing = new FakeProvider();
  refreshing.failRefresh = true;
  await expired.upsertConnected(connection(1, { accessToken: "old", tokenExpiresAt: new Date(Date.now() - 1000) }));
  expired.emails.set(10, email(1));
  await assert.rejects(
    () => saveProviderDraft(expired, { gmail: refreshing }, { userId: 1, emailId: 10, provider: "gmail", attachment: PDF }),
    /connected again/,
  );
  assert.equal(refreshing.creates.length, 0);
  assert.equal((await expired.get(1, "gmail"))?.status, "needs_reauth");
  assert.equal((await expired.listAudit(1, 10)).some((e) => e.action === "refresh_failed"), true);
  assert.equal((await expired.listAudit(1, 10)).some((e) => /refresh-token/.test(e.detail)), false);
});

test("oauth callback is single use and does not echo tokens", async () => {
  process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const store = new MemoryMailboxStore();
  const fake = new FakeProvider();
  const started = await beginConnect(store, { gmail: fake }, { userId: 4, provider: "gmail", client: "web" });
  const state = new URL(started.authorizeUrl).searchParams.get("state")!;
  const ok = await finishConnect(store, { gmail: fake }, { provider: "gmail", code: "auth-code", state });
  assert.match(ok, /result=connected/);
  assert.equal(ok.includes("auth-code"), false);
  assert.equal(ok.includes("new-access"), false);
  const again = await finishConnect(store, { gmail: fake }, { provider: "gmail", code: "auth-code", state });
  assert.match(again, /result=error/);
  const saved = await store.get(4, "gmail");
  assert.equal(saved?.accountEmail, "person@example.com");
  assert.equal(saved?.refreshToken, "new-refresh");
});

test("gmail client posts the raw draft and reads only the mailbox address", async () => {
  const calls: { url: string; body?: string }[] = [];
  const fetchImpl: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), body: typeof init?.body === "string" ? init.body : undefined });
    if (String(url).includes("userinfo")) return new Response(JSON.stringify({ email: "person@example.com" }), { status: 200 });
    return new Response(JSON.stringify({ id: "r1" }), { status: 200 });
  };
  const provider = new GmailProvider(
    { clientId: "id", clientSecret: "secret", redirectUri: "https://api.example.com/api/mailboxes/gmail/callback" },
    fetchImpl,
  );
  const saved = await provider.createDraft("access", {
    fromAddress: "person@example.com",
    to: "recruiter@employer.ae",
    subject: "Application",
    text: LETTER,
    filename: "cv.pdf",
    pdf: PDF,
  });
  assert.equal(saved.id, "r1");
  assert.equal(calls[0].url.includes("/send"), false);
  const raw = JSON.parse(calls[0].body!).message.raw as string;
  assert.match(Buffer.from(raw, "base64url").toString("utf8"), /I led checkout work/);
});

test("an uncertain provider response does not create a second draft", async () => {
  const store = new MemoryMailboxStore();
  const fake = new FakeProvider();
  fake.failMode = "ambiguous";
  await store.upsertConnected(connection(1));
  store.emails.set(10, email(1));
  await assert.rejects(
    () => saveProviderDraft(store, { gmail: fake }, { userId: 1, emailId: 10, provider: "gmail", attachment: PDF }),
    /will not create another/,
  );
  assert.equal(fake.creates.length, 0);
  assert.equal(store.emails.get(10)?.syncUncertain, true);
  await assert.rejects(
    () => saveProviderDraft(store, { gmail: fake }, { userId: 1, emailId: 10, provider: "gmail", attachment: PDF }),
    /will not create another/,
  );
  assert.equal(fake.creates.length, 0);
  fake.failMode = "none";
  const saved = await saveProviderDraft(store, { gmail: fake }, {
    userId: 1,
    emailId: 10,
    provider: "gmail",
    attachment: PDF,
    acknowledgeUncertain: true,
  });
  assert.equal(saved.draftId, "draft-1");
  assert.equal(fake.creates.length, 1);
  assert.equal(store.emails.get(10)?.syncUncertain, false);
});

test("an Outlook attachment failure keeps the draft id and the retry updates it", async () => {
  const store = new MemoryMailboxStore();
  const fake = new FakeProvider();
  fake.failMode = "partial";
  await store.upsertConnected(connection(1, { provider: "outlook" }));
  store.emails.set(10, email(1));
  await assert.rejects(
    () => saveProviderDraft(store, { outlook: fake }, { userId: 1, emailId: 10, provider: "outlook", attachment: PDF }),
    /attachment failed/,
  );
  assert.equal(fake.creates.length, 1);
  assert.equal(store.emails.get(10)?.providerDraftId, "draft-partial");
  fake.failMode = "none";
  const saved = await saveProviderDraft(store, { outlook: fake }, { userId: 1, emailId: 10, provider: "outlook", attachment: PDF });
  assert.equal(saved.updatedExisting, true);
  assert.equal(fake.creates.length, 1);
  assert.equal(fake.updates.length, 1);
});

test("oauth state cannot be replayed for another user", () => {
  const secret = randomBytes(32);
  const state = signOAuthState({ u: 4, p: "gmail", n: "abc123abc123abcd", e: Date.now() + 60_000, c: "web" }, secret);
  const parsed = verifyOAuthState(state, secret);
  assert.equal(parsed?.u, 4);
  assert.notEqual(parsed?.u, 9);
  const forged = state.replace(state.slice(0, 8), "AAAAAAAA");
  assert.equal(verifyOAuthState(forged, secret), null);
});

test("a fixture session authorizes only its own user and is not an OAuth state", () => {
  const secret = "fixture-secret";
  const token = signFixtureSession(4, secret);
  assert.equal(readFixtureSession(token, secret)?.userId, 4);
  assert.equal(readFixtureSession(token, "other-secret"), null);
  assert.equal(readFixtureSession(`${token}x`, secret), null);
  const other = signFixtureSession(9, secret);
  assert.notEqual(readFixtureSession(other, secret)?.userId, 4);
  const oauth = signOAuthState({ u: 4, p: "gmail", n: "abc123abc123abcd", e: Date.now() + 60_000, c: "web" }, Buffer.from(secret));
  assert.equal(readFixtureSession(oauth, secret), null);
});

test("stored mailbox tokens are ciphertext", () => {
  const key = randomBytes(32);
  const cipher = encryptString("ya29.secret-access", key);
  assert.equal(cipher.includes("ya29.secret-access"), false);
  assert.equal(decryptString(cipher, key), "ya29.secret-access");
  assert.throws(() => decryptString(cipher, randomBytes(32)));
});

test("email stages stay distinct", () => {
  assert.equal(emailStage("draft"), "local_draft");
  assert.equal(emailStage("provider_draft"), "provider_draft");
  assert.equal(emailStage("submitted"), "submitted");
  assert.equal(emailStage("sent"), "sent_by_jobcaptain");
  assert.equal(emailStage("failed"), "failed");
});

test("cron hook compares secrets without accepting a missing secret", () => {
  assert.equal(cronAuthorized(undefined, undefined), false);
  assert.equal(cronAuthorized("secret", undefined), false);
  assert.equal(cronAuthorized("nope", "secret"), false);
  assert.equal(cronAuthorized("secret", "secret"), true);
});
