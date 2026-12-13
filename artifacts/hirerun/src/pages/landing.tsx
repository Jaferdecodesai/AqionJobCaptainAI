import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Check, CircleHelp, FileCheck2, Globe2, Megaphone, MessageSquareText, ScanSearch, ShieldCheck, Sparkles, X } from "lucide-react";
import { LogoMark, ScoreRing, Wordmark } from "@/components/hr";

const rise = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { type: "spring" as const, stiffness: 240, damping: 30 } };

function Nav() {
  return (
    <header className="hr-glass hr-safe-top fixed inset-x-0 top-0 z-40 border-b border-[#DEDEE2]">
      <div className="mx-auto flex h-14 md:h-16 max-w-[1240px] items-center justify-between px-5 md:px-8">
        <Wordmark />
        <nav className="hidden items-center gap-7 text-[13px] text-dim md:flex">
          <a href="#how" className="hover:text-text">How it works</a>
          <a href="#evidence" className="hover:text-text">The promise</a>
          <a href="#outreach" className="hover:text-text">Outreach</a>
          <a href="#pricing" className="hover:text-text">Pricing</a>
          <a href="#faq" className="hover:text-text">Questions</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/sign-in" className="hr-btn hr-btn-ghost hr-btn-sm" data-testid="link-sign-in">Sign in</Link>
          <Link href="/sign-up" className="hr-btn hr-btn-glow hr-btn-sm max-md:!hidden" data-testid="link-sign-up">Start free setup</Link>
        </div>
      </div>
    </header>
  );
}

function MobileCta() {
  return (
    <div className="hr-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-[#DEDEE2] md:hidden" data-testid="mobile-cta-bar">
      <div className="flex items-center gap-2 px-4 pt-3 pb-3">
        <Link href="/sign-in" className="hr-btn hr-tap shrink-0" data-testid="link-mobile-sign-in">Sign in</Link>
        <Link href="/sign-up" className="hr-btn hr-btn-glow hr-tap flex-1" data-testid="link-mobile-sign-up">Start your job run <ArrowRight size={15} /></Link>
      </div>
    </div>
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
      <div className="absolute -inset-10 rounded-[40px] bg-[radial-gradient(closest-side,#673DE61F,transparent)]" />
      <div className="hr-card relative overflow-hidden p-5 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="eyebrow">Illustrative preview · not live data</div>
            <div className="mt-1 text-[15px] font-medium">Your reviewed shortlist</div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-[#B8F1C9] bg-[#F1F9F3] px-2.5 py-1 text-[11px] text-[#007A49]"><Check size={12} /> Run complete</span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          {[["221", "roles scanned"], ["7", "worth your time"], ["2", "questions for you"]].map(([n, l]) => (
            <div key={l} className="rounded-xl border border-line bg-[#F8F9FA] py-3">
              <div className="mono text-[20px]">{n}</div>
              <div className="text-[10.5px] text-dim">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-2">
          {rows.map((r, i) => (
            <motion.div key={r.c} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.08, type: "spring", stiffness: 300, damping: 30 }} className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-3">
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
        <div className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-[#FFE399] bg-[#FDF6E8] p-3 text-[12px]">
          <CircleHelp size={15} className="mt-0.5 shrink-0 text-sand" />
          <span className="text-[#6B2C00]">Aldar asks for Arabic proficiency. Your CV does not say. <span className="font-medium text-sand">What should I tell them?</span></span>
        </div>
      </div>
    </motion.div>
  );
}

const steps = [
  { t: "Discover", h: "Find", b: "Aqion JobHunter AI reads UAE employers' own career sites for roles in your cities. Choose your schedule; portal connections show their real status in the app.", icon: ScanSearch },
  { t: "09:03", h: "Score", b: "Every requirement is checked against your CV. Must-haves weigh 70%, nice-to-haves 30%. Each match lands in a bucket: apply now, tailor first, stretch or skip.", icon: FileCheck2 },
  { t: "09:05", h: "Prepare", b: "Strong matches get a tailored CV, cover letter and form answers, built only from what you have done. Unknown facts become questions for you.", icon: Sparkles },
  { t: "Coffee", h: "Decide", b: "You approve or skip. Approved roles go to your tracker with the link to apply. Nothing is sent without you.", icon: Check },
];

const faqs = [
  ["Will it ever make things up?", "No. Every line in a tailored CV, cover letter or form answer traces back to your CV, your profile or an answer you gave. When it does not know, the answer is marked No info and you fill it in."],
  ["Does it apply for me?", "It prepares everything and keeps a tracker, but you press submit. You stay in control of every application that carries your name."],
  ["Which cities and portals?", "Dubai, Abu Dhabi, Sharjah and the other emirates you choose. Company career sites are live today. LinkedIn, Indeed, Bayt and Naukrigulf are on the plans and show their real status in Connections as each one opens."],
  ["What counts as an application?", "Each prepared application or outreach email counts toward the 20-a-day limit on your plan. Scanning and scoring do not."],
  ["Can I use more than one CV?", "Yes. Upload a CV per direction, say finance and operations, and Aqion JobHunter AI picks the best one for each role and tracks how each performs."],
];

export default function Landing() {
  return (
    <div className="relative overflow-x-hidden max-md:pb-[calc(env(safe-area-inset-bottom)+88px)]">
      <Nav />
      <MobileCta />

      {/* HERO */}
      <section className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-16 pt-24 md:gap-14 md:px-8 md:pb-24 md:pt-40 lg:grid-cols-[1.1fr_1fr]">
        <div className="pointer-events-none absolute left-[-200px] top-[-100px] h-[600px] w-[600px] rounded-full bg-[radial-gradient(closest-side,#9D99FF33,transparent)]" />
        <div className="relative">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[12px] text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" /> UAE employer discovery · scheduled in Gulf time
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: "spring", stiffness: 220, damping: 28 }} className="text-[40px] leading-[46px] tracking-[-0.02em] md:text-[64px] md:tracking-[-0.005em] md:leading-[72px] xl:text-[80px] xl:leading-[88px]">
            Automate your UAE Job Search using <span className="serif">Agentic AI</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-6 max-w-[540px] text-[16px] leading-[24px] text-[#36363B]">
            Aqion JobHunter AI finds openings on employers’ career sites, matches them to your real CV, and prepares tailored applications. Review your shortlist, prepare with Interview Coach, and share your own Portfolio Vitae. You approve what gets sent.
          </motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-8 flex flex-wrap items-center gap-3 md:mt-9">
            <Link href="/sign-up" className="hr-btn hr-btn-glow hr-btn-lg max-sm:w-full" data-testid="link-hero-sign-up">Start your job run <ArrowRight size={16} /></Link>
            <Link href="/sign-in" className="hr-btn hr-btn-lg max-sm:w-full" data-testid="link-hero-sign-in">I have an account</Link>
          </motion.div>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-dim md:mt-8">
            <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-mint" /> No invented experience</span>
            <span className="flex items-center gap-1.5"><Globe2 size={14} className="text-indigo" /> Dubai · Abu Dhabi · Sharjah</span>
          </div>
        </div>
        <HeroPreview />
      </section>

      {/* PROBLEM */}
      <section className="mx-auto max-w-[1200px] px-5 pb-24 md:px-8">
        <div className="hr-shell !rounded-[32px] !p-3">
          <div className="grid gap-2 md:grid-cols-2">
            <motion.div {...rise} className="rounded-[16px] bg-[#18181A] bg-[radial-gradient(80%_80%_at_0%_100%,#673DE699,transparent_70%)] p-8 text-white md:p-10">
              <div className="eyebrow !text-[#9D9EA4]">Mass-apply</div>
              <h2 className="mt-4 text-[24px] leading-[32px] md:text-[32px] md:leading-[40px]">Hundreds of applications. A handful of replies.</h2>
              <ul className="mt-6 grid gap-2.5 text-[14px] text-[#C6C6CC]">
                {["The same CV sprayed at every listing", "Experience stretched to match keywords", "Recruiters learn to ignore the pattern"].map((t) => <li key={t} className="flex gap-2.5"><X size={15} className="mt-0.5 shrink-0 text-[#FF8381]" />{t}</li>)}
              </ul>
            </motion.div>
            <motion.div {...rise} className="hr-card p-8 md:p-10">
              <div className="eyebrow">Aqion JobHunter AI</div>
              <h2 className="mt-4 text-[24px] leading-[32px] md:text-[32px] md:leading-[40px]">Fewer, better, <span className="serif-mint">all true</span>.</h2>
              <ul className="mt-6 grid gap-2.5 text-[14px]">
                {["Every scored role stays in your list", "Each claim backed by a line in your CV", "Gaps stated plainly, never hidden"].map((t) => <li key={t} className="flex gap-2.5"><Check size={15} className="mt-0.5 shrink-0 text-mint" />{t}</li>)}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">How it works</div>
          <h2 className="mt-4 text-[36px] leading-[44px] md:text-[48px] md:leading-[56px]">Find. Score. Prepare. <span className="serif">You decide.</span></h2>
        </motion.div>
        <div className="hr-shell mt-10 !rounded-[28px] !p-2 md:mt-14 md:!rounded-[32px] md:!p-3">
          <div className="hr-scroll-x flex snap-x snap-mandatory gap-2 overflow-x-auto md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-4" data-testid="steps-carousel">
            {steps.map((s, i) => (
              <motion.div key={s.h} {...rise} transition={{ ...rise.transition, delay: i * 0.07 }} className="hr-card flex min-w-[80%] snap-start flex-col p-6 md:min-w-0">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><s.icon size={17} /></span>
                  <span className="text-[11px] text-dim">{s.t}</span>
                </div>
                <h3 className="mt-8 font-display text-[20px] font-semibold">{s.h}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#36363B]">{s.b}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* EVIDENCE */}
      <section id="evidence" className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-14 md:px-8 md:py-20 lg:grid-cols-2">
        <motion.div {...rise}>
          <div className="eyebrow">Evidence, not vibes</div>
          <h2 className="mt-4 text-[32px] leading-[40px] md:text-[36px] md:leading-[44px]">Every score shows its working.</h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#36363B]">Open any match and see each requirement marked met, partial or gap, with the exact line from your CV that proves it. Adjustments for location, seniority or visa are listed with their points.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {[["Apply now", "80+", "#DCF8E3", "#007A49"], ["Tailor first", "65-79", "#E6E8FF", "#331C74"], ["Stretch", "50-64", "#FFEEC8", "#9B4600"], ["Skip", "<50", "#E9E9EC", "#58585E"]].map(([l, r, bg, fg]) => (
              <span key={l} className="hr-chip" style={{ background: bg, color: fg }}>{l} · {r}</span>
            ))}
          </div>
        </motion.div>
        <motion.div {...rise} className="hr-shell !rounded-[28px]">
          <div className="hr-card p-6">
            <div className="mb-4 flex items-center justify-between"><span className="eyebrow">Score breakdown</span><ScoreRing score={81} size={48} /></div>
            {[
              ["met", "Must", "3+ years in FP&A", "Led monthly forecasting for a 40M AED P&L, 2021 to now."],
              ["met", "Must", "Advanced Excel", "Built the group's driver-based budget model."],
              ["partial", "Nice", "Power BI", "Used Power BI dashboards; did not build them."],
              ["gap", "Nice", "IFRS 17", null],
            ].map(([st, ty, sk, ev]) => (
              <div key={sk} className="flex gap-3 border-t border-line py-3 first:border-t-0">
                <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full" style={{ background: st === "met" ? "#DCF8E3" : st === "partial" ? "#FFEEC8" : "#E6E8FF" }} />
                <div className="min-w-0 text-[13px]">
                  <div><span className="font-medium">{sk}</span> <span className="text-[9.5px] text-dim">{ty}</span></div>
                  <div className="mt-0.5 text-[12px] text-dim">{ev ? `"${ev}"` : "No line in your CV shows this. Aqion JobHunter AI will not claim it."}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* PREP */}
      <section className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">The full pack</div>
          <h2 className="mt-4 text-[36px] leading-[44px] md:text-[48px] md:leading-[56px]">From match to interview, <span className="serif-mint">prepared</span>.</h2>
        </motion.div>
        <div className="mt-12 grid gap-3 md:grid-cols-[1.3fr_1fr]">
          <motion.div {...rise} className="hr-card p-7">
            <FileCheck2 size={20} className="text-pink-deep" />
            <h3 className="mt-5 font-display text-[20px] font-semibold">Tailored CV you can print</h3>
            <p className="mt-2 text-[13.5px] text-[#36363B]">Reordered and reworded for the role, with your contact block, ready to save as PDF. Plus a cover letter, ATS keyword check and form answers labelled by source.</p>
          </motion.div>
          <motion.div {...rise} className="rounded-[18px] bg-mint-soft p-7">
            <MessageSquareText size={20} className="text-[#007A49]" />
            <h3 className="mt-5 font-display text-[20px] font-semibold">Interview prep</h3>
            <p className="mt-2 text-[13.5px] text-[#003D24]">A 30-second intro, talking points from your real work, likely questions and what to ask them.</p>
          </motion.div>
        </div>
      </section>

      {/* OUTREACH */}
      <section id="outreach" className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="grid items-center gap-10 rounded-[32px] bg-[#18181A] bg-[radial-gradient(70%_90%_at_0%_100%,#673DE6cc,transparent_70%)] p-8 text-white md:grid-cols-2 md:p-14">
          <div>
            <div className="eyebrow !text-[#9D99FF]">Outreach</div>
            <h2 className="mt-4 text-[32px] leading-[40px] md:text-[36px] md:leading-[44px]">For jobs that never reach a careers page.</h2>
            <p className="mt-5 text-[14.5px] leading-relaxed text-[#C6C6CC]">Paste a "we are hiring" post and get a fit score out of 100 with a short email or DM. Paste a freelance job and get a 1 to 10 rating with client red flags. A proposal is written either way.</p>
          </div>
          <div className="grid gap-2">
            {[["Hiring post", "Fit 82/100 · email draft ready"], ["Freelance job", "Rated 5/10 · proposal ready"], ["Freelance job", "Rated 8/10 · proposal and call prep"]].map(([a, b]) => (
              <div key={b} className="flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.06] p-4">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo text-white"><Megaphone size={15} /></span>
                <div><div className="text-[10.5px] text-[#9D9EA4]">{a}</div><div className="text-[13.5px]">{b}</div></div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">Planned portal pricing</div>
          <h2 className="mt-4 text-[36px] leading-[44px] md:text-[48px] md:leading-[56px]">Two plans. <span className="serif">Plain AED.</span></h2>
          <p className="mt-4 text-[14px] text-dim">Employer discovery and preparation are available now. These portal plans are not active yet; this page does not take payment. Connections shows which services are live.</p>
        </motion.div>
        <div className="hr-shell mx-auto mt-12 max-w-[880px] !rounded-[32px] !p-3">
          <div className="grid gap-2 md:grid-cols-2">
            {[
              { name: "One portal", price: 50, b: "Pick LinkedIn, Indeed, Bayt or Naukrigulf.", f: ["20 applications a day, emails included", "Scans at 09:00 and 18:00 GST", "Tailored CV, kit and interview prep", "Outreach and CV check"], hi: false },
              { name: "All four", price: 100, b: "LinkedIn, Indeed, Bayt and Naukrigulf together.", f: ["20 applications a day on each portal", "Scans at 09:00 and 18:00 GST", "Tailored CV, kit and interview prep", "Outreach and CV check"], hi: true },
            ].map((p) => (
              <motion.div key={p.name} {...rise} className={p.hi ? "rounded-[16px] bg-indigo p-8 text-white" : "hr-card p-8"}>
                <div className="text-[12px] font-medium">{p.name}</div>
                <div className="mt-4 flex items-baseline gap-2"><span className="font-display text-[48px] leading-none">AED {p.price}</span><span className={p.hi ? "text-[13px] text-white/75" : "text-[13px] text-[#36363B]"}>/ month</span></div>
                <p className={p.hi ? "mt-3 text-[13.5px] text-white/80" : "mt-3 text-[13.5px] text-[#36363B]"}>{p.b}</p>
                <ul className="mt-6 grid gap-2 text-[13.5px]">{p.f.map((x) => <li key={x} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0" />{x}</li>)}</ul>
                <Link href="/sign-up" className={p.hi ? "hr-btn mt-8 w-full !border-white !text-[#331C74]" : "hr-btn hr-btn-primary mt-8 w-full"} data-testid={`link-pricing-${p.price}`}>Start free setup</Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-[820px] px-5 py-14 md:px-8 md:py-20">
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

      {/* CTA */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-10 text-center md:px-8">
        <motion.div {...rise} className="hr-shell !rounded-[32px] !p-3">
          <div className="hr-card flex flex-col items-center px-6 py-16">
            <LogoMark size={52} />
            <h2 className="mt-8 max-w-xl text-[36px] leading-[44px] md:text-[48px] md:leading-[56px]">Prepare for <span className="serif">your next opportunity</span>.</h2>
            <p className="mt-4 max-w-md text-[14px] text-dim">Set up takes about five minutes: upload your CV, choose your cities and plan.</p>
            <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-lg mt-8" data-testid="link-footer-sign-up">Start your hunt <ArrowRight size={15} /></Link>
          </div>
        </motion.div>
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-dim">
          <Wordmark size={22} />
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-mint" /> Never invents experience</span>
          <span className="flex items-center gap-4"><Link href="/privacy" className="hover:text-text" data-testid="link-landing-privacy">Privacy</Link><Link href="/terms" className="hover:text-text" data-testid="link-landing-terms">Terms</Link><span>Made for the UAE · GST UTC+4</span></span>
        </footer>
      </section>
    </div>
  );
}
