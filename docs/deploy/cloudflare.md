# Cloudflare deployment

The public site and the API are one Worker. It serves the built React app from inlined files and runs the Express routes from `artifacts/api-server` against D1 (binding `DB`). Clerk remains the auth provider. The Clerk application is `app_3LxoGBesKlBusIwc9Q5qkkHsFPO`.

- Health: `/api/healthz`
- Clerk browser proxy: `/api/__clerk`
- Configuration report: `/api/public/status`
- Module: `workers/jobcaptain/dist/worker.mjs`, built by `workers/jobcaptain/build.mjs`
- Compatibility date `2026-11-08`, flag `nodejs_compat`
- Plain vars: `FIXTURE_MODE=0`, `AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1`
- Cron: `*/15 * * * *` runs the scheduler tick (Gulf-time scans and mailbox retries). It does not use `setInterval`.

Customer sign-in uses `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY` from Worker secrets. The publishable key is injected into `index.html` at request time, and the browser talks to Clerk through `/api/__clerk`. Routes that need a session, including `/api/profile`, return 401 without one.

Schema and the employer seed are `workers/jobcaptain/migrations/0001_schema.sql` and `0002_seed_employers.sql`. Apply them to an empty D1 database. Steps, the secret list, and the limits that remain are in `workers/jobcaptain/DEPLOY.md`.
