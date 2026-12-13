# AqionJobCaptainAI

Formerly AqionJobHunterAI.

AqionJobCaptainAI can email recruiters on its own. Twice a day, at 09:00 and 18:00 Gulf time, the scheduled scan reads public Greenhouse, Lever and Ashby career boards, scores each UAE opening against the user's real CV, and — when unattended auto-send is turned on — sends each eligible application that clears the match threshold. The message is a custom email body with the tailored CV attached as a PDF, delivered through Resend. It never invents experience.

Unattended auto-send is **opt-in and off by default** (`AQION_EMAIL_APPLY_AUTO_SEND`). Leave it unset and the scan only prepares applications for review. Manual **Send now** and prepare-and-review stay available either way.

Safeguards on the unattended path:

- The flag has to be `true`, `yes`, `on`, or `1`. Anything else, including a blank value, does not send.
- A daily cap (`AQION_EMAIL_APPLY_DAILY_CAP`, default 20) limits successful automatic sends per user per Gulf-time day.
- A second opening at the same employer, or with the same role title, is skipped.
- A posting with no valid recipient address is skipped. The scan does not invent one.
- Every send and skip is written to the send log with the reason. Set `AQION_EMAIL_APPLY_LOG_PATH` for a JSONL file; otherwise the lines go to the server log. The log does not store the API key or the CV.
- The match threshold is `AQION_EMAIL_APPLY_MIN_SCORE` when that is set (0–100). Otherwise it is the user's own minimum match score.

Scoring is still met / partial / gap, with the evidence taken from the CV. The model may rephrase a real fact. It may not add one.

## What is in this repository

| Path | What it is |
| --- | --- |
| `artifacts/api-server` | API server (Node 24, Express 5, Clerk, Drizzle, OpenAI, Resend) |
| `artifacts/hirerun` | Web app (React + Vite + Tailwind). Still branded HireHunt; folder name kept on purpose |
| `artifacts/jobcaptain-mobile` | Android and iOS app (Expo SDK 58, React Native, expo-router) |
| `lib/api-spec` | OpenAPI contract, the single source of truth for the API |
| `lib/api-client-react`, `lib/api-zod` | Generated API client hooks and Zod schemas (do not edit by hand) |
| `lib/db` | PostgreSQL schema (Drizzle ORM) |
| `docs/handover` | Handover pack: PDFs, their HTML sources, `database-schema.sql` |
| `artifacts/hirerun-pitch`, `artifacts/mockup-sandbox` | Investor slides and design sandbox (not needed at runtime) |

## Quick start

```bash
pnpm install
export DATABASE_URL=postgres://localhost:5432/jobcaptain
pnpm --filter @workspace/db run push
# API (needs CLERK_*, AI_INTEGRATIONS_OPENAI_* - see the setup guide)
PORT=8080 pnpm --filter @workspace/api-server run dev
# Web
PORT=5173 BASE_PATH=/ VITE_CLERK_PUBLISHABLE_KEY=pk_... pnpm --filter @workspace/hirerun run dev
# Mobile
cd artifacts/jobcaptain-mobile && EXPO_PUBLIC_DOMAIN=<api host> EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_... pnpm exec expo start
```

## Documentation

Read these in `docs/handover/pdf/`:

1. Technical Architecture and API Reference
2. Developer Setup, Build and Migration Guide (environment variables, replacing Replit-managed services, Android/iOS builds, deployment)
3. Product Overview and Roadmap
4. Security, Privacy and Compliance

To rebuild the PDFs after editing `docs/handover/src/*.html`, run `docs/handover/build-pdfs.sh` (needs Chromium).
