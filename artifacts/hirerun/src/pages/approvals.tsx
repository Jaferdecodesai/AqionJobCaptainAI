import { useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, CircleHelp, ExternalLink, Inbox, MapPin, Sparkles, X } from "lucide-react";
import { useApproveMatch, useListMatches, useSkipMatch, getListMatchesQueryKey, type Match, type MatchStatus } from "@workspace/api-client-react";
import { CheckBurst, Chip, CompanyBadge, Empty, ErrorState, PageHeader, ScoreRing, Segmented, SkelCards } from "@/components/hr";
import { ago, sourceLabel, workModeLabel } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const empties: Record<MatchStatus, [string, string]> = {
  new: ["Inbox zero. Nicely done.", "Every new match has been reviewed. The next run brings fresh ones at 09:00 or 18:00 Gulf time."],
  needs_answer: ["Nothing is blocked.", "When a role needs a fact the agent cannot know, it will wait here for you."],
  approved: ["Nothing approved yet.", "Approve a match and it lands in your application tracker with the link to apply."],
  skipped: ["Nothing skipped.", "Roles you pass on are kept here, in case you change your mind."],
};

export default function Approvals() {
  const [status, setStatus] = useState<MatchStatus>("new");
  const q = useListMatches({ status }, { query: { queryKey: getListMatchesQueryKey({ status }) } });

  return (
    <div>
      <PageHeader eyebrow="Approvals" title={<>Ready <span className="serif text-sand">when you are</span>.</>} sub="Prepared by your agent. Nothing goes anywhere without your say." />
      <div className="mb-6 overflow-x-auto">
        <Segmented
          testId="tabs-status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "new", label: "New" },
            { value: "needs_answer", label: "Needs answer" },
            { value: "approved", label: "Approved" },
            { value: "skipped", label: "Skipped" },
          ]}
        />
      </div>
      {q.isLoading ? (
        <SkelCards n={3} h="h-48" />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <Empty icon={<Inbox size={30} />} title={empties[status][0]} body={empties[status][1]} action={status !== "new" ? undefined : <Link href="/app" className="hr-btn">Back to today</Link>} />
      ) : (
        <div className="grid gap-4">
          <AnimatePresence initial={false} mode="popLayout">
            {q.data.map((m, i) => <MatchCard key={m.id} m={m} index={i} />)}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export function MatchCard({ m, index = 0 }: { m: Match; index?: number }) {
  const approve = useApproveMatch();
  const skip = useSkipMatch();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [done, setDone] = useState<null | "approved" | "skipped">(null);

  const after = (kind: "approved" | "skipped") => {
    setDone(kind);
    setTimeout(() => refresh("matches", "summary", "activity", "applications", "match"), kind === "approved" ? 700 : 250);
  };
  const onApprove = () => approve.mutate({ id: m.id }, { onSuccess: () => { after("approved"); toast({ title: "Approved", description: `${m.job.title} at ${m.job.company} is in your tracker.` }); }, onError: (e) => toast({ title: "Could not approve", description: errMsg(e) }) });
  const onSkip = () => skip.mutate({ id: m.id, data: {} }, { onSuccess: () => { after("skipped"); toast({ title: `${m.job.company} skipped`, description: "Nothing was sent." }); }, onError: (e) => toast({ title: "Could not skip", description: errMsg(e) }) });
  const actionable = m.status === "new" || m.status === "needs_answer";

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { delay: index * 0.04, type: "spring", stiffness: 340, damping: 30 } }}
      exit={{ opacity: 0, x: done === "skipped" ? -40 : 40, scale: 0.98, transition: { duration: 0.2 } }}
      className="hr-card relative overflow-hidden p-6"
      data-testid={`card-match-${m.id}`}
    >
      <AnimatePresence>
        {done === "approved" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-[#121A18]/90 text-[14px] text-mint">
            <CheckBurst /> Approved
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-wrap items-start gap-4">
        <CompanyBadge name={m.job.company} />
        <div className="min-w-0 flex-1">
          <Link href={`/app/matches/${m.id}`} className="block text-[17px] font-medium tracking-[-0.015em] hover:text-indigo-soft" data-testid={`link-match-${m.id}`}>{m.job.title}</Link>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-dim">
            <span className="text-[#C3C7D4]">{m.job.company}</span>
            <span className="flex items-center gap-1"><MapPin size={11} /> {m.job.location}</span>
            {m.job.workMode && <span>{workModeLabel[m.job.workMode]}</span>}
            <span>found {ago(m.createdAt)}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden flex-col items-end gap-1 sm:flex">
            {m.cvLabel && <Chip>CV · {m.cvLabel}</Chip>}
            <span className="text-[10.5px] text-dim">{m.scoredBy === "ai" ? "AI scored" : "Keyword scored"} · {sourceLabel[m.job.source]}</span>
          </div>
          <ScoreRing score={m.score} />
        </div>
      </div>
      <p className="mt-4 text-[13.5px] text-[#C9CCD8]">{m.verdict}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {m.strengths.length > 0 && (
          <div>
            <div className="eyebrow mb-2 !text-mint">Why you fit</div>
            <ul className="grid gap-1.5 text-[12.5px] text-[#C3C7D4]">{m.strengths.slice(0, 3).map((s) => <li key={s} className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-mint" />{s}</li>)}</ul>
          </div>
        )}
        {m.gaps.length > 0 && (
          <div>
            <div className="eyebrow mb-2 !text-amber">Honest gaps</div>
            <ul className="grid gap-1.5 text-[12.5px] text-[#C3C7D4]">{m.gaps.slice(0, 3).map((s) => <li key={s} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-amber" />{s}</li>)}</ul>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex items-center gap-2">
          <Link href={`/app/matches/${m.id}`} className="hr-btn hr-btn-sm hr-btn-ghost" data-testid={`link-details-${m.id}`}>Details <ArrowUpRight size={13} /></Link>
          <a href={m.job.url} target="_blank" rel="noreferrer" className="hr-btn hr-btn-sm hr-btn-ghost" data-testid={`link-posting-${m.id}`}>Posting <ExternalLink size={12} /></a>
          {m.hasTailoring && <span className="flex items-center gap-1 text-[11.5px] text-indigo-soft"><Sparkles size={12} /> Tailored</span>}
        </div>
        {actionable ? (
          <div className="flex gap-2">
            {m.status === "needs_answer" && (
              <Link href={`/app/matches/${m.id}`} className="hr-btn hr-btn-sm !border-[#4A3D30] !bg-[#2A241D] !text-sand" data-testid={`link-answer-${m.id}`}><CircleHelp size={13} /> Answer</Link>
            )}
            <button className="hr-btn hr-btn-sm" onClick={onSkip} disabled={skip.isPending || approve.isPending || !!done} data-testid={`button-skip-${m.id}`}><X size={13} /> Skip</button>
            <button className="hr-btn hr-btn-sm hr-btn-primary" onClick={onApprove} disabled={approve.isPending || skip.isPending || !!done} data-testid={`button-approve-${m.id}`}><Check size={13} /> {approve.isPending ? "Approving" : "Approve"}</button>
          </div>
        ) : (
          m.status === "approved" ? <Chip tone="#3DDC97"><Check size={11} /> Approved</Chip> : (
          <button className="hr-btn hr-btn-sm" onClick={onApprove} disabled={approve.isPending || !!done} data-testid={`button-reconsider-${m.id}`}><Check size={13} /> Approve after all</button>
        )
        )}
      </div>
    </motion.article>
  );
}
