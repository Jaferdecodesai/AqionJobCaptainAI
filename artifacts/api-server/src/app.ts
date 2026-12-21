import express, { type Express, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { configuredPublishableKey } from "@workspace/clerk-publishable-key";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";
import { apiLimiter } from "./middlewares/rateLimits";
import { localPreviewEnabled } from "./lib/localPreview";

const app: Express = express();

// Behind Replit's proxy: needed so rate limits see the real client IP.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

/** Browsers may only call the API from our own sites. Native apps send no
 * Origin header and authenticate with a bearer token instead of cookies. */
const allowedHosts = new Set(
  [
    ...(process.env.REPLIT_DOMAINS ?? "").split(","),
    process.env.REPLIT_DEV_DOMAIN,
    process.env.REPLIT_EXPO_DEV_DOMAIN,
  ]
    .map((h) => h?.trim().toLowerCase())
    .filter((h): h is string => !!h),
);
for (const origin of (process.env.ALLOWED_WEB_ORIGINS ?? "").split(",")) {
  const value = origin.trim();
  if (!value) continue;
  try {
    allowedHosts.add(new URL(value).hostname.toLowerCase());
  } catch {
    allowedHosts.add(value.toLowerCase());
  }
}
function originAllowed(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return (
      allowedHosts.has(host) ||
      host === "aqionlabs.ai" ||
      host.endsWith(".aqionlabs.ai") ||
      host === "localhost" ||
      host === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    credentials: true,
    origin: (origin, cb) => cb(null, !origin || originAllowed(origin)),
  }),
);
app.use("/api", apiLimiter);
// CVs are uploaded as base64 JSON (max 5 MB file, ~6.7 MB encoded).
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true }));

// Read the key per request. The Worker copies secrets onto process.env inside
// fetch, which is after this module has already been evaluated.
let clerkAuth: { key: string | undefined; handler: RequestHandler } | undefined;
app.use((req, res, next) => {
  if (localPreviewEnabled()) {
    next();
    return;
  }
  const publishableKey = configuredPublishableKey(process.env.CLERK_PUBLISHABLE_KEY);
  // Clerk's middleware throws when no publishable key is configured. Health and
  // other public routes must still answer. requireUser then returns 401.
  if (!publishableKey) {
    next();
    return;
  }
  if (!clerkAuth || clerkAuth.key !== publishableKey) {
    clerkAuth = {
      key: publishableKey,
      handler: clerkMiddleware(publishableKey ? { publishableKey } : {}),
    };
  }
  return clerkAuth.handler(req, res, next);
});

app.use("/api", router);

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  req.log?.error({ err }, "Request failed");
  const status =
    typeof err === "object" && err && "status" in err && typeof err.status === "number"
      ? err.status
      : 500;
  const name = typeof err === "object" && err && "name" in err ? String(err.name) : "";
  if (name === "ZodError") {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  res.status(status).json({
    error: status === 413 ? "That file is too large." : "Something went wrong. Please try again.",
  });
});

export default app;
