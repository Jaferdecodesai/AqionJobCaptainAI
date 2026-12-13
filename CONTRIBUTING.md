# Contributing to Aqion JobHunter AI

Thanks for helping. Aqion JobHunter AI is an open-source project by
[AqionLabs](https://aqionlabs.ai).

Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before you take part.
Report security issues privately, as described in [SECURITY.md](SECURITY.md),
instead of opening a public issue.

## Report a bug

Open a [bug report](https://github.com/Jaferdecodesai/AqionJobHunterAI/issues/new?template=bug_report.md)
and include:

- What you expected and what happened
- Steps to reproduce
- The commit you ran, and whether it was the API, the web app, or the mobile app
- Logs with secrets, CV text, and email addresses removed

Search existing issues first so the same bug is not filed twice.

## Suggest a feature

Open a [feature request](https://github.com/Jaferdecodesai/AqionJobHunterAI/issues/new?template=feature_request.md).
Describe the problem you want solved and how a job seeker would use it. Features
that invent work history, scrape logged-in sites, or send mail without a
person's approval will not be accepted.

## Set up a development environment

Prerequisites and environment variables are in the [README](README.md). In short:

```bash
pnpm install
cp .env.example .env
# fill in DATABASE_URL and the keys you need, then:
pnpm --filter @workspace/db run push
```

Do not commit `.env`, real keys, CVs, or contact lists.

## Tests and checks

GitHub Actions runs the API tests and the app typechecks:

```bash
pnpm --filter @workspace/api-server test
pnpm run typecheck:libs
pnpm --filter @workspace/api-server --filter @workspace/hirerun --filter @workspace/jobcaptain-mobile run typecheck
```

`pnpm --filter @workspace/api-server test` also runs the Clerk publishable-key
unit tests. There is no ESLint config in this repository. Prettier is installed
at the workspace root; do not reformat files you did not change.

The API contract lives in `lib/api-spec/openapi.yaml`. After you change it,
regenerate the client and Zod schemas:

```bash
pnpm --filter @workspace/api-spec run codegen
```

Do not edit `lib/api-client-react/src/generated` or `lib/api-zod/src/generated`
by hand.

## Branch and pull request flow

1. Fork the repository, or create a branch from `main` if you have write access.
2. Keep the branch focused on one change.
3. Open a pull request against `main` and fill in the pull request template.
4. Wait for CI to pass. A maintainer will review before merge.

## Commit style

Write the subject in the imperative mood, as an order to the codebase, and say
what changed. Match the history already in this repo, for example `Save approved
applications into Gmail and Outlook Drafts`. One logical change per commit.
Leave generated lockfile updates in the same commit as the dependency change
that required them. Never commit secrets or personal data.
