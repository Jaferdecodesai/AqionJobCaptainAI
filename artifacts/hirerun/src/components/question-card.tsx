import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowUpRight, CircleHelp } from "lucide-react";
import { useAnswerQuestion, type PendingQuestion } from "@workspace/api-client-react";
import { CheckBurst, CompanyBadge } from "@/components/hr";
import { useRefresh, errMsg } from "@/lib/api";
import { ago } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

export function QuestionCard({ q, showJob = true }: { q: PendingQuestion; showJob?: boolean }) {
  const [answer, setAnswer] = useState("");
  const [save, setSave] = useState(true);
  const [done, setDone] = useState(false);
  const mut = useAnswerQuestion();
  const refresh = useRefresh();
  const { toast } = useToast();
  const answered = q.status === "answered";

  const submit = () =>
    mut.mutate(
      { id: q.id, data: { answer: answer.trim(), saveToBank: save } },
      {
        onSuccess: () => {
          setDone(true);
          setTimeout(() => refresh("questions", "matches", "match", "summary", "activity", "answers"), 650);
        },
        onError: (e) => toast({ title: "Could not save that answer", description: errMsg(e) }),
      },
    );

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="hr-card flex flex-col p-6" data-testid={`card-question-${q.id}`}>
      {showJob && (
        <div className="flex items-center gap-3">
          <CompanyBadge name={q.company} size={34} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{q.company}</div>
            <div className="truncate text-[11.5px] text-dim">{q.jobTitle}</div>
          </div>
          <Link href={`/app/matches/${q.matchId}`} className="hr-btn hr-btn-sm hr-btn-ghost" data-testid={`link-question-match-${q.id}`}>
            Role <ArrowUpRight size={13} />
          </Link>
        </div>
      )}
      <div className="mt-5 flex gap-2.5">
        <CircleHelp size={17} className="mt-0.5 shrink-0 text-sand" />
        <div className="text-[16px] font-medium leading-snug tracking-[-0.01em]">{q.question}</div>
      </div>
      <p className="mt-2 pl-[27px] text-[12px] text-dim">{q.why}</p>
      {answered ? (
        <div className="mt-5 rounded-xl border border-line bg-[#10121A] p-4 text-[13px] text-[#C3C7D4]">
          <div className="eyebrow mb-1.5 !text-mint">Your answer</div>
          {q.answer}
        </div>
      ) : done ? (
        <div className="mt-6 flex items-center gap-3 text-[13px] text-mint"><CheckBurst size={34} /> Thanks. The agent will carry on with this role.</div>
      ) : (
        <>
          <textarea className="hr-input mt-5" rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Answer in your own words. Only what is true." data-testid={`input-question-answer-${q.id}`} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-dim">
              <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="h-4 w-4 accent-[#3DDC97]" data-testid={`checkbox-save-bank-${q.id}`} />
              Save to answers bank for next time
            </label>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-dim">asked {ago(q.createdAt)}</span>
              <button className="hr-btn hr-btn-mint hr-btn-sm" disabled={!answer.trim() || mut.isPending} onClick={submit} data-testid={`button-submit-answer-${q.id}`}>
                {mut.isPending ? "Saving..." : "Answer"}
              </button>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
