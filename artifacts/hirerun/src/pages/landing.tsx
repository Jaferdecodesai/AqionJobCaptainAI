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
  repo: "https://github.com/Jaferdecodesai/jobcaptain-mcp",
  promptRelease: "https://github.com/Jaferdecodesai/jobcaptain-mcp/releases/download/v0.2.0/JOBCAPTAIN-PROMPT.md",
  promptRaw: "https://raw.githubusercontent.com/Jaferdecodesai/jobcaptain-mcp/main/skills/jobcaptain/JOBCAPTAIN-PROMPT.md",
  skillZip: "https://github.com/Jaferdecodesai/jobcaptain-mcp/releases/download/v0.2.0/jobcaptain-skill.zip",
  skillFolder: "https://github.com/Jaferdecodesai/jobcaptain-mcp/tree/main/skills/jobcaptain",
  release: "https://github.com/Jaferdecodesai/jobcaptain-mcp/releases/tag/v0.2.0",
} as const;

const CLONE = "git clone https://github.com/Jaferdecodesai/jobcaptain-mcp";
const NPX = "npx -y github:Jaferdecodesai/jobcaptain-mcp";
const MCP_BUILD = `git clone https://github.com/Jaferdecodesai/jobcaptain-mcp
cd jobcaptain-mcp
npm ci
npm run build
node dist/cli.js init --client all --scope user
node dist/index.js`;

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

const MATRIX: { cap: string; skill: string; mcp: string }[] = [
  { cap: "Job capture from pasted text or a hiring post", skill: "Yes", mcp: "Yes, plus ingest_job" },
  { cap: "Fit score 0–100 and gap list", skill: "Yes, prompt-guided", mcp: "Yes, score_job" },
  { cap: "Truthful CV tailoring with source-line citations", skill: "Yes, prompt-guided", mcp: "Yes, and check_claims blocks unsupported claims" },
  { cap: "Portal answers", skill: "Yes; Yes/No, legal, visa, and salary always go to you", mcp: "Yes; the same questions return in needs_user" },
  { cap: "Email draft", skill: "Yes; you copy it", mcp: "Yes; commit writes a local .md and .eml" },
  { cap: "Paste-ready LinkedIn DM", skill: "Yes; you send it", mcp: "Yes; draft_linkedin_message" },
  { cap: "Tracker", skill: "Copyable Markdown or CSV table", mcp: "Persistent tracker/tracker.json" },
  { cap: "Public ATS board polling", skill: "No", mcp: "Yes: Greenhouse, Lever, Ashby, SmartRecruiters" },
  { cap: "Programmatic claim-check blocking", skill: "No", mcp: "Yes" },
  { cap: "RFC 8785 SHA-256 single-use approvals and audit.jsonl", skill: "No", mcp: "Yes" },
  { cap: "Local .docx and .pdf CV files", skill: "No", mcp: "Yes" },
  { cap: "Persistent ~/.jobcaptain/ disk state", skill: "No", mcp: "Yes" },
];

const faqs = [
  ["Is JobCaptain AI free?", "Yes. The Skill and the local MCP server are MIT open source. There is no subscription, no paid plan, and no account on this site to start using them."],
  ["Do I need Node.js, npm, or an API key?", "The free Skill path needs none of those. Paste or upload JOBCAPTAIN-PROMPT.md into the AI chat you already use, then paste your master CV and a job description. The optional local MCP server needs Node.js 20 or newer."],
  ["Which AI tools work?", "The zero-config Skill is built for ChatGPT Free, Claude Free, Gemini Free, Copilot Free, Cursor Free, Windsurf Free, Codex CLI, Gemini CLI, Perplexity, and local LLMs. Skill-capable tools can also load skills/jobcaptain/ or the v0.2.0 zip."],
  ["Will it invent experience?", "The Skill is instructed never to invent experience, skills, years, certifications, employers, or visa facts. Every tailored bullet cites the master CV line it came from. The local MCP adds check_claims, which blocks unsupported claims before a tailored CV or email draft is written."],
  ["Does it apply or send messages for me?", "JobCaptain prepares drafts and stops. It does not send email, submit forms, or message anyone. You copy the draft and send it yourself."],
  ["Does it automate LinkedIn?", "LinkedIn stays manual. JobCaptain does not log in, read cookies, drive a browser, scrape, or fetch linkedin.com or lnkd.in. If you want outreach, it returns paste-ready text and a profile link for you to use."],
  ["What happens with visa, salary, or Yes/No questions?", "Those questions, plus legal, sponsorship, and anything the CV cannot answer, always come back to you. A suggestion is not treated as an answer."],
  ["What does the optional MCP add?", "Keyless polling of public Greenhouse, Lever, Ashby, and SmartRecruiters boards; programmatic claim blocking; RFC 8785 SHA-256 single-use approvals with audit.jsonl; local .docx and .pdf CV files; and persistent state under ~/.jobcaptain/."],
  ["Where does my CV go?", "In Skill mode, the CV and job description stay in the AI chat you chose. That chat provider processes the text under its own terms. In MCP mode, profiles, CVs, and the tracker stay on your machine under ~/.jobcaptain/. JobCaptain itself does not phone home."],
  ["Is this a paid UAE portal product?", "This public site describes the free JobCaptain Skill and local MCP. There is no monthly plan, no portal subscription, and no application-per-day billing."],
];

const NAV_LINKS = [
  ["#why-free", "Why free"],
  ["#modes", "Two ways"],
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
    "Free, MIT-licensed agentic AI for job applications. Use the JobCaptain Skill in any AI chat, or add the optional local MCP. Drafts only. Zero subscription.",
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
            <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Free Skill + optional local MCP · MIT · v0.2.0
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: "spring", stiffness: 220, damping: 28 }} className="text-[36px] leading-[42px] tracking-[-0.02em] md:text-[56px] md:tracking-[-0.005em] md:leading-[64px] xl:text-[68px] xl:leading-[76px]">
            Free agentic AI for job applications, <span className="serif">in the chat you already use</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-6 max-w-[560px] text-[16px] leading-[24px] text-[#36363B]">
            JobCaptain AI is a free way to feel real agentic AI do time-saving work — the kind of work tools like Grok Bot, Dots, or Duet do — inside ChatGPT, Claude, Gemini, Copilot, Cursor, and other chats. Zero subscription. Zero setup. Paste a master CV and a job description. It scores fit, drafts a truthful application, and stops before anything is sent.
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
            <ExtLink href={URLS.release} className="underline hover:text-text" testId="link-hero-release">v0.2.0 release</ExtLink>.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-dim md:mt-8">
            <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-mint" /> Never invents experience</span>
            <span className="flex items-center gap-1.5"><Sparkles size={14} className="text-indigo" /> Works on free-tier chats</span>
            <span className="flex items-center gap-1.5"><FileCheck2 size={14} className="text-indigo" /> Drafts only</span>
          </div>
        </div>
        <HeroPreview />
      </section>

      <section id="why-free" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 pb-24 md:px-8">
        <motion.div {...rise} className="hr-shell !rounded-[32px] !p-3">
          <div className="rounded-[20px] bg-[#18181A] bg-[radial-gradient(80%_80%_at_0%_100%,#673DE699,transparent_70%)] p-8 text-white md:p-12">
            <div className="eyebrow !text-[#9D9EA4]">Founder’s note · Jafer Mohammed</div>
            <h2 className="mt-4 max-w-3xl text-[28px] leading-[36px] md:text-[40px] md:leading-[48px]">Why JobCaptain is free</h2>
            <div className="mt-6 grid max-w-3xl gap-4 text-[15px] leading-7 text-[#C6C6CC]">
              <p>We first planned to sell JobCaptain as a subscription, around AED 50 to AED 100 a month. That was the familiar software path: package the agent, put it behind a plan, and charge for the time it saves.</p>
              <p>We changed course. Until ordinary people actually feel agentic AI saving them time in their own lives, most will not spend the hours it takes to explore AGI, or to understand why it matters for humanity. A paywall would keep that first experience inside a small group of people who already pay for AI tools.</p>
              <p>JobCaptain AI is free and MIT open source so anyone can try real agentic work today: paste a CV, paste a job, watch the agent score, cite, draft, and then stop for your decision. If that first run saves you an hour, you have felt what this technology is for.</p>
            </div>
          </div>
        </motion.div>
      </section>

      <section id="modes" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">Two ways to run JobCaptain</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Start with the Skill. Add the MCP when you want enforcement.</h2>
        </motion.div>
        <div className="mt-10 grid gap-3 lg:grid-cols-2">
          <motion.div {...rise} className="hr-card p-7 md:p-8">
            <div className="eyebrow">Mode 1 · Free tier, zero setup</div>
            <h3 className="mt-3 font-display text-[24px] font-semibold">Universal zero-config Skill</h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#36363B]">Paste or upload <span className="mono text-[13px]">JOBCAPTAIN-PROMPT.md</span>, then paste your master CV and a job description. No Node.js, no npm, no paid plan, no API keys.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {FREE_TOOLS.map((t) => <span key={t} className="hr-chip">{t}</span>)}
            </div>
          </motion.div>
          <motion.div {...rise} className="rounded-[18px] bg-[#18181A] p-7 text-white md:p-8">
            <div className="eyebrow !text-[#9D99FF]">Mode 2 · Optional</div>
            <h3 className="mt-3 font-display text-[24px] font-semibold">Local MCP server</h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#C6C6CC]"><span className="mono text-[13px] text-white">jobcaptain-mcp</span> adds keyless public ATS board polling for Greenhouse, Lever, Ashby, and SmartRecruiters; programmatic claim-check blocking; RFC 8785 SHA-256 single-use approvals and <span className="mono text-[13px] text-white">audit.jsonl</span>; local <span className="mono text-[13px] text-white">.docx</span> / <span className="mono text-[13px] text-white">.pdf</span> CV rendering; and persistent <span className="mono text-[13px] text-white">~/.jobcaptain/</span> disk state.</p>
            <p className="mt-4 text-[13px] text-[#9D9EA4]">Needs Node.js 20 or newer. Still drafts-only. Still no LinkedIn fetching.</p>
          </motion.div>
        </div>

        <motion.div {...rise} className="mt-10">
          <h3 className="text-[22px] md:text-[28px]">Free-Tier Skill vs. Local MCP</h3>
          <p className="mt-2 max-w-2xl text-[14px] text-dim">Both modes prepare the application and stop. The Skill is prompt-guided. The local server adds programmatic checks, files, and board polling.</p>
          <div className="hr-card mt-6 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-[#F8F9FA] text-[12px] text-dim">
                  <th className="px-4 py-3 font-medium">Capability</th>
                  <th className="px-4 py-3 font-medium">Free-tier Skill</th>
                  <th className="px-4 py-3 font-medium">Local jobcaptain-mcp</th>
                </tr>
              </thead>
              <tbody>
                {MATRIX.map((row) => (
                  <tr key={row.cap} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3 font-medium">{row.cap}</td>
                    <td className="px-4 py-3 text-[#36363B]">{row.skill}</td>
                    <td className="px-4 py-3 text-[#36363B]">{row.mcp}</td>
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
            </TabsList>
            <TabsContent value="web" className="mt-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><MessageSquareText size={17} /></span>
                <div>
                  <h3 className="font-display text-[20px] font-semibold">ChatGPT, Claude, Gemini, Copilot, Perplexity</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Download or open the prompt pack, paste or upload it once, then paste your master CV and the job description or hiring post.</p>
                </div>
              </div>
              <ol className="mt-5 grid gap-2 text-[14px] text-[#36363B]">
                <li>1. Get <span className="mono text-[13px]">JOBCAPTAIN-PROMPT.md</span> from the v0.2.0 release or the raw GitHub file.</li>
                <li>2. Paste or upload that file into the chat.</li>
                <li>3. Paste your master CV and the job text. If you only have a LinkedIn URL, paste the job text yourself.</li>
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
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Download the v0.2.0 skill zip, or clone the repo and copy <span className="mono text-[13px]">skills/jobcaptain/</span> into the client’s skill folder.</p>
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
                  <p className="mt-2 text-[14px] leading-relaxed text-[#36363B]">Clone and build from GitHub, or run the GitHub package with npx. An npm registry install is optional and depends on the package being published.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3">
                <CodeBlock code={CLONE} testId="copy-clone-mcp" />
                <CodeBlock code={NPX} testId="copy-npx-mcp" />
                <CodeBlock code={MCP_BUILD} testId="copy-mcp-build" />
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </section>

      <section id="how" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">How it works</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[48px] md:leading-[56px]">Score. Cite. Draft. <span className="serif">You decide.</span></h2>
        </motion.div>
        <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[
            { h: "Paste", b: "Give the chat your master CV and the job description or hiring post. LinkedIn URLs are not fetched; paste the text." },
            { h: "Score", b: "Fit is scored from 0 to 100. Must-haves weigh 70%, nice-to-haves 30%. Each match cites a CV line. Gaps are listed." },
            { h: "Draft", b: "A tailored CV, portal answers, and an email or LinkedIn note are prepared from cited facts only." },
            { h: "You send", b: "JobCaptain stops. You copy the drafts, answer sensitive questions, and submit or message people yourself." },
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
            ["Tailored CV bullets cite the master CV", "The Skill selects and rephrases. Each bullet carries the source line. Unsupported sentences are removed."],
            ["Sensitive questions stay with you", "Yes/No, legal, visa, sponsorship, salary, and unknown portal questions always escalate. The answer is left blank."],
            ["Drafts only", "JobCaptain never sends email or submits a form. You copy the draft and send it yourself."],
            ["LinkedIn stays manual", "There is no LinkedIn automation and no URL fetching. You get paste-ready DM text and a profile link."],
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
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-mint" /> MIT · drafts only · never invents experience</span>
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
