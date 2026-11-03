import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AnimatePresence } from "framer-motion";
import { Inbox } from "lucide-react";
import { useListMatches, getListMatchesQueryKey, type MatchBucket, type MatchStatus } from "@workspace/api-client-react";
import { Empty, ErrorState, PageHeader, Segmented, SkelCards } from "@/components/hr";
import { MatchCard } from "@/components/match-card";
import { bucketMeta } from "@/lib/format";
import { cn } from "@/lib/utils";

const empties: Record<MatchStatus, [string, string]> = {
  new: ["Inbox zero. Nicely done.", "Every new match has been reviewed. The next scan brings fresh ones at 09:00 or 18:00 Gulf time."],
  needs_answer: ["Nothing is blocked.", "When a role needs a fact HireHunt cannot know, it waits here for you."],
  approved: ["Nothing approved yet.", "Approve a match and it lands in your application tracker with the link to apply."],
  skipped: ["Nothing skipped.", "Roles you pass on are kept here, in case you change your mind."],
};

const BUCKETS: MatchBucket[] = ["apply_now", "tailor", "stretch", "skip"];

export default function Approvals() {
  const [status, setStatus] = useState<MatchStatus>("new");
  const [bucket, setBucket] = useState<MatchBucket | "all">("all");
  const q = useListMatches({ status }, { query: { queryKey: getListMatchesQueryKey({ status }) } });
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    (q.data ?? []).forEach((m) => (c[m.bucket] = (c[m.bucket] ?? 0) + 1));
    return c;
  }, [q.data]);
  const list = useMemo(() => [...(q.data ?? [])].filter((m) => bucket === "all" || m.bucket === bucket).sort((a, b) => b.score - a.score), [q.data, bucket]);

  return (
    <div>
      <PageHeader eyebrow="Approvals" title={<>Ready <span className="serif">when you are</span>.</>} sub="Every requirement checked against your CV. Nothing goes anywhere without your say." />
      <div className="mb-4 overflow-x-auto">
        <Segmented
          testId="tabs-status"
          value={status}
          onChange={(v) => { setStatus(v); setBucket("all"); }}
          options={[
            { value: "new", label: "New" },
            { value: "needs_answer", label: "Needs answer" },
            { value: "approved", label: "Approved" },
            { value: "skipped", label: "Skipped" },
          ]}
        />
      </div>
      {q.data && q.data.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="filter-buckets">
          {BUCKETS.map((b) => {
            const meta = bucketMeta[b];
            const active = bucket === b;
            return (
              <button
                key={b}
                onClick={() => setBucket(active ? "all" : b)}
                className={cn("hr-card flex items-center justify-between gap-2 px-4 py-3 text-left transition-all", active ? "!border-text shadow-[0_0_0_1px_#161616]" : "hover:border-[#CFCCC7]")}
                data-testid={`button-bucket-${b}`}
              >
                <span>
                  <span className="mono block text-[10.5px] uppercase tracking-[0.05em]" style={{ color: meta.fg }}>{meta.label}</span>
                  <span className="text-[11.5px] text-dim">score {meta.range}</span>
                </span>
                <span className="mono grid h-9 min-w-9 place-items-center rounded-full px-2 text-[15px]" style={{ background: meta.bg, color: meta.fg }}>{counts[b] ?? 0}</span>
              </button>
            );
          })}
        </div>
      )}
      {q.isLoading ? (
        <SkelCards n={3} h="h-52" />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <Empty icon={<Inbox size={24} />} title={empties[status][0]} body={empties[status][1]} action={status !== "new" ? undefined : <Link href="/app" className="hr-btn">Back to today</Link>} />
      ) : !list.length ? (
        <Empty icon={<Inbox size={24} />} title="Nothing in this bucket." body="Clear the filter to see every match." action={<button className="hr-btn" onClick={() => setBucket("all")} data-testid="button-clear-bucket">Show all</button>} />
      ) : (
        <div className="grid gap-3">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((m, i) => <MatchCard key={m.id} m={m} index={i} />)}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
