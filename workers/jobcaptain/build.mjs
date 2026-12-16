import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const assetRoot = path.join(repo, "artifacts/hirerun/dist/public");
const outfile = path.join(here, "dist/worker.mjs");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".pdf": "application/pdf",
};

const BINARY = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".woff", ".woff2", ".pdf"]);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

async function assetMap() {
  const info = await stat(assetRoot).catch(() => null);
  if (!info?.isDirectory()) {
    throw new Error(`Missing frontend build at ${assetRoot}. Run the hirerun Vite build first.`);
  }
  const assets = {};
  for (const file of await walk(assetRoot)) {
    if (file.endsWith(".map")) continue;
    const ext = path.extname(file).toLowerCase();
    const rel = `/${path.relative(assetRoot, file).split(path.sep).join("/")}`;
    const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
    const bytes = await readFile(file);
    const record = BINARY.has(ext)
      ? { contentType, encoding: "base64", body: bytes.toString("base64") }
      : { contentType, encoding: "utf8", body: bytes.toString("utf8") };
    assets[rel] = record;
    if (rel === "/index.html") assets["/"] = record;
  }
  if (!assets["/index.html"]) throw new Error("Frontend build has no index.html.");
  return assets;
}

const deploy = {
  main_module: "worker.mjs",
  compatibility_date: "2026-11-08",
  compatibility_flags: ["nodejs_compat"],
  bindings: {
    d1: [{ binding: "DB", database_name: "jobcaptain" }],
    vars: {
      FIXTURE_MODE: "0",
      AI_INTEGRATIONS_OPENAI_BASE_URL: "https://api.openai.com/v1",
    },
  },
  secrets: [
    "CLERK_SECRET_KEY",
    "CLERK_PUBLISHABLE_KEY",
    "AI_INTEGRATIONS_OPENAI_API_KEY",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "TOKEN_ENCRYPTION_KEY",
    "GOOGLE_OAUTH_CLIENT_ID",
    "GOOGLE_OAUTH_CLIENT_SECRET",
    "GOOGLE_OAUTH_REDIRECT_URI",
    "MICROSOFT_OAUTH_CLIENT_ID",
    "MICROSOFT_OAUTH_CLIENT_SECRET",
    "MICROSOFT_OAUTH_REDIRECT_URI",
    "AQION_LINKEDIN_LI_AT",
    "AQION_LINKEDIN_JSESSIONID",
    "CRON_SECRET",
    "FIXTURE_SESSION_SECRET",
  ],
  optional_vars: [
    "PUBLIC_APP_URL",
    "ALLOWED_WEB_ORIGINS",
    "AQION_EMAIL_APPLY_AUTO_SEND",
    "AQION_EMAIL_APPLY_DAILY_CAP",
    "AQION_EMAIL_APPLY_MIN_SCORE",
    "AQION_LINKEDIN_EMAIL_ME",
    "AQION_LINKEDIN_AUTO_DM",
    "AQION_LINKEDIN_DM_DAILY_CAP",
    "AQION_LINKEDIN_MIN_SCORE",
    "LOG_LEVEL",
  ],
  triggers: { crons: ["*/15 * * * *"] },
  clerk_application: "app_3LxoGBesKlBusIwc9Q5qkkHsFPO",
};

await mkdir(path.dirname(outfile), { recursive: true });
await build({
  absWorkingDir: repo,
  entryPoints: [path.join(here, "src/index.ts")],
  outfile,
  bundle: true,
  format: "esm",
  platform: "node",
  target: "es2022",
  minify: true,
  legalComments: "none",
  logLevel: "info",
  // Prefer the CJS entry. Express's router does require("is-promise"), and the
  // ESM build of that package was wrapped as a non-callable module object.
  conditions: ["workerd", "worker", "node", "require", "default"],
  alias: {
    "@workspace/db": path.join(here, "src/d1-db.ts"),
  },
  nodePaths: [
    path.join(repo, "lib/db/node_modules"),
    path.join(repo, "lib/api-zod/node_modules"),
    path.join(repo, "lib/clerk-publishable-key/node_modules"),
    path.join(repo, "lib/integrations-openai-ai-server/node_modules"),
    path.join(repo, "artifacts/api-server/node_modules"),
    path.join(repo, "node_modules"),
  ],
  external: ["cloudflare:node", "cloudflare:workers"],
  banner: {
    js: [
      'import { createRequire as __jobcaptainCreateRequire } from "node:module";',
      'const require = __jobcaptainCreateRequire("file:///worker.mjs");',
      'process.env.JOBCAPTAIN_RUNTIME="cloudflare";',
      'process.env.NODE_ENV="production";',
      // pdfjs refers to these at load. Text extraction does not paint, so a stub is enough to boot.
      'if(typeof globalThis.DOMMatrix>"u"){globalThis.DOMMatrix=class DOMMatrix{constructor(a){this.a=1;this.b=0;this.c=0;this.d=1;this.e=0;this.f=0;this.m11=1;this.m12=0;this.m13=0;this.m14=0;this.m21=0;this.m22=1;this.m23=0;this.m24=0;this.m31=0;this.m32=0;this.m33=1;this.m34=0;this.m41=0;this.m42=0;this.m43=0;this.m44=1;if(Array.isArray(a)){this.a=a[0];this.b=a[1];this.c=a[2];this.d=a[3];this.e=a[4];this.f=a[5];}}multiply(){return this}translate(){return this}scale(){return this}inverse(){return this}transformPoint(p){return p}};}',
      'if(typeof globalThis.DOMPoint>"u"){globalThis.DOMPoint=class DOMPoint{constructor(x=0,y=0,z=0,w=1){this.x=x;this.y=y;this.z=z;this.w=w}};}',
      'if(typeof globalThis.Path2D>"u"){globalThis.Path2D=class Path2D{addPath(){}rect(){}moveTo(){}lineTo(){}closePath(){}};}',
      'if(typeof globalThis.ImageData>"u"){globalThis.ImageData=class ImageData{constructor(data,w,h){if(typeof data==="number"){this.width=data;this.height=w;this.data=new Uint8ClampedArray(data*w*4);}else{this.data=data;this.width=w;this.height=h;}}}}',
    ].join(""),
  },
  plugins: [
    {
      name: "assets",
      setup(b) {
        b.onResolve({ filter: /^virtual:assets$/ }, () => ({ path: "virtual:assets", namespace: "assets" }));
        b.onLoad({ filter: /.*/, namespace: "assets" }, async () => {
          const assets = await assetMap();
          return {
            contents: `export const assets = ${JSON.stringify(assets)};`,
            loader: "js",
          };
        });
      },
    },
  ],
});

const bundled = await readFile(outfile);
const gzip = gzipSync(bundled).length;
const deployPath = path.join(here, "deploy.json");
await writeFile(deployPath, `${JSON.stringify(deploy, null, 2)}\n`);
console.log(`worker ${bundled.length} bytes, gzip ${gzip}`);
if (gzip > 10 * 1024 * 1024) {
  console.error("Gzipped module is over the 10 MB Workers paid limit.");
  process.exitCode = 1;
}
