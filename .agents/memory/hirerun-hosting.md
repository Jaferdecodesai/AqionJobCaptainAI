---
name: HireRun hosting and domain
description: Where HireRun is published, the custom domain plan, and why Reserved VM matters.
---
The user wants HireRun on hirerun.aqionlabs.ai. The zone aqionlabs.ai lives in his Cloudflare account ("Aqionlabs"), reachable through the Cloudflare MCP. App is hosted on Replit; Cloudflare only does DNS.

**Why:** user chose "publish on Replit, point the subdomain via Cloudflare" over hosting on Cloudflare itself.

**How to apply:** after publishing, the user adds the domain in Publishing > Domains; the A and TXT records Replit gives must be added in Cloudflare as DNS only (grey cloud), otherwise SSL provisioning fails. Reserved VM keeps the 09:00/18:00 scheduler alive; on Autoscale, runs only catch up when a user opens the dashboard. As of 31 Oct 2026 the user published as Autoscale at hirerun.replit.app. The public /pitch page shows the user's own PDF deck (rendered to slide images); he chose it over the generated slides artifact.
