# JobCaptain

JobCaptain prepares a truthful job application. Paste a master CV and a job description into the chat you already use, including a free-tier web chat. Free-tier mode never sends mail. Local MCP send stays off unless `JOBCAPTAIN_SEND_ENABLED=true` and you confirm a single-use approval. LinkedIn is never automated.

Built by AqionLabs.ai.

## Zero-Config / Free-Tier Install (No npm, No Node.js, No Paid Plan)

The default path does not need Node.js, npm, an account upgrade, or an MCP server.

### Free web chats

ChatGPT Free, Claude Free, Gemini Free, Copilot Free, and similar chats can run the whole workflow from one file:

1. Open [`skills/jobcaptain/JOBCAPTAIN-PROMPT.md`](https://raw.githubusercontent.com/Jaferdecodesai/AqionJobCaptainAI/main/skills/jobcaptain/JOBCAPTAIN-PROMPT.md) (GitHub raw).
2. Paste or upload that file once.
3. Paste your master CV and the job description or hiring post.

Download the same files from the unified repository:

- Prompt pack: [JOBCAPTAIN-PROMPT.md](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/JOBCAPTAIN-PROMPT.md)
- Skill zip: [jobcaptain-skill.zip](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/jobcaptain-skill.zip)
- Releases: [github.com/Jaferdecodesai/AqionJobCaptainAI/releases](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases)

### Skill-capable tools

Claude, Cursor, VS Code Copilot, Windsurf, Codex CLI, and Gemini CLI can load `skills/jobcaptain/` directly. No npm account or registry is required:

```bash
git clone https://github.com/Jaferdecodesai/AqionJobCaptainAI
```

Copy `skills/jobcaptain/` into the client's skill folder, or build the zip locally:

```bash
pnpm install
pnpm --filter jobcaptain-mcp run build:skill-zip
```

That writes `packages/jobcaptain-mcp/dist/jobcaptain-skill.zip` with `SKILL.md`, `JOBCAPTAIN-PROMPT.md`, and `references/`. The same zip is published at [jobcaptain-skill.zip](https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/jobcaptain-skill.zip).

## Free-Tier vs. Local MCP Compatibility Matrix

| Capability | Free tier, zero config | Local `jobcaptain-mcp` |
| --- | --- | --- |
| Daily hiring-post search | Yes: Google X-Ray query from saved keywords. The chat runs it only if it can search the web | Yes: `search_linkedin_posts`, plus optional Serper, Brave, or Google CSE |
| Job capture from pasted text or a hiring post | Yes | Yes, plus `ingest_job` |
| Fit score 0–100 and gap list | Yes, prompt-guided | Yes, `score_job` |
| Truthful CV tailoring with source-line citations | Yes, prompt-guided | Yes, and `check_claims` blocks unsupported claims |
| Portal answers | Yes; Yes/No, legal, visa, and salary always go to the user | Yes; the same questions return in `needs_user` |
| Email draft | Yes; 130 to 170 words. The user copies it unless Gmail or Workspace is connected | Yes; `draft_email`, then approval-gated `send_email` |
| Reply triage | Paste the reply and draft an answer | Yes; `check_recruiter_replies` drafts only |
| Paste-ready LinkedIn DM | Yes; the user sends it | Yes; `draft_linkedin_message` |
| Tracker | Copyable Markdown or CSV table | Persistent `tracker/tracker.json` |
| Public ATS board polling | No | Yes: Greenhouse, Lever, Ashby, SmartRecruiters |
| Programmatic claim-check blocking | No | Yes |
| RFC 8785 SHA-256 single-use approvals and `audit.jsonl` | No | Yes |
| Local `.docx` and `.pdf` CV files | No | Yes |
| Persistent `~/.jobcaptain/` disk state | No | Yes |

Neither mode fetches `linkedin.com` or `lnkd.in`. Free-tier mode never sends mail. Local send stays off unless `JOBCAPTAIN_SEND_ENABLED=true` and the user confirms a single-use approval. Default daily cap is 15, maximum 20. Batch spacing is 180 to 420 seconds.

Search and mail credentials are environment variables only: `SERPER_API_KEY`, `BRAVE_SEARCH_API_KEY`, `GOOGLE_CSE_API_KEY`, `GOOGLE_CSE_CX`, `GMAIL_EMAIL`, `GMAIL_APP_PASS`, `HOSTINGER_EMAIL`, `HOSTINGER_PASS`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `OUTLOOK_ACCESS_TOKEN`, `JOBCAPTAIN_SEND_ENABLED`, and `JOBCAPTAIN_DAILY_SEND_CAP`.

`jobcaptain daily-plan` and `jobcaptain daily-run --dry-run` load saved keywords, build the X-ray search, poll configured ATS boards, and print the day's plan.

## Optional local MCP server

The server adds enforcement, ATS polling, and document files. npm registry install is optional and pending publish. Build it from GitHub:

```bash
git clone https://github.com/Jaferdecodesai/AqionJobCaptainAI
cd AqionJobCaptainAI
pnpm install
pnpm --filter jobcaptain-mcp run build
node packages/jobcaptain-mcp/dist/cli.js init --client all --scope user
node packages/jobcaptain-mcp/dist/index.js
```

The MCP server lives in `packages/jobcaptain-mcp`. The skill files live at the repository root in `skills/jobcaptain/`.

After the package is published to npm, these also work:

```bash
npx -y jobcaptain-mcp
npx -y --package jobcaptain-mcp jobcaptain init --client all --scope user
```

Add `--write-config` when you want the CLI to merge the MCP entry into the client config. Without that flag it only prints the snippet. Add `--home <path>` to use a directory other than `~/.jobcaptain`. Existing files are left in place unless you pass `--force`.

The server is TypeScript on Node.js 20 or newer. DOCX and PDF rendering use `docx` and `pdfkit`, so there is no native addon and no headless browser. Local state lives under `~/.jobcaptain/` (override with `JOBCAPTAIN_HOME`).

## Safety

- **No invented claims.** `check_claims` compares bullets and letters with `cv/master.md` and `cv/claims.json`. A failed check blocks the tailored CV and the email draft.
- **Gated send.** Free-tier mode never sends. Local `send_email` is dry-run by default. A real send needs `JOBCAPTAIN_SEND_ENABLED=true`, a matching single-use approval, the daily cap, and the duplicate-recipient guard. Reply triage drafts only.
- **No LinkedIn automation.** A `linkedin.com` or `lnkd.in` URL passed to `ingest_job` is stored as a link. The server does not fetch it, log in, read cookies, or drive a browser.
- **Sensitive questions stay with you.** Yes/No, legal, visa, sponsorship, salary, and unknown portal questions are returned in `needs_user`.
- **Confirm before write.** `prepare_tailored_cv` and `draft_email` return a preview and a one-time code. Commit fails if the code is wrong, the approval was already used, it has expired, or the text changed.
- **Local only.** Profiles, CVs, and the tracker stay on your machine. The server does not phone home.

Replace the synthetic starter profile and CV before you apply to anything. The examples use a fictional candidate and `example.com` addresses.

## Client configuration

Until the package is published to npm, set `command` to `node` and `args` to the absolute path of `dist/index.js`. After publish, the snippets below work as written.

### Claude Desktop

macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`  
Linux: `~/.config/Claude/claude_desktop_config.json`  
Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "jobcaptain": {
      "command": "node",
      "args": ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
    }
  }
}
```

### Claude Code

Project `.mcp.json`, or the user Claude Code config:

```json
{
  "mcpServers": {
    "jobcaptain": {
      "command": "node",
      "args": ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
    }
  }
}
```

### Cursor

Project `.cursor/mcp.json` or `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "jobcaptain": {
      "command": "node",
      "args": ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
    }
  }
}
```

### VS Code Copilot

Project `.vscode/mcp.json`:

```json
{
  "servers": {
    "jobcaptain": {
      "type": "stdio",
      "command": "node",
      "args": ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
    }
  }
}
```

### Codex CLI

`~/.codex/config.toml`:

```toml
[mcp_servers.jobcaptain]
command = "node"
args = ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
```

### Gemini CLI

`~/.gemini/settings.json` or `.gemini/settings.json`:

```json
{
  "mcpServers": {
    "jobcaptain": {
      "command": "node",
      "args": ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
    }
  }
}
```

### Windsurf

`~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "jobcaptain": {
      "command": "node",
      "args": ["/path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js"]
    }
  }
}
```

## Skill files

These files live at the repository root:

```
skills/jobcaptain/
  SKILL.md
  JOBCAPTAIN-PROMPT.md
  references/
    scoring-rubric.md
    email-template.md
    answer-bank-rules.md
    compliance-policy.md
    compatibility.md
    file-mode.md
```

`jobcaptain init` copies the skill to `.agents/skills/jobcaptain` and links or copies it into the client skill folder (`.claude/skills`, `.cursor/skills`, `.github/skills`, `.gemini/skills`, `.devin/skills`). User scope uses the home-directory equivalents, including `~/.copilot/skills` and `~/.config/devin/skills`.

The skill file uses only the Agent Skills frontmatter fields, so a zip upload can validate it. `SKILL.md` defaults to Universal Zero-Config Mode and switches to the MCP tools only when they are connected.

## Local files

```
~/.jobcaptain/
  profile.yaml
  answer-bank.yaml
  rules.yaml
  boards.yaml
  cv/master.md
  cv/claims.json
  cv/tailored/<job_id>/
  jobs/jobs.jsonl
  letters/<job_id>.md
  tracker/tracker.json
  approvals/<approval_id>.json
  audit.jsonl
```

`boards.yaml` starts with public UAE/GCC boards (Careem, Tamara, Aldar, Ziina, Masdar, Deliveroo) and a disabled GitLab board for remote roles. Edit the slugs. The poll calls only:

- `https://boards-api.greenhouse.io/v1/boards/{slug}/jobs`
- `https://api.lever.co/v0/postings/{slug}?mode=json`
- `https://api.ashbyhq.com/posting-api/job-board/{slug}`
- `https://api.smartrecruiters.com/v1/companies/{slug}/postings`

## Tools, resources, and prompts

| Tool | What it does |
| --- | --- |
| `fetch_ats_boards` | Polls `boards.yaml` and stores new jobs |
| `ingest_job` | Stores pasted text, a hiring post, or a public ATS URL |
| `list_jobs` | Lists stored jobs and dedupe status |
| `score_job` | Scores fit from 0 to 100 with matches and gaps |
| `check_claims` | Flags unsupported claims |
| `prepare_tailored_cv` | Previews a diff and a claim check |
| `commit_tailored_cv` | Writes `.md`, `.docx`, and `.pdf` after confirmation |
| `prepare_portal_answers` | Fills safe answers and returns `needs_user` |
| `draft_email` | Drafts an application email |
| `commit_email_draft` | Saves a local `.md` and `.eml` draft |
| `draft_linkedin_message` | Returns paste-ready text and a profile link |
| `update_profile` | Updates saved profile.yaml preferences and keeps unspecified fields |
| `tracker_upsert` | Updates Applied, Pending, or DMs, including post URL and recruiter email |
| `tracker_list` | Lists rows, with optional CSV text |

Resources: `jobcaptain://profile`, `jobcaptain://claims`, `jobcaptain://answer-bank`, `jobcaptain://boards`, `jobcaptain://tracker`.

Prompts: `score-and-tailor`, `draft-outreach`.

Clients that speak MCP `2026-07-28` receive an in-band confirmation request. Clients on `2025-11-25` get the same request through the SDK's elicitation shim. Every other client can use the one-time code printed in the preview.

## Docker

```bash
docker build -f packages/jobcaptain-mcp/Dockerfile -t jobcaptain-mcp .
docker run --rm -i -v "$HOME/.jobcaptain:/home/node/.jobcaptain" -e JOBCAPTAIN_HOME=/home/node/.jobcaptain jobcaptain-mcp
```

## Development

```bash
pnpm install
pnpm --filter jobcaptain-mcp run typecheck
pnpm --filter jobcaptain-mcp run lint
pnpm --filter jobcaptain-mcp test
pnpm --filter jobcaptain-mcp run build
pnpm --filter jobcaptain-mcp run build:skill-zip
```

The tests cover invented claims, sensitive portal questions, approval replay and expiry, payload tampering, LinkedIn URLs that must not be fetched, ATS normalizers, DOCX and PDF output, `jobcaptain init`, the free-tier skill pack, and an in-memory MCP session.

## Deferred to v1.1

- Bulk import from a file the user already saved (`import_jobs_file`)
- Optional Remotive and Arbeitnow feeds
- A single application packet that bundles the CV, letter, and answers
- Saving portal answers back into the answer bank as its own tool

## Deferred to v2

- Remote Streamable HTTP with OAuth 2.1, for clients that cannot run a local stdio server
- Gmail or Outlook OAuth drafts
- Google Sheets tracker sync
- PDF and DOCX import of an existing master CV
- A ChatGPT plugin bundle and serving the skill over MCP

LinkedIn automation is not planned for any version. External sending is not part of v0.1.0 or v1.1.

## Standalone Python scripts

`examples/python/apply_sender.py` is a dry-run sender. `examples/python/mail_router.py` classifies unseen mail and saves drafts. Both read credentials from the environment and contain no personal contact data.

## License

MIT. See `LICENSE`.
