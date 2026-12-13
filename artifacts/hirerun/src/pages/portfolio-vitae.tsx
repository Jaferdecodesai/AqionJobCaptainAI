import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ArrowDown, ArrowUp, Check, Copy, Eye, Globe, LoaderCircle, Lock, PencilLine, Plus, Save, ShieldCheck, Sparkles, Trash2, UserRound, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetPortfolioQueryKey,
  getGetPublicPortfolioQueryKey,
  useDeletePortfolio,
  useGeneratePortfolio,
  useGetPortfolio,
  useGetProfile,
  useListCvs,
  usePublishPortfolio,
  useSavePortfolio,
  useUnpublishPortfolio,
  type Portfolio,
  type PortfolioContent,
  type PortfolioResult,
} from "@workspace/api-client-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, ErrorState, Field, PageHeader, Segmented, Skel, TagInput } from "@/components/hr";
import { PortfolioView } from "@/components/portfolio-view";
import { useToast } from "@/hooks/use-toast";
import { errMsg, errStatus } from "@/lib/api";
import { SLUG_RE, cleanPortfolio, emptyPortfolio, normalizePortfolio, publicPortfolioUrl, slugify, usePageMeta, validatePortfolio, type PortfolioErrors } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

const same = (a: PortfolioContent, b: PortfolioContent) => JSON.stringify(cleanPortfolio(a)) === JSON.stringify(cleanPortfolio(b));

function Block({ title, sub, children, right, testId }: { title: string; sub?: string; children: ReactNode; right?: ReactNode; testId: string }) {
  return (
    <Card className="p-5 md:p-6" data-testid={testId}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-medium text-text">{title}</h2>
          {sub && <p className="mt-0.5 text-[12.5px] text-dim">{sub}</p>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  );
}

function Err({ msg }: { msg?: string }) {
  return msg ? <span className="mt-1.5 block text-[12px] text-[#C42F3B]">{msg}</span> : null;
}

function move<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const n = [...arr];
  [n[i], n[j]] = [n[j], n[i]];
  return n;
}

function RowTools({ i, n, onMove, onRemove, label, testId }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void; label: string; testId: string }) {
  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className="hr-btn hr-btn-sm hr-btn-ghost !px-1.5" disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`} data-testid={`${testId}-up-${i}`}><ArrowUp size={13} /></button>
      <button type="button" className="hr-btn hr-btn-sm hr-btn-ghost !px-1.5" disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`} data-testid={`${testId}-down-${i}`}><ArrowDown size={13} /></button>
      <button type="button" className="hr-btn hr-btn-sm hr-btn-ghost !px-1.5 text-[#E73A47]" onClick={onRemove} aria-label={`Remove ${label}`} data-testid={`${testId}-remove-${i}`}><X size={14} /></button>
    </div>
  );
}

function StringList({ value, onChange, placeholder, max, maxLen, testId, multiline }: { value: string[]; onChange: (v: string[]) => void; placeholder: string; max: number; maxLen: number; testId: string; multiline?: boolean }) {
  return (
    <div className="grid gap-2">
      {value.map((v, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mono mt-3 w-5 shrink-0 text-[11px] text-dim">{String(i + 1).padStart(2, "0")}</span>
          {multiline ? (
            <textarea className="hr-input min-h-[64px]" value={v} maxLength={maxLen} placeholder={placeholder} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} data-testid={`${testId}-${i}`} />
          ) : (
            <input className="hr-input" value={v} maxLength={maxLen} placeholder={placeholder} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} data-testid={`${testId}-${i}`} />
          )}
          <RowTools i={i} n={value.length} label="item" testId={testId} onMove={(d) => onChange(move(value, i, d))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <button type="button" className="hr-btn hr-btn-sm justify-self-start border-dashed" disabled={value.length >= max} onClick={() => onChange([...value, ""])} data-testid={`${testId}-add`}>
        <Plus size={13} /> Add {value.length ? "another" : "one"}
      </button>
    </div>
  );
}

function Editor({ c, set, errors }: { c: PortfolioContent; set: (fn: (c: PortfolioContent) => PortfolioContent) => void; errors: PortfolioErrors }) {
  const f = <K extends keyof PortfolioContent>(k: K) => (v: PortfolioContent[K]) => set((x) => ({ ...x, [k]: v }));
  return (
    <div className="grid gap-4">
      <Block title="Identity" sub="Name and headline are required. Everything else is optional." testId="block-identity">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input className="hr-input" value={c.fullName} maxLength={120} onChange={(e) => f("fullName")(e.target.value)} data-testid="input-full-name" /><Err msg={errors.fullName} /></Field>
          <Field label="Location"><input className="hr-input" value={c.location} maxLength={160} onChange={(e) => f("location")(e.target.value)} placeholder="Dubai, UAE" data-testid="input-location" /></Field>
          <Field label="Headline" className="sm:col-span-2"><input className="hr-input" value={c.headline} maxLength={200} onChange={(e) => f("headline")(e.target.value)} placeholder="Supply chain analyst · SAP and Power BI" data-testid="input-headline" /><Err msg={errors.headline} /></Field>
          <Field label="Photo URL (optional, https)" className="sm:col-span-2" hint="A link to an image you already host. No upload."><input className="hr-input" value={c.avatarUrl} maxLength={500} onChange={(e) => f("avatarUrl")(e.target.value)} placeholder="https://" data-testid="input-avatar-url" /><Err msg={errors.avatarUrl} /></Field>
        </div>
      </Block>

      <Block title="Contact links" sub="Shown publicly only if you fill them in." testId="block-contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email (optional)" hint="Leave empty to keep your email off the public page."><input className="hr-input" type="email" value={c.email} maxLength={254} onChange={(e) => f("email")(e.target.value)} data-testid="input-email" /><Err msg={errors.email} /></Field>
          <Field label="Website"><input className="hr-input" value={c.website} maxLength={500} onChange={(e) => f("website")(e.target.value)} placeholder="https://" data-testid="input-website" /><Err msg={errors.website} /></Field>
          <Field label="LinkedIn"><input className="hr-input" value={c.linkedin} maxLength={500} onChange={(e) => f("linkedin")(e.target.value)} placeholder="https://www.linkedin.com/in/" data-testid="input-linkedin" /><Err msg={errors.linkedin} /></Field>
          <Field label="GitHub"><input className="hr-input" value={c.github} maxLength={500} onChange={(e) => f("github")(e.target.value)} placeholder="https://github.com/" data-testid="input-github" /><Err msg={errors.github} /></Field>
        </div>
      </Block>

      <Block title="Summary" sub="Write it yourself, or let Aqion JobHunter AI polish it from the facts on this page." testId="block-summary">
        <textarea className="hr-input min-h-[140px]" value={c.summary} maxLength={6000} onChange={(e) => f("summary")(e.target.value)} placeholder="Two or three sentences on what you do, for whom, and the results you can point to." data-testid="input-summary" />
        <div className="mono mt-1.5 text-right text-[11px] text-dim">{c.summary.length} / 6000</div>
      </Block>

      <Block title="Skills" sub="Press Enter after each skill. Up to 40." testId="block-skills">
        <TagInput value={c.skills} onChange={(v) => f("skills")(v.slice(0, 40))} placeholder="Add a skill" testId="input-skills" />
      </Block>

      <Block title="Key achievements" sub="Specific, checkable results. Up to 20." testId="block-achievements">
        <StringList value={c.achievements} onChange={f("achievements")} placeholder="Cut month-end close from 9 to 5 days by..." max={20} maxLen={1500} testId="input-achievement" multiline />
      </Block>

      <Block title="Projects" sub="Name, your role, what it did, outcome and an optional https link." testId="block-projects"
        right={<button type="button" className="hr-btn hr-btn-sm" disabled={c.projects.length >= 20} onClick={() => f("projects")([...c.projects, { name: "", role: "", description: "", technologies: [], outcome: "", url: "" }])} data-testid="button-add-project"><Plus size={13} /> Project</button>}>
        {c.projects.length === 0 && <p className="text-[13px] text-dim">No projects yet.</p>}
        <div className="grid gap-3">
          {c.projects.map((p, i) => {
            const up = (patch: Partial<typeof p>) => f("projects")(c.projects.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="rounded-[14px] border border-[#E9E9EC] bg-[#FBFAF7] p-4" data-testid={`editor-project-${i}`}>
                <div className="mb-3 flex items-center justify-between"><span className="mono text-[11px] text-dim">PROJECT {String(i + 1).padStart(2, "0")}</span><RowTools i={i} n={c.projects.length} label="project" testId="project" onMove={(d) => f("projects")(move(c.projects, i, d))} onRemove={() => f("projects")(c.projects.filter((_, j) => j !== i))} /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Name"><input className="hr-input" value={p.name} maxLength={160} onChange={(e) => up({ name: e.target.value })} data-testid={`input-project-name-${i}`} /></Field>
                  <Field label="Your role"><input className="hr-input" value={p.role} maxLength={160} onChange={(e) => up({ role: e.target.value })} data-testid={`input-project-role-${i}`} /></Field>
                  <Field label="Description" className="sm:col-span-2"><textarea className="hr-input min-h-[80px]" value={p.description} maxLength={3000} onChange={(e) => up({ description: e.target.value })} data-testid={`input-project-description-${i}`} /></Field>
                  <Field label="Outcome" className="sm:col-span-2"><input className="hr-input" value={p.outcome} maxLength={1500} onChange={(e) => up({ outcome: e.target.value })} data-testid={`input-project-outcome-${i}`} /></Field>
                  <Field label="Technologies"><TagInput value={p.technologies} onChange={(v) => up({ technologies: v.slice(0, 20) })} placeholder="Add and press Enter" testId={`input-project-tech-${i}`} /></Field>
                  <Field label="Live link (https)"><input className="hr-input" value={p.url} maxLength={500} onChange={(e) => up({ url: e.target.value })} placeholder="https://" data-testid={`input-project-url-${i}`} /><Err msg={errors[`project-${i}`]} /></Field>
                </div>
              </div>
            );
          })}
        </div>
      </Block>

      <Block title="Experience" sub="Most recent first." testId="block-experience"
        right={<button type="button" className="hr-btn hr-btn-sm" disabled={c.experience.length >= 20} onClick={() => f("experience")([...c.experience, { title: "", company: "", period: "", highlights: [] }])} data-testid="button-add-experience"><Plus size={13} /> Role</button>}>
        {c.experience.length === 0 && <p className="text-[13px] text-dim">No roles yet.</p>}
        <div className="grid gap-3">
          {c.experience.map((e, i) => {
            const up = (patch: Partial<typeof e>) => f("experience")(c.experience.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="rounded-[14px] border border-[#E9E9EC] bg-[#FBFAF7] p-4" data-testid={`editor-experience-${i}`}>
                <div className="mb-3 flex items-center justify-between"><span className="mono text-[11px] text-dim">ROLE {String(i + 1).padStart(2, "0")}</span><RowTools i={i} n={c.experience.length} label="role" testId="experience" onMove={(d) => f("experience")(move(c.experience, i, d))} onRemove={() => f("experience")(c.experience.filter((_, j) => j !== i))} /></div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Title"><input className="hr-input" value={e.title} maxLength={160} onChange={(ev) => up({ title: ev.target.value })} data-testid={`input-exp-title-${i}`} /></Field>
                  <Field label="Company"><input className="hr-input" value={e.company} maxLength={160} onChange={(ev) => up({ company: ev.target.value })} data-testid={`input-exp-company-${i}`} /></Field>
                  <Field label="Period"><input className="hr-input" value={e.period} maxLength={100} onChange={(ev) => up({ period: ev.target.value })} placeholder="2021 to now" data-testid={`input-exp-period-${i}`} /></Field>
                </div>
                <div className="mt-3"><span className="eyebrow mb-2 block !text-[10.5px] !text-[#36363B]">Highlights</span>
                  <StringList value={e.highlights} onChange={(v) => up({ highlights: v })} placeholder="What you did and the result" max={12} maxLen={1500} testId={`input-exp-highlight-${i}`} />
                </div>
              </div>
            );
          })}
        </div>
      </Block>

      <Block title="Education" testId="block-education"
        right={<button type="button" className="hr-btn hr-btn-sm" disabled={c.education.length >= 12} onClick={() => f("education")([...c.education, { qualification: "", institution: "", period: "" }])} data-testid="button-add-education"><Plus size={13} /> Entry</button>}>
        {c.education.length === 0 && <p className="text-[13px] text-dim">No education entries yet.</p>}
        <div className="grid gap-3">
          {c.education.map((e, i) => {
            const up = (patch: Partial<typeof e>) => f("education")(c.education.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="grid items-end gap-3 rounded-[14px] border border-[#E9E9EC] bg-[#FBFAF7] p-4 sm:grid-cols-[1fr_1fr_140px_auto]" data-testid={`editor-education-${i}`}>
                <Field label="Qualification"><input className="hr-input" value={e.qualification} maxLength={200} onChange={(ev) => up({ qualification: ev.target.value })} data-testid={`input-edu-qualification-${i}`} /></Field>
                <Field label="Institution"><input className="hr-input" value={e.institution} maxLength={200} onChange={(ev) => up({ institution: ev.target.value })} data-testid={`input-edu-institution-${i}`} /></Field>
                <Field label="Period"><input className="hr-input" value={e.period} maxLength={100} onChange={(ev) => up({ period: ev.target.value })} data-testid={`input-edu-period-${i}`} /></Field>
                <RowTools i={i} n={c.education.length} label="entry" testId="education" onMove={(d) => f("education")(move(c.education, i, d))} onRemove={() => f("education")(c.education.filter((_, j) => j !== i))} />
              </div>
            );
          })}
        </div>
      </Block>

      <Block title="Certifications" testId="block-certifications">
        <StringList value={c.certifications} onChange={f("certifications")} placeholder="PMP, Project Management Institute, 2023" max={30} maxLen={300} testId="input-certification" />
      </Block>
    </div>
  );
}

export default function PortfolioVitae() {
  usePageMeta("Portfolio Vitae · Aqion JobHunter AI", "Build a factual digital portfolio from your own information, polish the summary with AI, and publish a public link only when you consent.");
  const qc = useQueryClient();
  const { toast } = useToast();
  const reduce = useReducedMotion();
  const q = useGetPortfolio();
  const profile = useGetProfile();
  const cvs = useListCvs();
  const save = useSavePortfolio();
  const gen = useGeneratePortfolio();
  const publish = usePublishPortfolio();
  const unpublish = useUnpublishPortfolio();
  const del = useDeletePortfolio();

  const [content, setContent] = useState<PortfolioContent>(emptyPortfolio);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [showErrors, setShowErrors] = useState(false);
  const [slug, setSlug] = useState("");
  const [consent, setConsent] = useState(false);
  const [slugErr, setSlugErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"unpublish" | "delete" | null>(null);
  const lastSaved = useRef<PortfolioContent>(emptyPortfolio());
  const initialized = useRef(false);
  const ownerId = profile.data?.id;

  const portfolio = q.data?.portfolio ?? null;

  useEffect(() => {
    if (initialized.current || !q.data || !ownerId) return;
    initialized.current = true;
    const unsaved = qc.getQueryData<PortfolioContent>(["portfolio-editor", ownerId]);
    if (q.data.portfolio) {
      const c = normalizePortfolio(q.data.portfolio.content);
      setContent(unsaved ?? c);
      lastSaved.current = c;
      setSlug(q.data.portfolio.slug ?? slugify(c.fullName));
    } else if (unsaved) setContent(unsaved);
  }, [q.data, ownerId, qc]);

  const dirty = !same(content, lastSaved.current) || (!portfolio && !same(content, emptyPortfolio()));
  const errors = useMemo(() => validatePortfolio(content), [content]);
  const valid = Object.keys(errors).length === 0;

  // Keep unsaved edits across SPA navigation, scoped to this customer in memory.
  useEffect(() => {
    if (!initialized.current || !ownerId) return;
    if (dirty) qc.setQueryData(["portfolio-editor", ownerId], content);
    else qc.removeQueries({ queryKey: ["portfolio-editor", ownerId], exact: true });
  }, [content, dirty, ownerId, qc]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (fn: (c: PortfolioContent) => PortfolioContent) => setContent(fn);

  const prefill = () => {
    const p = profile.data;
    const cv = cvs.data?.find((x) => x.isDefault) ?? cvs.data?.[0];
    setContent((c) => ({
      ...c,
      fullName: c.fullName || p?.fullName || "",
      headline: c.headline || p?.headline || cv?.titles[0] || "",
      location: c.location || p?.city || "",
      skills: c.skills.length ? c.skills : (cv?.skills ?? []).slice(0, 40),
    }));
    toast({ title: "Filled from your profile", description: "Name, headline, city and CV skills. Email stays empty until you add it." });
  };

  const applyResult = (p: Portfolio, submitted: PortfolioContent) => {
    const c = normalizePortfolio(p.content);
    lastSaved.current = c;
    setContent((current) => same(cleanPortfolio(current), submitted) ? c : current);
    qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: p });
    if (!slug && c.fullName) setSlug(slugify(c.fullName));
  };

  const guard = () => {
    if (!valid) {
      setShowErrors(true);
      setTab("edit");
      toast({ title: "Check the highlighted fields", description: Object.values(errors)[0] });
      return false;
    }
    return true;
  };

  const doSave = async () => {
    if (!guard()) return;
    const submitted = cleanPortfolio(content);
    try {
      const p = await save.mutateAsync({ data: submitted });
      applyResult(p, submitted);
      toast({ title: "Draft saved", description: p.published ? "Your public page is unchanged until you update it." : "Private. Nothing is public yet." });
    } catch (e) {
      toast({ title: "Draft not saved", description: errMsg(e) });
    }
  };

  const doGenerate = async () => {
    if (!guard()) return;
    const submitted = cleanPortfolio(content);
    try {
      const p = await gen.mutateAsync({ data: submitted });
      applyResult(p, submitted);
      toast({ title: "Summary polished and saved as draft", description: "Written only from what you entered. Read it and edit anything that is off." });
    } catch (e) {
      toast({ title: "Could not generate", description: errMsg(e) });
    }
  };

  const doPublish = async () => {
    setSlugErr(null);
    if (!SLUG_RE.test(slug)) { setSlugErr("3 to 60 characters: lowercase letters, numbers and hyphens, starting with a letter or number."); return; }
    try {
      const p = await publish.mutateAsync({ data: { slug, consent: true } });
      qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: p });
      void qc.invalidateQueries({ queryKey: getGetPortfolioQueryKey() });
      if (p.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(p.slug) });
      if (portfolio?.slug && portfolio.slug !== p.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(portfolio.slug) });
      setConsent(false);
      toast({ title: portfolio?.published ? "Public page updated" : "Portfolio published", description: p.slug ? publicPortfolioUrl(p.slug) : undefined });
    } catch (e) {
      if (errStatus(e) === 409) setSlugErr("That link is taken. Try another.");
      else setSlugErr(errMsg(e));
    }
  };

  const doUnpublish = async () => {
    try {
      const p = await unpublish.mutateAsync();
      qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: p });
      if (portfolio?.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(portfolio.slug) });
      setConfirm(null);
      toast({ title: "Public page taken down", description: "Your private draft is kept." });
    } catch (e) {
      toast({ title: "Could not unpublish", description: errMsg(e) });
    }
  };

  const doDelete = async () => {
    try {
      await del.mutateAsync();
      if (portfolio?.slug) void qc.invalidateQueries({ queryKey: getGetPublicPortfolioQueryKey(portfolio.slug) });
      qc.setQueryData<PortfolioResult>(getGetPortfolioQueryKey(), { portfolio: null });
      const empty = emptyPortfolio();
      lastSaved.current = empty;
      setContent(empty);
      setSlug("");
      setConfirm(null);
      toast({ title: "Portfolio deleted", description: "The draft and any public page are gone." });
    } catch (e) {
      toast({ title: "Could not delete", description: errMsg(e) });
    }
  };

  if (q.isLoading) {
    return <div className="grid gap-4"><Skel className="h-24 w-full" /><div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"><div className="grid gap-4"><Skel className="h-56" /><Skel className="h-40" /></div><Skel className="h-72" /></div></div>;
  }
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} message={errMsg(q.error)} />;

  const shownErrors = showErrors ? errors : {};
  const busy = save.isPending || gen.isPending;
  const url = portfolio?.slug ? publicPortfolioUrl(portfolio.slug) : null;
  const canPublish = !!portfolio && !dirty && valid && consent && SLUG_RE.test(slug) && !publish.isPending;

  return (
    <div>
      <PageHeader
        eyebrow="Portfolio Vitae"
        title={<>A portfolio that is <span className="serif">only true things</span></>}
        sub="Enter your real work once. Aqion JobHunter AI can polish the summary from those facts, never adding new ones. Drafts stay private; a public link exists only after you publish."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented options={[{ value: "edit", label: <><PencilLine size={12} /> Edit</> }, { value: "preview", label: <><Eye size={12} /> Preview</> }]} value={tab} onChange={setTab} testId="seg-portfolio-tab" />
          </div>
        }
      />

      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          {!portfolio && same(content, emptyPortfolio()) && tab === "edit" && (
            <div className="mb-4 flex flex-col gap-3 rounded-[16px] border border-[#D9D2FB] bg-[#F6F3FF] p-4 sm:flex-row sm:items-center" data-testid="banner-start">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-pink-deep"><UserRound size={18} /></span>
              <div className="flex-1 text-[13.5px] leading-6"><span className="font-medium">Start from what Aqion JobHunter AI already knows.</span> Name, headline, city and CV skills. Your email is never copied in automatically.</div>
              <button className="hr-btn hr-btn-sm hr-btn-primary" onClick={prefill} disabled={profile.isLoading} data-testid="button-prefill">Fill from profile</button>
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
              {tab === "edit" ? <Editor c={content} set={set} errors={shownErrors} /> : <PortfolioView content={cleanPortfolio(content)} preview />}
            </motion.div>
          </AnimatePresence>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="grid min-w-0 grid-cols-1 gap-3">
            <Card className="min-w-0 p-5" data-testid="panel-draft">
              <div className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full", dirty ? "bg-amber hr-pulse" : "bg-mint")} />
                <span className="text-[14px] font-medium" data-testid="status-draft">{dirty ? "Unsaved changes" : portfolio ? "Draft saved" : "Nothing saved yet"}</span>
              </div>
              {portfolio && <p className="mt-1 text-[12px] text-dim">Last saved {new Date(portfolio.updatedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>}
              <div className="mt-4 grid gap-2">
                <button className="hr-btn hr-btn-primary" onClick={doSave} disabled={busy || (!dirty && !!portfolio)} data-testid="button-save-draft">
                  {save.isPending ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />} Save private draft
                </button>
                <button className="hr-btn hr-btn-glow" onClick={doGenerate} disabled={busy} data-testid="button-generate-summary">
                  {gen.isPending ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />} {gen.isPending ? "Polishing summary" : "Polish summary with AI"}
                </button>
              </div>
              <p className="mt-3 text-[11.5px] leading-5 text-dim">AI rewrites the summary from the facts on this page and saves a private draft. Other fields are kept exactly as you wrote them.</p>
            </Card>

            <Card className="min-w-0 p-5" data-testid="panel-publish">
              <div className="flex items-center gap-2 text-[14px] font-medium">
                {portfolio?.published ? <Globe size={15} className="text-mint" /> : <Lock size={15} className="text-dim" />}
                <span data-testid="status-published">{portfolio?.published ? "Public" : "Private"}</span>
              </div>
              {portfolio?.published && url && (
                <div className="mt-3 rounded-[12px] bg-[#F5F5F6] p-3">
                  <a href={url} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] text-pink-deep underline-offset-2 hover:underline" data-testid="link-public-portfolio">{url.replace(/^https?:\/\//, "")}</a>
                  <div className="mt-2 flex gap-2">
                    <button className="hr-btn hr-btn-sm" onClick={() => navigator.clipboard?.writeText(url).then(() => toast({ title: "Link copied" }))} data-testid="button-copy-link"><Copy size={12} /> Copy link</button>
                  </div>
                  {portfolio.publishedAt && <p className="mt-2 text-[11.5px] text-dim">Snapshot from {new Date(portfolio.publishedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}. Later draft edits are not public until you update.</p>}
                </div>
              )}
              <div className="mt-4 grid gap-3">
                <Field label="Public link">
                  <div className="flex items-center overflow-hidden rounded-[8px] border border-[#C6C6CC] bg-white focus-within:border-pink-deep">
                    <span className="mono shrink-0 pl-3 text-[12px] text-dim">/p/</span>
                    <input className="w-full bg-transparent px-1.5 py-[11px] text-[14px] outline-none" value={slug} maxLength={60} onChange={(e) => { setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); setSlugErr(null); }} placeholder="your-name" data-testid="input-slug" />
                  </div>
                  {slugErr && <span className="mt-1.5 block text-[12px] text-[#C42F3B]" data-testid="text-slug-error">{slugErr}</span>}
                </Field>
                {content.email.trim() && (
                  <div className="flex gap-2 rounded-[12px] border border-[#FFE0A3] bg-[#FFF7E6] p-3 text-[12.5px] leading-5 text-[#7A4300] [overflow-wrap:anywhere]" data-testid="warning-email-public">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" /> Your email {content.email.trim()} will be visible to anyone with the link. Clear it in Contact links to keep it private.
                  </div>
                )}
                {dirty && <p className="text-[12px] text-[#9B4600]" data-testid="text-save-first">Save your draft first. Publishing copies the saved draft, not unsaved edits.</p>}
                <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-5 text-[#36363B]">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#673DE6]" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="checkbox-consent" />
                  I confirm this content is accurate and I consent to it being publicly visible at this link. I can unpublish at any time.
                </label>
                <button className="hr-btn hr-btn-mint disabled:!border-line disabled:!bg-line disabled:!text-dim disabled:!opacity-100" onClick={doPublish} disabled={!canPublish} data-testid="button-publish">
                  {publish.isPending ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />} {portfolio?.published ? "Update public page" : "Publish"}
                </button>
              </div>
            </Card>

            {portfolio && (
              <div className="flex flex-wrap gap-2 px-1">
                {portfolio.published && <button className="hr-btn hr-btn-sm" onClick={() => setConfirm("unpublish")} data-testid="button-unpublish"><Lock size={13} /> Unpublish</button>}
                <button className="hr-btn hr-btn-sm hr-btn-ghost text-[#E73A47]" onClick={() => setConfirm("delete")} data-testid="button-delete-portfolio"><Trash2 size={13} /> Delete portfolio</button>
              </div>
            )}
            <p className="flex items-start gap-1.5 px-1 text-[11.5px] leading-5 text-dim"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-mint" /> Public pages show the published snapshot only. Read the <Link href="/privacy" className="underline">privacy notice</Link>.</p>
          </div>
        </aside>
      </div>

      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-[20px]">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === "delete" ? "Delete your portfolio?" : "Take the public page down?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "delete" ? "This removes your draft and any public page. The link stops working. This cannot be undone." : "The link will show as unavailable. Your private draft stays, and you can publish again later."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-confirm">Cancel</AlertDialogCancel>
            <AlertDialogAction className={confirm === "delete" ? "bg-[#E73A47] hover:bg-[#C42F3B]" : ""} disabled={unpublish.isPending || del.isPending} onClick={(e) => { e.preventDefault(); void (confirm === "delete" ? doDelete() : doUnpublish()); }} data-testid="button-confirm-action">
              {confirm === "delete" ? (del.isPending ? "Deleting" : "Delete") : unpublish.isPending ? "Unpublishing" : "Unpublish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
