---
name: Handover pack and GitHub repo
description: Where the Aqion JobHunter AI handover docs/zips live, how to rebuild them, and the GitHub repo rename status.
---
- The user wants the project portable so development can continue outside Replit. Handover PDFs are built from HTML in docs/handover/src via docs/handover/build-pdfs.sh (headless Chromium); source zips go to /generated-artifacts/ (gitignored, not committed).
- Web and mobile zips each include the API server, lib/ and root config, because neither app compiles or works without them. Both were verified to install and type-check standalone (Nov 2026).
- GitHub repo is Jaferdecodesai/AqionJobHunterAI (user renamed it from HireHuntMVP himself, Nov 2026). Push via origin https://github.replit.internal/Jaferdecodesai/AqionJobHunterAI. The GitHub API integration never became usable from the sandbox, so repo-settings changes go through the user.
**Why:** user request, Nov 2026.
**How to apply:** when product facts change (features, env vars, scan results), update the HTML sources and rebuild the PDFs instead of editing PDFs. After a rename, update the origin remote URL.
