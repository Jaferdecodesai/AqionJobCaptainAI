// artifacts/api-server/src/lib/mailbox/crypto.ts
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
function loadEncryptionKey(env = process.env) {
  const raw = env.TOKEN_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) return null;
  return buf;
}
function encryptString(plain, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64");
}

// artifacts/api-server/src/lib/mailbox/fixtureSession.ts
import { createHmac, timingSafeEqual } from "node:crypto";
function signFixtureSession(userId, secret, now = Date.now()) {
  const payload = { userId, label: "test-fixture", exp: now + 2 * 60 * 60 * 1e3 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(`fixture.${body}`).digest("base64url");
  return `${body}.${sig}`;
}
function readFixtureSession(token, secret, now = Date.now()) {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(`fixture.${body}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (parsed.label !== "test-fixture") return null;
    if (!Number.isInteger(parsed.userId) || parsed.userId <= 0) return null;
    if (parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

// artifacts/api-server/src/lib/mailbox/providers.ts
function mailboxSetup(provider, env = process.env) {
  const missing = [];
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
    app: missing.length === 0 ? { clientId, clientSecret, redirectUri } : null
  };
}
function isAllowedRedirect(uri) {
  try {
    const url = new URL(uri);
    if (url.username || url.password) return false;
    if (url.protocol === "https:") return true;
    return url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

// artifacts/api-server/src/lib/mailbox/oauthState.ts
import { createHmac as createHmac2, timingSafeEqual as timingSafeEqual2 } from "node:crypto";
function verifyOAuthState(state, secret, now = Date.now()) {
  const dot = state.indexOf(".");
  if (dot <= 0) return null;
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  if (!body || !sig || state.slice(dot + 1).includes(".")) return null;
  const expected = createHmac2("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual2(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.e < now) return null;
    if (parsed.p !== "gmail" && parsed.p !== "outlook") return null;
    if (parsed.c !== "web" && parsed.c !== "mobile") return null;
    if (!Number.isInteger(parsed.u) || parsed.u <= 0) return null;
    if (typeof parsed.n !== "string" || parsed.n.length < 16) return null;
    return parsed;
  } catch {
    return null;
  }
}

// workers/jobcaptain/src/index.ts
var json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra }
});
function fixtureOn(env) {
  return env.FIXTURE_MODE === "1" && Boolean(env.FIXTURE_SESSION_SECRET);
}
function cookieUser(request, env) {
  if (!fixtureOn(env)) return null;
  const header = request.headers.get("cookie") ?? "";
  const match = header.match(/(?:^|;\s*)jc_fixture=([^;]+)/);
  if (!match) return null;
  return readFixtureSession(decodeURIComponent(match[1]), env.FIXTURE_SESSION_SECRET)?.userId ?? null;
}
async function publicStatus(env) {
  const gmail = mailboxSetup("gmail", env);
  const outlook = mailboxSetup("outlook", env);
  return {
    product: "JobCaptain",
    runtime: "cloudflare-worker",
    database: "d1",
    customerAuth: "unavailable",
    customerAuthReason: "Clerk is not configured on this Worker. Customer routes stay closed.",
    fixtureMode: fixtureOn(env),
    fixtureLabel: "Test fixture. Not a customer session. It cannot open another person's mailbox.",
    mailboxes: {
      gmail: { configured: gmail.configured, missing: gmail.missing },
      outlook: { configured: outlook.configured, missing: outlook.missing }
    },
    missing: [
      ...gmail.missing,
      ...outlook.missing,
      "CLERK_SECRET_KEY",
      "CLERK_PUBLISHABLE_KEY",
      "AI_INTEGRATIONS_OPENAI_API_KEY",
      "AI_INTEGRATIONS_OPENAI_BASE_URL"
    ].filter((item, index, all) => all.indexOf(item) === index),
    notOnThisWorker: [
      "Job discovery from employer boards",
      "CV scoring and cover-letter writing (OpenAI)",
      "Tailored CV PDF generation (pdf-lib on the Node API)",
      "Resend sending"
    ],
    limits: {
      containers: "Not used. Cloudflare Containers require the Workers Paid plan ($5 USD per month) and then bill CPU, memory, and disk.",
      cpu: "Workers Free allows about 10 ms of CPU per request. Workers Paid is $5 USD per month and allows up to 5 minutes. This Worker serves the site, status, OAuth callback, and fixture session. Scoring stays on the Node API."
    }
  };
}
var SAMPLE_PDF = Uint8Array.from(atob("JVBERi0xLjcKJYGBgYEKCjYgMCBvYmoKPDwKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL0xlbmd0aCAyMjYKPj4Kc3RyZWFtCnicbY/BSkQxDEX3/YqsBcc0TW5aEEHfvIcLN0J/QGRGlJnFiPj9pm9mMyClpb25zbk5paeeeCPEm2xxqNH3R7p73h1+dz+f72+3zq1qZa+NcqW+T6LUX1ImjpXJmLwy9WO610csEC3Izq7IaJiFPd7YOmOCCRurKh6of6V+k+aeXtNpTbC2uyY3V0EVQ6Wc/yfbhTwFQ2CDARUG0Ly6unmoEil0xuKjkmOX0EskXLBFOKJaDMNl59RTeOXcaVS8jH9rJ4aHPo9foeiFJt5kTFyHY5Cg6y3HtE3mq2n/AACRTzAKZW5kc3RyZWFtCmVuZG9iagoKNyAwIG9iago8PAovRmlsdGVyIC9GbGF0ZURlY29kZQovVHlwZSAvT2JqU3RtCi9OIDUKL0ZpcnN0IDI2Ci9MZW5ndGggMzc0Cj4+CnN0cmVhbQp4nNVS30vDMBB+z19xj/ogSdMfSWUMtrVVkKFsgqL40LVhVEYibSbzv/eu7Rx7EJ+lHMndfZf7rvcFIEBCFEEISkMEcSghBhWmMJkw/vj1YYA/lFvTMX7X1B28IkbACt4YX7i99RCw6ZSdsIvSlzu3ZUMRBAQ+Ih5aV+8r08KkyItCCCWESCK0RAiZ4blAS9Ek+piTGu9oKhoNYyoUIpxhrhgsUUMN5XtsPNbneCI2IUw2YCM9+D99qVc+vCH/4pNOGV+6Oiu9gYvsWgqZBIHQktrEL5f4O1pTevd/h+v5N87+OuHZnmm9tOTWkAb6LfOV6dy+rXDthCscZuhya3afxjdVeaVEqpGn0ilqrC855VIVyUTLONFjDtvx5/vNu6n6Z8jND/5m7YnfEKDY0tRNOXcHVKbAL05j0JEkfc6sdZ4U22vVemRKXjLq92wcIsv4er/xvUvBgPF52Zl+jBNPJGErVzd2C/ypsTPbNccAvfgNqHfNIwplbmRzdHJlYW0KZW5kb2JqCgo4IDAgb2JqCjw8Ci9TaXplIDkKL1Jvb3QgMiAwIFIKL0luZm8gMyAwIFIKL0ZpbHRlciAvRmxhdGVEZWNvZGUKL1R5cGUgL1hSZWYKL0xlbmd0aCA0MQovVyBbIDEgMiAyIF0KL0luZGV4IFsgMCA5IF0KPj4Kc3RyZWFtCnicFcSxEQAwCAOxN3CXNh3DZP+5CFYhYCY44OTCpStxQXpbNnxbzAKfCmVuZHN0cmVhbQplbmRvYmoKCnN0YXJ0eHJlZgo3OTEKJSVFT0Y="), (c) => c.charCodeAt(0));
async function openFixture(request, env) {
  if (env.FIXTURE_MODE !== "1") return json({ error: "Fixture mode is off." }, 404);
  if (!env.FIXTURE_SESSION_SECRET) return json({ error: "FIXTURE_SESSION_SECRET is not set." }, 503);
  const existing = cookieUser(request, env);
  let userId = existing;
  if (!userId) {
    const row = await env.DB.prepare("INSERT INTO users (kind, label) VALUES ('fixture', 'Test fixture') RETURNING id").first();
    userId = row?.id ?? null;
  }
  if (!userId) return json({ error: "Could not open a fixture user." }, 500);
  const token = signFixtureSession(userId, env.FIXTURE_SESSION_SECRET);
  return json(
    {
      label: "Test fixture. Not a customer session.",
      userId,
      customerAuth: "unavailable"
    },
    200,
    { "set-cookie": `jc_fixture=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=7200` }
  );
}
async function finishOAuth(env, provider, code, state) {
  const key = loadEncryptionKey(env);
  if (!key || !state) return "invalid_state";
  const parsed = verifyOAuthState(state, key);
  if (!parsed || parsed.p !== provider) return "invalid_state";
  const consumed = await env.DB.prepare(
    "UPDATE oauth_states SET used_at = datetime('now') WHERE nonce = ? AND user_id = ? AND provider = ? AND used_at IS NULL AND expires_at > datetime('now') RETURNING nonce"
  ).bind(parsed.n, parsed.u, parsed.p).first();
  if (!consumed) return "invalid_state";
  if (!code) return "denied";
  const setup = mailboxSetup(provider, env);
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
      redirect_uri: setup.app.redirectUri
    })
  });
  if (!res.ok) return "exchange_failed";
  const data = await res.json();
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
       last_error = NULL`
  ).bind(
    parsed.u,
    provider,
    encryptString(data.access_token, key),
    encryptString(data.refresh_token, key),
    `+${data.expires_in ?? 3600} seconds`
  ).run();
  await env.DB.prepare("INSERT INTO mailbox_audit (user_id, provider, action, detail) VALUES (?, ?, 'connected', ?)").bind(parsed.u, provider, "OAuth tokens stored as ciphertext. No mailbox message was read or sent.").run();
  return "connected";
}
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/healthz") return json({ status: "ok", runtime: "cloudflare-worker" });
    if (url.pathname === "/api/public/status") return json(await publicStatus(env));
    if (url.pathname === "/api/fixtures/session" && request.method === "POST") return openFixture(request, env);
    if (url.pathname === "/api/fixtures/sample.pdf") {
      return new Response(SAMPLE_PDF, {
        headers: {
          "content-type": "application/pdf",
          "cache-control": "no-store",
          "content-disposition": 'inline; filename="jobcaptain-sample.pdf"'
        }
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
          error: "Customer sign-in uses Clerk, which is not configured on this Worker. Fixture routes are under /api/fixtures and are labeled as test fixtures."
        },
        401
      );
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      env.DB.prepare("INSERT INTO scheduler_ticks (note) VALUES (?)").bind("Cron tick. Agent scoring stays off until an AI key is set. No mail was sent.").run()
    );
  }
};
export {
  index_default as default,
  encryptString
};
