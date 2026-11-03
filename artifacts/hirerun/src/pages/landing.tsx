import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Check, CircleHelp, FileCheck2, Megaphone, MessageSquareText, ScanSearch, ShieldCheck, Sparkles, X } from "lucide-react";
import { LogoMark, ScoreRing, Wordmark } from "@/components/hr";

const rise = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { type: "spring" as const, stiffness: 240, damping: 30 } };

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 md:px-5">
      <div className="hr-glass mx-auto flex h-[56px] max-w-[1200px] items-center justify-between rounded-full border border-[#E6E5E2] pl-4 pr-2 shadow-[0_6px_24px_-16px_rgba(22,22,22,.3)]">
        <Wordmark size={26} />
        <nav className="mono hidden items-center gap-6 text-[11.5px] uppercase tracking-[0.05em] text-[#5F5D5A] md:flex">
          <a href="#how" className="hover:text-text">How it works</a>
          <a href="#evidence" className="hover:text-text">Evidence</a>
          <a href="#outreach" className="hover:text-text">Outreach</a>
          <a href="#pricing" className="hover:text-text">Pricing</a>
          <a href="#faq" className="hover:text-text">FAQ</a>
        </nav>
        <div className="flex items-center gap-1.5">
          <Link href="/sign-in" className="hr-btn hr-btn-ghost hr-btn-sm" data-testid="link-sign-in">Sign in</Link>
          <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-sm" data-testid="link-sign-up">Get started</Link>
        </div>
      </div>
    </header>
  );
}

function HeroPreview() {
  const rows = [
    { c: "Fintech, Dubai", t: "Senior Product Analyst", s: 86, b: "Apply now", bg: "#D3E9DE", fg: "#1E5C42", m: "5/5" },
    { c: "Ride-hailing, Dubai", t: "Growth Marketing Lead", s: 74, b: "Tailor first", bg: "#FFE4EA", fg: "#8E2C49", m: "4/5" },
    { c: "Developer, Abu Dhabi", t: "Finance Business Partner", s: 58, b: "Stretch", bg: "#F6E9CF", fg: "#7A4E0E", m: "3/5" },
  ];
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 140, damping: 24, delay: 0.25 }} className="hr-shell mx-auto mt-16 max-w-[960px] !rounded-[32px] !p-3">
      <div className="grid gap-2 md:grid-cols-[1.4fr_1fr]">
        <div className="hr-card p-5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Approvals · this morning</span>
            <span className="hr-chip !bg-mint-soft !text-[#1E5C42]"><Check size={11} /> Scan done 09:06</span>
          </div>
          <div className="mt-4 grid gap-2">
            {rows.map((r, i) => (
              <motion.div key={r.t} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1, type: "spring", stiffness: 300, damping: 30 }} className="flex items-center gap-3 rounded-[14px] bg-[#F5F5F3] p-3">
                <ScoreRing score={r.s} size={42} stroke={3} />
                <div className="min-w-0 flex-1 text-left">
                  <div className="truncate text-[13px] font-medium">{r.t}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-dim">
                    <span className="hr-chip !py-0 !text-[9.5px]" style={{ background: r.bg, color: r.fg }}>{r.b}</span>
                    <span className="truncate">{r.c} · {r.m} must</span>
                  </div>
                </div>
                <span className="mono hidden rounded-full bg-pink px-3 py-1 text-[10px] uppercase sm:block">Approve</span>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <div className="hr-card p-5 text-left">
            <span className="eyebrow">Evidence · must-have</span>
            <div className="mt-3 text-[13px] font-medium">SQL for product analytics</div>
            <div className="mt-2 rounded-[10px] border-l-2 border-mint bg-[#F3F8F5] px-3 py-2 text-[12px] text-[#2E3A34]">"Built the weekly retention model in SQL and Looker for 3 markets."</div>
          </div>
          <div className="hr-card flex items-start gap-3 p-5 text-left">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pink-soft text-pink-deep"><CircleHelp size={15} /></span>
            <div className="text-[12.5px]">The form asks for Arabic proficiency. Your CV does not say. <span className="font-medium text-pink-deep">What should I tell them?</span></div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const steps = [
  { t: "09:00", h: "Find", b: "Twice a day HireHunt reads UAE employers' own career sites for roles in your cities. Job portals are added as each connection goes live.", icon: ScanSearch },
  { t: "09:03", h: "Score", b: "Every requirement is checked against your CV. Must-haves weigh 70%, nice-to-haves 30%. Each match lands in a bucket: apply now, tailor first, stretch or skip.", icon: FileCheck2 },
  { t: "09:05", h: "Prepare", b: "Strong matches get a tailored CV, cover letter and form answers, built only from what you have done. Unknown facts become questions for you.", icon: Sparkles },
  { t: "Coffee", h: "Decide", b: "You approve or skip. Approved roles go to your tracker with the link to apply. Nothing is sent without you.", icon: Check },
];

const faqs = [
  ["Will it ever make things up?", "No. Every line in a tailored CV, cover letter or form answer traces back to your CV, your profile or an answer you gave. When it does not know, the answer is marked No info and you fill it in."],
  ["Does it apply for me?", "It prepares everything and keeps a tracker, but you press submit. You stay in control of every application that carries your name."],
  ["Which cities and portals?", "Dubai, Abu Dhabi, Sharjah and the other emirates you choose. Company career sites are live today. LinkedIn, Indeed, Bayt and Naukrigulf are on the plans and show their real status in Connections as each one opens."],
  ["What counts as an application?", "Each prepared application or outreach email counts toward the 20-a-day limit on your plan. Scanning and scoring do not."],
  ["Can I use more than one CV?", "Yes. Upload a CV per direction, say finance and operations, and HireHunt picks the best one for each role and tracks how each performs."],
];

export default function Landing() {
  return (
    <div className="relative overflow-x-hidden">
      <Nav />

      {/* HERO */}
      <section className="relative mx-auto max-w-[1200px] px-5 pb-24 pt-36 text-center md:px-8 md:pt-44">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mono mb-8 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] uppercase tracking-[0.05em] text-dim shadow-[0_0_0_1px_#E6E5E2]">
          <span className="h-1.5 w-1.5 rounded-full bg-mint hr-pulse" /> Job hunting for the UAE · scans 09:00 and 18:00 GST
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: "spring", stiffness: 200, damping: 28 }} className="mx-auto max-w-[980px] text-[40px] leading-[1.05] md:text-[76px]">
          Hunt fewer jobs. <span className="serif">Land the right one.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mx-auto mt-8 max-w-[600px] text-[16px] leading-relaxed text-[#4A4845]">
          HireHunt finds real UAE openings, checks every requirement against your CV, and prepares honest applications you approve over coffee. No invented experience. Ever.
        </motion.p>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-lg" data-testid="link-hero-sign-up">Start your hunt <ArrowRight size={15} /></Link>
          <Link href="/sign-in" className="hr-btn hr-btn-outline hr-btn-lg" data-testid="link-hero-sign-in">I have an account</Link>
        </motion.div>
        <HeroPreview />
      </section>

      {/* PROBLEM */}
      <section className="mx-auto max-w-[1200px] px-5 pb-24 md:px-8">
        <div className="hr-shell !rounded-[32px] !p-3">
          <div className="grid gap-2 md:grid-cols-2">
            <motion.div {...rise} className="rounded-[22px] bg-[#161616] p-8 text-paper md:p-10">
              <div className="mono text-[11px] uppercase tracking-[0.08em] text-[#9A9792]">Mass-apply</div>
              <h2 className="mt-4 text-[26px] leading-tight md:text-[32px]">Hundreds of applications. A handful of replies.</h2>
              <ul className="mt-6 grid gap-2.5 text-[14px] text-[#C9C7C3]">
                {["The same CV sprayed at every listing", "Experience stretched to match keywords", "Recruiters learn to ignore the pattern"].map((t) => <li key={t} className="flex gap-2.5"><X size={15} className="mt-0.5 shrink-0 text-pink" />{t}</li>)}
              </ul>
            </motion.div>
            <motion.div {...rise} className="hr-card p-8 md:p-10">
              <div className="eyebrow">HireHunt</div>
              <h2 className="mt-4 text-[26px] leading-tight md:text-[32px]">Fewer, better, <span className="serif-mint">all true</span>.</h2>
              <ul className="mt-6 grid gap-2.5 text-[14px]">
                {["Only roles that clear your score threshold", "Each claim backed by a line in your CV", "Gaps stated plainly, never hidden"].map((t) => <li key={t} className="flex gap-2.5"><Check size={15} className="mt-0.5 shrink-0 text-mint" />{t}</li>)}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="mx-auto max-w-[1200px] px-5 py-20 md:px-8">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">How it works</div>
          <h2 className="mt-4 text-[32px] leading-tight md:text-[48px]">Find. Score. Prepare. <span className="serif">You decide.</span></h2>
        </motion.div>
        <div className="hr-shell mt-14 !rounded-[32px] !p-3">
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <motion.div key={s.h} {...rise} transition={{ ...rise.transition, delay: i * 0.07 }} className="hr-card flex flex-col p-6">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><s.icon size={17} /></span>
                  <span className="mono text-[11px] uppercase text-dim">{s.t}</span>
                </div>
                <h3 className="mt-8 font-display text-[20px]">{s.h}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#4A4845]">{s.b}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* EVIDENCE */}
      <section id="evidence" className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-20 md:px-8 lg:grid-cols-2">
        <motion.div {...rise}>
          <div className="eyebrow">Evidence, not vibes</div>
          <h2 className="mt-4 text-[30px] leading-tight md:text-[42px]">Every score shows its working.</h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#4A4845]">Open any match and see each requirement marked met, partial or gap, with the exact line from your CV that proves it. Adjustments for location, seniority or visa are listed with their points.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {[["Apply now", "80+", "#D3E9DE", "#1E5C42"], ["Tailor first", "65-79", "#FFE4EA", "#8E2C49"], ["Stretch", "50-64", "#F6E9CF", "#7A4E0E"], ["Skip", "<50", "#E6E6E4", "#55524F"]].map(([l, r, bg, fg]) => (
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
                <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full" style={{ background: st === "met" ? "#D3E9DE" : st === "partial" ? "#F6E9CF" : "#FFE4EA" }} />
                <div className="min-w-0 text-[13px]">
                  <div><span className="font-medium">{sk}</span> <span className="mono text-[9.5px] uppercase text-dim">{ty}</span></div>
                  <div className="mt-0.5 text-[12px] text-dim">{ev ? `"${ev}"` : "No line in your CV shows this. HireHunt will not claim it."}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* PREP */}
      <section className="mx-auto max-w-[1200px] px-5 py-20 md:px-8">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">The full pack</div>
          <h2 className="mt-4 text-[30px] leading-tight md:text-[44px]">From match to interview, <span className="serif-mint">prepared</span>.</h2>
        </motion.div>
        <div className="mt-12 grid gap-3 md:grid-cols-[1.3fr_1fr]">
          <motion.div {...rise} className="hr-card p-7">
            <FileCheck2 size={20} className="text-pink-deep" />
            <h3 className="mt-5 font-display text-[19px]">Tailored CV you can print</h3>
            <p className="mt-2 text-[13.5px] text-[#4A4845]">Reordered and reworded for the role, with your contact block, ready to save as PDF. Plus a cover letter, ATS keyword check and form answers labelled by source.</p>
          </motion.div>
          <motion.div {...rise} className="rounded-[18px] bg-mint-soft p-7">
            <MessageSquareText size={20} className="text-[#1E5C42]" />
            <h3 className="mt-5 font-display text-[19px]">Interview prep</h3>
            <p className="mt-2 text-[13.5px] text-[#2E3A34]">A 30-second intro, talking points from your real work, likely questions and what to ask them.</p>
          </motion.div>
        </div>
      </section>

      {/* OUTREACH */}
      <section id="outreach" className="mx-auto max-w-[1200px] px-5 py-20 md:px-8">
        <motion.div {...rise} className="grid items-center gap-10 rounded-[32px] bg-[#161616] p-8 text-paper md:grid-cols-2 md:p-14">
          <div>
            <div className="mono text-[11px] uppercase tracking-[0.08em] text-pink">Outreach</div>
            <h2 className="mt-4 text-[28px] leading-tight md:text-[40px]">For jobs that never reach a careers page.</h2>
            <p className="mt-5 text-[14.5px] leading-relaxed text-[#C9C7C3]">Paste a "we are hiring" post and get a fit score out of 100 with a short email or DM. Paste a freelance job and get a 1 to 10 rating with client red flags. A proposal is written only at 7 or above.</p>
          </div>
          <div className="grid gap-2">
            {[["Hiring post", "Fit 82/100 · email draft ready"], ["Freelance job", "Rated 5/10 · no proposal, two red flags"], ["Freelance job", "Rated 8/10 · proposal and call prep"]].map(([a, b]) => (
              <div key={b} className="flex items-center gap-3 rounded-[16px] bg-[#232323] p-4">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-pink text-text"><Megaphone size={15} /></span>
                <div><div className="mono text-[10.5px] uppercase text-[#9A9792]">{a}</div><div className="text-[13.5px]">{b}</div></div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="mx-auto max-w-[1200px] px-5 py-20 md:px-8">
        <motion.div {...rise} className="mx-auto max-w-2xl text-center">
          <div className="eyebrow">Pricing</div>
          <h2 className="mt-4 text-[32px] leading-tight md:text-[48px]">Two plans. <span className="serif">Plain AED.</span></h2>
          <p className="mt-4 text-[14px] text-dim">Company career sites are included on both. Outreach emails count toward your daily limit.</p>
        </motion.div>
        <div className="hr-shell mx-auto mt-12 max-w-[880px] !rounded-[32px] !p-3">
          <div className="grid gap-2 md:grid-cols-2">
            {[
              { name: "One portal", price: 50, b: "Pick LinkedIn, Indeed, Bayt or Naukrigulf.", f: ["20 applications a day, emails included", "Scans at 09:00 and 18:00 GST", "Tailored CV, kit and interview prep", "Outreach and CV check"], hi: false },
              { name: "All four", price: 100, b: "LinkedIn, Indeed, Bayt and Naukrigulf together.", f: ["20 applications a day on each portal", "Scans at 09:00 and 18:00 GST", "Tailored CV, kit and interview prep", "Outreach and CV check"], hi: true },
            ].map((p) => (
              <motion.div key={p.name} {...rise} className={p.hi ? "rounded-[22px] bg-pink p-8" : "hr-card p-8"}>
                <div className="mono text-[11px] uppercase tracking-[0.06em]">{p.name}</div>
                <div className="mt-4 flex items-baseline gap-2"><span className="font-display text-[48px] leading-none">AED {p.price}</span><span className="text-[13px] text-[#4A4845]">/ month</span></div>
                <p className="mt-3 text-[13.5px] text-[#4A4845]">{p.b}</p>
                <ul className="mt-6 grid gap-2 text-[13.5px]">{p.f.map((x) => <li key={x} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0" />{x}</li>)}</ul>
                <Link href="/sign-up" className={p.hi ? "hr-btn hr-btn-dark mt-8 w-full" : "hr-btn hr-btn-primary mt-8 w-full"} data-testid={`link-pricing-${p.price}`}>Choose {p.name.toLowerCase()}</Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-[820px] px-5 py-20 md:px-8">
        <motion.h2 {...rise} className="text-center text-[30px] md:text-[40px]">Fair questions</motion.h2>
        <div className="mt-10 grid gap-2">
          {faqs.map(([q, a]) => (
            <details key={q} className="group hr-card p-5 open:shadow-[0_0_0_1px_#161616]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium">{q}<span className="mono grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#F1F1EF] transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-[14px] leading-relaxed text-[#4A4845]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-10 text-center md:px-8">
        <motion.div {...rise} className="hr-shell !rounded-[32px] !p-3">
          <div className="hr-card flex flex-col items-center px-6 py-16">
            <LogoMark size={52} />
            <h2 className="mt-8 max-w-xl text-[30px] leading-tight md:text-[44px]">Tomorrow at 09:00, <span className="serif">your shortlist</span>.</h2>
            <p className="mt-4 max-w-md text-[14px] text-dim">Set up takes about five minutes: upload your CV, choose your cities and plan.</p>
            <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-lg mt-8" data-testid="link-footer-sign-up">Start your hunt <ArrowRight size={15} /></Link>
          </div>
        </motion.div>
        <footer className="mono mt-10 flex flex-wrap items-center justify-between gap-3 text-[11px] uppercase tracking-[0.05em] text-dim">
          <Wordmark size={22} />
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-mint" /> Never invents experience</span>
          <span>Made for the UAE · GST UTC+4</span>
        </footer>
      </section>
    </div>
  );
}
