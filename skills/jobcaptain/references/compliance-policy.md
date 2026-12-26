# Compliance policy

JobCaptain is a local preparation tool. The person submits every application themselves.

## LinkedIn

Do not:

- Scrape LinkedIn jobs, posts, or profiles, including through a third-party scraper.
- Drive a logged-in LinkedIn session with a browser tool, even if a person is watching.
- Submit Easy Apply, send a DM, or send a connection request.
- Read or store LinkedIn cookies, session tokens, or passwords.
- Fetch `linkedin.com` or `lnkd.in`. `ingest_job` stores those URLs as links.

Do:

- Let the user paste the job text or hiring post.
- Search Google with `site:linkedin.com/posts` for the past 24 hours. Do not open the LinkedIn result URLs.
- Return a short message and the profile link for the user to paste manually.

## Other sources

Poll only the public JSON APIs configured in `boards.yaml`: Greenhouse, Lever, Ashby, and SmartRecruiters. Do not add Workday, Bayt, GulfTalent, Naukrigulf, or undocumented endpoints in this version.

## Email

Drafts stay in `letters/` until the user confirms a send. `send_email` defaults to dry-run. A real send needs `JOBCAPTAIN_SEND_ENABLED=true`, a single-use approval, the daily cap, and no duplicate recipient. Replies are drafted and never blind-sent. Credentials stay in environment variables.

## Approvals

A commit needs an unexpired, unused approval whose payload hash still matches. Changing the CV or the email invalidates the approval. Confirmation codes are shown once in the preview and are not written to `audit.jsonl`.
