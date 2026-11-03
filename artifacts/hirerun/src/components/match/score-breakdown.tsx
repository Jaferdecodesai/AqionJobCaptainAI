import { motion } from "framer-motion";
import { Check, Info, Minus, X } from "lucide-react";
import type { MatchDetail, Requirement } from "@workspace/api-client-react";
import { Card } from "@/components/hr";
import { cn } from "@/lib/utils";

const statusMeta = {
  met: { label: "Met", bg: "#D3E9DE", fg: "#1E5C42", icon: Check },
  partial: { label: "Partial", bg: "#F6E9CF", fg: "#7A4E0E", icon: Minus },
  gap: { label: "Gap", bg: "#FFE4EA", fg: "#8E2C49", icon: X },
} as const;

const credit = (r: Requirement) => (r.status === "met" ? 1 : r.status === "partial" ? 0.5 : 0);

function ReqRow({ r, i }: { r: Requirement; i: number }) {
  const s = statusMeta[r.status];
  const Icon = s.icon;
  return (
    <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 14) * 0.03 }} className="grid gap-2 border-t border-line py-3.5 first:border-t-0 md:grid-cols-[1fr_1.1fr] md:gap-5" data-testid={`row-requirement-${i}`}>
      <div className="flex gap-3">
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full" style={{ background: s.bg, color: s.fg }}><Icon size={13} /></span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13.5px] font-medium">{r.skill}</span>
            <span className={cn("mono rounded-full px-1.5 text-[9.5px] uppercase tracking-[0.05em]", r.type === "must" ? "bg-text text-paper" : "bg-[#E6E6E4] text-dim")}>{r.type === "must" ? "Must" : "Nice"}</span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-dim">{r.requirement}</p>
        </div>
      </div>
      <div className="pl-9 md:pl-0">
        {r.evidence ? (
          <blockquote className="rounded-[12px] border-l-2 border-mint bg-[#F3F8F5] px-3 py-2 text-[12.5px] leading-relaxed text-[#2E3A34]">
            <span className="mono mr-1.5 text-[9.5px] uppercase tracking-[0.05em] text-mint">From your CV</span>
            {r.evidence}
          </blockquote>
        ) : (
          <p className="rounded-[12px] bg-[#F5F5F3] px-3 py-2 text-[12.5px] text-dim">No line in your CV shows this. HireHunt will not claim it.</p>
        )}
      </div>
    </motion.li>
  );
}

export function ScoreBreakdown({ m }: { m: MatchDetail }) {
  if (!m.requirements.length) {
    return (
      <Card className="p-6" data-testid="card-score-breakdown">
        <div className="eyebrow mb-3">How the score was computed</div>
        <div className="flex gap-3 rounded-[14px] bg-[#F5F5F3] p-4 text-[13px] text-[#3A3836]" data-testid="text-no-requirements">
          <Info size={16} className="mt-0.5 shrink-0 text-dim" />
          <p>This match was scored before requirement-by-requirement evidence existed, so there is no line-by-line breakdown. The score and the strengths and gaps below still stand. New scans include the full evidence.</p>
        </div>
      </Card>
    );
  }
  const musts = m.requirements.filter((r) => r.type === "must");
  const nices = m.requirements.filter((r) => r.type === "nice");
  const mustPct = musts.length ? musts.reduce((s, r) => s + credit(r), 0) / musts.length : 1;
  const nicePct = nices.length ? nices.reduce((s, r) => s + credit(r), 0) / nices.length : 1;
  const base = Math.round(mustPct * 70 + nicePct * 30);
  const adj = m.adjustments.reduce((s, a) => s + a.points, 0);

  return (
    <Card className="p-5 md:p-6" data-testid="card-score-breakdown">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">How the score was computed</div>
          <p className="mt-1 text-[12.5px] text-dim">70% must-haves met + 30% nice-to-haves, then adjustments. Partial counts as half.</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4">
        {[
          { l: "Must-haves", v: `${Math.round(mustPct * 70)}`, s: `of 70 · ${m.mustHavesMet}/${m.mustHavesTotal || musts.length} met`, bg: "#F5F5F3" },
          { l: "Nice-to-haves", v: `${Math.round(nicePct * 30)}`, s: `of 30 · ${nices.length} listed`, bg: "#F5F5F3" },
          { l: "Adjustments", v: `${adj > 0 ? "+" : ""}${adj}`, s: `${m.adjustments.length} applied`, bg: "#F5F5F3" },
          { l: "Final", v: `${Math.round(m.score)}`, s: `base ${base}`, bg: "#FFE4EA" },
        ].map((x) => (
          <div key={x.l} className="rounded-[14px] p-3.5" style={{ background: x.bg }}>
            <div className="mono text-[10px] uppercase tracking-[0.05em] text-dim">{x.l}</div>
            <div className="mono mt-1 text-[24px] leading-none">{x.v}</div>
            <div className="mt-1 text-[11px] text-dim">{x.s}</div>
          </div>
        ))}
      </div>
      <ul className="mt-5">{[...musts, ...nices].map((r, i) => <ReqRow key={`${r.skill}-${i}`} r={r} i={i} />)}</ul>
      {m.adjustments.length > 0 && (
        <div className="mt-4 rounded-[14px] bg-[#F5F5F3] p-4" data-testid="list-adjustments">
          <div className="eyebrow mb-2">Adjustments</div>
          <ul className="grid gap-1.5">
            {m.adjustments.map((a, i) => (
              <li key={i} className="flex items-start gap-3 text-[13px]">
                <span className={cn("mono w-10 shrink-0 text-right", a.points >= 0 ? "text-mint" : "text-pink-deep")}>{a.points > 0 ? "+" : ""}{a.points}</span>
                <span>{a.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
