# Cloudflare deployment

The public site is the Vite web app on a Worker with static assets and D1. It is not a status-only page.

- Site: https://jobcaptain.aqionlabs.workers.dev/
- Health: https://jobcaptain.aqionlabs.workers.dev/api/healthz
- Missing configuration: https://jobcaptain.aqionlabs.workers.dev/api/public/status
- D1 database `jobcaptain`: `4865141d-51a8-4014-bcc3-5a06571a46f9`
- Account: Aqionlabs. Workers.dev subdomain: `aqionlabs`.
- Module: `workers/jobcaptain/src/index.ts`, built by Wrangler. Compatibility date `2026-11-08`, flag `nodejs_compat`.
- Bindings: `DB` (D1), `ASSETS` (the built site), `FIXTURE_MODE` plain text `0`.
- Cron: `*/15 * * * *` inserts a scheduler tick. It does not send mail and does not score jobs. Unattended email, when `AQION_EMAIL_APPLY_AUTO_SEND` is enabled, runs on the Node API's scheduled scan, not on this Worker.

Customer sign-in stays closed. The web build was produced with an empty `VITE_CLERK_PUBLISHABLE_KEY`, so the landing and `/fixtures` render without Clerk. `/api/*` routes other than health, public status, the fixture routes, and the OAuth callback return 401. `POST /api/fixtures/session` returns 404 until `FIXTURE_MODE` is `1` and `FIXTURE_SESSION_SECRET` is set. That fixture is labeled and is not a customer session.

No paid plan was changed. Containers were not created. They require the Workers Paid plan ($5 USD per month minimum) and then bill CPU, memory, and disk. Workers Free allows about 10 ms of CPU per request and 100,000 requests per day. Workers Paid raises CPU to 5 minutes. A request that returns error 1102 has hit the free CPU limit.

## What this Worker does

- Serves `artifacts/hirerun/dist/public` (SPA fallback, `/api/*` runs the Worker first).
- OAuth callback at `/api/mailboxes/:provider/callback`. It checks the signed state, consumes the nonce once, and stores tokens as ciphertext. It does not call a send API.
- Sample PDF at `/api/fixtures/sample.pdf`. This is a static labeled page, not a customer CV. Tailored CV PDFs stay on the Node API (`pdf-lib`). Putting pdf-lib in the Worker produced a module of about 1 MB, and generating those PDFs on the free CPU limit is not reliable.

## What is not on Cloudflare

These stay on the Node API in `artifacts/api-server`. That process is not deployed here. Hyperdrive was not added, because it needs an external Postgres that was not provisioned.

- Job discovery
- CV scoring and cover letters (OpenAI)
- Tailored CV PDF generation
- Resend sending
- PostgreSQL `DATABASE_URL` and the in-process job table

`/api/public/status` lists the names that are still unset:

| Name | Needed for |
| --- | --- |
| `TOKEN_ENCRYPTION_KEY` | 32-byte base64 key. Mailbox token ciphertext and OAuth state. |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI` | Gmail draft consent. Redirect must be the Worker callback. |
| `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET`, `MICROSOFT_OAUTH_REDIRECT_URI` | Outlook draft consent. |
| `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY` | Customer sign-in. Rebuild the web app when the publishable key exists. |
| `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL` | Scoring. Not called by this Worker. |
| `PUBLIC_APP_URL` | Where the browser returns after consent. Defaults to the Worker origin. |
| `FIXTURE_SESSION_SECRET` | Only if you set `FIXTURE_MODE` to `1`. |

Google's narrowest scope that can create a draft is `gmail.compose`. Microsoft's is `Mail.ReadWrite`. Both can also send. This server never calls Gmail `drafts.send` or `messages.send`, and never calls Microsoft `/send` or `sendMail`.

Until a real customer completes consent and a draft appears in their mailbox, the product reports `liveDraftVerified: false`. A mocked test is not that proof.

## Deploy again

Build, then deploy from the repo. Wrangler uses the account you are logged into. Do not put secrets in git.

```bash
PORT=4173 BASE_PATH=/ VITE_CLERK_PUBLISHABLE_KEY= pnpm --filter @workspace/hirerun run build
cd workers/jobcaptain
npx wrangler deploy
```

The assets upload used by this session is the Workers direct-upload API: create an assets upload session for script `jobcaptain`, upload each file with the session token, then publish the module with the completion token, the D1 binding, and the assets binding. A packed copy of the module and the static files is `jobcaptain-cloudflare-deploy.tar.gz` in the agent store, for an upload that cannot inline the JavaScript.

Steps and the schema command are in `workers/jobcaptain/DEPLOY.md`.
