# JobCaptain AI

JobCaptain is a free, MIT-licensed way to run real agentic AI on a job search. The Skill works in the chat you already use. The optional local MCP server adds enforcement, board polling, and gated email. This repository holds both the open-source server and skill pack, plus the JobCaptain website.

Built by AqionLabs.ai.

## What you get

- **Universal Skill and prompt pack** in [`skills/jobcaptain/`](skills/jobcaptain/). Paste [`JOBCAPTAIN-PROMPT.md`](https://raw.githubusercontent.com/Jaferdecodesai/AqionJobCaptainAI/main/skills/jobcaptain/JOBCAPTAIN-PROMPT.md) into ChatGPT Free, Claude Free, Gemini Free, Copilot Free, Perplexity, or another chat. No Node.js, npm, paid plan, or API key is required.
- **Local MCP server** in [`packages/jobcaptain-mcp/`](packages/jobcaptain-mcp/). Adds `search_linkedin_posts`, ATS polling, claim blocking, hash-bound approvals, DOCX/PDF rendering, gated send, and reply triage.
- **Standalone Python scripts** in [`examples/python/`](examples/python/): a dry-run sender and a draft-only mail router.
- **Website** in [`artifacts/hirerun/`](artifacts/hirerun/).

Downloads:

- Prompt pack: [JOBCAPTAIN-PROMPT.md](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/JOBCAPTAIN-PROMPT.md)
- Skill zip: [jobcaptain-skill.zip](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/jobcaptain-skill.zip)
- Source: [github.com/Jaferdecodesai/AqionJobCaptainAI](https://github.com/Jaferdecodesai/AqionJobCaptainAI)

## Quick Start: Free-Tier Zero-Config Mode

1. Open [`skills/jobcaptain/JOBCAPTAIN-PROMPT.md`](https://raw.githubusercontent.com/Jaferdecodesai/AqionJobCaptainAI/main/skills/jobcaptain/JOBCAPTAIN-PROMPT.md) or download the [latest prompt pack](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/JOBCAPTAIN-PROMPT.md).
2. Paste or upload that file once into the AI chat you already use.
3. Give the chat your desired job keywords and target locations, then your master CV.

Skill-capable tools such as Claude, Cursor, VS Code Copilot, Windsurf, Codex CLI, and Gemini CLI can copy `skills/jobcaptain/` or upload [jobcaptain-skill.zip](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/jobcaptain-skill.zip).

## Daily Ban-Safe LinkedIn X-Ray Search

The first daily step uses saved `desired_keywords` and `target_locations` to build a past-24-hour Google X-Ray query:

```text
site:linkedin.com/posts ("hiring" OR "looking for") ("<keyword>") ("<location>") ("@")
```

JobCaptain does not scrape LinkedIn, log in, read cookies, or fetch `linkedin.com` / `lnkd.in`. If the chat can search the web, it reads Google result snippets. Recruiter emails are extracted from those snippets or from posts and job-alert emails you paste. Duplicate leads are dropped against the tracker.

The local server exposes the same search as `search_linkedin_posts`, with optional `SERPER_API_KEY`, `BRAVE_SEARCH_API_KEY`, or Google CSE credentials.

## Truthful CV tailoring

Every tailored CV bullet ends with `[source: <exact master CV line>]`. JobCaptain does not invent experience, skills, employers, numbers, or visa facts. If a sentence is not supported, it is removed.

## Gated Email Sending

Local MCP mode can send through Gmail SMTP, Hostinger or custom SMTP, and Outlook / Microsoft 365 Graph, with the tailored CV PDF attached.

- Dry-run is the default.
- A real send needs `JOBCAPTAIN_SEND_ENABLED=true` and a single-use approval code.
- Default daily cap is 15, maximum 20.
- A second message to the same recipient is blocked.
- Batch sends wait 3 to 7 minutes.
- `check_recruiter_replies` drafts inbox replies and never blind-sends them.

Free web chats cannot send SMTP mail unless Gmail or Workspace is connected. In that mode you copy the draft and send it yourself.

## Quick Start: Local MCP Mode

```bash
git clone https://github.com/Jaferdecodesai/AqionJobCaptainAI
cd AqionJobCaptainAI
pnpm install
pnpm --filter jobcaptain-mcp run build
node packages/jobcaptain-mcp/dist/cli.js init --client all --scope user
node packages/jobcaptain-mcp/dist/cli.js daily-run --dry-run
node packages/jobcaptain-mcp/dist/index.js
```

`jobcaptain daily-plan` and `jobcaptain daily-run --dry-run` load saved keywords, build the X-Ray search, poll configured ATS boards, and print the day's plan.

## Standalone Python Scripts

```bash
python3 examples/python/apply_sender.py
python3 examples/python/mail_router.py
```

Both scripts default to dry-run or draft-only behavior and read credentials from the environment.

## Safety

- Never invent experience. Tailored bullets cite the master CV.
- Never fetch or automate LinkedIn.
- Yes/No, legal, visa, sponsorship, salary, and unknown questions always go back to you.
- Free-tier mode never sends email, submits a form, or messages anyone.
- Local send stays gated. Reply triage never blind-sends.
- Profiles, CVs, and the tracker stay on your machine under `~/.jobcaptain/`.

## Website and the rest of this repository

| Path | What it is |
| --- | --- |
| `skills/jobcaptain` | Universal Agent Skill and prompt pack |
| `packages/jobcaptain-mcp` | Local MCP server, CLI, tests, and skill-zip builder |
| `examples/python` | Standalone dry-run sender and draft-only mail router |
| `artifacts/hirerun` | Public JobCaptain website |
| `artifacts/api-server` | Hosted API server for the signed-in web app |
| `artifacts/jobcaptain-mobile` | Android and iOS app |
| `workers/jobcaptain` | Cloudflare Worker that serves the website build |

The signed-in web app and Worker remain in this repository. The public website describes the free Skill and MCP.

## License

MIT. See [`packages/jobcaptain-mcp/LICENSE`](packages/jobcaptain-mcp/LICENSE).
