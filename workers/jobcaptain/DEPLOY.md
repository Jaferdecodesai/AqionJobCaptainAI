# Deploy JobCaptain on Cloudflare

This package runs on a Worker with a D1 database and static assets. It does not use Containers. Containers require the Workers Paid plan ($5 USD per month minimum) and are billed for CPU, memory, and disk. They were not provisioned.

Workers Free allows about 10 ms of CPU per request and 100,000 requests per day. Workers Paid is $5 USD per month and raises CPU to 5 minutes. Do not upgrade the account from this package. If a request returns error 1102 (CPU limit), that is the free-plan limit, and the paid plan is the option.

## What the Worker does

- Serves the web build.
- `GET /api/healthz` and `GET /api/public/status` with no customer session.
- OAuth callback at `/api/mailboxes/:provider/callback`. It checks the signed state, consumes the nonce once, and stores tokens as ciphertext.
- A labeled fixture at `POST /api/fixtures/session` only when `FIXTURE_MODE` is `1` and `FIXTURE_SESSION_SECRET` is set. Fixture cookies are rejected by every other `/api` route.
- A sample PDF at `GET /api/fixtures/sample.pdf`, generated with pdf-lib inside the Worker.
- A cron every 15 minutes that records a tick. It does not send mail.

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

A public Worker is already on the Aqionlabs account:

- https://jobcaptain.aqionlabs.workers.dev/
- https://jobcaptain.aqionlabs.workers.dev/api/healthz
- https://jobcaptain.aqionlabs.workers.dev/api/public/status

D1 database `jobcaptain` is `4865141d-51a8-4014-bcc3-5a06571a46f9`, and `schema.sql` has been applied. The live script is the public status page and those two API routes. It does not yet include the OAuth callback or pdf-lib sample, because that module is `worker-bundle.js` (about 1 MB) and this session could not stream that file through the connector. From this directory, `npx wrangler deploy` replaces the live script with that module and the static site. No checkout is required beyond this repo. The D1 binding name is `DB`.

## Not in this Worker

Discovery, CV scoring, and OpenAI calls stay in the Node API. Moving them here is possible after a Workers Paid CPU budget, or they keep failing on the free 10 ms limit. No second database was purchased.
