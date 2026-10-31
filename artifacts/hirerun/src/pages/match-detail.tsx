import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Copy, ExternalLink, MapPin, Sparkles, X } from "lucide-react";
import { useApproveMatch, useGetMatch, useSkipMatch, useTailorMatch, getGetMatchQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CheckBurst, Chip, CompanyBadge, Empty, ErrorState, ScoreRing, Skel } from "@/components/hr";
import { QuestionCard } from "@/components/question-card";
import { ago, gulfDateTime, sourceLabel, workModeLabel } from "@/lib/format";
import { useRefresh, errMsg, errStatus } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const TAILOR_STEPS = ["Re-reading your CV", "Matching your experience to the role", "Drafting the summary", "Choosing highlights you can back up", "Writing a short cover note", "Truth-checking every line"];

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isFinite(id) && id > 0;
  const q = useGetMatch(id, { query: { enabled: valid, queryKey: getGetMatchQueryKey(id) } });
  const qc = useQueryClient();
  const tailor = useTailorMatch();
  const approve = useApproveMatch();
  const skip = useSkipMatch();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [elapsed, setElapsed] = useState(0);
  const [skipOpen, setSkipOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [approvedFlash, setApprovedFlash] = useState(false);

  useEffect(() => {
    if (!tailor.isPending) { setElapsed(0); return; }
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [tailor.isPending]);

  if (!valid || (q.isError && errStatus(q.error) === 404)) {
    return <Empty title="That match has moved on." body="It may have been removed after a re-scan." action={<Link href="/app/approvals" className="hr-btn">Back to approvals</Link>} />;
  }
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  const m = q.data;
  if (!m) {
    return (
      <div className="grid gap-4">
        <Skel className="h-6 w-40" />
        <Skel className="h-40 rounded-[20px]" />
        <div className="grid gap-4 md:grid-cols-2"><Skel className="h-64 rounded-[20px]" /><Skel className="h-64 rounded-[20px]" /></div>
      </div>
    );
  }

  const doTailor = () =>
    tailor.mutate({ id }, {
      onSuccess: (detail) => { qc.setQueryData(getGetMatchQueryKey(id), detail); refresh("matches", "activity"); toast({ title: "Tailored version ready", description: "Every line traces back to your CV or your answers." }); },
      onError: (e) => toast({ title: "Could not tailor this one", description: errMsg(e) }),
    });
  const doApprove = () =>
    approve.mutate({ id }, {
      onSuccess: () => { setApprovedFlash(true); setTimeout(() => setApprovedFlash(false), 1600); refresh("match", "matches", "summary", "activity", "applications"); },
      onError: (e) => toast({ title: "Could not approve", description: errMsg(e) }),
    });
  const doSkip = () =>
    skip.mutate({ id, data: reason.trim() ? { reason: reason.trim() } : {} }, {
      onSuccess: () => { setSkipOpen(false); refresh("match", "matches", "summary", "activity"); toast({ title: `${m.job.company} skipped`, description: "Nothing was sent." }); },
      onError: (e) => toast({ title: "Could not skip", description: errMsg(e) }),
    });
  const copy = (t: string) => navigator.clipboard?.writeText(t).then(() => toast({ title: "Copied" }));
  const openQs = m.openQuestions.filter((x) => x.status === "open");
  const stepIdx = Math.min(TAILOR_STEPS.length - 1, Math.floor(elapsed / 3.5));

  return (
    <div>
      <Link href="/app/approvals" className="mb-6 inline-flex items-center gap-1.5 text-[12.5px] text-dim hover:text-text" data-testid="link-back-approvals"><ArrowLeft size={14} /> Approvals</Link>

      <Card className="relative overflow-hidden p-6 md:p-8 hr-rise">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,#6E6BFF1F,transparent)]" />
        <div className="relative flex flex-wrap items-start gap-5">
          <CompanyBadge name={m.job.company} size={52} />
          <div className="min-w-0 flex-1">
            <h1 className="text-[26px] font-medium leading-tight tracking-[-0.03em] md:text-[30px]" data-testid="text-job-title">{m.job.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-dim">
              <span className="text-[#C3C7D4]">{m.job.company}</span>
              <span className="flex items-center gap-1"><MapPin size={12} />{m.job.location}</span>
              {m.job.workMode && <span>{workModeLabel[m.job.workMode]}</span>}
              {m.job.department && <span>{m.job.department}</span>}
              {m.job.postedAt && <span>posted {ago(m.job.postedAt)}</span>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip>{sourceLabel[m.job.source]}</Chip>
              {m.cvLabel && <Chip>Scored with CV · {m.cvLabel}</Chip>}
              <Chip>{m.scoredBy === "ai" ? "AI scored" : "Keyword scored"}</Chip>
              <Chip tone={m.status === "approved" ? "#3DDC97" : m.status === "needs_answer" ? "#E8C9A0" : m.status === "skipped" ? "#9398A8" : "#B5B3FF"}>
                {m.status === "needs_answer" ? "Needs your answer" : m.status[0].toUpperCase() + m.status.slice(1)}
              </Chip>
            </div>
          </div>
          <ScoreRing score={m.score} size={84} stroke={6} />
        </div>
        <p className="relative mt-6 max-w-3xl text-[15px] leading-relaxed text-[#D2D5E0]">{m.verdict}</p>
        <div className="relative mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
          <a href={m.job.url} target="_blank" rel="noreferrer" className="hr-btn" data-testid="link-original-posting">Original posting <ExternalLink size={13} /></a>
          <div className="ml-auto flex items-center gap-2">
            <AnimatePresence>{approvedFlash && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><CheckBurst size={34} /></motion.span>}</AnimatePresence>
            {m.status !== "skipped" && m.status !== "approved" && (
              <button className="hr-btn" onClick={() => setSkipOpen((o) => !o)} data-testid="button-skip"><X size={14} /> Skip</button>
            )}
            {m.status !== "approved" ? (
              <button className="hr-btn hr-btn-primary" onClick={doApprove} disabled={approve.isPending} data-testid="button-approve"><Check size={14} /> {approve.isPending ? "Approving" : "Approve"}</button>
            ) : (
              <Link href="/app/applications" className="hr-btn hr-btn-mint" data-testid="link-tracker"><Check size={14} /> In your tracker</Link>
            )}
          </div>
        </div>
        <AnimatePresence>
          {skipOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input className="hr-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional: why skip? It helps the agent learn (e.g. too junior, wrong emirate)" data-testid="input-skip-reason" />
                <button className="hr-btn" onClick={doSkip} disabled={skip.isPending} data-testid="button-confirm-skip">{skip.isPending ? "Skipping" : "Skip role"}</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {openQs.length > 0 && (
        <div className="mt-4">
          <div className="eyebrow mb-3 !text-sand">The agent needs {openQs.length === 1 ? "one fact" : `${openQs.length} facts`} from you</div>
          <div className="grid gap-4 md:grid-cols-2">{openQs.map((x) => <QuestionCard key={x.id} q={x} showJob={false} />)}</div>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        <div className="grid content-start gap-4">
          <Card className="p-6">
            <div className="eyebrow mb-3 !text-mint">Strengths</div>
            {m.strengths.length ? <ul className="grid gap-2 text-[13.5px]">{m.strengths.map((s) => <li key={s} className="flex gap-2.5"><Check size={14} className="mt-0.5 shrink-0 text-mint" />{s}</li>)}</ul> : <p className="text-[13px] text-dim">None noted.</p>}
            <div className="eyebrow mb-3 mt-6 !text-amber">Gaps, stated plainly</div>
            {m.gaps.length ? <ul className="grid gap-2 text-[13.5px]">{m.gaps.map((s) => <li key={s} className="flex gap-2.5"><span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />{s}</li>)}</ul> : <p className="text-[13px] text-dim">No meaningful gaps found.</p>}
          </Card>
          <Card className="p-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="eyebrow">Job description</div>
              <span className="text-[11px] text-dim">found {gulfDateTime(m.createdAt)}</span>
            </div>
            <div className="max-h-[520px] overflow-y-auto whitespace-pre-line pr-2 text-[13px] leading-relaxed text-[#BFC3D0]" data-testid="text-description">{m.description || "No description provided by the employer."}</div>
          </Card>
        </div>

        <Card className="relative overflow-hidden p-6 md:p-7" data-testid="card-tailoring">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[15px] font-medium"><Sparkles size={16} className="text-indigo-soft" /> Tailored material</div>
              <p className="mt-1 text-[12px] text-dim">Built only from your CV and answers bank.</p>
            </div>
            <button className="hr-btn hr-btn-sm hr-btn-primary" onClick={doTailor} disabled={tailor.isPending} data-testid="button-tailor">
              <Sparkles size={13} /> {tailor.isPending ? "Writing..." : m.hasTailoring ? "Rewrite" : "Write tailored version"}
            </button>
          </div>
          {tailor.isPending ? (
            <div className="mt-8">
              <div className="h-1 overflow-hidden rounded-full bg-[#232536]"><div className="hr-indet h-full w-full rounded-full bg-indigo" /></div>
              <div className="mt-6 grid gap-2.5">
                {TAILOR_STEPS.map((t, i) => (
                  <div key={t} className={`flex items-center gap-2.5 text-[13px] transition-opacity ${i <= stepIdx ? "opacity-100" : "opacity-30"}`}>
                    {i < stepIdx ? <Check size={14} className="text-mint" /> : i === stepIdx ? <span className="h-1.5 w-1.5 rounded-full bg-indigo hr-pulse" /> : <span className="h-1.5 w-1.5 rounded-full bg-[#3A3F52]" />}
                    {t}
                  </div>
                ))}
              </div>
              <p className="mono mt-6 text-[11.5px] text-dim">{elapsed}s · usually about 20s</p>
            </div>
          ) : m.tailoredSummary || m.coverNote || m.tailoredHighlights.length ? (
            <div className="mt-6 grid gap-6">
              {m.tailoredSummary && (
                <Block title="Summary" onCopy={() => copy(m.tailoredSummary ?? "")}><p className="text-[14px] leading-relaxed text-[#D8DBE5]">{m.tailoredSummary}</p></Block>
              )}
              {m.tailoredHighlights.length > 0 && (
                <Block title="Highlights" onCopy={() => copy(m.tailoredHighlights.map((h) => "- " + h).join("\n"))}>
                  <ul className="grid gap-2 text-[13.5px] text-[#D8DBE5]">{m.tailoredHighlights.map((h) => <li key={h} className="flex gap-2.5"><span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-indigo-soft" />{h}</li>)}</ul>
                </Block>
              )}
              {m.coverNote && (
                <Block title="Cover note" onCopy={() => copy(m.coverNote ?? "")}>
                  <p className="whitespace-pre-line rounded-[14px] border border-line bg-[#10121A] p-4 text-[13.5px] leading-relaxed text-[#D8DBE5]">{m.coverNote}</p>
                </Block>
              )}
            </div>
          ) : (
            <div className="mt-10 py-8 text-center">
              <div className="serif text-[28px] text-sand">Nothing written yet.</div>
              <p className="mx-auto mt-2 max-w-xs text-[12.5px] text-dim">Ask for a tailored version and the agent will draft a summary, highlights and a cover note for this role.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Block({ title, children, onCopy }: { title: string; children: ReactNode; onCopy: () => void }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="eyebrow">{title}</span>
        <button className="hr-btn hr-btn-sm hr-btn-ghost !h-7" onClick={onCopy} aria-label={`Copy ${title}`}><Copy size={12} /> Copy</button>
      </div>
      {children}
    </div>
  );
}
