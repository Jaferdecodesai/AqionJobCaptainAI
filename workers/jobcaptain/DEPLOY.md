# Deploy JobCaptain on Cloudflare

This package runs on a Worker with a D1 database and static assets. It does not use Containers. Containers require the Workers Paid plan ($5 USD per month minimum) and are billed for CPU, memory, and disk. They were not provisioned.

Workers Free allows about 10 ms of CPU per request and 100,000 requests per day. Workers Paid is $5 USD per month and raises CPU to 5 minutes. Do not upgrade the account from this package. If a request returns error 1102 (CPU limit), that is the free-plan limit, and the paid plan is the option.

## What the Worker does

- Serves the web build.
- `GET /api/healthz` and `GET /api/public/status` with no customer session.
- OAuth callback at `/api/mailboxes/:provider/callback`. It checks the signed state, consumes the nonce once, and stores tokens as ciphertext.
- A labeled fixture at `POST /api/fixtures/session` only when `FIXTURE_MODE` is `1` and `FIXTURE_SESSION_SECRET` is set. Fixture cookies are rejected by every other `/api` route.
- A labeled sample PDF at `GET /api/fixtures/sample.pdf`. It is a static one-page file, not a customer's CV. Tailored CV PDFs are still produced by the Node API with pdf-lib. Bundling pdf-lib into this Worker made a module of about 1 MB, and generating those PDFs on the free 10 ms CPU limit is not reliable.
- A cron every 15 minutes that records a tick. It does not send mail. Unattended email is not part of this Worker. It runs on the Node API scheduled scan only when `AQION_EMAIL_APPLY_AUTO_SEND` is enabled, which is off by default.

Customer Clerk routes return 401 until Clerk keys are added. The fixture is not a substitute for those routes.

## Bindings

| Binding | Kind | Name |
| --- | --- | --- |
| `DB` | D1 | `jobcaptain` |
| `ASSETS` | static assets | `artifacts/hirerun/dist/public` |

Secrets, set in the dashboard or with Wrangler, never in git:

- `TOKEN_ENCRYPTION_KEY` — 32 bytes, base64
- `FIXTURE_SESSION_SECRET` — any long random string, only if you enable the fixture
- `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`
- `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET`, `MICROSOFT_OAUTH_REDIRECT_URI`
- `PUBLIC_APP_URL` — the Worker origin

`FIXTURE_MODE` is a plain var. Leave it `0` until you want the labeled fixture.

## Create the database and apply the schema

From this directory, with Wrangler logged into the Aqionlabs account:

```bash
npx wrangler d1 create jobcaptain
```

Put the printed UUID into `wrangler.jsonc` as `database_id`.

```bash
npx wrangler d1 execute jobcaptain --remote --file=schema.sql
```

## Deploy

Build the web app first, from the repo root:

```bash
PORT=4173 BASE_PATH=/ VITE_CLERK_PUBLISHABLE_KEY= pnpm --filter @workspace/hirerun run build
```

An empty Clerk key is intentional. The public pages render, and customer sign-in stays closed.

```bash
cd workers/jobcaptain
npx wrangler deploy
```

The public Worker on the Aqionlabs account is the real web build plus this module:

- https://jobcaptain.aqionlabs.workers.dev/ serves the Vite app (`JobCaptain`, beige landing). Customer sign-in stays closed because no Clerk key is set.
- https://jobcaptain.aqionlabs.workers.dev/fixtures is the same app. The fixture API returns 404 while `FIXTURE_MODE` is `0`.
- https://jobcaptain.aqionlabs.workers.dev/api/healthz
- https://jobcaptain.aqionlabs.workers.dev/api/public/status lists every missing secret by name.
- Other `/api/*` routes return 401 until Clerk is configured.
- https://jobcaptain.aqionlabs.workers.dev/api/fixtures/sample.pdf is the labeled static sample.

D1 database `jobcaptain` is `4865141d-51a8-4014-bcc3-5a06571a46f9`. `schema.sql` is applied. Bindings on the live script are `DB` (D1), `ASSETS` (the static site), and plain text `FIXTURE_MODE=0`. Compatibility flag `nodejs_compat` is on. The cron `*/15 * * * *` records a scheduler tick and does not send mail. Unattended email is opt-in on the Node API, not this Worker. Workers.dev subdomain `aqionlabs` is enabled. No paid plan was changed.

`npx wrangler deploy` builds from `src/index.ts`. Do not commit a generated bundle. The live module does not include pdf-lib. Static files are uploaded with the Workers assets upload session, then the script is published with that completion token.

## Still not on this Worker

These names are absent. `/api/public/status` repeats them:

- `TOKEN_ENCRYPTION_KEY`
- `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`
- `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET`, `MICROSOFT_OAUTH_REDIRECT_URI`
- `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY` (the web build was produced with an empty publishable key)
- `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`
- `FIXTURE_SESSION_SECRET` (only needed if `FIXTURE_MODE` is set to `1`)

Discovery, scoring, cover letters, tailored CV PDFs, and Resend stay on the Node API. That API is not running on Cloudflare. Hyperdrive was not added, because it still needs an external Postgres that was not provisioned. Containers were not created.

## Not in this Worker

Discovery, CV scoring, and OpenAI calls stay in the Node API. Moving them here is possible after a Workers Paid CPU budget, or they keep failing on the free 10 ms limit. No second database was purchased.
