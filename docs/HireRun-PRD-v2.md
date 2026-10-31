# PRD: HireRun, the GCC AI Job-Hunting Agent

**Version:** 2.0 (replaces v1). Revised after the October 2026 market and architecture review.
**Owner:** Jafer
**Status:** Draft for the pilot. Pricing and targets are hypotheses that the pilot will test.
**Date:** 31 October 2026

## What changed from v1

| Area | v1 | v2 |
|---|---|---|
| Success metric | At least 70% of matched jobs submitted with no input from the user | North star: **interviews per active user per month**. Submission volume is an input metric only. |
| Channel model | A server-side browser agent on every site, with LinkedIn in Assist mode | **Hybrid channel router.** Company career sites and email run unattended in the cloud. Bayt, Naukrigulf and Indeed are prepared and then approved by the user. LinkedIn runs only in the user's own browser through an extension. |
| Email | Gmail and Outlook OAuth to read sign-in codes and replies and to send email | **Send-only scopes** (`gmail.send`, Graph `Mail.Send`). Sign-in codes come from the user directly or through a forwarding filter the user sets up. Reading email waits for v1.1. |
| Credentials | Sessions and portal passwords stored in the vault | **Passwordless session capture.** HireRun never asks for or stores a LinkedIn or job-board password. The only passwords it keeps are ones it generates for company career-site accounts it creates. |
| Infrastructure | Headful Chromium workers, one per session, with a fixed egress IP per user | Short-lived cloud browsers with an encrypted profile per user. **No dedicated machine per user.** |
| New sections | None | Pricing and packaging, roadmap, scam filter, legal positioning, open questions |

## 1. Summary

HireRun is a job agent that works across all the boards a UAE job seeker uses. The user sets their targets once, uploads up to 3 CVs and cover letters, and connects their job sites. Twice a day, HireRun finds new matching roles on LinkedIn, Indeed, Bayt, Naukrigulf and company career sites. When the same role is posted in several places, it applies once, through the channel most likely to reach a recruiter. It never invents experience. When it can't answer a question truthfully, it asks the user once and saves the answer for future applications.

HireRun is not a high-volume auto-apply tool. Success means the user gets interviews, not that applications go out.

## 2. Problem and opportunity

Job seekers in the GCC split their search across LinkedIn, Indeed, Bayt and Naukrigulf, plus company career portals such as Workday, SuccessFactors, Taleo, Greenhouse, Lever and Ashby. Each has its own login, forms and screening questions. The UAE's labour force is 9.4 million with 1.9% unemployment [[1]](https://gulfnews.com/uae/government/uae-among-worlds-lowest-in-unemployment-as-labour-force-hits-record-94-million-1.500309490), and expatriates make up about 88% of the population [[2]](https://uaeinteract.com/about-uae/population). That means a steady flow of job changes, relocations and visa deadlines. LinkedIn alone reports 10.0 million UAE members [[3]](https://datareportal.com/reports/digital-2026-united-arab-emirates), and Naukrigulf claims more than 15 million GCC jobseekers [[4]](https://www.naukrigulf.com/about-us).

Global auto-apply tools are built around US boards. The local tools each cover one channel. LiftmyCV auto-applies on LinkedIn through a Chrome extension [[5]](https://www.liftmycv.com/auto-apply-linkedin-jobs/). JobXDubai matches and tracks jobs without submitting [[6]](https://jobxdubai.com/help). BaytGPT only works inside Bayt [[7]](https://www.bayt.com/en/baytgpt). No product combines the four boards, company career sites and hiring-contact email with a truthful answers bank.

Two things are changing in the market:

- **Employers are pushing back on volume.** In a 2026 survey of US enterprise hiring leaders, 71% reported more applications per role, 77% saw more candidates overstating their skills, and 27% would block AI agents from applying [[8]](https://www.globenewswire.com/news-release/2026/10/20/3384492/0/en/more-than-1-in-4-talent-acquisition-leaders-would-block-ai-agents-from-applying-to-jobs-recruitics-survey-finds.html). Greenhouse calls this the "hiring doom loop" [[9]](https://www.greenhouse.com/newsroom/greenhouse-launches-the-orchestrated-hiring-ecosystem-to-break-ais-hiring-doom-loop).
- **The platforms are keeping a human in the loop.** Indeed paused the automatic mode in its own Apply For Me test and now has the user review each application before it goes out [[10]](https://www.indeed.com/news/releases/indeed-tests-apply-for-me-job-search).

HireRun's opportunity is to be the cross-board agent that recruiters don't mind receiving applications from. That means truthful, targeted applications sent through the channel the employer actually reads.

## 3. Positioning

For professionals job-hunting in the UAE across several boards, HireRun is a truthful job agent that turns one profile into interviews across LinkedIn, Bayt, Naukrigulf, Indeed and company career sites. Unlike LinkedIn auto-apply extensions, it uses the safest channel for each job, never invents experience, and only asks you questions it can't answer honestly.

## 4. Personas

| Priority | Persona | Example | Needs | Why this priority |
|---|---|---|---|---|
| 1 | Relocating candidate on a jobseeker visit visa | Engineer from India, Pakistan, Egypt or the Philippines targeting Dubai and Riyadh | Bayt and Naukrigulf coverage, visa and notice-period questions answered once, protection from scams, speed | The 60/90/120-day visa clock creates urgency [[11]](https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/Visit-visa/jobseeker-visit-visa). Fake job offers asking for fees are common [[12]](https://www.khaleejtimes.com/jobs/uae-warn-fake-offers-recruitment-scams). |
| 2 | Senior tech professional already in the UAE | AI forward-deployed engineer or solutions architect, employed with a 1-month notice period | Applications in volume without spam, truthful CVs, discretion, staying in the UAE market | Highest willingness to pay. Relies most on LinkedIn, which is the riskiest channel. |
| 3 | Freelancer or consultant (later) | AI builder looking for contracts | Contract roles plus direct messages to the people posting them | Depends on LinkedIn messages, which stay off until a safe approach exists |

## 5. Goals, non-goals and success metrics

### Goals

- Set up in 10 minutes: sign in, set targets, connect channels, upload CVs.
- Two runs a day on a schedule the user sets.
- Every role applied to once, through the best available channel.
- Every application traceable: which CV was used, what was answered, where it was submitted, with a screenshot.
- Zero invented experience.

### Non-goals

- Sending 1,000+ applications a day, or any daily volume target.
- Unattended automation of LinkedIn from HireRun servers.
- Automatic follow-ups, or repeat messages to the same person.
- Editing the user's LinkedIn profile.
- Interview coaching or a resume builder in v1.
- Bypassing CAPTCHAs, verification checks or platform rate limits.

### Success metrics

| Type | Metric | Pilot target | MVP target |
|---|---|---|---|
| **North star** | **Interviews per active user per month** | ≥ 2 | ≥ 2.5 |
| Input | Recruiter reply rate by channel (company site, email, board) | Measure as a baseline | Company site and email reply rates above board reply rates |
| Input | Share of applications sent via company sites or hiring-contact email | ≥ 40% | ≥ 60% |
| Input | Median time from posting to application | < 24 h | < 12 h |
| Effort | Pending questions per user per week after week 2 | ≤ 5 | ≤ 3 |
| Retention | Paid renewal after month 1 | ≥ 60% | ≥ 65% |
| Guardrail | Account restrictions or warnings on any connected site | 0 | ≤ 0.5% of users per month, then auto-pause |
| Guardrail | Truth violations (any answer not grounded in the CV or answers bank) | 0 | 0 |
| Guardrail | Recruiter complaints about HireRun applications | 0 | < 1 per 1,000 applications |

## 6. Competitive landscape

| Tool | Who submits | GCC boards | Price (as published, Oct 2026) |
|---|---|---|---|
| LiftmyCV | Bot, through a Chrome extension on LinkedIn | Confirmed for LinkedIn only | $0.05 per apply, under $0.01 on Unlimited [[5]](https://www.liftmycv.com/auto-apply-linkedin-jobs/) |
| JobEasyApply | Bot, in the user's own browser on LinkedIn | Has a Dubai landing page | Advertised as free [[13]](https://jobeasyapply.com/auto-apply/dubai) |
| JobXDubai | The user, after AI matching | UAE (its own pages disagree on KSA) | AED 319 / 687 / 1,421 lifetime [[6]](https://jobxdubai.com/help) |
| BaytGPT | Assisted applying inside Bayt | Bayt only | Not published [[7]](https://www.bayt.com/en/baytgpt) |
| AIApply | Bot, using credits | None documented | $29/month or $144/year for the toolkit [[14]](https://support.aiapply.co/en/articles/15692812-pricing-billing) |
| JobCopilot | Bot plus an extension where the user clicks Submit | None documented | From $0.93/day [[15]](https://jobcopilot.com/pricing/) |
| Indeed Apply For Me | Drafts applications, which the user reviews before submitting | US test only | Free [[10]](https://www.indeed.com/news/releases/indeed-tests-apply-for-me-job-search) |
| **HireRun** | **Channel router: unattended on company sites and email, approved on boards, extension-based Assist on LinkedIn** | **LinkedIn, Indeed, Bayt, Naukrigulf and company career sites** | **AED 50/month for one portal, AED 100/month for all four (see section 15)** |

**HireRun's edge:** it is the only tool that works across boards for the candidate. Each platform is adding AI inside its own site, but none will apply on a competitor's board.

## 7. Channel strategy

Job boards are where HireRun **finds** jobs. It **applies** wherever the employer intends candidates to apply. When the same role appears in more than one place, the channel router picks one channel using this order:

| Rank | Channel | Mode | Where it runs | Why |
|---|---|---|---|---|
| 1 | Company career site (Greenhouse, Lever, Ashby first, then Workday, SuccessFactors, SmartRecruiters, Taleo) | **Autopilot** | Cloud browser | These sites exist for candidates to apply. It's the channel recruiters read and carries the lowest platform risk. |
| 2 | Hiring-contact email from the user's mailbox | **Autopilot** (template approved once) | Mail API, send-only | High signal for the recruiter. One email per contact and no automatic follow-ups. |
| 3 | Bayt, Naukrigulf, Indeed Easy Apply | **Prepare, then approve with one tap** | Cloud browser | Bayt's terms prohibit robots and intelligent agents [[16]](https://www.bayt.com/en/pages/terms/). Indeed keeps a review step in its own agent [[10]](https://www.indeed.com/news/releases/indeed-tests-apply-for-me-job-search). |
| 4 | LinkedIn Easy Apply | **Assist only**: prepared in the user's browser, submitted when the user taps | HireRun Chrome extension | LinkedIn bans software that automates activity on its site [[17]](https://www.connectiontracker.org/guides/is-linkedin-automation-against-the-rules). Running in the user's own browser keeps their real device and session. |

**Rules for the router**

- If a board posting links to the company's own career site, always apply there.
- Apply to each role only once across all channels. Duplicates are found by company, normalised title, location and posting text.
- When a LinkedIn-only role is waiting and the user's browser is closed, it stays in the queue. It never falls back to the cloud.
- If a site shows any warning, checkpoint or verification screen, that channel pauses for that user and the user is notified.

## 8. User flows

### Onboarding

1. **Sign up.** Email magic link, or Google or Microsoft sign-in, with passkey support.
2. **Targets.** Role chips (AI PM, FDE, Solutions Architect, ML Engineer), countries (UAE first), salary floor, notice period, contract or permanent, and visa status.
3. **Documents.** 3 CV slots, each with a matching cover letter and tagged with the role families it's for. HireRun parses them into a structured profile. Titles, dates and employers are locked.
4. **Truth check.** HireRun asks once about sensitive claims: languages, visa status, years of experience per skill, and notice period. The answers go into the answers bank.
5. **Connect email (send-only).** Gmail or Outlook with permission to send only. The screen explains that HireRun can send on the user's behalf but cannot read their inbox.
6. **Connect job boards (passwordless).** Cards for Bayt, Naukrigulf and Indeed. Each opens a live view of a secure cloud browser where the user signs in themselves. HireRun saves only the encrypted session. See section 12.
7. **Install the LinkedIn extension.** First, a plain-language screen explains LinkedIn's automation rules and that accounts can be restricted. The extension uses the user's existing LinkedIn login and works in Assist mode only.
8. **Dry run.** HireRun shows the first 10 matches, which channel it would use for each, and exactly what it would send. Autopilot starts only after the user confirms.

### Each run (9 AM and 6 PM local time, editable)

1. **Discover** new postings since the last run on every connected source.
2. **Deduplicate and route** each role to one channel (section 7).
3. **Match and truth-check.** Score each role, pick the CV slot, and answer screening questions from the answers bank. Any question it can't answer truthfully becomes a Pending card.
4. **Apply** on autopilot channels. On approval channels, add the role to the Approvals queue.
5. **Notify.** One push or WhatsApp message per run covering what was applied, what needs approval and what needs an answer.
6. **Digest.** Once a day, HireRun sends only changes: new applications, replies the user has marked, and anything urgent such as a deadline.

### Approve or answer

The user answers once from the web, the phone or a WhatsApp quick reply. The answer is saved to the bank, and the item is retried on the next run. Approvals are one tap, and the user can approve all items in a run at once.

## 9. Feature requirements

| Feature | Phase | Notes |
|---|---|---|
| Sign-in with magic link, Google or Microsoft, plus passkeys | MVP | |
| Targets, 3 CV slots and cover letters, structured profile | MVP | Titles, dates and employers are locked |
| Truthful tailoring for each job | MVP | Reorders and emphasises only. Nothing is invented. |
| Answers bank, plus sensitive-claim confirmation before first use | MVP | |
| Twice-daily scheduler per user | MVP | Editable times, pause and resume, skip weekends |
| Discovery and deduplication across boards | MVP | Uses each board's public listings where its terms allow, otherwise the user's session |
| Channel router | MVP | Ranking and rules from section 7 |
| Company career-site adapters for Greenhouse, Lever and Ashby (autopilot) | MVP | Deterministic Playwright adapters |
| Hiring-contact email (send-only) | MVP | Template with a milestones paragraph. One email per contact. |
| Bayt, Naukrigulf and Indeed in prepare-and-approve mode | MVP | Cloud browser with a passwordless session |
| LinkedIn Assist Chrome extension | MVP (Phase 1 end) | Approve-only, with conservative daily caps |
| Pending inbox and Approvals queue | MVP | One card per item, with a deadline badge |
| Scam filter | MVP | Flags postings that ask for fees, money transfers, passport or ID copies, or contact over personal messaging apps |
| Tracker with CSV and Google Sheets export | MVP | Shows which CV was used, the answers given, the channel and a screenshot |
| WhatsApp notifications and quick replies | MVP | Through the WhatsApp Business Platform |
| Kill switch and per-channel auto-pause | MVP | |
| Workday, SuccessFactors, SmartRecruiters and Taleo adapters | v1.1 | Generated per-employer credentials kept in the vault |
| Reply detection and draft replies to recruiters | v1.1 | Needs Gmail read access, which requires verification and a security assessment (section 11). Drafts only; the user sends. |
| Mobile app with push | v1.1 | |
| Visa Sprint mode | v1.1 | Countdown, daily target band, relocation questions answered up front |
| GulfTalent, Dubizzle Jobs, Monster Gulf | Later | |
| LinkedIn messages to job posters | Later | Off by default. One at a time, approved by the user, never in bulk. |
| Partner or API access with Bayt and Naukrigulf | Later | Would allow autopilot on those boards |

## 10. Dashboard and screens

**Navigation:** Today, Approvals, Pending, Applications, Connections, Documents, Settings.

| Screen | Content |
|---|---|
| Today | Bento grid with the **interviews this month** hero number, next run, applied today by channel, approvals waiting, questions pending, and a feed of the latest activity |
| Approvals | Board and LinkedIn applications ready to send. Each shows the role, company, CV slot, answers and a preview of the form. Approve, Edit or Skip, plus Approve all. |
| Pending | One card per question, with the answer box inline and a deadline badge. Answers go to the bank. |
| Applications | Searchable table by channel and status: Applied, Viewed, Replied, Interview, Rejected. The user can mark replies and interviews in one tap. |
| Connections | A card for each source showing its mode (Autopilot, Approve or Assist), health, last run and a reconnect button. LinkedIn shows the extension status. |
| Documents | 3 CV slots with cover letters, role tags, the default slot, and a preview of a tailored version |
| Settings | Targets, schedule, daily caps, mode per channel, notification channel, data export and deletion |

**Example "Latest" feed**

- Applied: Senior AI Engineer, First.tech (company career site, Greenhouse, FDE CV)
- Emailed hiring contact: Principal FDE, REACH Group
- Ready to approve: Solutions Architect, Bayt (2 questions answered from the bank)

## 11. Email integration (send-only)

| Item | v2 decision |
|---|---|
| Gmail scope | `gmail.send` only. Google classifies it as sensitive, which needs standard app verification [[18]](https://developers.google.com/workspace/gmail/api/auth/scopes). |
| Outlook scope | Microsoft Graph `Mail.Send` only |
| Not requested in MVP | `gmail.readonly` and `gmail.modify` are restricted scopes. They need restricted-scope verification, plus a security assessment if the data is stored or sent through HireRun servers [[18]](https://developers.google.com/workspace/gmail/api/auth/scopes). |
| Sign-in codes (OTP) | Option A (default): the run pauses and the user types the code into the live browser view or a push card. Option B: the user creates a Gmail or Outlook rule that forwards emails from a list of known sign-in senders to their private HireRun address. The user controls the rule and can delete it at any time. |
| Replies | MVP: the user marks replies and interviews in one tap from the digest or the Applications table. v1.1: automatic reply detection, after the restricted-scope assessment is complete. |
| Sending rules | One email per contact per role. No automatic follow-ups. Each email is sent from the user's own mailbox and copied to the tracker. |

## 12. Passwordless session capture and credential handling

**Principle:** HireRun never asks for, sees or stores a password for LinkedIn or the job boards.

| Source | How the session is captured | What HireRun stores |
|---|---|---|
| LinkedIn | None in the cloud. The extension runs in the user's own Chrome, which is already signed in. | Nothing beyond extension preferences |
| Bayt, Naukrigulf, Indeed | The user signs in through a live view of an isolated cloud browser. Password fields are masked in recordings and logs. | The browser profile (cookies and local storage), encrypted under a per-user key |
| Company career sites with guest apply (Greenhouse, Lever, Ashby) | No account needed | Nothing |
| Company career sites that need an account (Workday and others, v1.1) | HireRun creates the account with the user's email address and a strong, unique generated password | That generated password in the vault. The user can view, export or rotate it. |
| HireRun itself | Passkeys, magic link or Google/Microsoft sign-in | No password |

**Handling rules**

- Profiles use envelope encryption under a per-user key in the KMS. They are decrypted only inside a run's browser and never written to logs.
- Only one run at a time can use a given profile. The profile is saved again after each run.
- When a session expires, the Connections card shows "Reconnect", and that channel's items are held until the user signs in again.
- Deleting the account deletes all profiles, generated credentials and screenshots within 24 hours. Screenshots are otherwise kept for 30 days.

## 13. Architecture

### Components

| Layer | Component | Notes |
|---|---|---|
| Client | Next.js web app (English and Arabic with full RTL), mobile app in v1.1, Chrome extension | The extension handles LinkedIn Assist only |
| API | API and auth, with per-user encryption keys | |
| Scheduling | Per-user cron by timezone, writing to a job queue | Concurrency of 1 per profile |
| Orchestration | Agent orchestrator: discovery, deduplication, channel router, matcher, truth check | LLM behind a provider-agnostic interface (Grok, OpenAI, Anthropic or Gemini) |
| Execution | Short-lived cloud browsers from a managed provider. Deterministic Playwright adapters for each site, with an LLM or computer-use fallback for screens the adapter doesn't recognise. | **No dedicated machine per user** |
| Network | Residential egress in the user's region, consistent per user. No custom CAPTCHA bypass. | |
| Mail | Gmail and Graph send-only connectors, plus an inbound forwarding address for sign-in codes | |
| Notifications | Web push, WhatsApp Business Platform, email digest | |
| Data | Postgres (tracker, answers bank, audit log), object storage for screenshots, KMS vault | |
| Ops | A canary test account per adapter, run daily. Health dashboard per site. | |

### Why there's no dedicated computer per user

A twice-daily run uses about 10 browser-hours per user per month. A dedicated machine would sit idle about 98% of the time. What has to persist for each user is data: the encrypted browser profile, a consistent fingerprint and a consistent region. The managed providers support exactly this pattern of a fresh browser for each run with a persistent per-user profile [[19]](https://browser-use.com/cloud-browser). For LinkedIn, the most important persistence (the user's real device and IP address) comes from running in the user's own browser.

### Run sequence

1. The scheduler adds discovery tasks to the queue.
2. The worker collects postings and normalises them into canonical job records.
3. The router removes duplicates and assigns one channel to each role.
4. The matcher scores each role and picks a CV. The truth check answers questions from the bank, and anything left becomes a Pending item.
5. For autopilot channels, the executor leases a browser, attaches the profile, runs the adapter and submits. The run is checked for a confirmation screen before it counts as applied.
6. The run is recorded with a screenshot and an audit entry. The profile is saved, the browser is released and the tracker is updated.
7. The user gets one notification per run.

### Security rules carried over from v1

- Text on job pages is treated as untrusted. The agent's tools never take instructions from a job page, and a suspected prompt injection alerts the user.
- Every action is written to the audit log.

### Estimated cost per active user per month

| Item | Assumption | Estimate |
|---|---|---|
| Browser compute | About 10 browser-hours at $0.02–$0.12 per hour [[19]](https://browser-use.com/cloud-browser)[[20]](https://www.browserbase.com/pricing) | $0.20–$1.20 |
| Residential proxy | 0.2–1 GB with images and fonts blocked, at $5–12/GB [[19]](https://browser-use.com/cloud-browser)[[20]](https://www.browserbase.com/pricing)[[21]](https://iproyal.com/pricing/residential-proxies/) | $1–$12 |
| LLM | Field mapping and free-text answers. Adapters do most of the work. | $2–$6 (estimate) |
| Mail, storage, notifications | WhatsApp messages, screenshots kept 30 days | About $1–$2 |
| **Total** | | **About $4–$21 (AED 15–77)** |

## 14. Security, privacy, compliance and platform risk

| Risk | Mitigation |
|---|---|
| LinkedIn's rules ban third-party software that automates activity on its site. Restrictions range from temporary blocks to permanent bans [[17]](https://www.connectiontracker.org/guides/is-linkedin-automation-against-the-rules). | No server-side LinkedIn automation. Assist mode in the extension, low daily caps, human-paced timing, risk disclosure and consent, and auto-pause on any warning. |
| Bayt's terms prohibit robots and intelligent agents [[16]](https://www.bayt.com/en/pages/terms/). Naukrigulf's and Indeed's terms are still under review. | Prepare-and-approve only, with each run using the user's own session. Legal review for each site. Pursue a partnership or API route. |
| Detection at scale. Many users on shared infrastructure look different from one person's bot. LinkedIn already enforces at scale, as its lawsuit over alleged fake-account scraping shows [[22]](https://www.bleepingcomputer.com/news/legal/linkedin-sues-proapis-for-using-1m-fake-accounts-to-scrape-user-data). | Rely on company career sites and email. Use caps per user and per site. Keep randomised human-paced timing. Monitor warnings per site. |
| UAE recruitment licensing. Recruitment and mediation need a ministry licence, and employers can't charge workers recruitment costs [[23]](https://uaelegislation.gov.ae/en/legislations/1541). | Get a legal opinion before launch that HireRun is self-service software acting on the user's instructions. No employer-side fees or placement commissions. |
| UAE PDPL (Federal Decree-Law 45/2021) | Consent, purpose limitation, and the rights to export and delete. Confirm the browser vendor's processing region before promising UAE hosting, or self-host the workers in a UAE region. |
| GDPR for EU users and EU roles | DPA, consent as the lawful basis, a published list of processors, 30-day screenshot retention |
| Credential and session theft | Passwordless capture, per-user envelope encryption, nothing written to logs, passkey-protected HireRun accounts |
| Recruitment scams aimed at users [[12]](https://www.khaleejtimes.com/jobs/uae-warn-fake-offers-recruitment-scams) | Scam filter that flags and never auto-applies to postings asking for fees, transfers or ID documents |

## 15. Pricing and packaging

Two paid plans, billed monthly. The pilot (Phase 0) tests both before launch.

| Plan | Price | Job portals | Daily applications | Who it's for |
|---|---|---|---|---|
| Free | AED 0 | Dry run and matching only | 5 approved applications a month | Trying HireRun |
| **One Portal** | **AED 50/month** | **Any one of Indeed, Naukrigulf or Bayt** | **20 a day in total, including hiring-contact emails** | Candidates focused on one board |
| **All Portals** | **AED 100/month** | **All four: Indeed, Naukrigulf, Bayt and LinkedIn (Assist)** | **20 a day on each portal** (up to 80) | Active job seekers who want full coverage |
| Interview promise | Included in both paid plans | | | If an active user gets no interview in their first 30 days, the next month is free |

**Plan rules**

- Daily limits reset at midnight Gulf time. Unused applications don't roll over.
- The limit is a ceiling. HireRun only applies to roles that match the user's targets, so most days will use less.
- On One Portal, the user picks their portal during onboarding and can switch once a month.
- LinkedIn is only on All Portals and stays in Assist mode: the agent prepares each application and the user clicks Submit in their own browser.
- Bayt, Naukrigulf and Indeed stay in prepare-and-approve mode on both plans (section 7).

**Pricing logic**

- Competitors charge per application or by the month: LiftmyCV $0.05 per apply [[5]](https://www.liftmycv.com/auto-apply-linkedin-jobs/), AIApply $29/month [[14]](https://support.aiapply.co/en/articles/15692812-pricing-billing), JobCopilot from $0.93/day [[15]](https://jobcopilot.com/pricing/), and JobXDubai AED 319–1,421 lifetime [[6]](https://jobxdubai.com/help). At AED 50 and AED 100, HireRun sits at or below the monthly tools while covering the GCC boards they don't.
- At full use, One Portal allows about 600 applications a month and All Portals up to about 2,400 on the portals alone. The cost estimate in section 13 (AED 15–77 per user) assumed lighter use. Cost per heavy user needs re-measuring in the pilot, and margin on One Portal could be thin if most users hit the limit every day.
- HireRun takes no fees from employers, which keeps its position clear under the labour law (section 14).

## 16. Roadmap

| Phase | Dates | Scope | Exit criteria |
|---|---|---|---|
| **0. Paid concierge pilot** | 2 Nov – 29 Nov 2026 | 20–30 users on the AED 50 One Portal and AED 100 All Portals plans, split between relocating candidates and employed professionals. Jafer's current bot with manual oversight. Measure how many users hit the daily limits and the real cost per user on each plan. Legal opinion and terms review run in parallel. | ≥ 2 interviews per user per month, ≥ 60% intend to renew, 0 account restrictions |
| **1. MVP** | Dec 2026 – Feb 2027 | Web app, onboarding, answers bank, scheduler, discovery and deduplication, channel router, Greenhouse, Lever and Ashby adapters, send-only email, Bayt, Naukrigulf and Indeed in approve mode, passwordless sessions, Approvals and Pending, WhatsApp notifications, scam filter, tracker. LinkedIn Assist extension in late February. | 100 paying users, ≥ 2.5 interviews per user per month, ≥ 65% month-1 renewal, Google send-scope verification approved |
| **2. v1.1** | Mar – May 2027 | Workday, SuccessFactors, SmartRecruiters and Taleo adapters. Restricted Gmail scope assessment, then reply detection and draft replies. Mobile app. Visa Sprint mode. Arabic RTL polish. | 500 paying users, company-site and email share ≥ 60%, gross margin ≥ 60% |
| **3. Later** | H2 2027 | Partner or API access with Bayt and Naukrigulf. GulfTalent, Dubizzle Jobs and Monster Gulf. KSA expansion. Approved one-at-a-time LinkedIn messages. Consider self-hosting browsers in a UAE region. | Decided by Phase 2 results |

## 17. Human-in-the-loop safeguards

- **Truth lock.** A question the answers bank can't answer goes to Pending. The agent never guesses or rounds up.
- **Approval by channel.** Board and LinkedIn applications always need approval. The user can also turn on approve-first for any new employer domain or any salary question.
- **Sensitive claims.** Languages, visa status and years of experience need the user's answer before they are used for the first time.
- **Scam filter.** Flagged postings are never applied to automatically.
- **Messaging limits.** One message per person per role, and no automatic follow-ups.
- **Kill switch.** One tap pauses every run. Any warning on a site pauses that channel automatically.

## 18. Design language

The v1 design language stays the same:

| Element | Choice |
|---|---|
| Layout | Bento grids of cards with a 16–24 px radius and generous whitespace |
| Depth | A light glass effect on the nav and sheets only (20 px background blur, 1 px inner highlight). Soft shadows everywhere else. |
| Influences | Apple Liquid Glass for floating chrome. Material 3 Expressive for shape morphs and springy motion. |
| Motion | Spring transitions under 250 ms. A progress ring while a run is live, and a plain check mark (no confetti) when something is applied. |
| Modes | Dark by default and system-aware, with AA contrast. English and Arabic with full RTL. |
| UI font | Geist, with Inter Display as a fallback |
| Display accent | Instrument Serif italic for hero numbers and empty-state lines |
| Numbers and code | Geist Mono with tabular figures |
| Arabic font | IBM Plex Sans Arabic |
| Type scale | 12 / 14 / 16 / 20 / 28 / 40 / 56 (ratio about 1.25). Line height 1.5 for body text and 1.1 for display text. |
| Palette (dark) | Ink #0B0D12, surface #151821, line #262A36, text #ECEEF3, accent electric indigo #6E6BFF, success mint #3DDC97, warning amber #FFB547, desert-sand highlight #E8C9A0 |

The **interviews this month** number is the hero figure on the Today screen.

## 19. Open questions

1. Does the UAE legal opinion confirm that HireRun doesn't need a recruitment licence? Does the answer change if HireRun charges per interview?
2. What do Naukrigulf's and Indeed's terms say about assisted submission? Would Bayt or Naukrigulf consider a partnership, given they are building their own AI tools [[7]](https://www.bayt.com/en/baytgpt)[[24]](https://www.naukrigulf.com/ng360)?
3. Which cloud-browser vendor can process data in or near the UAE, and is the PDPL cross-border transfer path enough?
4. Is the WhatsApp quick-reply flow clear enough to answer Pending questions without opening the app?
5. Which channel produces the most interviews in the pilot? If email outreach wins clearly, should HireRun reposition as an outreach agent?
6. Do company career sites and hiring-contact email count toward the All Portals limit of 20 per portal, or do they get their own daily allowance?

## References

1. [UAE among world's lowest in unemployment as labour force hits record 9.4 million (Gulf News, FCSC data)](https://gulfnews.com/uae/government/uae-among-worlds-lowest-in-unemployment-as-labour-force-hits-record-94-million-1.500309490) -- Published 16 Oct 2025, Tier 2
2. [UAE Population & Demographics (UAE Interact)](https://uaeinteract.com/about-uae/population) -- Published 12 Dec 2025, Tier 3
3. [Digital 2026: United Arab Emirates (DataReportal)](https://datareportal.com/reports/digital-2026-united-arab-emirates) -- Published 5 Nov 2025, Tier 2
4. [About Naukrigulf](https://www.naukrigulf.com/about-us) -- Published undated, Tier 3
5. [LinkedIn Auto Apply Tool with an AI Agent (LiftmyCV)](https://www.liftmycv.com/auto-apply-linkedin-jobs/) -- Published undated (observed 31 Oct 2026), Tier 3
6. [JobXDubai Help Centre](https://jobxdubai.com/help) -- Published undated (observed 31 Oct 2026), Tier 3
7. [BaytGPT (Bayt.com)](https://www.bayt.com/en/baytgpt) -- Published undated, Tier 3
8. [More than 1 in 4 talent acquisition leaders would block AI agents from applying (Recruitics survey)](https://www.globenewswire.com/news-release/2026/10/20/3384492/0/en/more-than-1-in-4-talent-acquisition-leaders-would-block-ai-agents-from-applying-to-jobs-recruitics-survey-finds.html) -- Published 20 Oct 2026, Tier 3
9. [Greenhouse launches the Orchestrated Hiring Ecosystem to break AI's hiring doom loop](https://www.greenhouse.com/newsroom/greenhouse-launches-the-orchestrated-hiring-ecosystem-to-break-ais-hiring-doom-loop) -- Published 15 Oct 2026, Tier 3
10. [Indeed tests Apply For Me](https://www.indeed.com/news/releases/indeed-tests-apply-for-me-job-search) -- Published observed 31 Oct 2026, Tier 3
11. [Jobseeker visit visa (u.ae official portal)](https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/Visit-visa/jobseeker-visit-visa) -- Published undated, Tier 1
12. [UAE authority warns of fake job offers and recruitment scams (Khaleej Times)](https://www.khaleejtimes.com/jobs/uae-warn-fake-offers-recruitment-scams) -- Published 8 Aug 2026, Tier 2
13. [Auto Apply to Dubai Jobs on LinkedIn (JobEasyApply)](https://jobeasyapply.com/auto-apply/dubai) -- Published undated (observed 31 Oct 2026), Tier 3
14. [AIApply Pricing & Billing (support centre)](https://support.aiapply.co/en/articles/15692812-pricing-billing) -- Published 10 Aug 2026, Tier 3
15. [JobCopilot Pricing](https://jobcopilot.com/pricing/) -- Published undated, Tier 3
16. [Bayt.com Terms of Use](https://www.bayt.com/en/pages/terms/) -- Published undated (observed 31 Oct 2026), Tier 3
17. [Is LinkedIn Automation Against the Rules? (quotes LinkedIn Help a1340567 and User Agreement)](https://www.connectiontracker.org/guides/is-linkedin-automation-against-the-rules) -- Published observed 31 Oct 2026, Tier 3
18. [Choose Gmail API scopes (Google for Developers)](https://developers.google.com/workspace/gmail/api/auth/scopes) -- Published observed 31 Oct 2026, Tier 3
19. [What is a Browser Use Cloud browser?](https://browser-use.com/cloud-browser) -- Published observed 31 Oct 2026, Tier 3
20. [Browserbase Pricing](https://www.browserbase.com/pricing) -- Published observed 31 Oct 2026, Tier 3
21. [IPRoyal Residential Proxies Pricing](https://iproyal.com/pricing/residential-proxies/) -- Published observed 31 Oct 2026, Tier 3
22. [LinkedIn sues ProAPIs for using 1M fake accounts to scrape user data (BleepingComputer)](https://www.bleepingcomputer.com/news/legal/linkedin-sues-proapis-for-using-1m-fake-accounts-to-scrape-user-data) -- Published 6 Oct 2025, Tier 2
23. [Federal Decree-Law No. 33 of 2021 Regulating Labour Relations](https://uaelegislation.gov.ae/en/legislations/1541) -- Published 20 Sep 2021, Tier 1
24. [Naukrigulf 360 AI career tools](https://www.naukrigulf.com/ng360) -- Published undated, Tier 3
