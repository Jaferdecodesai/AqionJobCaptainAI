# JobCaptain AI

AI job agent for job seekers in the UAE, by AqionLabs. It finds jobs at UAE employers twice a day, scores each one against the user's real CV, writes a tailored CV and cover letter, and emails the recruiter with the CV attached as a PDF. It never invents experience.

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
