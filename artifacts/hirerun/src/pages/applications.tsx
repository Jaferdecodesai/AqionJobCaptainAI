import { useMemo, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { BriefcaseBusiness, ExternalLink, Info, NotebookPen, Send } from "lucide-react";
import { useListApplications, useUpdateApplication, type Application, type ApplicationStatus } from "@workspace/api-client-react";
import { CompanyBadge, Empty, ErrorState, PageHeader, ScoreRing, Segmented, SkelCards } from "@/components/hr";
import { HistoryBoard } from "@/components/history-board";
import { ago, channelLabel, gulfDateTime } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const STATUS: Record<ApplicationStatus, { label: string; tone: string }> = {
  ready: { label: "Ready", tone: "#9D99FF" },
  submitted: { label: "Submitted", tone: "#83A7FF" },
  interview: { label: "Interview", tone: "#9D99FF" },
  offer: { label: "Offer", tone: "#3CCB7F" },
  rejected: { label: "Rejected", tone: "#FF8381" },
  withdrawn: { label: "Withdrawn", tone: "#9D9EA4" },
};

type Filter = "all" | "active" | "closed";

export default function Applications() {
  const q = useListApplications();
  const [filter, setFilter] = useState<Filter>("all");
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    (q.data ?? []).forEach((a) => (c[a.status] = (c[a.status] ?? 0) + 1));
    return c;
  }, [q.data]);
  const list = (q.data ?? []).filter((a) => filter === "all" || (filter === "active" ? ["ready", "submitted", "interview", "offer"].includes(a.status) : ["rejected", "withdrawn"].includes(a.status)));

  return (
    <div>
      <PageHeader eyebrow="Applications" title={<>Every role you <span className="serif text-sand">said yes</span> to.</>} sub="Track each one from ready to offer. Notes stay private to you." />
      <HistoryBoard />
      <div className="mb-6 flex items-start gap-3 rounded-[16px] border border-line bg-[#F5F5F6] p-4 text-[13px] text-pink-deep" data-testid="banner-submission">
        <Info size={16} className="mt-0.5 shrink-0 text-indigo-soft" />
        <p>In this release you submit on the company's own site using the job link, then mark it <span className="text-text">Submitted</span> here. Automatic submission comes next, and will still only send what you approved.</p>
      </div>
      {q.data && q.data.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {(Object.keys(STATUS) as ApplicationStatus[]).map((s) => (
            <div key={s} className="hr-card-soft px-3 py-3">
              <div className="mono text-[22px]" style={{ color: STATUS[s].tone }}>{counts[s] ?? 0}</div>
              <div className="text-[11px] text-dim">{STATUS[s].label}</div>
            </div>
          ))}
        </div>
      )}
      <div className="mb-5"><Segmented testId="tabs-applications" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "active", label: "Active" }, { value: "closed", label: "Closed" }]} /></div>
      {q.isLoading ? <SkelCards n={3} h="h-32" /> : q.isError ? <ErrorState onRetry={() => q.refetch()} /> : !list.length ? (
        <Empty icon={<BriefcaseBusiness size={30} />} title={q.data?.length ? "Nothing in this view." : "Your tracker is empty."} body="Approve a match and it appears here, ready to apply." action={<Link href="/app/approvals" className="hr-btn">Review matches</Link>} />
      ) : (
        <div className="grid gap-3">{list.map((a, i) => <AppRow key={a.id} a={a} i={i} />)}</div>
      )}
    </div>
  );
}

function AppRow({ a, i }: { a: Application; i: number }) {
  const update = useUpdateApplication();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState(a.notes ?? "");
  const st = STATUS[a.status];
  const save = (data: { status?: ApplicationStatus; notes?: string | null }, msg?: string) =>
    update.mutate({ id: a.id, data }, {
      onSuccess: () => { refresh("applications", "summary", "activity", "insights"); if (msg) toast({ title: msg }); },
      onError: (e) => toast({ title: "Could not update", description: errMsg(e) }),
    });

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="hr-card p-5" data-testid={`card-application-${a.id}`}>
      <div className="flex flex-wrap items-center gap-4">
        <CompanyBadge name={a.job.company} />
        <div className="min-w-0 flex-1">
          <Link href={`/app/matches/${a.matchId}`} className="block truncate text-[15px] font-medium hover:text-indigo-soft">{a.job.title}</Link>
          <div className="mt-0.5 truncate text-[12px] text-dim">{a.job.company} · {a.job.location} · via {channelLabel[a.channel]}{a.cvLabel ? <> · CV <span className="text-text">{a.cvLabel}</span></> : null}</div>
          <div className="mt-1 text-[11px] text-dim">{a.submittedAt ? `Submitted ${gulfDateTime(a.submittedAt)}` : `Approved ${ago(a.createdAt)}`} · updated {ago(a.updatedAt)}</div>
        </div>
        <ScoreRing score={a.score} size={42} stroke={3} />
        <div className="flex flex-wrap items-center gap-2">
          <a href={a.job.url} target="_blank" rel="noreferrer" className="hr-btn hr-btn-sm" data-testid={`link-apply-${a.id}`}>Apply on site <ExternalLink size={12} /></a>
          {a.status === "ready" && (
            <button className="hr-btn hr-btn-sm hr-btn-primary" disabled={update.isPending} onClick={() => save({ status: "submitted" }, "Marked as submitted")} data-testid={`button-mark-submitted-${a.id}`}><Send size={12} /> Mark submitted</button>
          )}
          <select
            className="hr-input !h-8 !w-auto !rounded-[9px] !py-0 !pl-3 text-[12px]"
            style={{ color: st.tone }}
            value={a.status}
            disabled={update.isPending}
            onChange={(e) => save({ status: e.target.value as ApplicationStatus }, `Status: ${STATUS[e.target.value as ApplicationStatus].label}`)}
            data-testid={`select-status-${a.id}`}
          >
            {(Object.keys(STATUS) as ApplicationStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
          </select>
          <button className={cn("hr-btn hr-btn-sm hr-btn-ghost", a.notes && "text-sand")} onClick={() => setNotesOpen((o) => !o)} aria-label="Notes" data-testid={`button-notes-${a.id}`}><NotebookPen size={14} /></button>
        </div>
      </div>
      {notesOpen ? (
        <div className="mt-4 border-t border-line pt-4">
          <textarea className="hr-input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Recruiter name, interview time, salary discussed..." data-testid={`input-notes-${a.id}`} />
          <div className="mt-2 flex justify-end gap-2">
            <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => { setNotes(a.notes ?? ""); setNotesOpen(false); }}>Cancel</button>
            <button className="hr-btn hr-btn-sm hr-btn-primary" disabled={update.isPending} onClick={() => { save({ notes: notes.trim() || null }, "Notes saved"); setNotesOpen(false); }} data-testid={`button-save-notes-${a.id}`}>Save notes</button>
          </div>
        </div>
      ) : a.notes ? (
        <p className="mt-3 border-t border-line pt-3 text-[12.5px] text-[#36363B]">{a.notes}</p>
      ) : null}
    </motion.div>
  );
}
