import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ExternalLink, GraduationCap, Layers, ListChecks, Mic, Plus, RotateCw, Search, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetInterviewSessionQueryKey,
  getListInterviewSessionsQueryKey,
  useCreateInterviewSession,
  useDeleteInterviewSession,
  useGetInterviewSession,
  useListInterviewSessions,
  useUpdateInterviewProgress,
  type CoachQuestion,
  type InterviewSession,
  type InterviewSessionInputLanguage,
} from "@workspace/api-client-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, Empty, ErrorState, Field, PageHeader, Segmented, Skel, SkelCards, useElapsed } from "@/components/hr";
import { useToast } from "@/hooks/use-toast";
import { errMsg } from "@/lib/api";
import { usePageMeta } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

const LANGS: InterviewSessionInputLanguage[] = ["English", "Arabic", "Hindi", "French", "Spanish"];
const CATS = ["Behavioral", "Technical", "Situational", "Company", "AI literacy", "Closing"] as const;
const DIFF_TONE: Record<string, string> = { Foundation: "bg-mint-soft text-[#007A49]", Intermediate: "bg-pink-soft text-[#331C74]", Advanced: "bg-[#FFEEC8] text-[#9B4600]" };
const STEPS = ["Reading the role and job description", "Researching current interview practice on the web", "Checking what UAE employers ask for this role", "Writing 50 questions across six categories", "Adding answer guides and follow-ups", "Saving your preparation pack"];

const fmtDate = (s: string) => new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function ProgressRing({ value, total, size = 56 }: { value: number; total: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E9E9EC" strokeWidth={5} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#673DE6" strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset .5s cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <span className="mono absolute inset-0 grid place-items-center text-[12px] font-medium">{value}</span>
    </div>
  );
}

function NewPackForm({ onCreated }: { onCreated: (s: InterviewSession) => void }) {
  const qc = useQueryClient();
  const create = useCreateInterviewSession();
  const { toast } = useToast();
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [language, setLanguage] = useState<InterviewSessionInputLanguage>("English");
  const [jd, setJd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const elapsed = useElapsed(create.isPending);
  const roleOk = role.trim().length >= 2 && role.trim().length <= 160;
  const jdOk = jd.trim().length >= 50 && jd.trim().length <= 16000;

  const submit = async () => {
    setError(null);
    try {
      const s = await create.mutateAsync({
        data: { role: role.trim(), jobDescription: jd.trim(), ...(company.trim() ? { company: company.trim() } : {}), ...(location.trim() ? { location: location.trim() } : {}), language },
      });
      qc.setQueryData<InterviewSession[]>(getListInterviewSessionsQueryKey(), (old) => (old ? [s, ...old.filter((x) => x.id !== s.id)] : old));
      qc.setQueryData(getGetInterviewSessionQueryKey(s.id), s);
      void qc.invalidateQueries({ queryKey: getListInterviewSessionsQueryKey() });
      toast({ title: "Preparation pack ready", description: `50 questions for ${s.role}.` });
      setRole(""); setCompany(""); setLocation(""); setJd("");
      onCreated(s);
    } catch (e) {
      setError(errMsg(e, "The pack could not be generated. Nothing was saved."));
    }
  };

  if (create.isPending) {
    return (
      <Card className="p-5 md:p-6" data-testid="card-generating">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep"><Mic size={18} /></span>
          <div>
            <div className="text-[16px] font-medium">Building your pack for {role.trim()}</div>
            <div className="text-[12.5px] text-dim">Live web research runs first, so this takes a little longer.</div>
          </div>
        </div>
        <div className="rounded-[16px] bg-[#F5F5F6] p-5" data-testid="progress-interview">
          <div className="h-1 overflow-hidden rounded-full bg-[#E9E9EC]"><div className="hr-indet h-full w-full rounded-full bg-pink-deep" /></div>
          <div className="mt-5 grid gap-2.5">
            {STEPS.map((t, i) => {
              const idx = Math.min(STEPS.length - 1, Math.floor(elapsed / 20));
              return (
                <div key={t} className={cn("flex items-center gap-2.5 text-[13px] transition-opacity duration-300", i <= idx ? "opacity-100" : "opacity-35")}>
                  {i < idx ? <Check size={14} className="text-mint" /> : i === idx ? <span className="h-2 w-2 rounded-full bg-pink-deep hr-pulse" /> : <span className="h-2 w-2 rounded-full bg-[#DEDEE2]" />}
                  {t}
                </div>
              );
            })}
          </div>
          <p className="mono mt-5 text-[11px] text-dim">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")} elapsed · usually 1 to 3 minutes · keep this tab open</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5 md:p-6" data-testid="form-new-pack">
      <div className="mb-5 flex items-center gap-2 text-[16px] font-medium"><Plus size={16} className="text-pink-deep" /> New preparation pack</div>
      <div className="grid gap-4">
        <Field label="Role" hint={role && !roleOk ? "Between 2 and 160 characters." : undefined}>
          <input className="hr-input" value={role} maxLength={160} onChange={(e) => setRole(e.target.value)} placeholder="Senior Product Designer" data-testid="input-role" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company (optional)"><input className="hr-input" value={company} maxLength={160} onChange={(e) => setCompany(e.target.value)} placeholder="Employer name" data-testid="input-company" /></Field>
          <Field label="Location (optional)"><input className="hr-input" value={location} maxLength={160} onChange={(e) => setLocation(e.target.value)} placeholder="Dubai" data-testid="input-location" /></Field>
        </div>
        <Field label="Language">
          <Segmented options={LANGS.map((l) => ({ value: l, label: l }))} value={language} onChange={setLanguage} testId="seg-language" />
        </Field>
        <Field label="Job description" hint={<span className={cn("mono", jd.length > 0 && !jdOk && "text-[#C46C00]")}>{jd.trim().length.toLocaleString()} / 16,000 · at least 50 characters</span>}>
          <textarea className="hr-input min-h-[180px]" value={jd} maxLength={16000} onChange={(e) => setJd(e.target.value)} placeholder="Paste the full job description. Responsibilities and requirements give the best questions." data-testid="input-job-description" />
        </Field>
        {error && (
          <div className="flex flex-col gap-3 rounded-[12px] border border-[#FFD5D3] bg-[#FFF4F3] p-4 text-[13px] sm:flex-row sm:items-center" data-testid="text-create-error">
            <span className="flex-1">{error}</span>
            <button className="hr-btn hr-btn-sm" onClick={submit} disabled={!roleOk || !jdOk} data-testid="button-retry-create"><RotateCw size={13} /> Try again</button>
          </div>
        )}
        <button className="hr-btn hr-btn-primary hr-btn-lg" disabled={!roleOk || !jdOk} onClick={submit} data-testid="button-generate-pack">
          Generate 50 questions <ArrowRight size={15} />
        </button>
        <p className="text-[11.5px] leading-5 text-dim">Aqion JobHunter AI researches current interview practice, then writes questions and answer guides. Guides point you to your own real examples; they never script experience you do not have.</p>
      </div>
    </Card>
  );
}

function QuestionRow({ q, open, onToggle, practiced, onPractice, rtl }: { q: CoachQuestion; open: boolean; onToggle: () => void; practiced: boolean; onPractice: () => void; rtl: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("rounded-[14px] border bg-white transition-colors", practiced ? "border-[#BFE9CF]" : "border-[#E9E9EC]")} data-testid={`row-question-${q.id}`}>
      <div className="flex items-start gap-3 p-4">
        <button type="button" onClick={onPractice} aria-pressed={practiced} aria-label={practiced ? "Mark as not practiced" : "Mark as practiced"} className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[7px] border transition-colors", practiced ? "border-mint bg-mint text-white" : "border-[#C6C6CC] hover:border-pink-deep")} data-testid={`button-practice-${q.id}`}>
          {practiced && <motion.span initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }}><Check size={14} strokeWidth={3} /></motion.span>}
        </button>
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onToggle} aria-expanded={open} data-testid={`button-expand-${q.id}`}>
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="mono text-[11px] text-dim">Q{String(q.id).padStart(2, "0")}</span>
            <span className="hr-chip !py-0.5 !text-[11px]">{q.category}</span>
            <span className={cn("hr-chip !py-0.5 !text-[11px]", DIFF_TONE[q.difficulty])}>{q.difficulty}</span>
          </div>
          <div dir={rtl ? "rtl" : undefined} className={cn("text-[14.5px] leading-6", practiced ? "text-[#58585E]" : "text-text")}>{q.question}</div>
        </button>
        <ChevronDown size={16} className={cn("mt-1 shrink-0 text-dim transition-transform", open && "rotate-180")} />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div dir={rtl ? "rtl" : undefined} className="grid gap-3 border-t border-[#F0F0F2] px-4 pb-4 pt-3 md:pl-[52px]">
              <div><div className="eyebrow mb-1 !text-[10.5px]">Why they ask</div><p className="text-[13.5px] leading-6 text-[#36363B]">{q.whyAsked}</p></div>
              <div className="rounded-[12px] bg-[#F6F3FF] p-3"><div className="eyebrow mb-1 !text-[10.5px] !text-pink-deep">Answer guide</div><p className="whitespace-pre-line text-[13.5px] leading-6 text-[#2A2160]">{q.answerGuide}</p></div>
              <div><div className="eyebrow mb-1 !text-[10.5px]">Likely follow-up</div><p className="text-[13.5px] leading-6 text-[#36363B]">{q.followUp}</p></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Drill({ questions, practiced, onPractice, rtl, onExit }: { questions: CoachQuestion[]; practiced: Set<number>; onPractice: (id: number, value: boolean) => void; rtl: boolean; onExit: () => void }) {
  const [i, setI] = useState(() => Math.max(0, questions.findIndex((q) => !practiced.has(q.id))));
  const [reveal, setReveal] = useState(false);
  const reduce = useReducedMotion();
  const q = questions[Math.min(i, questions.length - 1)];
  useEffect(() => setReveal(false), [i]);
  if (!q) return null;
  const go = (d: number) => setI((x) => Math.min(questions.length - 1, Math.max(0, x + d)));
  return (
    <div className="rounded-[20px] border border-[#DEDEE2] bg-white p-5 md:p-8" data-testid="panel-drill">
      <div className="flex items-center justify-between gap-3">
        <span className="mono text-[12px] text-dim">{i + 1} / {questions.length}</span>
        <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={onExit} data-testid="button-exit-drill">Back to list</button>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#E9E9EC]"><div className="h-full rounded-full bg-pink-deep transition-[width] duration-300" style={{ width: `${((i + 1) / questions.length) * 100}%` }} /></div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="mt-6">
          <div className="mb-3 flex flex-wrap gap-1.5"><span className="hr-chip">{q.category}</span><span className={cn("hr-chip", DIFF_TONE[q.difficulty])}>{q.difficulty}</span></div>
          <p dir={rtl ? "rtl" : undefined} className="text-[21px] leading-[1.35] md:text-[26px]" data-testid="text-drill-question">{q.question}</p>
          <p className="mt-4 text-[13px] text-dim">Answer out loud first. Then compare with the guide.</p>
          {reveal ? (
            <div dir={rtl ? "rtl" : undefined} className="mt-5 grid gap-3">
              <div className="rounded-[12px] bg-[#F6F3FF] p-4"><div className="eyebrow mb-1 !text-[10.5px] !text-pink-deep">Answer guide</div><p className="whitespace-pre-line text-[14px] leading-6 text-[#2A2160]">{q.answerGuide}</p></div>
              <div className="rounded-[12px] bg-[#F5F5F6] p-4"><div className="eyebrow mb-1 !text-[10.5px]">Likely follow-up</div><p className="text-[14px] leading-6">{q.followUp}</p></div>
            </div>
          ) : (
            <button className="hr-btn mt-5" onClick={() => setReveal(true)} data-testid="button-reveal-guide">Show answer guide</button>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <button className="hr-btn" onClick={() => go(-1)} disabled={i === 0} data-testid="button-drill-prev"><ArrowLeft size={14} /> Previous</button>
        <div className="flex gap-2">
          <button className="hr-btn" onClick={() => go(1)} disabled={i >= questions.length - 1} data-testid="button-drill-skip">Skip</button>
          <button className={cn("hr-btn", practiced.has(q.id) ? "hr-btn-outline" : "hr-btn-mint")} onClick={() => { onPractice(q.id, true); go(1); }} data-testid="button-drill-practiced">
            <Check size={14} /> {practiced.has(q.id) ? "Practiced · next" : "Mark practiced"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PackDetail({ id, onDeleted }: { id: number; onDeleted: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const q = useGetInterviewSession(id, { query: { enabled: id > 0, queryKey: getGetInterviewSessionQueryKey(id) } });
  const update = useUpdateInterviewProgress();
  const del = useDeleteInterviewSession();
  const [cat, setCat] = useState<string>("all");
  const [status, setStatus] = useState<"all" | "todo" | "done">("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [drill, setDrill] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [practiced, setPracticed] = useState<Set<number>>(new Set());
  const initFor = useRef<number | null>(null);
  const mutateRef = useRef(update.mutateAsync);
  mutateRef.current = update.mutateAsync;

  useEffect(() => {
    if (q.data && initFor.current !== id) {
      initFor.current = id;
      setPracticed(new Set(q.data.practicedQuestionIds));
      setOpen(new Set());
      setCat("all"); setStatus("all"); setSearch(""); setDrill(false);
    }
  }, [q.data, id]);

  const s = q.data;
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const x of s?.questions ?? []) m[x.category] = (m[x.category] ?? 0) + 1;
    return m;
  }, [s]);
  const visible = useMemo(() => {
    const t = search.trim().toLowerCase();
    return (s?.questions ?? []).filter((x) => (cat === "all" || x.category === cat) && (status === "all" || (status === "done" ? practiced.has(x.id) : !practiced.has(x.id))) && (!t || x.question.toLowerCase().includes(t)));
  }, [s, cat, status, search, practiced]);

  const setPractice = (qid: number, value: boolean) => {
    const prev = practiced;
    const next = new Set(prev);
    if (value) next.add(qid); else next.delete(qid);
    if (next.size === prev.size && [...next].every((x) => prev.has(x))) return;
    setPracticed(next);
    const ids = [...next].sort((a, b) => a - b);
    mutateRef.current({ id, data: { practicedQuestionIds: ids } })
      .then((upd) => {
        qc.setQueryData(getGetInterviewSessionQueryKey(id), upd);
        qc.setQueryData<InterviewSession[]>(getListInterviewSessionsQueryKey(), (old) => old?.map((x) => (x.id === id ? { ...x, practicedQuestionIds: upd.practicedQuestionIds } : x)));
      })
      .catch((e) => {
        setPracticed(prev);
        toast({ title: "Progress not saved", description: errMsg(e) });
      });
  };

  const remove = async () => {
    try {
      await del.mutateAsync({ id });
      qc.setQueryData<InterviewSession[]>(getListInterviewSessionsQueryKey(), (old) => old?.filter((x) => x.id !== id));
      qc.removeQueries({ queryKey: getGetInterviewSessionQueryKey(id) });
      void qc.invalidateQueries({ queryKey: getListInterviewSessionsQueryKey() });
      setConfirm(false);
      toast({ title: "Pack deleted" });
      onDeleted();
    } catch (e) {
      toast({ title: "Could not delete", description: errMsg(e) });
    }
  };

  if (q.isLoading) return <div className="grid gap-3"><Skel className="h-32 w-full" /><SkelCards n={4} h="h-24" /></div>;
  if (q.isError || !s) return <ErrorState onRetry={() => q.refetch()} message={q.isError ? errMsg(q.error) : "This pack could not be found."} />;
  const rtl = s.language === "Arabic";
  const done = practiced.size;
  const allOpen = visible.length > 0 && visible.every((x) => open.has(x.id));

  return (
    <div className="grid gap-4 hr-rise" data-testid={`detail-pack-${s.id}`}>
      <Card className="p-5 md:p-6">
        <div className="flex items-start gap-4">
          <ProgressRing value={done} total={s.questions.length} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[22px] leading-tight md:text-[26px]" data-testid="text-pack-role">{s.role}</h2>
            <p className="mt-1 text-[13px] text-dim">{[s.company, s.location, s.language].filter(Boolean).join(" · ")} · {done} of {s.questions.length} practiced</p>
          </div>
          <button className="hr-btn hr-btn-sm hr-btn-ghost !px-2 text-[#E73A47]" onClick={() => setConfirm(true)} aria-label="Delete pack" data-testid="button-delete-pack"><Trash2 size={15} /></button>
        </div>
        {s.summary && <p className="mt-4 text-[14px] leading-6 text-[#36363B]">{s.summary}</p>}
        {(s.researchNote || s.sources.length > 0) && (
          <div className="mt-4 rounded-[14px] bg-[#F5F5F6] p-4">
            <div className="eyebrow mb-1.5 flex items-center gap-1.5 !text-[10.5px]"><Search size={11} /> Current interview trends · researched {fmtDate(s.researchedAt)}</div>
            {s.researchNote && <p className="text-[13px] leading-6 text-[#36363B]">{s.researchNote}</p>}
            {s.sources.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.sources.map((src, i) => (
                  <a key={i} href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#DEDEE2] bg-white px-2.5 py-1 text-[11.5px] text-[#36363B] hover:border-pink-deep hover:text-pink-deep" data-testid={`link-source-${i}`}>
                    <ExternalLink size={11} /> <span className="truncate">{src.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {drill ? (
        <Drill questions={visible.length ? visible : s.questions} practiced={practiced} onPractice={setPractice} rtl={rtl} onExit={() => setDrill(false)} />
      ) : (
        <>
          <div className="hr-scroll-x -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {(["all", ...CATS] as string[]).map((c) => (
              <button key={c} onClick={() => setCat(c)} className={cn("hr-tap shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors", cat === c ? "border-pink-deep bg-pink-deep text-white" : "border-[#DEDEE2] bg-white text-[#36363B] hover:border-[#9D9EA4]")} data-testid={`filter-category-${c.replace(/\s/g, "-").toLowerCase()}`}>
                {c === "all" ? "All" : c} <span className="mono ml-1 opacity-70">{c === "all" ? s.questions.length : counts[c] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dim" />
              <input className="hr-input !pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions" data-testid="input-search-questions" />
            </div>
            <Segmented options={[{ value: "all", label: "All" }, { value: "todo", label: "To practice" }, { value: "done", label: "Practiced" }]} value={status} onChange={setStatus} testId="seg-status" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setDrill(true)} disabled={!visible.length} data-testid="button-start-drill"><Mic size={13} /> Practice one by one</button>
            <button className="hr-btn hr-btn-sm" onClick={() => setOpen(allOpen ? new Set() : new Set(visible.map((x) => x.id)))} disabled={!visible.length} data-testid="button-expand-all-questions">
              <Layers size={13} /> {allOpen ? "Collapse all" : "Expand all"}
            </button>
            <span className="mono ml-auto text-[11.5px] text-dim">{visible.length} shown</span>
          </div>
          {visible.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[#C6C6CC] p-8 text-center text-[13.5px] text-dim" data-testid="empty-questions">No questions match these filters.</div>
          ) : (
            <div className="grid gap-2">
              {visible.map((x) => (
                <QuestionRow key={x.id} q={x} rtl={rtl} open={open.has(x.id)} onToggle={() => setOpen((o) => { const n = new Set(o); if (n.has(x.id)) n.delete(x.id); else n.add(x.id); return n; })} practiced={practiced.has(x.id)} onPractice={() => setPractice(x.id, !practiced.has(x.id))} />
              ))}
            </div>
          )}
        </>
      )}

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-[20px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this preparation pack?</AlertDialogTitle>
            <AlertDialogDescription>The 50 questions, answer guides and your practice progress for {s.role} will be removed. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-[#E73A47] hover:bg-[#C42F3B]" onClick={(e) => { e.preventDefault(); void remove(); }} disabled={del.isPending} data-testid="button-confirm-delete">
              {del.isPending ? "Deleting" : "Delete pack"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function InterviewCoach() {
  usePageMeta("Interview Coach · Aqion JobHunter AI", "Generate 50 interview questions from a role and job description, researched against current interview practice, with answer guides, follow-ups and practice progress.");
  const list = useListInterviewSessions();
  const [selected, setSelected] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const sessions = list.data ?? [];

  useEffect(() => {
    if (selected === null && !creating && sessions.length) setSelected(sessions[0].id);
    if (selected !== null && list.data && !list.data.some((x) => x.id === selected)) setSelected(list.data[0]?.id ?? null);
  }, [list.data, selected, creating, sessions]);

  const showForm = creating || (!list.isLoading && !list.isError && sessions.length === 0);

  return (
    <div>
      <PageHeader
        eyebrow="Interview Coach"
        title={<>Walk in <span className="serif">already rehearsed</span></>}
        sub="Paste a job description. Aqion JobHunter AI researches how this role is interviewed right now and builds 50 questions with answer guides and follow-ups. Your progress is saved per pack."
        actions={sessions.length > 0 && !creating ? <button className="hr-btn hr-btn-primary" onClick={() => { setCreating(true); setSelected(null); }} data-testid="button-new-pack"><Plus size={15} /> New pack</button> : undefined}
      />
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="order-2 lg:order-1">
          <div className="eyebrow mb-3 flex items-center gap-1.5 px-1"><ListChecks size={12} /> Saved packs</div>
          {list.isLoading ? (
            <div className="grid gap-2">{[0, 1, 2].map((i) => <Skel key={i} className="h-[76px] w-full" />)}</div>
          ) : list.isError ? (
            <ErrorState onRetry={() => list.refetch()} message={errMsg(list.error)} />
          ) : sessions.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[#C6C6CC] bg-white/60 p-5 text-[13px] leading-6 text-dim">No packs yet. Your first one appears here, with practice progress you can return to.</div>
          ) : (
            <div className="grid gap-2">
              {sessions.map((x) => {
                const pct = x.questions.length ? (x.practicedQuestionIds.length / x.questions.length) * 100 : 0;
                const active = !creating && selected === x.id;
                return (
                  <button key={x.id} onClick={() => { setCreating(false); setSelected(x.id); }} className={cn("hr-hover rounded-[14px] border bg-white p-3.5 text-left", active ? "border-pink-deep shadow-[0_0_0_3px_#673DE61F]" : "border-[#DEDEE2]")} data-testid={`card-pack-${x.id}`}>
                    <div className="truncate text-[14px] font-medium">{x.role}</div>
                    <div className="mt-0.5 truncate text-[12px] text-dim">{[x.company, x.language, fmtDate(x.createdAt)].filter(Boolean).join(" · ")}</div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#E9E9EC]"><div className="h-full rounded-full bg-mint transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
                      <span className="mono text-[10.5px] text-dim">{x.practicedQuestionIds.length}/{x.questions.length}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
        <section className="order-1 min-w-0 lg:order-2">
          {showForm ? (
            <div className="grid gap-3">
              {creating && sessions.length > 0 && <button className="hr-btn hr-btn-sm hr-btn-ghost justify-self-start" onClick={() => { setCreating(false); setSelected(sessions[0]?.id ?? null); }} data-testid="button-cancel-new"><ArrowLeft size={13} /> Back to packs</button>}
              <NewPackForm onCreated={(s) => { setCreating(false); setSelected(s.id); }} />
            </div>
          ) : list.isLoading ? (
            <SkelCards n={3} h="h-28" />
          ) : list.isError ? null : selected !== null ? (
            <PackDetail key={selected} id={selected} onDeleted={() => setSelected(null)} />
          ) : (
            <Empty title="Pick a pack" body="Choose a saved pack to keep practicing." icon={<GraduationCap size={22} />} />
          )}
        </section>
      </div>
    </div>
  );
}
