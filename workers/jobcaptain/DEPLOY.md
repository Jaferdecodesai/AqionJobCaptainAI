# Deploy JobCaptain on Cloudflare

One Worker serves the Vite app and the Express API. The database is D1, binding name `DB`. Clerk stays the auth provider. Use the existing application `app_3LxoGBesKlBusIwc9Q5qkkHsFPO`. Do not create a new Clerk application.

The uploadable module is `dist/worker.mjs`. Frontend files are inlined in that module, so there is no static-assets upload session. `deploy.json` lists the compatibility date, the D1 binding, plain vars, and secret names. It does not contain secret values.

`wrangler dev` and `wrangler deploy` must be run with `--no-bundle`. The file is already one module. Wrangler’s second bundle pass breaks it.

## Build

From the repo root:

```bash
PORT=4173 BASE_PATH=/ NODE_ENV=production pnpm --filter @workspace/hirerun run build
node workers/jobcaptain/build.mjs
```

The publishable key is not baked into the JavaScript. The Worker injects `CLERK_PUBLISHABLE_KEY` into `index.html` and sets the Clerk proxy to `/api/__clerk`.

## Database

Create an empty D1 database and apply the files in order:

```bash
npx wrangler d1 execute jobcaptain --remote --file=workers/jobcaptain/migrations/0001_schema.sql
npx wrangler d1 execute jobcaptain --remote --file=workers/jobcaptain/migrations/0002_seed_employers.sql
```

Put the new database id in `wrangler.jsonc` only if you deploy with Wrangler. The archive's `deploy.json` names the binding `DB` and leaves the id to the account that creates the database.

## Secrets

Set these on the Worker. None of them belong in git.

- `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY` for app `app_3LxoGBesKlBusIwc9Q5qkkHsFPO`
- `AI_INTEGRATIONS_OPENAI_API_KEY` (the base URL is already the plain var `https://api.openai.com/v1`)
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for recruiter mail
- `TOKEN_ENCRYPTION_KEY`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`
- `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET`, `MICROSOFT_OAUTH_REDIRECT_URI`
- `AQION_LINKEDIN_LI_AT` and `AQION_LINKEDIN_JSESSIONID` only if LinkedIn discovery should run
- `CRON_SECRET` if an external caller hits the cron hook
- `FIXTURE_SESSION_SECRET` only if you set `FIXTURE_MODE` to `1`

Plain vars already in the config: `FIXTURE_MODE=0`, `AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1`.

Optional plain vars: `PUBLIC_APP_URL`, `ALLOWED_WEB_ORIGINS`, and the `AQION_EMAIL_APPLY_*` / `AQION_LINKEDIN_*` switches from `.env.example`. Leave `AQION_EMAIL_APPLY_LOG_PATH` and `AQION_LINKEDIN_LOG_PATH` unset. The Worker filesystem does not keep those files.

## What is different on Workers

- Scheduled work is the cron `*/15 * * * *`, which calls the same scan and mailbox retry as the Node process. There is no in-process `setInterval`.
- `/api/history` is empty. That route reads an optional Postgres table, `first_user_tracker`, which is not in D1.
- JSONL log files are not durable. Unset the log path and read the Worker logs.
- Audio transcription shells out to ffmpeg and is not part of this API.
- CV PDF text extraction and tailored PDF generation are in the module. A long PDF or a full employer scan can hit the Workers CPU limit. The free plan allows about 10 ms of CPU per request. The paid plan allows much longer requests.
- A labeled fixture session is not a customer login. With `FIXTURE_MODE` left at `0`, `POST /api/fixtures/session` returns 404.
