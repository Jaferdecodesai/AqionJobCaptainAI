import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Award, BookOpen, Briefcase, ChevronDown, ContactRound, ExternalLink, FolderGit2, Github, Globe, GraduationCap, Linkedin, Mail, MapPin, Printer, Sparkles, Target } from "lucide-react";
import type { PortfolioContent } from "@workspace/api-client-react";
import { initials } from "@/lib/format";
import { downloadVCard } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

type SectionKey = "summary" | "skills" | "achievements" | "projects" | "experience" | "education" | "certifications";

function Section({ id, title, icon, count, open, onToggle, children }: { id: SectionKey; title: string; icon: ReactNode; count?: number; open: boolean; onToggle: () => void; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <section className="pv-section border-t border-[#E9E9EC] first:border-t-0" data-testid={`section-portfolio-${id}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="no-print flex w-full items-center gap-3 py-4 text-left" data-testid={`button-toggle-${id}`}>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-pink-soft text-pink-deep">{icon}</span>
        <span className="flex-1 text-[16px] font-medium text-text">{title}</span>
        {typeof count === "number" && <span className="mono text-[11px] text-dim">{String(count).padStart(2, "0")}</span>}
        <ChevronDown size={16} className={cn("text-dim transition-transform", open && "rotate-180")} />
      </button>
      <h2 className="pv-print-title hidden text-[15px] font-semibold">{title}</h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={reduce ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="pb-6 pl-0 md:pl-11"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function LinkPill({ href, icon, label, testId }: { href: string; icon: ReactNode; label: string; testId: string }) {
  return (
    <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#DEDEE2] bg-white px-3 py-1.5 text-[12.5px] text-[#36363B] transition-colors hover:border-pink-deep hover:text-pink-deep" data-testid={testId}>
      {icon} <span className="max-w-[220px] truncate">{label}</span>
    </a>
  );
}

const host = (u: string) => {
  try {
    const x = new URL(u);
    return (x.host + x.pathname).replace(/\/$/, "").replace(/^www\./, "");
  } catch {
    return u;
  }
};

/** Read-only portfolio rendering shared by the private preview and the public page. */
export function PortfolioView({ content: c, publishedAt, preview = false }: { content: PortfolioContent; publishedAt?: string | null; preview?: boolean }) {
  const present: SectionKey[] = [];
  if (c.summary) present.push("summary");
  if (c.skills.length) present.push("skills");
  if (c.achievements.length) present.push("achievements");
  if (c.projects.length) present.push("projects");
  if (c.experience.length) present.push("experience");
  if (c.education.length) present.push("education");
  if (c.certifications.length) present.push("certifications");
  const [open, setOpen] = useState<Record<string, boolean>>({ summary: true, skills: true, achievements: true, projects: true });
  const allOpen = present.every((k) => open[k]);
  const toggle = (k: SectionKey) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const setAll = (v: boolean) => setOpen(Object.fromEntries(present.map((k) => [k, v])));
  const print = () => {
    setAll(true);
    setTimeout(() => window.print(), 250);
  };
  const [imgOk, setImgOk] = useState(true);

  return (
    <article id="print-cv" className="hr-card overflow-hidden" data-testid="portfolio-view">
      <header className="relative border-b border-[#E9E9EC] px-5 pb-6 pt-6 md:px-9 md:pt-9">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_1px_1px,rgba(103,61,230,.16)_1px,transparent_0)] [background-size:16px_16px] [mask-image:linear-gradient(180deg,#000,transparent_85%)]" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          {c.avatarUrl && imgOk ? (
            <img src={c.avatarUrl} alt={c.fullName} onError={() => setImgOk(false)} className="h-20 w-20 shrink-0 rounded-[22px] border border-[#DEDEE2] object-cover md:h-24 md:w-24" data-testid="img-portfolio-avatar" />
          ) : (
            <div className="mono grid h-20 w-20 shrink-0 place-items-center rounded-[22px] bg-pink-soft text-[24px] font-medium text-[#331C74] md:h-24 md:w-24">{initials(c.fullName || "?")}</div>
          )}
          <div className="min-w-0 flex-1">
            {preview && <div className="eyebrow mb-2 !text-pink-deep">Private preview</div>}
            <h1 className="text-[30px] leading-[1.1] text-text md:text-[40px]" data-testid="text-portfolio-name">{c.fullName || "Your name"}</h1>
            <p className="mt-2 text-[15px] text-[#36363B] md:text-[17px]" data-testid="text-portfolio-headline">{c.headline || "Your headline"}</p>
            {c.location && <p className="mt-2 flex items-center gap-1.5 text-[13px] text-dim"><MapPin size={13} /> {c.location}</p>}
          </div>
        </div>
        {(c.email || c.website || c.linkedin || c.github) && (
          <div className="relative mt-5 flex flex-wrap gap-2">
            {c.email && <LinkPill href={`mailto:${c.email}`} icon={<Mail size={13} />} label={c.email} testId="link-portfolio-email" />}
            {c.website && <LinkPill href={c.website} icon={<Globe size={13} />} label={host(c.website)} testId="link-portfolio-website" />}
            {c.linkedin && <LinkPill href={c.linkedin} icon={<Linkedin size={13} />} label="LinkedIn" testId="link-portfolio-linkedin" />}
            {c.github && <LinkPill href={c.github} icon={<Github size={13} />} label="GitHub" testId="link-portfolio-github" />}
          </div>
        )}
        <div className="no-print relative mt-6 flex flex-wrap items-center gap-2">
          {present.length > 0 && (
            <button type="button" className="hr-btn hr-btn-sm" onClick={() => setAll(!allOpen)} data-testid="button-expand-all">
              <ChevronDown size={13} className={cn("transition-transform", allOpen && "rotate-180")} /> {allOpen ? "Collapse all" : "Expand all"}
            </button>
          )}
          <button type="button" className="hr-btn hr-btn-sm" onClick={print} data-testid="button-print-portfolio"><Printer size={13} /> Print or save PDF</button>
          <button type="button" className="hr-btn hr-btn-sm" onClick={() => downloadVCard(c)} disabled={!c.fullName} data-testid="button-save-contact"><ContactRound size={13} /> Save contact</button>
        </div>
      </header>

      <div className="px-5 md:px-9">
        {present.length === 0 && (
          <div className="py-12 text-center text-[13.5px] text-dim">Add a summary, skills, projects or experience to fill this page.</div>
        )}
        {c.summary && (
          <Section id="summary" title="Summary" icon={<BookOpen size={15} />} open={!!open.summary} onToggle={() => toggle("summary")}>
            <p className="whitespace-pre-line text-[14.5px] leading-7 text-[#36363B]">{c.summary}</p>
          </Section>
        )}
        {c.skills.length > 0 && (
          <Section id="skills" title="Skills" icon={<Sparkles size={15} />} count={c.skills.length} open={!!open.skills} onToggle={() => toggle("skills")}>
            <div className="flex flex-wrap gap-1.5">{c.skills.map((s) => <span key={s} className="rounded-full bg-[#F5F5F6] px-3 py-1 text-[12.5px] text-[#36363B]">{s}</span>)}</div>
          </Section>
        )}
        {c.achievements.length > 0 && (
          <Section id="achievements" title="Key achievements" icon={<Target size={15} />} count={c.achievements.length} open={!!open.achievements} onToggle={() => toggle("achievements")}>
            <ol className="grid gap-3">
              {c.achievements.map((a, i) => (
                <li key={i} className="flex gap-3 text-[14px] leading-6 text-[#36363B]"><span className="mono mt-0.5 text-[11px] text-pink-deep">{String(i + 1).padStart(2, "0")}</span><span>{a}</span></li>
              ))}
            </ol>
          </Section>
        )}
        {c.projects.length > 0 && (
          <Section id="projects" title="Projects" icon={<FolderGit2 size={15} />} count={c.projects.length} open={!!open.projects} onToggle={() => toggle("projects")}>
            <div className="grid gap-3 md:grid-cols-2">
              {c.projects.map((p, i) => (
                <div key={i} className="rounded-[14px] border border-[#E9E9EC] bg-[#FBFAF7] p-4" data-testid={`card-portfolio-project-${i}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[15px] font-medium">{p.name}</div>
                      {p.role && <div className="text-[12.5px] text-dim">{p.role}</div>}
                    </div>
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="hr-btn hr-btn-sm hr-btn-ghost !px-2" aria-label={`Open ${p.name}`} data-testid={`link-project-${i}`}><ExternalLink size={14} /></a>}
                  </div>
                  {p.description && <p className="mt-2 text-[13.5px] leading-6 text-[#36363B]">{p.description}</p>}
                  {p.outcome && <p className="mt-2 rounded-[10px] bg-mint-soft px-3 py-2 text-[12.5px] text-[#00573A]"><span className="font-medium">Outcome · </span>{p.outcome}</p>}
                  {p.technologies.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{p.technologies.map((t) => <span key={t} className="mono rounded-[6px] bg-white px-1.5 py-0.5 text-[10.5px] text-dim ring-1 ring-[#E9E9EC]">{t}</span>)}</div>}
                </div>
              ))}
            </div>
          </Section>
        )}
        {c.experience.length > 0 && (
          <Section id="experience" title="Experience" icon={<Briefcase size={15} />} count={c.experience.length} open={!!open.experience} onToggle={() => toggle("experience")}>
            <div className="relative grid gap-5 border-l border-[#DEDEE2] pl-5">
              {c.experience.map((e, i) => (
                <div key={i} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-pink-deep" />
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <div className="text-[15px] font-medium">{e.title}{e.company && <span className="font-normal text-dim"> · {e.company}</span>}</div>
                    {e.period && <div className="mono text-[11px] text-dim">{e.period}</div>}
                  </div>
                  {e.highlights.length > 0 && <ul className="mt-2 grid gap-1.5">{e.highlights.map((h, j) => <li key={j} className="flex gap-2 text-[13.5px] leading-6 text-[#36363B]"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-[#9D9EA4]" />{h}</li>)}</ul>}
                </div>
              ))}
            </div>
          </Section>
        )}
        {c.education.length > 0 && (
          <Section id="education" title="Education" icon={<GraduationCap size={15} />} count={c.education.length} open={!!open.education} onToggle={() => toggle("education")}>
            <div className="grid gap-3">
              {c.education.map((e, i) => (
                <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <div className="text-[14.5px]"><span className="font-medium">{e.qualification}</span>{e.institution && <span className="text-dim"> · {e.institution}</span>}</div>
                  {e.period && <div className="mono text-[11px] text-dim">{e.period}</div>}
                </div>
              ))}
            </div>
          </Section>
        )}
        {c.certifications.length > 0 && (
          <Section id="certifications" title="Certifications" icon={<Award size={15} />} count={c.certifications.length} open={!!open.certifications} onToggle={() => toggle("certifications")}>
            <ul className="grid gap-2">{c.certifications.map((x, i) => <li key={i} className="flex gap-2 text-[14px] text-[#36363B]"><Award size={14} className="mt-1 shrink-0 text-pink-deep" />{x}</li>)}</ul>
          </Section>
        )}
      </div>
      {publishedAt && (
        <footer className="border-t border-[#E9E9EC] px-5 py-4 text-[11.5px] text-dim md:px-9">
          Published {new Date(publishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · Content supplied by the owner
        </footer>
      )}
    </article>
  );
}
