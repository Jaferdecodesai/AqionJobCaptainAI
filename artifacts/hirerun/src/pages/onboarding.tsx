import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useClerk } from "@clerk/react";
import {
  useCreateAnswer,
  useGetProfile,
  useListAnswers,
  useListCvs,
  useStartRun,
  useUpdateProfile,
  type AnswerCategory,
  type Plan,
  type Portal,
} from "@workspace/api-client-react";
import { CvManager } from "@/components/cv-manager";
import { ProfileFields, fromDraft, toDraft, type ProfileDraft } from "@/components/profile-fields";
import { Skel, Wordmark } from "@/components/hr";
import { cn } from "@/lib/utils";
import { useRefresh, errMsg, errStatus } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const STARTERS: { q: string; c: AnswerCategory; ph: string }[] = [
  { q: "What is your current UAE visa status?", c: "work_authorization", ph: "e.g. UAE residence visa via current employer, valid to 2027" },
  { q: "What is your notice period?", c: "availability", ph: "e.g. 30 days, negotiable to 2 weeks" },
  { q: "What is your expected monthly salary in AED?", c: "compensation", ph: "e.g. AED 28,000 per month, all-inclusive" },
  { q: "Do you hold a valid UAE driving licence?", c: "personal", ph: "e.g. Yes, UAE light vehicle licence" },
  { q: "Are you willing to relocate within the UAE?", c: "availability", ph: "e.g. Yes to Abu Dhabi, not to the Northern Emirates" },
  { q: "What is your Arabic proficiency?", c: "personal", ph: "e.g. Basic conversational" },
];

const STEPS = ["About you", "Your CVs", "Answers", "Plan"];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { signOut } = useClerk();
  const { data: profile, isLoading } = useGetProfile();
  const { data: cvs } = useListCvs();
  const { data: bank } = useListAnswers();
  const update = useUpdateProfile();
  const createAnswer = useCreateAnswer();
  const startRun = useStartRun();
  const refresh = useRefresh();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfileDraft>(toDraft(null));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<Plan>("single");
  const [portal, setPortal] = useState<Portal>("bayt");
  const [busy, setBusy] = useState(false);
  const inited = useRef(false);

  useEffect(() => {
    if (profile && !inited.current) {
      inited.current = true;
      setDraft(toDraft(profile));
      setPlan(profile.plan);
      if (profile.selectedPortal && profile.selectedPortal !== "linkedin") setPortal(profile.selectedPortal);
      if (profile.onboardingComplete) setLocation("/app");
    }
  }, [profile, setLocation]);

  const existing = new Set((bank ?? []).map((a) => a.question.trim().toLowerCase()));

  const saveProfile = (then: () => void) =>
    update.mutate({ data: fromDraft(draft) }, { onSuccess: () => { refresh("profile"); then(); }, onError: (e) => toast({ title: "Could not save", description: errMsg(e) }) });

  const saveAnswers = async () => {
    const todo = STARTERS.filter((s) => answers[s.q]?.trim() && !existing.has(s.q.toLowerCase()));
    setBusy(true);
    try {
      for (const s of todo) await createAnswer.mutateAsync({ data: { question: s.q, answer: answers[s.q].trim(), category: s.c } });
      refresh("answers");
      setStep(3);
    } catch (e) {
      toast({ title: "Could not save an answer", description: errMsg(e) });
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setBusy(true);
    try {
      await update.mutateAsync({ data: { plan, selectedPortal: plan === "single" ? portal : null, onboardingComplete: true } });
      try {
        await startRun.mutateAsync();
      } catch (e) {
        if (errStatus(e) !== 409) toast({ title: "First run will start at the next scheduled time", description: errMsg(e) });
      }
      await refresh("profile", "summary", "runs", "activity");
      setLocation("/app");
    } catch (e) {
      toast({ title: "Could not finish setup", description: errMsg(e) });
    } finally {
      setBusy(false);
    }
  };

  const canNext0 = draft.fullName.trim() && draft.targetTitles.length > 0;

  return (
    <div className="min-h-[100dvh]">
      <header className="hr-glass hr-safe-top sticky top-0 z-20 border-b border-[#DEDEE2]">
        <div className="mx-auto flex h-14 max-w-[980px] items-center justify-between px-5 md:h-16">
          <Wordmark />
          <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => signOut({ redirectUrl: basePath || "/" })} data-testid="button-sign-out">Sign out</button>
        </div>
      </header>
      <div className="mx-auto max-w-[980px] px-5 pb-32 pt-6 md:pt-10">
        <div className="flex items-center gap-2" data-testid="onboarding-steps">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 flex-col gap-2">
              <div className="h-1 overflow-hidden rounded-full bg-[#F5F5F6]">
                <motion.div className="h-full rounded-full bg-indigo" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} style={{ transformOrigin: "left" }} transition={{ type: "spring", stiffness: 300, damping: 34 }} />
              </div>
              <span className={cn("flex items-center gap-1.5 text-[11.5px]", i <= step ? "text-text" : "text-dim")}>
                {i < step ? <Check size={12} className="text-mint" /> : <span className="mono">{i + 1}</span>} {s}
              </span>
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="mt-12 grid gap-4"><Skel className="h-8 w-1/2" /><Skel className="h-64" /></div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.2 }} className="mt-8 md:mt-12">
              {step === 0 && (
                <>
                  <Intro title={<>Let us start with <span className="serif text-sand">you</span>.</>} sub="Five minutes now saves you hours of forms. Only write what is true; the agent will hold you to it." />
                  <div className="hr-card p-6 md:p-8"><ProfileFields value={draft} onChange={setDraft} /></div>
                  <Footer>
                    <span className="text-[12px] text-dim">{canNext0 ? "Looks good." : "Your name and at least one target title, please."}</span>
                    <button className="hr-btn hr-btn-primary" disabled={!canNext0 || update.isPending} onClick={() => saveProfile(() => setStep(1))} data-testid="button-next-step">
                      {update.isPending ? "Saving..." : "Continue"} <ArrowRight size={14} />
                    </button>
                  </Footer>
                </>
              )}
              {step === 1 && (
                <>
                  <Intro title={<>Your CVs, <span className="serif text-sand">read properly</span>.</>} sub="Upload up to three versions, say a finance one and a strategy one. The agent picks the best fit per role and shows you what it understood." />
                  <CvManager compact />
                  <Footer>
                    <button className="hr-btn hr-btn-ghost" onClick={() => setStep(0)}><ArrowLeft size={14} /> Back</button>
                    <button className="hr-btn hr-btn-primary" disabled={!cvs?.length} onClick={() => setStep(2)} data-testid="button-next-step">
                      {cvs?.length ? "Continue" : "Upload at least one CV"} <ArrowRight size={14} />
                    </button>
                  </Footer>
                </>
              )}
              {step === 2 && (
                <>
                  <Intro title={<>Questions UAE forms <span className="serif text-sand">always</span> ask.</>} sub="Answer the ones you can. Leave any blank and the agent will ask when a role needs it. Nothing here is prefilled or guessed." />
                  <div className="grid gap-3">
                    {STARTERS.map((s, i) => {
                      const saved = existing.has(s.q.toLowerCase());
                      return (
                        <div key={s.q} className="hr-card p-5">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[14px] font-medium">{s.q}</span>
                            {saved && <span className="flex items-center gap-1 text-[11.5px] text-mint"><Check size={12} /> Saved</span>}
                          </div>
                          {!saved && (
                            <input className="hr-input mt-3" data-testid={`input-starter-${i}`} value={answers[s.q] ?? ""} onChange={(e) => setAnswers({ ...answers, [s.q]: e.target.value })} placeholder={s.ph} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <Footer>
                    <button className="hr-btn hr-btn-ghost" onClick={() => setStep(1)}><ArrowLeft size={14} /> Back</button>
                    <button className="hr-btn hr-btn-primary" disabled={busy} onClick={saveAnswers} data-testid="button-next-step">
                      {busy ? "Saving..." : "Continue"} <ArrowRight size={14} />
                    </button>
                  </Footer>
                </>
              )}
              {step === 3 && (
                <>
                  <Intro title={<>Pick your <span className="serif text-sand">reach</span>.</>} sub="Portals switch on in stages. Today the agent scans UAE company career sites for everyone; your plan decides which portals join as they go live. Nothing is charged until then." />
                  <div className="grid gap-4 md:grid-cols-2">
                    {([
                      { v: "single" as Plan, name: "One portal", price: "50", body: "One of Indeed, Naukrigulf or Bayt. 20 applications a day, emails included." },
                      { v: "all" as Plan, name: "All portals", price: "100", body: "Indeed, Naukrigulf, Bayt and LinkedIn. 20 a day on each portal." },
                    ]).map((p) => (
                      <button key={p.v} type="button" onClick={() => setPlan(p.v)} data-testid={`button-plan-${p.v}`} className={cn("hr-card hr-hover p-6 text-left", plan === p.v && "!border-indigo bg-pink-soft")}>
                        <div className="flex items-center justify-between">
                          <span className="text-[15px] font-medium">{p.name}</span>
                          <span className={cn("grid h-5 w-5 place-items-center rounded-full border", plan === p.v ? "border-text bg-text text-white" : "border-line")}>{plan === p.v && <Check size={12} />}</span>
                        </div>
                        <div className="mt-4 flex items-baseline gap-1.5"><span className="text-[12px] text-dim">AED</span><span className="mono text-[40px] leading-none">{p.price}</span><span className="text-[12px] text-dim">/ month</span></div>
                        <p className="mt-3 text-[13px] text-dim">{p.body}</p>
                      </button>
                    ))}
                  </div>
                  <AnimatePresence>
                    {plan === "single" && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="hr-card mt-4 p-5">
                          <div className="mb-3 text-[13px] font-medium">Which portal?</div>
                          <div className="flex flex-wrap gap-2">
                            {(["indeed", "naukrigulf", "bayt"] as Portal[]).map((p) => (
                              <button key={p} type="button" onClick={() => setPortal(p)} data-testid={`button-portal-${p}`} className={cn("hr-btn", portal === p && "!border-indigo !bg-pink-soft !text-indigo-soft")}>
                                {p === "naukrigulf" ? "Naukrigulf" : p === "bayt" ? "Bayt" : "Indeed"}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <Footer>
                    <button className="hr-btn hr-btn-ghost" onClick={() => setStep(2)}><ArrowLeft size={14} /> Back</button>
                    <button className="hr-btn hr-btn-primary hr-btn-lg" disabled={busy} onClick={finish} data-testid="button-finish-onboarding">
                      {busy ? "Starting your first run..." : "Finish and start my first run"} <ArrowRight size={15} />
                    </button>
                  </Footer>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function Intro({ title, sub }: { title: ReactNode; sub: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.03em] md:text-[44px] md:tracking-[-0.04em]">{title}</h1>
      <p className="mt-3 max-w-xl text-[14px] text-dim">{sub}</p>
    </div>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return <div className="mt-8 flex items-center justify-between gap-3 max-md:sticky max-md:bottom-0 max-md:z-20 max-md:-mx-5 max-md:border-t max-md:border-[#DEDEE2] max-md:bg-[#F7F3EC]/92 max-md:px-5 max-md:pt-3 max-md:pb-[calc(env(safe-area-inset-bottom)+12px)] max-md:backdrop-blur-xl">{children}</div>;
}
