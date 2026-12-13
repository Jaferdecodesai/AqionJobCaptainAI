# Aqion JobHunter AI

[![CI](https://github.com/Jaferdecodesai/AqionJobHunterAI/actions/workflows/ci.yml/badge.svg)](https://github.com/Jaferdecodesai/AqionJobHunterAI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Open Source AI job hunter for UAE job seekers. It reads employers' public career boards, scores each opening against the user's real CV, and prepares a truthful tailored CV, cover letter, and recruiter email for approval. It does not invent experience.

## Overview

Applying for jobs in the UAE means repeating the same CV edits and cover letters across many employers. Aqion JobHunter AI keeps that work tied to what the CV actually says. It finds UAE openings on employers' own Greenhouse, Lever, and Ashby boards, scores them from evidence in the CV, and queues tailored materials until the user approves them. It does not invent experience.

Automatic email through [Resend](https://resend.com) stays off until `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set. Gmail and Outlook are used to save drafts in the user's own mailbox. The server does not call those providers' send APIs.

## Features

- Sign-in with [Clerk](https://clerk.com) (email and password, or Google).
- Profile, target roles, an answers bank, and up to three CVs. Uploaded files are parsed to text; the file itself is not stored.
- Scheduled scans of a seeded employer list at 09:00 and 18:00 Gulf time (UTC+4). A missed slot is caught up the next time that user opens the dashboard.
- UAE filtering on public job-board text (Dubai, Abu Dhabi, and the other emirates).
- Match scoring from evidence per requirement. The model does not assign the final number; application code does. At most 25 jobs are sent to the model per user per run.
- Tailored CV, cover letter, and short form answers for review. Auto-prepare can queue those materials. It does not submit applications on job boards.
- Recruiter email with the CV attached as a PDF, either from the user's own mail app, as a Gmail or Outlook draft, or through Resend when that integration is configured.
- Hiring-post and freelance outreach from text the user pastes. There is no LinkedIn or Upwork scraping.
- Interview coach that researches a pasted job description and stores 50 questions.
- Portfolio Vitae with private drafts and an explicitly published snapshot.
- Insights, an approvals queue, an application tracker, and a connections overview.
- Web app and an Expo app for Android and iOS. Both use the same API.

Payments, Bayt, Naukrigulf, Indeed, a LinkedIn assist extension, and WhatsApp alerts are not in this codebase. See [Roadmap](#roadmap).

## Tech stack

| Part | Stack |
| --- | --- |
| Monorepo | pnpm workspaces, TypeScript 5.9 |
| API | Node.js, Express 5, Clerk, Pino |
| Database | PostgreSQL, Drizzle ORM |
| AI | OpenAI-compatible API (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`) |
| Web | React 19, Vite, Tailwind CSS 4, TanStack Query, Wouter |
| Mobile | Expo SDK, React Native, expo-router |
| API contract | OpenAPI in `lib/api-spec`, clients generated with Orval |
| Mail | Resend for optional automatic sending; Gmail and Microsoft Graph for drafts |
| CI | GitHub Actions (`.github/workflows/ci.yml`) |

## Architecture

```mermaid
flowchart LR
  web["Web app<br/>artifacts/hirerun"]
  mobile["Expo app<br/>artifacts/jobcaptain-mobile"]
  api["API server<br/>Express"]
  db[("PostgreSQL")]
  boards["Public boards<br/>Greenhouse, Lever, Ashby"]
  openai["OpenAI-compatible API"]
  clerk["Clerk"]
  resend["Resend<br/>optional send"]
  drafts["Gmail and Outlook<br/>drafts only"]

  web --> api
  mobile --> api
  api --> clerk
  api --> db
  api --> boards
  api --> openai
  api --> resend
  api --> drafts
```

The web dev server proxies `/api` to `http://localhost:8080`. The mobile app calls `https://<EXPO_PUBLIC_DOMAIN>/api` and sends the Clerk session as a bearer token. `workers/jobcaptain` serves the web build, health and status, the mailbox OAuth callback, and an optional labeled fixture on Cloudflare with D1. Job discovery, scoring, tailored PDFs, and Resend stay on the Node API. See `workers/jobcaptain/DEPLOY.md`.

## Prerequisites

- Node.js 22 or newer. GitHub Actions uses Node.js 22. The Replit config in this repo selects Node.js 24.
- pnpm 10 (`package.json` rejects npm and Yarn installs).
- PostgreSQL 16, or any PostgreSQL that Drizzle can reach through `DATABASE_URL`.
- A Clerk application (publishable key and secret key).
- An OpenAI API key, or another server that implements the same chat-completions API.

Optional: a Resend API key and from-address, Google and Microsoft OAuth clients for mailbox drafts, and a 32-byte `TOKEN_ENCRYPTION_KEY`.

## Local install and setup

```bash
git clone https://github.com/Jaferdecodesai/AqionJobHunterAI.git
cd AqionJobHunterAI
pnpm install
cp .env.example .env
createdb jobcaptain
```

Edit `.env`. The names below match `.env.example`. Leave optional values empty.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `PORT` | API | API port. Example: `8080` |
| `NODE_ENV` | API | `development` locally |
| `CLERK_SECRET_KEY` | API | Clerk secret key. Server only |
| `CLERK_PUBLISHABLE_KEY` | API | Clerk publishable key |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | API | Model API key. Server only |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | API | Default in the example file: `https://api.openai.com/v1` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Web | Same publishable key, exposed to the browser |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Mobile | Same publishable key, baked into the app |
| `EXPO_PUBLIC_DOMAIN` | Mobile | API host with no scheme. The app always requests `https://<EXPO_PUBLIC_DOMAIN>/api` |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | No | Both must be set before automatic sending turns on |
| `TOKEN_ENCRYPTION_KEY` | Mailbox | 32-byte key, base64. Required to store mailbox tokens |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI` | No | Gmail draft connection |
| `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET`, `MICROSOFT_OAUTH_REDIRECT_URI` | No | Outlook draft connection |
| `PUBLIC_APP_URL` | No | Browser return URL after mailbox OAuth. Example: `http://localhost:5173` |
| `CRON_SECRET` | No | Shared secret for the cron hook. Empty keeps the hook closed |
| `ALLOWED_WEB_ORIGINS` | No | Extra browser origins. Example: `http://localhost:5173` |

Load the schema, then start the API and the web app in two terminals:

```bash
export DATABASE_URL=postgres://localhost:5432/jobcaptain
pnpm --filter @workspace/db run push

set -a && source .env && set +a
pnpm --filter @workspace/api-server run dev
```

```bash
PORT=5173 BASE_PATH=/ VITE_CLERK_PUBLISHABLE_KEY=pk_test_replace_me \
  pnpm --filter @workspace/hirerun run dev
```

The API health check is `http://localhost:8080/api/healthz`. The web app is `http://localhost:5173`.

Mobile (the `dev` script in that package is written for Replit, so start Expo directly):

```bash
cd artifacts/jobcaptain-mobile
EXPO_PUBLIC_DOMAIN=your.api.host \
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_replace_me \
  pnpm exec expo start
```

Mailbox OAuth setup is documented in `docs/mailbox-setup.md`. Android Studio import is documented in `docs/android-studio.md`.

## Usage

Run the checks that CI runs:

```bash
pnpm --filter @workspace/api-server test
pnpm run typecheck:libs
pnpm --filter @workspace/api-server --filter @workspace/hirerun --filter @workspace/jobcaptain-mobile run typecheck
```

Other commands:

```bash
pnpm run typecheck          # libraries, apps, and scripts
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/hirerun run build
pnpm --filter @workspace/api-spec run codegen   # after editing lib/api-spec/openapi.yaml
pnpm --filter @workspace/db run push            # development schema push
```

`pnpm run build` at the repo root typechecks the workspace and then runs each package `build` script, including the Expo packager step in `artifacts/jobcaptain-mobile/scripts/build.js`. CI does not run that full build.

Regenerated files under `lib/api-client-react/src/generated` and `lib/api-zod/src/generated` are produced by codegen. Do not edit them by hand.

## Project structure

| Path | What it is |
| --- | --- |
| `artifacts/api-server` | API server |
| `artifacts/hirerun` | Web app. The folder and package name still say hirerun |
| `artifacts/jobcaptain-mobile` | Android and iOS app |
| `artifacts/hirerun-pitch`, `artifacts/mockup-sandbox` | Pitch deck and design sandbox. Not used at runtime |
| `lib/api-spec` | OpenAPI contract |
| `lib/api-client-react`, `lib/api-zod` | Generated client hooks and Zod schemas |
| `lib/db` | Drizzle schema (`lib/db/src/schema/hirerun.ts`) |
| `lib/integrations-openai-ai-server` | Server-side model client |
| `workers/jobcaptain` | Cloudflare Worker deployment notes and entry |
| `docs/handover` | Handover PDFs, HTML sources, and `database-schema.sql` |
| `docs/migrations` | SQL notes for mailbox jobs and career tools |
| `brand` | Emblem and wordmark |

## Roadmap

From the product notes in `docs/handover` and `replit.md`. These items are not shipped here unless the features section says they are.

**Next, for a launch:** turn on Resend with a verified sending domain, rename the web package away from HireHunt, publish a privacy policy and terms, run store listing builds, and attach a custom domain on aqionlabs.ai.

**Later:** send from the user's own mailbox (today the integration only saves drafts), push notifications, and reply tracking.

**After that:** Stripe plans (the notes use AED 50 and AED 100), Bayt, Naukrigulf, and Indeed, a LinkedIn assist extension that does not scrape, WhatsApp alerts, an Arabic interface, and coverage beyond the UAE.

## Responsible use

Aqion JobHunter AI is meant to help one person apply for jobs with material that matches their CV. Respect each site's terms of use and the anti-spam laws that apply to you and to the recipient, including rules on unsolicited electronic messages in the UAE. Read public career boards that permit that access. Do not scrape LinkedIn or other logged-in networks, do not bypass access controls, and do not send bulk or unsolicited email. Mailbox OAuth is limited to creating and updating drafts. A person still has to send the message.

Report vulnerabilities privately. See [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bugs and feature ideas use the templates in `.github/ISSUE_TEMPLATE`.

## License

Aqion JobHunter AI is licensed under the [MIT License](LICENSE). It is maintained by [AqionLabs](https://aqionlabs.ai).

Bundled third-party assets keep their own licenses (for example CC BY music credits and fonts). The MIT grant covers this project's code.

## Credits

Built by Mohammed Jafer at AqionLabs (https://aqionlabs.ai).
