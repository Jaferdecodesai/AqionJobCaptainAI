---
name: HireRun hosting and domain
description: Where HireRun is published, the custom domain plan, and why Reserved VM matters.
---
The user wants Aqion JobHunter AI on `jobcaptain.aqionlabs.ai`. They explicitly chose this old address instead of `jobcaptainai.aqionlabs.ai`. The aqionlabs.ai zone is in Cloudflare's Aqionlabs account. Keep the full application on Replit; Cloudflare provides DNS.

**Why:** the user chose publishing on Replit with Cloudflare DNS and subsequently confirmed the old Aqion JobHunter AI subdomain for this release.

**How to apply:** the user adds the exact domain in Publishing > Domains; add the provided A and TXT records in Cloudflare as DNS only (grey cloud). Do not guess verification records. Guaranteed unattended schedules need an always-running server or trusted cron; Autoscale catch-up on opening the dashboard is not an exact-time guarantee. The user removed the PDF pitch deck and its /pitch page; do not restore them.
