import { encryptString, loadEncryptionKey } from "../../../artifacts/api-server/src/lib/mailbox/crypto";
import { readFixtureSession, signFixtureSession } from "../../../artifacts/api-server/src/lib/mailbox/fixtureSession";
import { mailboxSetup } from "../../../artifacts/api-server/src/lib/mailbox/providers";
import { verifyOAuthState } from "../../../artifacts/api-server/src/lib/mailbox/oauthState";

interface D1Prepared {
  bind(...values: unknown[]): D1Prepared;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1Prepared;
  exec(query: string): Promise<unknown>;
}

interface Env {
  DB: D1Database;
  ASSETS: { fetch(request: Request): Promise<Response> };
  TOKEN_ENCRYPTION_KEY?: string;
  FIXTURE_MODE?: string;
  FIXTURE_SESSION_SECRET?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_REDIRECT_URI?: string;
  MICROSOFT_OAUTH_CLIENT_ID?: string;
  MICROSOFT_OAUTH_CLIENT_SECRET?: string;
  MICROSOFT_OAUTH_REDIRECT_URI?: string;
  PUBLIC_APP_URL?: string;
}

const json = (body: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

function fixtureOn(env: Env): boolean {
  return env.FIXTURE_MODE === "1" && Boolean(env.FIXTURE_SESSION_SECRET);
}

function cookieUser(request: Request, env: Env): number | null {
  if (!fixtureOn(env)) return null;
  const header = request.headers.get("cookie") ?? "";
  const match = header.match(/(?:^|;\s*)jc_fixture=([^;]+)/);
  if (!match) return null;
  return readFixtureSession(decodeURIComponent(match[1]), env.FIXTURE_SESSION_SECRET!)?.userId ?? null;
}

async function publicStatus(env: Env) {
  const gmail = mailboxSetup("gmail", env as unknown as NodeJS.ProcessEnv);
  const outlook = mailboxSetup("outlook", env as unknown as NodeJS.ProcessEnv);
  return {
    product: "Aqion JobHunter AI",
    runtime: "cloudflare-worker",
    database: "d1",
    customerAuth: "unavailable",
    customerAuthReason: "Clerk is not configured on this Worker. Customer routes stay closed.",
    fixtureMode: fixtureOn(env),
    fixtureLabel: "Test fixture. Not a customer session. It cannot open another person's mailbox.",
    mailboxes: {
      gmail: { configured: gmail.configured, missing: gmail.missing },
      outlook: { configured: outlook.configured, missing: outlook.missing },
    },
    missing: [
      ...gmail.missing,
      ...outlook.missing,
      "CLERK_SECRET_KEY",
      "CLERK_PUBLISHABLE_KEY",
      "AI_INTEGRATIONS_OPENAI_API_KEY",
      "AI_INTEGRATIONS_OPENAI_BASE_URL",
    ].filter((item, index, all) => all.indexOf(item) === index),
    notOnThisWorker: [
      "Job discovery from employer boards",
      "CV scoring and cover-letter writing (OpenAI)",
      "Tailored CV PDF generation (pdf-lib on the Node API)",
      "Resend sending",
    ],
    limits: {
      containers: "Not used. Cloudflare Containers require the Workers Paid plan ($5 USD per month) and then bill CPU, memory, and disk.",
      cpu: "Workers Free allows about 10 ms of CPU per request. Workers Paid is $5 USD per month and allows up to 5 minutes. This Worker serves the site, status, OAuth callback, and fixture session. Scoring stays on the Node API.",
    },
  };
}

/** Labeled one-page PDF. Tailored CV PDFs are produced by the Node API with pdf-lib. */
const SAMPLE_PDF = Uint8Array.from(atob("JVBERi0xLjcKJYGBgYEKCjYgMCBvYmoKPDwKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL0xlbmd0aCAyMjYKPj4Kc3RyZWFtCnicbY/BSkQxDEX3/YqsBcc0TW5aEEHfvIcLN0J/QGRGlJnFiPj9pm9mMyClpb25zbk5paeeeCPEm2xxqNH3R7p73h1+dz+f72+3zq1qZa+NcqW+T6LUX1ImjpXJmLwy9WO610csEC3Izq7IaJiFPd7YOmOCCRurKh6of6V+k+aeXtNpTbC2uyY3V0EVQ6Wc/yfbhTwFQ2CDARUG0Ly6unmoEil0xuKjkmOX0EskXLBFOKJaDMNl59RTeOXcaVS8jH9rJ4aHPo9foeiFJt5kTFyHY5Cg6y3HtE3mq2n/AACRTzAKZW5kc3RyZWFtCmVuZG9iagoKNyAwIG9iago8PAovRmlsdGVyIC9GbGF0ZURlY29kZQovVHlwZSAvT2JqU3RtCi9OIDUKL0ZpcnN0IDI2Ci9MZW5ndGggMzc0Cj4+CnN0cmVhbQp4nNVS30vDMBB+z19xj/ogSdMfSWUMtrVVkKFsgqL40LVhVEYibSbzv/eu7Rx7EJ+lHMndfZf7rvcFIEBCFEEISkMEcSghBhWmMJkw/vj1YYA/lFvTMX7X1B28IkbACt4YX7i99RCw6ZSdsIvSlzu3ZUMRBAQ+Ih5aV+8r08KkyItCCCWESCK0RAiZ4blAS9Ek+piTGu9oKhoNYyoUIpxhrhgsUUMN5XtsPNbneCI2IUw2YCM9+D99qVc+vCH/4pNOGV+6Oiu9gYvsWgqZBIHQktrEL5f4O1pTevd/h+v5N87+OuHZnmm9tOTWkAb6LfOV6dy+rXDthCscZuhya3afxjdVeaVEqpGn0ilqrC855VIVyUTLONFjDtvx5/vNu6n6Z8jND/5m7YnfEKDY0tRNOXcHVKbAL05j0JEkfc6sdZ4U22vVemRKXjLq92wcIsv4er/xvUvBgPF52Zl+jBNPJGErVzd2C/ypsTPbNccAvfgNqHfNIwplbmRzdHJlYW0KZW5kb2JqCgo4IDAgb2JqCjw8Ci9TaXplIDkKL1Jvb3QgMiAwIFIKL0luZm8gMyAwIFIKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL1R5cGUgL1hSZWYKL0xlbmd0aCA0MQovVyBbIDEgMiAyIF0KL0luZGV4IFsgMCA5IF0KPj4Kc3RyZWFtCnicFcSxEQAwCAOxN3CXNh3DZP+5CFYhYCY44OTCpStxQXpbNnxbzAKfCmVuZHN0cmVhbQplbmRvYmoKCnN0YXJ0eHJlZgo3OTEKJSVFT0Y="), (c) => c.charCodeAt(0));

async function openFixture(request: Request, env: Env): Promise<Response> {
  if (env.FIXTURE_MODE !== "1") return json({ error: "Fixture mode is off." }, 404);
  if (!env.FIXTURE_SESSION_SECRET) return json({ error: "FIXTURE_SESSION_SECRET is not set." }, 503);
  const existing = cookieUser(request, env);
  let userId = existing;
  if (!userId) {
    const row = await env.DB.prepare("INSERT INTO users (kind, label) VALUES ('fixture', 'Test fixture') RETURNING id").first<{ id: number }>();
    userId = row?.id ?? null;
  }
  if (!userId) return json({ error: "Could not open a fixture user." }, 500);
  const token = signFixtureSession(userId, env.FIXTURE_SESSION_SECRET);
  return json(
    {
      label: "Test fixture. Not a customer session.",
      userId,
      customerAuth: "unavailable",
    },
    200,
    { "set-cookie": `jc_fixture=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=7200` },
  );
}

async function finishOAuth(env: Env, provider: "gmail" | "outlook", code: string | null, state: string | null): Promise<string> {
  const key = loadEncryptionKey(env as unknown as NodeJS.ProcessEnv);
  if (!key || !state) return "invalid_state";
  const parsed = verifyOAuthState(state, key);
  if (!parsed || parsed.p !== provider) return "invalid_state";
  const consumed = await env.DB.prepare(
    "UPDATE oauth_states SET used_at = datetime('now') WHERE nonce = ? AND user_id = ? AND provider = ? AND used_at IS NULL AND expires_at > datetime('now') RETURNING nonce",
  )
    .bind(parsed.n, parsed.u, parsed.p)
    .first();
  if (!consumed) return "invalid_state";
  if (!code) return "denied";
  const setup = mailboxSetup(provider, env as unknown as NodeJS.ProcessEnv);
  if (!setup.app) return "not_configured";
  const tokenUrl = provider === "gmail" ? "https://oauth2.googleapis.com/token" : "https://login.microsoftonline.com/common/oauth2/v2.0/token";
  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: setup.app.clientId,
      client_secret: setup.app.clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: setup.app.redirectUri,
    }),
  });
  if (!res.ok) return "exchange_failed";
  const data = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
  if (!data.access_token || !data.refresh_token) return "no_refresh";
  await env.DB.prepare(
    `INSERT INTO mailbox_connections (user_id, provider, status, access_token_cipher, refresh_token_cipher, token_expires_at, connected_at)
     VALUES (?, ?, 'connected', ?, ?, datetime('now', ?), datetime('now'))
     ON CONFLICT(user_id, provider) DO UPDATE SET
       status = 'connected',
       access_token_cipher = excluded.access_token_cipher,
       refresh_token_cipher = excluded.refresh_token_cipher,
       token_expires_at = excluded.token_expires_at,
       connected_at = datetime('now'),
       last_error = NULL`,
  )
    .bind(
      parsed.u,
      provider,
      encryptString(data.access_token, key),
      encryptString(data.refresh_token, key),
      `+${data.expires_in ?? 3600} seconds`,
    )
    .run();
  await env.DB.prepare("INSERT INTO mailbox_audit (user_id, provider, action, detail) VALUES (?, ?, 'connected', ?)")
    .bind(parsed.u, provider, "OAuth tokens stored as ciphertext. No mailbox message was read or sent.")
    .run();
  return "connected";
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/healthz") return json({ status: "ok", runtime: "cloudflare-worker" });
    if (url.pathname === "/api/public/status") return json(await publicStatus(env));
    if (url.pathname === "/api/fixtures/session" && request.method === "POST") return openFixture(request, env);
    if (url.pathname === "/api/fixtures/sample.pdf") {
      return new Response(SAMPLE_PDF, {
        headers: {
          "content-type": "application/pdf",
          "cache-control": "no-store",
          "content-disposition": "inline; filename=\"jobcaptain-sample.pdf\"",
        },
      });
    }
    if (url.pathname.startsWith("/api/fixtures/")) {
      const userId = cookieUser(request, env);
      if (!userId) return json({ error: "Open the labeled test fixture first. This is not customer sign-in." }, 401);
      if (url.pathname === "/api/fixtures/whoami") {
        const row = await env.DB.prepare("SELECT id, kind, label FROM users WHERE id = ?").bind(userId).first();
        return json({ session: "test-fixture", user: row });
      }
    }
    if (url.pathname.startsWith("/api/mailboxes/") && url.pathname.endsWith("/callback")) {
      const provider = url.pathname.split("/")[3] === "outlook" ? "outlook" : "gmail";
      const result = await finishOAuth(env, provider, url.searchParams.get("code"), url.searchParams.get("state"));
      const back = `${env.PUBLIC_APP_URL ?? url.origin}/fixtures?mailbox=${provider}&result=${result}`;
      return Response.redirect(back, 302);
    }
    if (url.pathname.startsWith("/api/")) {
      return json(
        {
          error: "Customer sign-in uses Clerk, which is not configured on this Worker. Fixture routes are under /api/fixtures and are labeled as test fixtures.",
        },
        401,
      );
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<void> {
    ctx.waitUntil(
      env.DB.prepare("INSERT INTO scheduler_ticks (note) VALUES (?)")
        .bind("Cron tick. Agent scoring stays off until an AI key is set. No mail was sent.")
        .run(),
    );
  },
};

export { encryptString };
