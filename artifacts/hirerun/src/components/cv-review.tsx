import { AnimatePresence, motion } from "framer-motion";
import { Check, ScanSearch, Wrench } from "lucide-react";
import { useReviewCv, getListCvsQueryKey, type Cv } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AiProgress, ScoreRing, useElapsed } from "@/components/hr";
import { useRefresh, errMsg } from "@/lib/api";
import { ago } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

const STEPS = ["Reading the CV as an ATS would", "Checking structure and headings", "Looking for vague or unproven lines", "Comparing with skills UAE employers ask for", "Writing fixes you can make truthfully"];

/** "Check CV" action plus the latest review for one CV. */
export function CvReviewPanel({ cv, defaultOpen = false }: { cv: Cv; defaultOpen?: boolean }) {
  const review = useReviewCv();
  const qc = useQueryClient();
  const refresh = useRefresh();
  const { toast } = useToast();
  const elapsed = useElapsed(review.isPending);
  const r = cv.review;

  const run = () =>
    review.mutate({ id: cv.id }, {
      onSuccess: (updated) => {
        qc.setQueryData<Cv[]>(getListCvsQueryKey(), (old) => (old ? old.map((x) => (x.id === updated.id ? updated : x)) : old));
        refresh("insights");
        toast({ title: "CV checked", description: `${updated.label}: ${updated.review?.score ?? "-"} out of 100.` });
      },
      onError: (e) => toast({ title: "Could not check this CV", description: errMsg(e) }),
    });

  return (
    <div className="mt-4 rounded-[16px] bg-[#F5F5F6] p-4" data-testid={`panel-cv-review-${cv.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px]">
          <ScanSearch size={15} className="text-pink-deep" />
          <span className="font-medium">CV check</span>
          <span className="text-dim">{r && cv.reviewedAt ? `last run ${ago(cv.reviewedAt)}` : "ATS readiness and clarity"}</span>
        </div>
        <button className="hr-btn hr-btn-sm hr-btn-primary" onClick={run} disabled={review.isPending} data-testid={`button-review-cv-${cv.id}`}>
          {review.isPending ? "Checking..." : r ? "Check again" : "Check CV"}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {review.isPending ? (
          <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4">
            <AiProgress steps={STEPS} elapsed={elapsed} typical="15 to 30 seconds" />
          </motion.div>
        ) : r ? (
          <motion.div key="r" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 grid gap-4">
            <div className="flex items-start gap-4 rounded-[14px] bg-white p-4">
              <ScoreRing score={r.score} size={56} stroke={4} />
              <p className="text-[13.5px] leading-relaxed" data-testid={`text-cv-verdict-${cv.id}`}>{r.verdict}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[14px] bg-white p-4">
                <div className="eyebrow mb-2.5 !text-mint">Working well</div>
                {r.strengths.length ? (
                  <ul className="grid gap-1.5 text-[13px]">{r.strengths.map((s) => <li key={s} className="flex gap-2"><Check size={13} className="mt-1 shrink-0 text-mint" />{s}</li>)}</ul>
                ) : <p className="text-[12.5px] text-dim">Nothing specific noted.</p>}
              </div>
              <div className="rounded-[14px] bg-white p-4">
                <div className="eyebrow mb-2.5 !text-pink-deep">Fixes</div>
                {r.fixes.length ? (
                  <ul className="grid gap-3 text-[13px]">
                    {r.fixes.map((f) => (
                      <li key={f.issue} className="flex gap-2">
                        <Wrench size={13} className="mt-1 shrink-0 text-pink-deep" />
                        <span><span className="font-medium">{f.issue}</span><span className="block text-dim">{f.fix}</span></span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-[12.5px] text-dim">No fixes needed.</p>}
              </div>
            </div>
            {r.missingSkills.length > 0 && (
              <div className="rounded-[14px] border border-dashed border-[#DEDEE2] bg-white p-4">
                <div className="eyebrow mb-1">In demand, not on this CV</div>
                <p className="mb-3 text-[12.5px] text-dim">Add only if true. If you have it, say where you used it.</p>
                <div className="flex flex-wrap gap-1.5">{r.missingSkills.map((s) => <span key={s} className="hr-chip !bg-[#FFEEC8] !text-[#9B4600]">{s}</span>)}</div>
              </div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
