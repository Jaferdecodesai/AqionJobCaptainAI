import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Check, CircleHelp, FileText, Globe2, Mail, ScanSearch, ShieldCheck, Sparkles, X } from "lucide-react";
import { LogoMark, ScoreRing, Wordmark } from "@/components/hr";

const rise = { initial: { opacity: 0, y: 14 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { type: "spring" as const, stiffness: 260, damping: 30 } };

function Nav() {
  return (
    <header className="hr-glass fixed inset-x-0 top-0 z-40 border-b border-white/5">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 md:px-8">
        <Wordmark />
        <nav className="hidden items-center gap-7 text-[13px] text-dim md:flex">
          <a href="#how" className="hover:text-text">How it works</a>
          <a href="#truth" className="hover:text-text">The promise</a>
          <a href="#pricing" className="hover:text-text">Pricing</a>
          <a href="#faq" className="hover:text-text">Questions</a>
          <Link href="/pitch" className="hover:text-text" data-testid="link-nav-pitch">Pitch deck</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/pitch" className="hr-btn hr-btn-ghost hr-btn-sm md:hidden" data-testid="link-nav-pitch-mobile">Pitch</Link>
          <Link href="/sign-in" className="hr-btn hr-btn-ghost hr-btn-sm" data-testid="link-sign-in">Sign in</Link>
          <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-sm" data-testid="link-sign-up">Start free setup</Link>
        </div>
      </div>
    </header>
  );
}

function HeroPreview() {
  const rows = [
    { c: "Tamara", t: "Senior Product Analyst", l: "Dubai · Hybrid", s: 86 },
    { c: "Careem", t: "Growth Marketing Lead", l: "Dubai · On-site", s: 78 },
    { c: "Aldar", t: "Finance Business Partner", l: "Abu Dhabi · On-site", s: 71 },
  ];
  return (
    <motion.div initial={{ opacity: 0, y: 24, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 24, delay: 0.15 }} className="relative">
      <div className="absolute -inset-10 rounded-[40px] bg-[radial-gradient(closest-side,#6E6BFF26,transparent)]" />
      <div className="hr-card relative overflow-hidden p-5 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="eyebrow">This morning · 09:00 GST</div>
            <div className="mt-1 text-[15px] font-medium">While you slept</div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-[#244236] bg-[#14231D] px-2.5 py-1 text-[11px] text-mint"><Check size={12} /> Run complete</span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          {[["221", "roles scanned"], ["7", "worth your time"], ["2", "questions for you"]].map(([n, l]) => (
            <div key={l} className="rounded-xl border border-line bg-[#10121A] py-3">
              <div className="mono text-[20px]">{n}</div>
              <div className="text-[10.5px] text-dim">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-2">
          {rows.map((r, i) => (
            <motion.div key={r.c} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.08, type: "spring", stiffness: 300, damping: 30 }} className="flex items-center gap-3 rounded-[14px] border border-line bg-[#12141C] p-3">
              <ScoreRing score={r.s} size={40} stroke={3} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{r.t}</div>
                <div className="truncate text-[11px] text-dim">{r.c} · {r.l}</div>
              </div>
              <span className="hidden rounded-lg border border-line px-2 py-1 text-[11px] text-dim sm:block">Skip</span>
              <span className="rounded-lg bg-indigo px-2.5 py-1 text-[11px] text-white">Approve</span>
            </motion.div>
          ))}
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-[#3C3326] bg-[#1E1A15] p-3 text-[12px]">
          <CircleHelp size={15} className="mt-0.5 shrink-0 text-sand" />
          <span className="text-[#D9CDBB]">Aldar asks for Arabic proficiency. Your CV does not say. <span className="text-sand">What should I tell them?</span></span>
        </div>
      </div>
    </motion.div>
  );
}

const steps = [
  { t: "09:00", h: "It reads the source, not the noise", b: "Twice a day, the agent goes straight to UAE employers' own career sites (Greenhouse, Lever, Ashby) and pulls every opening in Dubai, Abu Dhabi and Sharjah.", icon: ScanSearch },
  { t: "09:04", h: "It scores each role against your CV", b: "A plain score out of 100, the strengths that make you a fit, and the gaps it will not paper over. Below your threshold? You never see it.", icon: FileText },
  { t: "09:07", h: "It writes, but only what is true", b: "A tailored summary, highlights and a short cover note built from your real experience. If a form needs a fact it cannot know, it asks you.", icon: Sparkles },
  { t: "Your coffee", h: "You approve or skip", b: "Open HireRun, glance through the shortlist, approve what is worth it. Approved roles go into your tracker with the link to apply.", icon: Check },
];

export default function Landing() {
  return (
    <div className="relative overflow-x-hidden">
      <Nav />
      {/* HERO */}
      <section className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-5 pb-24 pt-32 md:px-8 md:pt-40 lg:grid-cols-[1.1fr_1fr]">
        <div className="pointer-events-none absolute left-[-200px] top-[-100px] h-[600px] w-[600px] rounded-full bg-[radial-gradient(closest-side,#E8C9A012,transparent)]" />
        <div className="relative">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Scanning UAE career sites at 09:00 and 18:00 Gulf time
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: "spring", stiffness: 220, damping: 28 }} className="text-[46px] font-medium leading-[1.02] tracking-[-0.05em] md:text-[72px]">
            A recruiter who works <span className="serif text-sand">overnight</span>, and never lies for you.
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-7 max-w-[520px] text-[16px] leading-relaxed text-[#B4B9C8]">
            HireRun finds real openings at UAE companies, scores each one against your CV and prepares honest, tailored material. You wake up to a short list. Approve, skip, get on with your day.
          </motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-lg" data-testid="link-hero-sign-up">Start your job run <ArrowRight size={16} /></Link>
            <Link href="/sign-in" className="hr-btn hr-btn-lg" data-testid="link-hero-sign-in">I have an account</Link>
          </motion.div>
          <div className="mt-8 flex items-center gap-5 text-[12px] text-dim">
            <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-mint" /> No invented experience</span>
            <span className="flex items-center gap-1.5"><Globe2 size={14} className="text-indigo-soft" /> Dubai · Abu Dhabi · Sharjah</span>
          </div>
        </div>
        <HeroPreview />
      </section>

      {/* MASS-APPLY CONTRAST */}
      <section className="border-y border-line bg-[#0D0F15]">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 md:grid-cols-[1fr_1.4fr] md:px-8">
          <motion.div {...rise}>
            <div className="eyebrow">The problem</div>
            <h2 className="mt-4 text-[34px] font-medium leading-tight tracking-[-0.035em] md:text-[42px]">
              Two hundred applications. <span className="serif text-sand">Four replies.</span>
            </h2>
          </motion.div>
          <motion.div {...rise} className="grid gap-4 text-[14.5px] leading-relaxed text-[#B4B9C8] sm:grid-cols-2">
            <p>Mass-apply bots spray the same CV at every listing, stretch your experience to match keywords, and leave recruiters in Dubai and Abu Dhabi quietly blacklisting the pattern.</p>
            <p>HireRun does the opposite. Fewer, better applications. Each one grounded in what you have actually done, aimed at roles you would actually take.</p>
          </motion.div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="mx-auto max-w-[1240px] px-5 py-24 md:px-8">
        <motion.div {...rise} className="max-w-xl">
          <div className="eyebrow">How a run unfolds</div>
          <h2 className="mt-4 text-[34px] font-medium leading-tight tracking-[-0.035em] md:text-[44px]">Seven minutes of work, done before you are awake.</h2>
        </motion.div>
        <div className="relative mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <motion.div key={s.h} {...rise} transition={{ ...rise.transition, delay: i * 0.06 }} className="hr-card flex flex-col p-6">
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#232239] text-indigo-soft"><s.icon size={18} /></span>
                <span className="mono text-[12px] text-sand">{s.t}</span>
              </div>
              <h3 className="mt-6 text-[16px] font-medium tracking-[-0.01em]">{s.h}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-dim">{s.b}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TRUTH */}
      <section id="truth" className="relative mx-auto max-w-[1240px] px-5 pb-24 md:px-8">
        <div className="hr-card grid overflow-hidden md:grid-cols-[1.1fr_1fr]">
          <motion.div {...rise} className="p-8 md:p-12">
            <ShieldCheck className="text-mint" size={28} />
            <h2 className="mt-6 text-[34px] font-medium leading-[1.1] tracking-[-0.035em] md:text-[46px]">
              The truthful promise.
            </h2>
            <p className="serif mt-3 text-[24px] text-sand md:text-[28px]">If it is not in your CV and you did not tell us, we do not say it.</p>
            <p className="mt-6 max-w-md text-[14px] leading-relaxed text-dim">
              Every highlight in a tailored application traces back to a line in your CV or an answer you gave. When a form asks about your visa, your notice period or your Arabic, the agent stops and asks you. Once.
            </p>
          </motion.div>
          <div className="grid gap-px border-t border-line bg-line md:border-l md:border-t-0">
            {[
              [true, "Led a team of 6 analysts at a Dubai retailer", "From your CV, page 1"],
              [true, "Notice period: 30 days", "From your answers bank"],
              [false, "Fluent in Arabic", "Not in your CV. Asked you instead."],
              [false, "10+ years in fintech", "You have 7. We wrote 7."],
            ].map(([ok, line, src], i) => (
              <motion.div key={i} {...rise} transition={{ ...rise.transition, delay: i * 0.05 }} className="flex items-start gap-3 bg-surface p-6">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${ok ? "bg-mint/15 text-mint" : "bg-rose/15 text-rose"}`}>{ok ? <Check size={13} /> : <X size={13} />}</span>
                <div>
                  <div className={`text-[14px] ${ok ? "" : "text-dim line-through decoration-rose/60"}`}>{line as string}</div>
                  <div className="mt-1 text-[12px] text-dim">{src as string}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* MORNING BENTO */}
      <section className="mx-auto max-w-[1240px] px-5 pb-24 md:px-8">
        <motion.div {...rise} className="mb-10 max-w-xl">
          <div className="eyebrow">What you open each morning</div>
          <h2 className="mt-4 text-[34px] font-medium leading-tight tracking-[-0.035em] md:text-[44px]">One screen. What it did, what it needs.</h2>
        </motion.div>
        <div className="grid gap-4 md:grid-cols-3">
          <motion.div {...rise} className="hr-card relative overflow-hidden p-7 md:col-span-2" style={{ background: "linear-gradient(120deg,#1D202D,#181A26 60%,#202035)" }}>
            <div className="text-[13px] text-[#C4C8D4]">Interviews this month</div>
            <div className="mt-2 flex items-end gap-6">
              <span className="serif text-[120px] leading-[0.9] text-sand md:text-[150px]">3</span>
              <p className="mb-5 max-w-[200px] text-[13px] text-dim">The number that matters. Not applications sent: conversations started.</p>
            </div>
          </motion.div>
          <motion.div {...rise} className="hr-card p-7">
            <div className="text-[13px] text-[#C4C8D4]">Next run</div>
            <div className="mono mt-5 text-[40px] tracking-[-0.04em]">18:00</div>
            <p className="mt-1 text-[12px] text-dim">Gulf Standard Time · or run it now</p>
          </motion.div>
          <motion.div {...rise} className="hr-card p-7">
            <div className="text-[13px] text-[#C4C8D4]">Awaiting approval</div>
            <div className="mono mt-5 text-[40px] text-indigo-soft">07</div>
            <p className="mt-1 text-[12px] text-dim">Matched, scored, prepared.</p>
          </motion.div>
          <motion.div {...rise} className="hr-card p-7">
            <div className="text-[13px] text-[#C4C8D4]">Questions for you</div>
            <div className="mono mt-5 text-[40px] text-sand">02</div>
            <p className="mt-1 text-[12px] text-dim">We would rather ask than assume.</p>
          </motion.div>
          <motion.div {...rise} className="hr-card p-7">
            <div className="text-[13px] text-[#C4C8D4]">Employers tracked</div>
            <div className="mono mt-5 text-[40px]">140+</div>
            <p className="mt-1 text-[12px] text-dim">UAE companies, straight from their career pages.</p>
          </motion.div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t border-line bg-[#0D0F15]">
        <div className="mx-auto max-w-[1240px] px-5 py-24 md:px-8">
          <motion.div {...rise} className="max-w-xl">
            <div className="eyebrow">Pricing in dirhams</div>
            <h2 className="mt-4 text-[34px] font-medium leading-tight tracking-[-0.035em] md:text-[44px]">Less than a business lunch in DIFC.</h2>
          </motion.div>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {[
              { name: "One portal", price: "50", tag: "Focused", body: "Pick one of Indeed, Naukrigulf or Bayt.", feats: ["20 applications a day, emails included", "UAE company career sites, twice daily", "Up to 3 CV versions", "Answers bank and tracker"], cta: "Choose one portal" },
              { name: "All portals", price: "100", tag: "Most reach", body: "Indeed, Naukrigulf, Bayt and LinkedIn.", feats: ["20 applications a day on each portal", "Everything in One portal", "LinkedIn included", "Priority on new channels"], cta: "Go all in", hot: true },
            ].map((p) => (
              <motion.div key={p.name} {...rise} className={`hr-card relative flex flex-col p-8 ${p.hot ? "!border-[#3E3B6E]" : ""}`} style={p.hot ? { background: "linear-gradient(160deg,#1C1B30,#151821 55%)" } : undefined}>
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-medium">{p.name}</span>
                  <span className={`hr-chip ${p.hot ? "!border-indigo/50 !text-indigo-soft" : ""}`}>{p.tag}</span>
                </div>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-[13px] text-dim">AED</span>
                  <span className="mono text-[56px] leading-none tracking-[-0.04em]">{p.price}</span>
                  <span className="text-[13px] text-dim">/ month</span>
                </div>
                <p className="mt-3 text-[13px] text-dim">{p.body}</p>
                <ul className="mt-6 grid gap-2.5 text-[13.5px]">
                  {p.feats.map((f) => (
                    <li key={f} className="flex items-center gap-2.5"><Check size={14} className="text-mint" /> {f}</li>
                  ))}
                </ul>
                <Link href="/sign-up" className={`hr-btn mt-8 ${p.hot ? "hr-btn-primary" : ""}`} data-testid={`link-pricing-${p.price}`}>{p.cta}</Link>
              </motion.div>
            ))}
          </div>
          <motion.div {...rise} className="mt-6 flex items-start gap-3 rounded-[16px] border border-[#3C3326] bg-[#1A1712] p-5 text-[13px] text-[#D9CDBB]">
            <Mail size={16} className="mt-0.5 shrink-0 text-sand" />
            <p><span className="text-sand">Rolling out in stages.</span> Today the agent scans UAE company career sites directly. Portal connections and payments switch on stage by stage; you can pick your plan now and nothing is charged until it is live.</p>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-[900px] px-5 py-24 md:px-8">
        <motion.h2 {...rise} className="text-[34px] font-medium tracking-[-0.035em] md:text-[40px]">Fair questions.</motion.h2>
        <div className="mt-10 grid gap-px overflow-hidden rounded-[20px] border border-line bg-line">
          {[
            ["Does it submit applications for me?", "Not yet. In this release you approve a role, then apply on the company site using the link and mark it submitted. Automatic submission comes next, and it will still only send what you approved."],
            ["Where do the jobs come from?", "Directly from UAE employers' own career sites, the ones running on Greenhouse, Lever and Ashby. No scraped duplicates, no expired reposts."],
            ["What if I am outside the UAE or on a visit visa?", "Tell the agent your visa status once. It will say exactly that on forms, and will flag roles that require existing residency."],
            ["Can it make my CV look stronger?", "It can make it clearer and better aimed. It will not add years, titles, languages or tools you do not have. That is the whole point."],
          ].map(([q, a]) => (
            <details key={q} className="group bg-surface p-6 open:bg-[#171A24]">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-medium">
                {q}
                <span className="text-dim transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[13.5px] leading-relaxed text-dim">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1240px] px-5 pb-16 md:px-8">
        <motion.div {...rise} className="hr-card relative overflow-hidden px-8 py-16 text-center md:py-24" style={{ background: "radial-gradient(120% 120% at 50% 0%,#24224A 0%,#151821 55%)" }}>
          <LogoMark size={44} className="mx-auto" />
          <h2 className="mx-auto mt-6 max-w-2xl text-[36px] font-medium leading-[1.08] tracking-[-0.04em] md:text-[54px]">
            Tomorrow at 09:00, <span className="serif text-sand">someone is already looking.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[14px] text-dim">Five minutes of setup. Upload your CV, set your targets, and the first run starts straight away.</p>
          <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-lg mt-9" data-testid="link-footer-sign-up">Start your job run <ArrowRight size={16} /></Link>
        </motion.div>
        <footer className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line pt-8 text-[12px] text-dim md:flex-row">
          <Wordmark />
          <span>Made for job seekers in Dubai, Abu Dhabi and Sharjah. Times in Gulf Standard Time.</span>
        </footer>
      </section>
    </div>
  );
}
