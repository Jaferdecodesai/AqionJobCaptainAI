import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ExternalLink } from "lucide-react";
import { CompanyBadge } from "@/components/hr";

export type HistoryItem = {
  matchId: number;
  jobId: number;
  company: string;
  title: string;
  location: string;
  url: string;
  source: string;
  status: string;
  statusGroup: string | null;
  score: number | null;
  handledBy: string;
  blocker: string | null;
  skipReason: string | null;
  dateFound: string | null;
  track: string | null;
};

type HistoryResponse = {
  counts: { status: string; count: number }[];
  items: HistoryItem[];
};

export function useHistory(status = "", matchId?: number) {
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (matchId) params.set("matchId", String(matchId));
    const query = params.toString();
    let cancelled = false;
    fetch(`/api/history${query ? `?${query}` : ""}`)
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<HistoryResponse>;
      })
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [status, matchId]);
  return { data, error };
}

export function HistoryBoard() {
  const [status, setStatus] = useState("");
  const { data, error } = useHistory(status);
  if (error || !data || data.counts.length === 0) return null;
  const total = data.counts.reduce((sum, row) => sum + row.count, 0);
  return (
    <section className="mb-8" data-testid="hunt-history">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Hunt history</div>
          <h2 className="mt-1 text-[22px]">{total} roles, 14 Oct – 10 Nov 2026</h2>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className={chip(status === "")} onClick={() => setStatus("")}>All {total}</button>
        {data.counts.map((row) => (
          <button key={row.status} type="button" className={chip(status === row.status)} onClick={() => setStatus(row.status)}>
            {row.status} {row.count}
          </button>
        ))}
      </div>
      <div className="grid gap-2">
        {data.items.map((item) => (
          <article key={item.jobId} className="hr-card flex flex-wrap items-center gap-3 p-4" data-testid={`history-${item.jobId}`}>
            <CompanyBadge name={item.company} />
            <div className="min-w-0 flex-1">
              <Link href={`/app/matches/${item.matchId}`} className="block truncate text-[15px] font-medium hover:text-indigo-soft">{item.title}</Link>
              <div className="mt-0.5 truncate text-[12px] text-dim">
                {item.company} · {item.location} · {item.dateFound ?? "date not logged"} · {item.handledBy}
              </div>
              {(item.blocker || item.skipReason) && (
                <p className="mt-1 line-clamp-2 text-[12px] text-dim">{item.blocker || item.skipReason}</p>
              )}
            </div>
            <div className="text-right">
              <div className="text-[12px] font-medium">{item.status}</div>
              <div className="mono text-[12px] text-dim">{item.score == null ? "Not scored" : `${item.score}`}</div>
            </div>
            <a href={item.url} target="_blank" rel="noreferrer" className="hr-btn hr-btn-sm" aria-label="Open posting">
              <ExternalLink size={12} />
            </a>
          </article>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-dim">Showing {data.items.length} of {status ? (data.counts.find((row) => row.status === status)?.count ?? data.items.length) : total}. The list is the latest 60 in this view.</p>
    </section>
  );
}

function chip(on: boolean) {
  return on
    ? "rounded-full bg-[#18181A] px-3 py-1.5 text-[12px] text-white"
    : "rounded-full bg-[#F5F5F6] px-3 py-1.5 text-[12px] text-[#36363B]";
}

export function HistoryNote({ matchId }: { matchId: number }) {
  const { data } = useHistory("", matchId);
  const item = data?.items[0];
  if (!item) return null;
  return (
    <div className="mb-4 rounded-[16px] border border-line bg-white p-4 text-[13px]" data-testid="history-note">
      <div className="font-medium">{item.status}</div>
      <div className="mt-1 text-dim">Handled by {item.handledBy}{item.dateFound ? ` · found ${item.dateFound}` : ""}{item.score != null ? ` · tracker score ${item.score}` : ""}</div>
      {(item.blocker || item.skipReason) && <p className="mt-2 text-dim">{item.blocker || item.skipReason}</p>}
    </div>
  );
}
