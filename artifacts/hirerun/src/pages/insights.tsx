import { Link } from "wouter";
import { motion } from "framer-motion";
import { BarChart3, ScanSearch } from "lucide-react";
import { useGetInsights } from "@workspace/api-client-react";
import { Card, Empty, ErrorState, PageHeader, ScoreRing, Skel } from "@/components/hr";
import { bucketMeta } from "@/lib/format";

const statusMeta = {
  met: { label: "On your CV", bg: "#D3E9DE", fg: "#1E5C42" },
  partial: { label: "Partly shown", bg: "#F6E9CF", fg: "#7A4E0E" },
  gap: { label: "Not on your CV", bg: "#FFE4EA", fg: "#8E2C49" },
} as const;

export default function InsightsPage() {
  const q = useGetInsights();
  const d = q.data;

  return (
    <div>
      <PageHeader eyebrow="Insights" title={<>What the market <span className="serif">keeps asking for</span>.</>} sub="Built from every job HireHunt has scored for you. Use it to sharpen your CV, never to pad it." actions={<Link href="/app/profile" className="hr-btn hr-btn-primary" data-testid="link-check-cv"><ScanSearch size={14} /> Check CV</Link>} />
      {q.isLoading ? (
        <div className="grid gap-4"><Skel className="h-28 rounded-[24px]" /><Skel className="h-96 rounded-[24px]" /></div>
      ) : q.isError || !d ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : d.jobsAnalyzed === 0 ? (
        <Empty icon={<BarChart3 size={22} />} title="No data yet." body="Insights appear after your first scan has scored some jobs. Scans run at 09:00 and 18:00 Gulf time." action={<Link href="/app" className="hr-btn">Back to today</Link>} />
      ) : (
        <div className="grid gap-6">
          <div className="hr-shell">
            <div className="grid gap-2 md:grid-cols-[1fr_2fr]">
              <Card className="p-6">
                <div className="eyebrow">Jobs analysed</div>
                <div className="mono mt-2 text-[44px] leading-none" data-testid="text-jobs-analyzed">{d.jobsAnalyzed}</div>
              </Card>
              <Card className="p-6">
                <div className="eyebrow mb-4">By bucket</div>
                <div className="flex h-3 overflow-hidden rounded-full bg-[#EDEDEB]">
                  {d.buckets.filter((b) => b.count > 0).map((b) => (
                    <div key={b.bucket} style={{ flexGrow: b.count, background: bucketMeta[b.bucket]?.fg }} />
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {d.buckets.map((b) => (
                    <span key={b.bucket} className="hr-chip" style={{ background: bucketMeta[b.bucket]?.bg, color: bucketMeta[b.bucket]?.fg }} data-testid={`chip-insight-bucket-${b.bucket}`}>{bucketMeta[b.bucket]?.label} · {b.count}</span>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          <Card className="p-5 md:p-7">
            <div className="mb-1 font-display text-[17px]">Top skills in your matches</div>
            <p className="mb-5 text-[12.5px] text-dim">Gaps are shown so you can decide. Add a skill to your CV only if true, and say where you used it.</p>
            {d.topSkills.length === 0 ? <p className="text-[13px] text-dim">No skill data yet.</p> : (
              <div className="grid gap-2">
                {d.topSkills.map((s, i) => {
                  const max = d.topSkills[0]?.demand || 1;
                  const m = statusMeta[s.status];
                  return (
                    <div key={s.skill} className="grid grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[200px_1fr_auto]" data-testid={`row-skill-${i}`}>
                      <span className="truncate text-[13.5px] font-medium">{s.skill}</span>
                      <div className="order-3 col-span-2 h-2 overflow-hidden rounded-full bg-[#EDEDEB] md:order-none md:col-span-1">
                        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: s.demand / max }} transition={{ delay: i * 0.03, duration: 0.6 }} className="h-full origin-left rounded-full" style={{ background: m.fg }} />
                      </div>
                      <span className="flex items-center gap-2">
                        <span className="mono text-[11px] text-dim">{s.demand} jobs · {s.mustHave} must</span>
                        <span className="hr-chip" style={{ background: m.bg, color: m.fg }}>{m.label}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-5 md:p-7">
            <div className="mb-5 font-display text-[17px]">How each CV performs</div>
            {d.cvPerformance.length === 0 ? <p className="text-[13px] text-dim">Upload a CV to see its performance.</p> : (
              <div className="grid gap-3 md:grid-cols-2">
                {d.cvPerformance.map((c) => (
                  <div key={c.cvId} className="flex items-center gap-4 rounded-[16px] bg-[#F5F5F3] p-4" data-testid={`card-cv-performance-${c.cvId}`}>
                    {c.averageScore != null ? <ScoreRing score={c.averageScore} size={56} /> : <div className="mono grid h-14 w-14 place-items-center rounded-full bg-white text-dim">-</div>}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{c.label}</div>
                      <div className="mono mt-1 grid grid-cols-4 gap-1 text-[10.5px] uppercase text-dim">
                        {[["Matches", c.matches], ["Applied", c.applications], ["Interview", c.interviews], ["Offers", c.offers]].map(([l, v]) => (
                          <span key={l}><span className="block text-[15px] text-text">{v}</span>{l}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link href="/app/profile" className="mt-5 inline-flex items-center gap-1.5 text-[13px] text-pink-deep underline decoration-pink underline-offset-4" data-testid="link-check-cv-bottom"><ScanSearch size={13} /> Run a CV check in Profile</Link>
          </Card>
        </div>
      )}
    </div>
  );
}
