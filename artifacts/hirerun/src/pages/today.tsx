import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Activity, ArrowUpRight, BriefcaseBusiness, Check, CheckCheck, CircleHelp, Clock3, FileText, Play, Radar, Send, UserRound, X } from "lucide-react";
import {
  useGetDashboardSummary,
  useListActivity,
  useListRuns,
  useStartRun,
  getGetDashboardSummaryQueryKey,
  getListActivityQueryKey,
  getListRunsQueryKey,
  type ActivityItemKind,
} from "@workspace/api-client-react";
import { Card, ErrorState, RunRing, Skel, useNow } from "@/components/hr";
import { ago, countdown, gulfDateTime, gulfHour, gulfTime, gulfToday } from "@/lib/format";
import { useRefresh, errMsg, errStatus } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const kindIcon: Record<ActivityItemKind, typeof Activity> = {
  run: Radar, match: CheckCheck, approval: Check, skip: X, question: CircleHelp, application: Send, cv: FileText, profile: UserRound,
};
const kindTone: Record<ActivityItemKind, string> = {
  run: "#673DE6", match: "#673DE6", approval: "#009E5B", skip: "#797980", question: "#C46C00", application: "#009E5B", cv: "#673DE6", profile: "#797980",
};

const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 320, damping: 30 } } };

export default function Today() {
  const now = useNow();
  const summaryQ = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey(), refetchInterval: (q) => (q.state.data?.runInProgress ? 5000 : false) },
  });
  const s = summaryQ.data;
  const running = !!s?.runInProgress;
  const runsQ = useListRuns({ query: { queryKey: getListRunsQueryKey(), refetchInterval: running ? 5000 : false } });
  const activityQ = useListActivity({ limit: 12 }, { query: { queryKey: getListActivityQueryKey({ limit: 12 }), refetchInterval: running ? 5000 : false } });
  const startRun = useStartRun();
  const refresh = useRefresh();
  const { toast } = useToast();

  // When a run finishes, pull the final runs/activity/matches once more.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (wasRunning.current && !running) refresh("summary", "runs", "activity", "matches", "questions", "insights");
    wasRunning.current = running;
  }, [running, refresh]);

  const run = () =>
    startRun.mutate(undefined, {
      onSuccess: () => { refresh("summary", "runs", "activity"); toast({ title: "Run started", description: "Scanning UAE career sites now. This page updates as it goes." }); },
      onError: (e) => {
        if (errStatus(e) === 409) { toast({ title: "Already running", description: "A run is in progress. Hang tight." }); refresh("summary", "runs"); }
        else toast({ title: "Could not start a run", description: errMsg(e) });
      },
    });

  if (summaryQ.isError) return <ErrorState onRetry={() => summaryQ.refetch()} />;

  const h = gulfHour();
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const maxFunnel = Math.max(1, ...(s?.funnel.map((f) => f.count) ?? [1]));
  const checklistDone = s ? s.setupChecklist.every((c) => c.done) : true;

  return (
    <div>
      <div className="flex flex-col gap-4 pb-6 pt-1 md:flex-row md:items-end md:justify-between md:pb-8 hr-rise">
        <div>
          <div className="eyebrow mb-3">{gulfToday()}</div>
          <h1 className="text-[28px] font-medium leading-[1.1] tracking-[-0.03em] md:text-[38px] md:tracking-[-0.04em]" data-testid="text-greeting">
            {greet}{s?.firstName ? `, ${s.firstName}` : ""}.
          </h1>
          <p className="mt-2 text-[13.5px] text-dim">
            {!s ? "Checking what your agent did..." : running ? "Your agent is out scanning right now." : s.agentPaused ? "Your agent is paused. Nothing new will arrive until you resume." : s.lastRunAt ? `Last run finished ${ago(s.lastRunAt)}. Here is where things stand.` : "Your first run is on its way."}
          </p>
        </div>
      </div>

      {!s ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Skel className="h-[260px] rounded-[20px] md:col-span-2" />
          <Skel className="h-[260px] rounded-[20px]" />
          <Skel className="h-[170px] rounded-[20px]" />
          <Skel className="h-[170px] rounded-[20px]" />
          <Skel className="h-[170px] rounded-[20px]" />
        </div>
      ) : (
        <motion.div variants={{ show: { transition: { staggerChildren: 0.045 } } }} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-3">
          {/* Hero: interviews */}
          <motion.section variants={item} className="hr-card relative overflow-hidden p-7 md:col-span-2" style={{ background: "linear-gradient(118deg,#E6E8FF,#F5F6FF 58%,#DCF8E3)" }} data-testid="card-interviews">
            <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,#673DE655,transparent)]" />
            <div className="flex items-center justify-between text-[13px] text-[#36363B]">
              <span>Interviews</span>
              <span className="rounded-md border border-line px-2 py-0.5 text-[10px] tracking-wider text-sand">THE NUMBER THAT MATTERS</span>
            </div>
            <div className="mt-2 flex flex-wrap items-end gap-x-8 gap-y-2">
              <motion.span initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="serif text-[128px] leading-[0.95] text-sand md:text-[160px]" data-testid="text-interviews">
                {s.interviews}
              </motion.span>
              <div className="mb-6 max-w-[260px] text-[13px] text-[#36363B]">
                {s.interviews > 0 ? "Real conversations with UAE employers. Prepare well; your tracker has the details." : "None yet. The right conversations come from fewer, truer applications. Keep approving the good ones."}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4 text-[12px] text-dim">
              <span><span className="mono text-text">{s.totalApplications}</span> applications tracked · <span className="mono text-text">{s.submittedThisWeek}</span> submitted this week</span>
              <Link href="/app/applications" className="flex items-center gap-1.5 text-pink-deep hover:text-text" data-testid="link-view-applications">Open tracker <ArrowUpRight size={13} /></Link>
            </div>
          </motion.section>

          {/* Run */}
          <motion.section variants={item} className="hr-card flex flex-col p-6" data-testid="card-run">
            <div className="flex items-center justify-between text-[13px] text-[#36363B]"><span>{running ? "Run in progress" : "Next run"}</span><Clock3 size={15} className="text-dim" /></div>
            {running ? (
              <div className="mt-5 flex items-center gap-4">
                <RunRing size={58} label={<Radar size={18} className="text-indigo-soft" />} />
                <div>
                  <div className="text-[17px] font-medium">Scanning career sites</div>
                  <div className="text-[12px] text-dim">Scoring each role against your CV</div>
                </div>
              </div>
            ) : (
              <>
                <div className="mono mt-5 text-[40px] leading-tight tracking-[-0.04em]" data-testid="text-next-run">{s.agentPaused ? "Paused" : s.scheduleEnabled === false ? "Off" : countdown(s.nextRunAt, now)}</div>
                <div className="mt-1 text-[12px] text-dim">{s.agentPaused ? "Resume from the top bar." : s.scheduleEnabled === false ? "Both Gulf-time scans are off. Turn one on in Profile." : `${gulfDateTime(s.nextRunAt)} Gulf time`}</div>
              </>
            )}
            <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
              <span className="text-[11.5px] text-dim">Last: <span className="mono text-[#36363B]">{s.lastRunAt ? gulfDateTime(s.lastRunAt) : "never"}</span></span>
              <button className="hr-btn hr-btn-sm hr-btn-primary" onClick={run} disabled={running || startRun.isPending || s.agentPaused} data-testid="button-run-now">
                <Play size={12} /> {startRun.isPending ? "Starting" : running ? "Running" : "Run now"}
              </button>
            </div>
          </motion.section>

          <Stat variants href="/app/approvals" label="Awaiting your approval" value={s.newMatches} tone="#673DE6" icon={CheckCheck} sub="Scored, truth-checked, prepared. Needs your green light." testId="card-new-matches" />
          <Stat variants href="/app/pending" label="Questions for you" value={s.needsAnswer} tone="#C46C00" icon={CircleHelp} sub="Facts only you know. We would rather ask than assume." testId="card-needs-answer" />
          <Stat variants href="/app/applications" label="Ready to submit" value={s.readyToSubmit} tone="#009E5B" icon={Send} sub="Approved. Apply on the company site, then mark it submitted." testId="card-ready" />
        </motion.div>
      )}

      {s && (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div className="grid gap-4">
            {!checklistDone && (
              <Card className="p-6 hr-rise" data-testid="card-checklist">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-medium">Finish setting up</h2>
                  <span className="mono text-[12px] text-dim">{s.setupChecklist.filter((c) => c.done).length}/{s.setupChecklist.length}</span>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {s.setupChecklist.map((c) => (
                    <Link key={c.key} href="/app/profile" className={cn("flex items-center gap-3 rounded-xl border px-3.5 py-3 text-[13px] transition-colors", c.done ? "border-line text-dim" : "border-pink-deep bg-[#F5F5F6] hover:border-indigo")} data-testid={`link-checklist-${c.key}`}>
                      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", c.done ? "border-mint bg-mint/15 text-mint" : "border-pink-deep")}>{c.done && <Check size={11} />}</span>
                      <span className={cn(c.done && "line-through decoration-white/20")}>{c.label}</span>
                    </Link>
                  ))}
                </div>
              </Card>
            )}

            <Card className="p-6" data-testid="card-activity">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[14px] font-medium">What your agent did</h2>
                {running && <span className="flex items-center gap-1.5 text-[11.5px] text-indigo-soft"><span className="h-1.5 w-1.5 rounded-full bg-indigo hr-pulse" /> live</span>}
              </div>
              {activityQ.isLoading ? (
                <div className="grid gap-3">{[0, 1, 2, 3].map((i) => <Skel key={i} className="h-10" />)}</div>
              ) : activityQ.isError ? (
                <ErrorState onRetry={() => activityQ.refetch()} />
              ) : !activityQ.data?.length ? (
                <p className="serif py-10 text-center text-[24px] text-sand">Quiet so far. The first run will fill this in.</p>
              ) : (
                <div>
                  {activityQ.data.map((a, i) => {
                    const Icon = kindIcon[a.kind] ?? Activity;
                    return (
                      <motion.div key={a.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.025 }} className="flex items-start gap-3 border-t border-line py-3.5 first:border-t-0" data-testid={`row-activity-${a.id}`}>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px]" style={{ background: kindTone[a.kind] + "14", color: kindTone[a.kind] }}><Icon size={14} /></span>
                        <p className="flex-1 pt-1 text-[13px] text-[#36363B]">{a.message}</p>
                        <time className="mono whitespace-nowrap pt-1.5 text-[11px] text-dim" title={gulfDateTime(a.createdAt)}>{gulfTime(a.createdAt)}</time>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          <div className="grid content-start gap-4">
            <Card className="p-6" data-testid="card-funnel">
              <h2 className="text-[14px] font-medium">Your funnel</h2>
              <p className="mt-1 text-[12px] text-dim">
                <span className="mono text-text">{s.uaeOpeningsTracked.toLocaleString()}</span> UAE openings across <span className="mono text-text">{s.employersTracked}</span> employers
                {s.averageScore != null && <> · avg match <span className="mono text-text">{Math.round(s.averageScore)}</span></>}
              </p>
              <div className="mt-5 grid gap-3">
                {s.funnel.map((f, i) => (
                  <div key={f.stage}>
                    <div className="mb-1.5 flex justify-between text-[12px]"><span className="text-[#36363B]">{f.stage}</span><span className="mono">{f.count}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F5F5F6]">
                      <motion.div className="h-full rounded-full" style={{ background: ["#DEDEE2", "#673DE6", "#9D99FF", "#673DE6", "#7CE5A2", "#009E5B"][i % 6], transformOrigin: "left" }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.02, f.count / maxFunnel) }} transition={{ type: "spring", stiffness: 120, damping: 22, delay: i * 0.05 }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6" data-testid="card-runs">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-medium">Recent runs</h2>
                <span className="mono text-[11px] text-dim">09:00 · 18:00 GST</span>
              </div>
              {runsQ.isLoading ? (
                <div className="mt-4 grid gap-2">{[0, 1, 2].map((i) => <Skel key={i} className="h-9" />)}</div>
              ) : !runsQ.data?.length ? (
                <p className="mt-4 text-[12.5px] text-dim">No runs yet.</p>
              ) : (
                <div className="mt-3">
                  {runsQ.data.slice(0, 6).map((r) => (
                    <div key={r.id} className="flex items-center gap-3 border-t border-line py-3 text-[12.5px] first:border-t-0" data-testid={`row-run-${r.id}`}>
                      {r.status === "running" ? <RunRing size={18} /> : <span className={cn("h-2 w-2 rounded-full", r.status === "completed" ? "bg-mint" : "bg-rose")} />}
                      <div className="min-w-0 flex-1">
                        <div className="mono text-[12px]">{gulfDateTime(r.startedAt)}</div>
                        <div className="truncate text-[11px] text-dim">{r.status === "failed" ? r.error ?? "Failed" : `${r.trigger === "manual" ? "Manual" : "Scheduled"} · ${r.jobsScanned} scanned`}</div>
                      </div>
                      <span className="mono text-[12px] text-indigo-soft">+{r.newMatches}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Link href="/app/connections" className="hr-card hr-hover flex items-center gap-3 p-5" data-testid="link-connections-card">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-pink-soft text-indigo-soft"><BriefcaseBusiness size={16} /></span>
              <div className="flex-1">
                <div className="text-[13px] font-medium">{s.cvCount} CV{s.cvCount === 1 ? "" : "s"} · {s.employersTracked} employers</div>
                <div className="text-[11.5px] text-dim">Channels and tracked employers</div>
              </div>
              <ArrowUpRight size={15} className="text-dim" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ href, label, value, tone, icon: Icon, sub, testId }: { variants?: boolean; href: string; label: string; value: number; tone: string; icon: typeof Activity; sub: string; testId: string }) {
  return (
    <motion.div variants={item}>
      <Link href={href} className="hr-card hr-hover flex h-full flex-col p-6" data-testid={testId}>
        <div className="flex items-center justify-between text-[13px] text-[#36363B]"><span>{label}</span><Icon size={15} style={{ color: tone }} /></div>
        <div className="mono mt-4 text-[40px] leading-none tracking-[-0.03em]" style={{ color: tone }}>{value.toString().padStart(2, "0")}</div>
        <p className="mt-3 max-w-[230px] text-[12px] text-dim">{sub}</p>
        <span className="mt-auto flex justify-end pt-4"><span className="grid h-8 w-8 place-items-center rounded-full border" style={{ borderColor: tone + "40", background: tone + "12", color: tone }}><ArrowUpRight size={14} /></span></span>
      </Link>
    </motion.div>
  );
}
