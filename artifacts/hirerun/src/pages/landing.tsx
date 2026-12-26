import { useEffect, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Copy,
  Download,
  FileCheck2,
  Github,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { CopyButton, LogoMark, ScoreRing, Wordmark } from "@/components/hr";
import { usePageMeta } from "@/lib/portfolio";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const rise = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { type: "spring" as const, stiffness: 240, damping: 30 } };

const URLS = {
  repo: "https://github.com/Jaferdecodesai/AqionJobCaptainAI",
  promptRelease: "https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/JOBCAPTAIN-PROMPT.md",
  promptRaw: "https://raw.githubusercontent.com/Jaferdecodesai/AqionJobCaptainAI/main/skills/jobcaptain/JOBCAPTAIN-PROMPT.md",
  skillZip: "https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest/download/jobcaptain-skill.zip",
  skillFolder: "https://github.com/Jaferdecodesai/AqionJobCaptainAI/tree/main/skills/jobcaptain",
  release: "https://github.com/Jaferdecodesai/AqionJobCaptainAI/releases/latest",
  pythonSender: "https://github.com/Jaferdecodesai/AqionJobCaptainAI/blob/main/examples/python/apply_sender.py",
  pythonRouter: "https://github.com/Jaferdecodesai/AqionJobCaptainAI/blob/main/examples/python/mail_router.py",
} as const;

const CLONE = "git clone https://github.com/Jaferdecodesai/AqionJobCaptainAI";
const MCP_BUILD = `git clone https://github.com/Jaferdecodesai/AqionJobCaptainAI
cd AqionJobCaptainAI
pnpm install
pnpm --filter jobcaptain-mcp run build
node packages/jobcaptain-mcp/dist/cli.js init --client all --scope user
node packages/jobcaptain-mcp/dist/cli.js daily-run --dry-run
node packages/jobcaptain-mcp/dist/index.js`;
const PYTHON = `python3 examples/python/apply_sender.py
python3 examples/python/mail_router.py`;
const XRAY = `site:linkedin.com/posts ("hiring" OR "looking for") ("<keyword>") ("<location>") ("@")`;

const FREE_TOOLS = [
  "ChatGPT Free",
  "Claude Free",
  "Gemini Free",
  "Copilot Free",
  "Cursor Free",
  "Windsurf Free",
  "Codex CLI",
  "Gemini CLI",
  "Perplexity",
  "Local LLMs",
];

const MATRIX: { cap: string; skill: string; mcp: string; python: string }[] = [
  { cap: "Daily LinkedIn hiring-post X-Ray search", skill: "Yes, if the chat can search Google", mcp: "Yes: search_linkedin_posts", python: "No" },
  { cap: "Job capture from pasted text or a hiring post", skill: "Yes", mcp: "Yes, plus ingest_job", python: "Paste or sample text" },
  { cap: "Fit score 0–100 and gap list", skill: "Yes, prompt-guided", mcp: "Yes, score_job", python: "No" },
  { cap: "Truthful CV tailoring with [source: ...] citations", skill: "Yes, prompt-guided", mcp: "Yes, and check_claims blocks unsupported claims", python: "Yes, cites matching master CV lines" },
  { cap: "Portal answers", skill: "Yes; Yes/No, legal, visa, and salary always go to you", mcp: "Yes; the same questions return in needs_user", python: "No" },
  { cap: "Email draft", skill: "Yes; 130 to 170 words. You copy it", mcp: "Yes; draft_email, then gated send_email", python: "Yes; apply_sender.py drafts a short letter" },
  { cap: "Gated email send with PDF attachment", skill: "No, unless Gmail or Workspace is connected", mcp: "Yes; dry-run unless JOBCAPTAIN_SEND_ENABLED=true", python: "Dry-run by default" },
  { cap: "Reply triage", skill: "Paste the reply and draft an answer", mcp: "Yes; check_recruiter_replies drafts only", python: "Yes; mail_router.py saves drafts" },
  { cap: "Paste-ready LinkedIn DM", skill: "Yes; you send it", mcp: "Yes; draft_linkedin_message", python: "No" },
  { cap: "Tracker", skill: "Copyable Markdown or CSV table", mcp: "Persistent tracker/tracker.json", python: "No" },
  { cap: "Public ATS board polling", skill: "No", mcp: "Yes: Greenhouse, Lever, Ashby, SmartRecruiters", python: "No" },
  { cap: "Programmatic claim-check blocking", skill: "No", mcp: "Yes", python: "No" },
  { cap: "RFC 8785 SHA-256 single-use approvals and audit.jsonl", skill: "No", mcp: "Yes", python: "No" },
  { cap: "Local .docx and .pdf CV files", skill: "No", mcp: "Yes", python: "No" },
  { cap: "Persistent ~/.jobcaptain/ disk state", skill: "No", mcp: "Yes", python: "No" },
];

const faqs = [
  ["Is JobCaptain AI free?", "Yes. The Skill and the local MCP server are MIT open source. There is no subscription, no paid plan, and no account on this site to start using them."],
  ["Do I need Node.js, npm, or an API key?", "The free Skill path needs none of those. Paste or upload JOBCAPTAIN-PROMPT.md into the AI chat you already use. The optional local MCP server needs Node.js 20 or newer. Search APIs and mail credentials are optional and only used by the local server or Python scripts."],
  ["Which AI tools work?", "The zero-config Skill is built for ChatGPT Free, Claude Free, Gemini Free, Copilot Free, Cursor Free, Windsurf Free, Codex CLI, Gemini CLI, Perplexity, and local LLMs. Skill-capable tools can also load skills/jobcaptain/ or the latest skill zip from this repository."],
  ["How does the daily hiring-post search work?", "JobCaptain builds a past-24-hour Google X-Ray query from your saved job keywords and target locations: site:linkedin.com/posts with hiring language and an @ sign. It reads Google results or posts you paste. It does not scrape, log in to, or fetch LinkedIn."],
  ["Will it invent experience?", "The Skill is instructed never to invent experience, skills, years, certifications, employers, or visa facts. Every tailored bullet ends with a [source: ...] citation to the master CV. The local MCP adds check_claims, which blocks unsupported claims."],
  ["Does it send email for me?", "Free web chats draft a 130 to 170 word email for you to copy. The local MCP and Python sender stay in dry-run unless you enable send and confirm a single-use approval. Default cap is 15 a day, maximum 20, with duplicate-recipient blocking and 3 to 7 minute spacing."],
  ["Does it automate LinkedIn?", "LinkedIn stays unautomated. JobCaptain does not log in, read cookies, drive a browser, scrape, or fetch linkedin.com or lnkd.in. Outreach notes stay paste-ready text for you to send."],
  ["What happens with visa, salary, or Yes/No questions?", "Those questions, plus legal, sponsorship, and anything the CV cannot answer, always come back to you. A suggestion is not treated as an answer."],
  ["What does the optional MCP add?", "Daily X-Ray search, ATS polling, claim blocking, gated multi-provider email, draft-only reply triage, DOCX/PDF files, and persistent state under ~/.jobcaptain/. jobcaptain daily-run --dry-run prints the day's plan."],
  ["Where does my CV go?", "In Skill mode, the CV and job text stay in the AI chat you chose. In MCP mode, profiles, CVs, and the tracker stay on your machine under ~/.jobcaptain/. JobCaptain itself does not phone home."],
  ["Is this a paid UAE portal product?", "This public site describes the free JobCaptain Skill, local MCP, and Python scripts in one repository. There is no monthly plan and no portal subscription."],
];

const NAV_LINKS = [
  ["#search", "Daily search"],
  ["#why-free", "Why free"],
  ["#modes", "Three ways"],
  ["#quick-start", "Quick start"],
  ["#safety", "Safety"],
  ["#faq", "Questions"],
] as const;

function Nav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="hr-glass hr-safe-top fixed inset-x-0 top-0 z-40 border-b border-[#DEDEE2]">
      <div className="mx-auto flex h-14 md:h-16 max-w-[1240px] items-center justify-between px-5 md:px-8">
        <a href="#top" className="shrink-0" data-testid="link-home-wordmark"><Wordmark /></a>
        <nav className="hidden items-center gap-6 text-[13px] text-dim lg:flex">
          {NAV_LINKS.map(([href, label]) => (
            <a key={href} href={href} className="hover:text-text">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href={URLS.repo} className="hr-btn hr-btn-ghost hr-btn-sm max-md:!hidden" data-testid="link-nav-github" target="_blank" rel="noreferrer">GitHub</a>
          <a href={URLS.promptRelease} className="hr-btn hr-btn-glow hr-btn-sm" data-testid="link-nav-prompt">Use free</a>
          <button type="button" className="hr-btn hr-btn-ghost hr-btn-sm lg:!hidden" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} data-testid="button-mobile-menu" onClick={() => setOpen((v) => !v)}>
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="border-t border-[#DEDEE2] bg-[#F7F3EC] px-5 py-3 lg:hidden" data-testid="mobile-nav">
          <div className="grid gap-1 text-[14px]">
            {NAV_LINKS.map(([href, label]) => (
              <a key={href} href={href} className="rounded-lg px-2 py-2 hover:bg-white" onClick={() => setOpen(false)}>{label}</a>
            ))}
            <a href={URLS.repo} className="rounded-lg px-2 py-2 hover:bg-white" target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>GitHub</a>
          </div>
        </nav>
      ) : null}
    </header>
  );
}

function MobileCta() {
  return (
    <div className="hr-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-[#DEDEE2] md:hidden" data-testid="mobile-cta-bar">
      <div className="flex items-center gap-2 px-4 pt-3 pb-3">
        <a href={URLS.skillZip} className="hr-btn hr-tap shrink-0" data-testid="link-mobile-zip">Skill zip</a>
        <a href={URLS.promptRelease} className="hr-btn hr-btn-glow hr-tap flex-1" data-testid="link-mobile-prompt">Use free in any AI chat <ArrowRight size={15} /></a>
      </div>
    </div>
  );
}

function HeroPreview() {
  return (
    <motion.div initial={{ opacity: 0, y: 24, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 24, delay: 0.15 }} className="relative">
      <div className="absolute -inset-10 rounded-[40px] bg-[radial-gradient(closest-side,#673DE61F,transparent)]" />
      <div className="hr-card relative overflow-hidden p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="eyebrow">Illustrative example · fictional candidate</div>
            <div className="mt-1 text-[15px] font-medium">Paste CV + job description</div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-[#B8F1C9] bg-[#F1F9F3] px-2.5 py-1 text-[11px] text-[#007A49]"><Check size={12} /> Drafts only</span>
        </div>
        <div className="mt-5 rounded-[14px] border border-line bg-[#F8F9FA] p-3 text-[12px] text-dim">
          Master CV line: “Reduced API p95 latency from 800ms to 240ms for the billing service.”
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-[14px] border border-line bg-white p-3">
          <ScoreRing score={78} size={48} stroke={3} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">Backend engineer · example posting</div>
            <div className="truncate text-[11px] text-dim">Apply with tailoring · 65–79</div>
          </div>
        </div>
        <div className="mt-3 grid gap-2">
          {[
            ["met", "Must", "API performance work", "Cited from the master CV line above."],
            ["gap", "Nice", "Kubernetes in production", "No line in the CV shows this. JobCaptain will not claim it."],
          ].map(([st, ty, sk, ev]) => (
            <div key={sk} className="flex gap-3 rounded-[14px] border border-line bg-white p-3">
              <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full" style={{ background: st === "met" ? "#DCF8E3" : "#E6E8FF" }} />
              <div className="min-w-0 text-[13px]">
                <div><span className="font-medium">{sk}</span> <span className="text-[9.5px] text-dim">{ty}</span></div>
                <div className="mt-0.5 text-[12px] text-dim">{ev}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-[#FFE399] bg-[#FDF6E8] p-3 text-[12px]">
          <CircleHelp size={15} className="mt-0.5 shrink-0 text-sand" />
          <span className="text-[#6B2C00]">The form asks whether you need visa sponsorship. <span className="font-medium text-sand">That answer stays with you.</span></span>
        </div>
      </div>
    </motion.div>
  );
}

function CodeBlock({ code, testId }: { code: string; testId: string }) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-[#F8F9FA]">
      <div className="flex items-center justify-between border-b border-line bg-white px-3 py-2">
        <span className="mono text-[11px] text-dim">Command</span>
        <CopyButton text={code} label="Copy" testId={testId} />
      </div>
      <pre className="mono overflow-x-auto p-4 text-[12px] leading-6 text-[#18181A] whitespace-pre-wrap break-all">{code}</pre>
    </div>
  );
}

function ExtLink({ href, children, className, testId }: { href: string; children: ReactNode; className?: string; testId?: string }) {
  return (
    <a href={href} className={className} data-testid={testId} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export default function Landing() {
  usePageMeta(
    "JobCaptain AI — Free Agentic AI Skill & Local MCP for Job Applications",
    "Free, MIT-licensed agentic AI for job applications. Daily ban-safe hiring-post search, cited CV tailoring, and optional gated email from one open-source repository.",
  );
  const [quick, setQuick] = useState("web");

  return (
    <div id="top" className="relative overflow-x-hidden max-md:pb-[calc(env(safe-area-inset-bottom)+88px)]">
      <Nav />
      <MobileCta />

      <section className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-16 pt-24 md:gap-14 md:px-8 md:pb-24 md:pt-40 lg:grid-cols-[1.1fr_1fr]">
        <div className="pointer-events-none absolute left-[-200px] top-[-100px] h-[600px] w-[600px] rounded-full bg-[radial-gradient(closest-side,#9D99FF33,transparent)]" />
        <div className="relative">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[12px] text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Free Skill + local MCP + Python · MIT · v0.3.0
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: "spring", stiffness: 220, damping: 28 }} className="text-[36px] leading-[42px] tracking-[-0.02em] md:text-[56px] md:tracking-[-0.005em] md:leading-[64px] xl:text-[68px] xl:leading-[76px]">
            Free agentic AI for job applications, <span className="serif">in the chat you already use</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-6 max-w-[560px] text-[16px] leading-[24px] text-[#36363B]">
            JobCaptain AI is a free way to feel real agentic AI do time-saving work inside ChatGPT, Claude, Gemini, Copilot, Cursor, and other chats. Zero subscription. Zero setup. Start with a daily ban-safe hiring-post search, then score fit, tailor a cited CV, and keep every send behind your approval.
          </motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-8 grid gap-3 sm:grid-cols-2 md:mt-9">
            <ExtLink href={URLS.promptRelease} className="hr-btn hr-btn-glow hr-btn-lg w-full sm:col-span-2" testId="link-hero-prompt">
              Use Free in Any AI Chat <ArrowRight size={16} />
            </ExtLink>
            <ExtLink href={URLS.skillZip} className="hr-btn hr-btn-lg w-full" testId="link-hero-zip">
              <Download size={16} /> Download Skill Pack
            </ExtLink>
            <ExtLink href={URLS.repo} className="hr-btn hr-btn-lg w-full" testId="link-hero-github">
              <Github size={16} /> GitHub Repo
            </ExtLink>
          </motion.div>
          <p className="mt-4 text-[12.5px] text-dim">
            Prefer the source file? Open the{" "}
            <ExtLink href={URLS.promptRaw} className="underline hover:text-text" testId="link-hero-raw-prompt">raw JOBCAPTAIN-PROMPT.md</ExtLink>
            {" "}on GitHub, or the{" "}
            <ExtLink href={URLS.release} className="underline hover:text-text" testId="link-hero-release">latest release</ExtLink>.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-dim md:mt-8">
            <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-mint" /> Never invents experience</span>
            <span className="flex items-center gap-1.5"><Sparkles size={14} className="text-indigo" /> Works on free-tier chats</span>
            <span className="flex items-center gap-1.5"><FileCheck2 size={14} className="text-indigo" /> Cited CV bullets</span>
          </div>
        </div>
        <HeroPreview />
      </section>

      <section id="search" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 pb-16 md:px-8">
        <motion.div {...rise} className="hr-shell !rounded-[32px] !p-3">
          <div className="hr-card p-7 md:p-10">
            <div className="eyebrow">Primary workflow</div>
            <h2 className="mt-3 text-[28px] leading-[36px] md:text-[40px] md:leading-[48px]">Daily ban-safe LinkedIn hiring-post search</h2>
            <p className="mt-4 max-w-3xl text-[15px] leading-7 text-[#36363B]">JobCaptain starts the day from your saved job keywords and target locations. It builds a past-24-hour Google X-Ray search, reads result snippets when the tool can search the web, extracts recruiter emails, and drops duplicate leads. It never scrapes LinkedIn, never logs in, and never fetches linkedin.com.</p>
            <div className="mt-6">
              <CodeBlock code={XRAY} testId="copy-xray-query" />
            </div>
          </div>
        </motion.div>
      </section>

      <section id="why-free" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 pb-24 md:px-8">
        <motion.div {...rise} className="hr-shell !rounded-[32px] !p-3">
          <div className="rounded-[20px] bg-[#18181A] bg-[radial-gradient(80%_80%_at_0%_100%,#673DE699,transparent_70%)] p-8 text-white md:p-12">
            <div className="eyebrow !text-[#9D9EA4]">Founder’s note · Jafer Mohammed</div>
            <h2 className="mt-4 max-w-3xl text-[28px] leading-[36px] md:text-[40px] md:leading-[48px]">Why JobCaptain is free</h2>
            <div className="mt-6 grid max-w-3xl gap-4 text-[15px] leading-7 text-[#C6C6CC]">
              <p>Jafer first planned to sell JobCaptain as a paid subscription website, around AED 50 to AED 100 a month. That was the familiar software path: package the agent, put it behind a plan, and charge for the time it saves.</p>
              <p>He ditched that paid site and open-sourced the JobCaptain MCP server and Skills for free. Until ordinary people actually feel agentic AI saving them time in their own lives, most will not spend the hours it takes to explore AGI, or to understand why it matters for humanity. A paywall would keep that first experience inside a small group of people who already pay for AI tools.</p>
              <p>JobCaptain AI is free and MIT open source so anyone can try real agentic work today: run the daily search, paste a CV, watch the agent score, cite, draft, and then stop for your decision. If that first run saves you an hour, you have felt what this technology is for.</p>
            </div>
          </div>
        </motion.div>
      </section>

      <section id="modes" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">Three ways to run JobCaptain</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Start with the Skill. Add the MCP or Python scripts when you want more.</h2>
        </motion.div>
        <div className="mt-10 grid gap-3 lg:grid-cols-2">
          <motion.div {...rise} className="hr-card p-7 md:p-8">
            <div className="eyebrow">Mode 1 · Free tier, zero setup</div>
            <h3 className="mt-3 font-display text-[24px] font-semibold">Universal zero-config Skill</h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#36363B]">Paste or upload <span className="mono text-[13px]">JOBCAPTAIN-PROMPT.md</span>, save your job keywords, then run the daily X-Ray search and tailor a cited CV. No Node.js, no npm, no paid plan, no API keys.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {FREE_TOOLS.map((t) => <span key={t} className="hr-chip">{t}</span>)}
            </div>
          </motion.div>
          <motion.div {...rise} className="rounded-[18px] bg-[#18181A] p-7 text-white md:p-8">
            <div className="eyebrow !text-[#9D99FF]">Mode 2 · Optional</div>
            <h3 className="mt-3 font-display text-[24px] font-semibold">Local MCP server</h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#C6C6CC]"><span className="mono text-[13px] text-white">jobcaptain-mcp</span> adds daily X-Ray search, ATS polling, claim blocking, gated Gmail / Hostinger / Outlook send with PDF attachments, draft-only reply triage, and <span className="mono text-[13px] text-white">jobcaptain daily-run --dry-run</span>.</p>
            <p className="mt-4 text-[13px] text-[#9D9EA4]">Needs Node.js 20 or newer. Send stays off until you enable it and confirm. Still no LinkedIn fetching.</p>
          </motion.div>
        </div>

        <motion.div {...rise} className="mt-10">
          <h3 className="text-[22px] md:text-[28px]">Free-tier Skill vs. Local MCP vs. Python</h3>
          <p className="mt-2 max-w-2xl text-[14px] text-dim">ChatGPT Free, Gemini Free, Claude, and Perplexity can run the Skill. The local server adds enforcement and gated send. The Python scripts are a small dry-run reference.</p>
          <div className="hr-card mt-6 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-[#F8F9FA] text-[12px] text-dim">
                  <th className="px-4 py-3 font-medium">Capability</th>
                  <th className="px-4 py-3 font-medium">Free-tier Skill</th>
                  <th className="px-4 py-3 font-medium">Local jobcaptain-mcp</th>
                  <th className="px-4 py-3 font-medium">Python scripts</th>
                </tr>
              </thead>
              <tbody>
                {MATRIX.map((row) => (
                  <tr key={row.cap} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3 font-medium">{row.cap}</td>
                    <td className="px-4 py-3 text-[#36363B]">{row.skill}</td>
                    <td className="px-4 py-3 text-[#36363B]">{row.mcp}</td>
                    <td className="px-4 py-3 text-[#36363B]">{row.python}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </section>

      <section id="quick-start" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">Interactive quick start</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Pick the path that matches your tool.</h2>
        </motion.div>
        <motion.div {...rise} className="hr-shell mt-10 !rounded-[28px] !p-3">
          <Tabs value={quick} onValueChange={setQuick} className="hr-card p-5 md:p-8">
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-[#F5F5F6] p-1">
              <TabsTrigger value="web" className="flex-1" data-testid="tab-quick-web">Free web chats</TabsTrigger>
              <TabsTrigger value="skill" className="flex-1" data-testid="tab-quick-skill">Skill-capable tools</TabsTrigger>
              <TabsTrigger value="mcp" className="flex-1" data-testid="tab-quick-mcp">Optional local MCP</TabsTrigger>
              <TabsTrigger value="python" className="flex-1" data-testid="tab-quick-python">Python scripts</TabsTrigger>
            </TabsList>
            <TabsContent value="web" className="mt-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><MessageSquareText size={17} /></span>
                <div>
                  <h3 className="font-display text-[20px] font-semibold">ChatGPT, Claude, Gemini, Copilot, Perplexity</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Download or open the prompt pack, paste or upload it once, then give the chat your keywords, locations, and master CV.</p>
                </div>
              </div>
              <ol className="mt-5 grid gap-2 text-[14px] text-[#36363B]">
                <li>1. Get <span className="mono text-[13px]">JOBCAPTAIN-PROMPT.md</span> from the latest release or the raw GitHub file in this repository.</li>
                <li>2. Paste or upload that file into the chat.</li>
                <li>3. Share desired job keywords and target locations, then your master CV. If you only have a LinkedIn URL, paste the job text yourself.</li>
              </ol>
              <div className="mt-5 flex flex-wrap gap-2">
                <ExtLink href={URLS.promptRelease} className="hr-btn hr-btn-primary" testId="link-quick-prompt">Download prompt pack</ExtLink>
                <ExtLink href={URLS.promptRaw} className="hr-btn" testId="link-quick-raw">Open raw prompt</ExtLink>
                <CopyButton text={URLS.promptRaw} label="Copy raw URL" testId="copy-raw-prompt" />
              </div>
            </TabsContent>
            <TabsContent value="skill" className="mt-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><Copy size={17} /></span>
                <div>
                  <h3 className="font-display text-[20px] font-semibold">Claude, Cursor, VS Code Copilot, Windsurf, Codex CLI, Gemini CLI</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Download the latest skill zip, or clone this repo and copy <span className="mono text-[13px]">skills/jobcaptain/</span> into the client’s skill folder.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3">
                <CodeBlock code={CLONE} testId="copy-clone-skill" />
                <p className="text-[13px] text-dim">Then copy <span className="mono">skills/jobcaptain/</span> into the client skill folder, or upload the zip.</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <ExtLink href={URLS.skillZip} className="hr-btn hr-btn-primary" testId="link-quick-zip">Download jobcaptain-skill.zip</ExtLink>
                <ExtLink href={URLS.skillFolder} className="hr-btn" testId="link-quick-skill-folder">View skills/jobcaptain/</ExtLink>
              </div>
            </TabsContent>
            <TabsContent value="mcp" className="mt-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><Terminal size={17} /></span>
                <div>
                  <h3 className="font-display text-[20px] font-semibold">Optional local MCP server</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Clone this repository and build <span className="mono text-[13px]">packages/jobcaptain-mcp</span>. Then run <span className="mono text-[13px]">daily-run --dry-run</span> before any real send.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3">
                <CodeBlock code={CLONE} testId="copy-clone-mcp" />
                <CodeBlock code={MCP_BUILD} testId="copy-mcp-build" />
              </div>
            </TabsContent>
            <TabsContent value="python" className="mt-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><Terminal size={17} /></span>
                <div>
                  <h3 className="font-display text-[20px] font-semibold">Standalone Python scripts</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Use the reference scripts for a dry-run send and draft-only inbox triage. Credentials stay in the environment. No personal contact data is bundled.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3">
                <CodeBlock code={PYTHON} testId="copy-python-scripts" />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <ExtLink href={URLS.pythonSender} className="hr-btn hr-btn-primary" testId="link-python-sender">apply_sender.py</ExtLink>
                <ExtLink href={URLS.pythonRouter} className="hr-btn" testId="link-python-router">mail_router.py</ExtLink>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </section>

      <section id="how" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">How it works</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Search. Cite. Draft. <span className="serif">You decide.</span></h2>
        </motion.div>
        <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[
            { h: "Search", b: "Save desired keywords and locations. JobCaptain builds a past-24-hour Google X-Ray query and never opens LinkedIn." },
            { h: "Score", b: "Fit is scored from 0 to 100. Must-haves weigh 70%, nice-to-haves 30%. Each match cites a CV line. Gaps are listed." },
            { h: "Cite", b: "Every tailored CV bullet ends with [source: ...] pointing at the master CV. Unsupported sentences are removed." },
            { h: "You approve", b: "Free chats stop at drafts. Local send needs your single-use approval, the daily cap, and the duplicate-recipient guard." },
          ].map((s, i) => (
            <motion.div key={s.h} {...rise} transition={{ ...rise.transition, delay: i * 0.07 }} className="hr-card p-6">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep">{i + 1}</span>
              <h3 className="mt-6 font-display text-[20px] font-semibold">{s.h}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#36363B]">{s.b}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="safety" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">Hard safety guarantees</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Truthful drafts. Your send button.</h2>
        </motion.div>
        <div className="mt-10 grid gap-3 md:grid-cols-2">
          {[
            ["Truthful 0–100 fit scoring", "Every match cites CV evidence. Gaps are listed. Experience is never invented to raise a score."],
            ["Tailored CV bullets cite the master CV", "Every bullet ends with [source: ...]. The Skill selects and rephrases. Unsupported sentences are removed."],
            ["Sensitive questions stay with you", "Yes/No, legal, visa, sponsorship, salary, and unknown portal questions always escalate. The answer is left blank."],
            ["Gated email, never a blind send", "Free chats draft only. Local send needs JOBCAPTAIN_SEND_ENABLED=true, a single-use approval, a 15/day default cap, and duplicate-recipient blocking."],
            ["LinkedIn stays ban-safe", "Hiring posts are found with a Google X-Ray query. There is no LinkedIn login, scrape, or URL fetch."],
            ["MIT, local-first, zero telemetry", "The Skill and MCP are MIT open source. MCP state stays on your machine. JobCaptain does not phone home."],
          ].map(([h, b]) => (
            <motion.div key={h} {...rise} className="hr-card p-6">
              <div className="flex items-start gap-3">
                <Check size={16} className="mt-1 shrink-0 text-mint" />
                <div>
                  <h3 className="font-display text-[18px] font-semibold">{h}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#36363B]">{b}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-[820px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.h2 {...rise} className="text-center text-[36px] leading-[44px] md:text-[48px] md:leading-[56px]">Fair questions</motion.h2>
        <div className="mt-10 grid gap-2">
          {faqs.map(([q, a]) => (
            <details key={q} className="group hr-card p-5 open:shadow-[0_0_0_1px_#18181A]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium">{q}<span className="mono grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#F5F5F6] transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-[14px] leading-relaxed text-[#36363B]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-10 text-center md:px-8">
        <motion.div {...rise} className="hr-shell !rounded-[32px] !p-3">
          <div className="hr-card flex flex-col items-center px-6 py-16">
            <LogoMark size={52} />
            <h2 className="mt-8 max-w-xl text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Try agentic AI on a real job application, <span className="serif">for free</span>.</h2>
            <p className="mt-4 max-w-md text-[14px] text-dim">Download the prompt pack, paste it into the chat you already use, then paste your CV and a job description.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ExtLink href={URLS.promptRelease} className="hr-btn hr-btn-primary hr-btn-lg" testId="link-footer-prompt">Use Free in Any AI Chat <ArrowRight size={15} /></ExtLink>
              <ExtLink href={URLS.repo} className="hr-btn hr-btn-lg" testId="link-footer-github"><Github size={16} /> GitHub Repo</ExtLink>
            </div>
          </div>
        </motion.div>
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-dim">
          <Wordmark size={22} />
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-mint" /> MIT · cited CVs · never invents experience</span>
          <span className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-text" data-testid="link-landing-privacy">Privacy</Link>
            <Link href="/terms" className="hover:text-text" data-testid="link-landing-terms">Terms</Link>
            <ExtLink href={URLS.repo} className="hover:text-text" testId="link-landing-github">GitHub</ExtLink>
          </span>
        </footer>
      </section>
    </div>
  );
}
