import { mailboxSetup } from "../../../artifacts/api-server/src/lib/mailbox/providers";
import { handleApi, runCron } from "./api";
import { assets } from "virtual:assets";

interface AssetFile {
  contentType: string;
  encoding: "utf8" | "base64";
  body: string;
}
import type { D1Binding } from "./d1-db";

const CLERK_FAPI = "https://frontend-api.clerk.dev";
const CLERK_PROXY_PATH = "/api/__clerk";

export interface Env {
  DB: D1Binding;
  FIXTURE_MODE?: string;
  FIXTURE_SESSION_SECRET?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_PUBLISHABLE_KEY?: string;
  TOKEN_ENCRYPTION_KEY?: string;
  PUBLIC_APP_URL?: string;
}

function applyEnv(env: Env): void {
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string") process.env[key] = value;
  }
  process.env.NODE_ENV = "production";
  process.env.JOBCAPTAIN_RUNTIME = "cloudflare";
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function clerkHost(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const first = forwarded?.split(",")[0]?.trim();
  return first || new URL(request.url).host;
}

async function proxyClerk(request: Request, env: Env): Promise<Response> {
  const secretKey = env.CLERK_SECRET_KEY?.trim();
  if (!secretKey) {
    return json({ error: "CLERK_SECRET_KEY is not set." }, 503);
  }
  const incoming = new URL(request.url);
  const suffix = incoming.pathname.slice(CLERK_PROXY_PATH.length) + incoming.search;
  const upstream = new URL(suffix.startsWith("/") ? suffix : `/${suffix}`, CLERK_FAPI);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("transfer-encoding");
  headers.delete("content-length");
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  headers.set("Clerk-Proxy-Url", `${protocol}://${clerkHost(request)}${CLERK_PROXY_PATH}`);
  headers.set("Clerk-Secret-Key", secretKey);
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("cf-connecting-ip")
    || "";
  if (forwardedFor) headers.set("X-Forwarded-For", forwardedFor);
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstreamResponse = await fetch(upstream, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual",
  });
  const out = new Headers(upstreamResponse.headers);
  out.delete("transfer-encoding");
  out.delete("connection");
  out.delete("content-encoding");
  out.delete("content-length");
  return new Response(request.method === "HEAD" ? null : upstreamResponse.body, {
    status: upstreamResponse.status,
    headers: out,
  });
}

async function publicStatus(env: Env): Promise<Response> {
  const gmail = mailboxSetup("gmail", process.env);
  const outlook = mailboxSetup("outlook", process.env);
  let database = "unavailable";
  try {
    await env.DB.prepare("SELECT 1 AS ok").first();
    database = "ok";
  } catch {
    database = "unavailable";
  }
  const clerkReady = Boolean(env.CLERK_SECRET_KEY?.trim() && env.CLERK_PUBLISHABLE_KEY?.trim());
  const missing = [
    ...gmail.missing,
    ...outlook.missing,
    ...(env.CLERK_SECRET_KEY?.trim() ? [] : ["CLERK_SECRET_KEY"]),
    ...(env.CLERK_PUBLISHABLE_KEY?.trim() ? [] : ["CLERK_PUBLISHABLE_KEY"]),
    ...(process.env.AI_INTEGRATIONS_OPENAI_API_KEY?.trim() ? [] : ["AI_INTEGRATIONS_OPENAI_API_KEY"]),
    ...(process.env.AI_INTEGRATIONS_OPENAI_BASE_URL?.trim() ? [] : ["AI_INTEGRATIONS_OPENAI_BASE_URL"]),
  ].filter((item, index, all) => all.indexOf(item) === index);
  return json({
    product: "JobCaptain",
    runtime: "cloudflare-worker",
    database,
    customerAuth: clerkReady ? "clerk" : "unavailable",
    customerAuthReason: clerkReady
      ? "Clerk is configured. Sign-in uses the existing Clerk application."
      : "Set CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY for the existing Clerk app. Customer routes stay closed until then.",
    fixtureMode: env.FIXTURE_MODE === "1",
    fixtureLabel: "Test fixture. Not a customer session.",
    mailboxes: {
      gmail: { configured: gmail.configured, missing: gmail.missing },
      outlook: { configured: outlook.configured, missing: outlook.missing },
    },
    missing,
  });
}

function fixtureSession(env: Env): Response {
  if (env.FIXTURE_MODE !== "1") return json({ error: "Fixture mode is off." }, 404);
  if (!env.FIXTURE_SESSION_SECRET) return json({ error: "FIXTURE_SESSION_SECRET is not set." }, 503);
  return json({ error: "Labeled fixtures are not a customer session. Sign in with Clerk." }, 404);
}

function decodeAsset(file: AssetFile): Uint8Array {
  if (file.encoding === "utf8") return new TextEncoder().encode(file.body);
  const binary = atob(file.body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function withClerk(html: string, env: Env): string {
  const key = env.CLERK_PUBLISHABLE_KEY ?? "";
  const script = `<script>window.__JOBCAPTAIN_CLERK_PUBLISHABLE_KEY__=${JSON.stringify(key)};window.__JOBCAPTAIN_CLERK_PROXY_URL__=${JSON.stringify("/api/__clerk")};</script>`;
  return html.includes("</head>") ? html.replace("</head>", `${script}</head>`) : script + html;
}

function serveAsset(url: URL, env: Env): Response | null {
  const path = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const file = (assets as Record<string, AssetFile>)[path];
  if (!file) return null;
  const isHtml = file.contentType.startsWith("text/html");
  const body = isHtml ? withClerk(file.body, env) : decodeAsset(file);
  const hashed = path.startsWith("/assets/");
  const headers = new Headers({
    "content-type": file.contentType,
    "x-content-type-options": "nosniff",
    "cache-control": isHtml ? "no-store" : hashed ? "public, max-age=31536000, immutable" : "public, max-age=3600",
  });
  return new Response(body, { headers });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    applyEnv(env);
    const url = new URL(request.url);
    if (url.pathname === CLERK_PROXY_PATH || url.pathname.startsWith(`${CLERK_PROXY_PATH}/`)) {
      return proxyClerk(request, env);
    }
    if (url.pathname === "/api/public/status" && request.method === "GET") return publicStatus(env);
    if (url.pathname === "/api/fixtures/session" && request.method === "POST") return fixtureSession(env);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env.DB, ctx);
    const asset = serveAsset(url, env);
    if (asset) return asset;
    const acceptsHtml = (request.headers.get("accept") ?? "").includes("text/html");
    const extension = url.pathname.split("/").pop()?.includes(".") ?? false;
    if (request.method === "GET" && acceptsHtml && !extension && assets["/index.html"]) {
      return serveAsset(new URL("/index.html", url), env) ?? json({ error: "App shell is missing." }, 500);
    }
    return json({ error: "Not found." }, 404);
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    applyEnv(env);
    ctx.waitUntil(runCron(env.DB, ctx));
  },
};
