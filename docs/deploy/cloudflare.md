# Cloudflare deployment

JobCaptain's web app is a static Vite build and can sit on Cloudflare Pages. The API is a Node process because it uses PostgreSQL, PDF generation, and the OAuth token store. A Cloudflare Worker does not replace that API. It only wakes the scheduler.

This repository was not deployed. No Cloudflare, Google, or Microsoft credentials were available in this environment, and nothing here provisions a paid service.

## What is ready

- Static web build: `artifacts/hirerun/dist/public` after `pnpm --filter @workspace/hirerun run build`.
- API health check: `GET /api/healthz`.
- Durable retries: table `background_jobs`, claimed by the API process every minute and by `POST /api/internal/jobs/tick`.
- Cron worker: `deploy/cloudflare/worker.js`. It sends `x-cron-secret` and does nothing else.
- Migration: `docs/migrations/0002_mailbox_jobs.sql`.

## What you still configure

| Secret | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API host | PostgreSQL. Not created here. |
| `TOKEN_ENCRYPTION_KEY` | API host | 32-byte base64 key for mailbox tokens. |
| `GOOGLE_OAUTH_CLIENT_ID` / `SECRET` / `REDIRECT_URI` | API host and Google Cloud | Gmail draft consent. Redirect URI is the API callback. |
| `MICROSOFT_OAUTH_CLIENT_ID` / `SECRET` / `REDIRECT_URI` | API host and Entra | Outlook draft consent. |
| `PUBLIC_APP_URL` | API host | Where the browser returns after consent. |
| `CRON_SECRET` | API host and Worker secret | Same value in both places. |
| `API_ORIGIN` | Worker secret | Public API origin, no trailing path. |
| Clerk and OpenAI keys | API and web build | Existing sign-in and scoring. |

Google's narrowest scope that can create a draft is `gmail.compose`. Microsoft's is `Mail.ReadWrite`. Both can also send. This server never calls Gmail `drafts.send` or `messages.send`, and never calls Microsoft `/send` or `sendMail`.

Until a real customer completes consent and a draft appears in their mailbox, the product reports `liveDraftVerified: false`. A mocked test is not that proof.

## Pages

1. Build the web app with `BASE_PATH=/` and the Clerk publishable key.
2. Upload `artifacts/hirerun/dist/public` to Pages.
3. Route `/api/*` to the Node API on the same site (Cloudflare route, or a Worker proxy you add). The API trusts one proxy hop.

## Scheduler

```bash
cd deploy/cloudflare
npx wrangler secret put API_ORIGIN
npx wrangler secret put CRON_SECRET
npx wrangler deploy
```

The cron is every minute. On the API, set the same `CRON_SECRET`. If it is unset, the hook returns 503 and stays closed.

Leave the API process running if you are not using the Worker. The in-process timer does the same tick.
