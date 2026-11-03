import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useCreateAnswer, useDeleteAnswer, useListAnswers, useUpdateAnswer, type Answer, type AnswerCategory } from "@workspace/api-client-react";
import { Chip, Empty, ErrorState, Field, SkelCards } from "@/components/hr";
import { answerCategoryLabel, ago } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

type Draft = { question: string; answer: string; category: AnswerCategory };

function AnswerForm({ initial, onCancel, onSave, pending }: { initial: Draft; onCancel: () => void; onSave: (d: Draft) => void; pending: boolean }) {
  const [d, setD] = useState(initial);
  return (
    <div className="grid gap-3">
      <Field label="Question">
        <input className="hr-input" data-testid="input-answer-question" value={d.question} onChange={(e) => setD({ ...d, question: e.target.value })} placeholder="e.g. Do you hold a valid UAE driving licence?" />
      </Field>
      <Field label="Your answer">
        <textarea className="hr-input" rows={3} data-testid="input-answer-text" value={d.answer} onChange={(e) => setD({ ...d, answer: e.target.value })} placeholder="Exactly what you would say. The agent uses it word for word." />
      </Field>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field label="Category" className="min-w-[200px]">
          <select className="hr-input" data-testid="select-answer-category" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value as AnswerCategory })}>
            {Object.entries(answerCategoryLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <div className="flex gap-2">
          <button className="hr-btn hr-btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="hr-btn hr-btn-primary" disabled={pending || !d.question.trim() || !d.answer.trim()} onClick={() => onSave({ ...d, question: d.question.trim(), answer: d.answer.trim() })} data-testid="button-save-answer">
            {pending ? "Saving..." : "Save answer"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AnswersBank() {
  const { data, isLoading, isError, refetch } = useListAnswers();
  const create = useCreateAnswer();
  const [adding, setAdding] = useState(false);
  const refresh = useRefresh();
  const { toast } = useToast();
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-dim">Facts only you can confirm. The agent reuses them and never guesses beyond them.</p>
        {!adding && <button className="hr-btn hr-btn-sm" onClick={() => setAdding(true)} data-testid="button-add-answer"><Plus size={14} /> Add answer</button>}
      </div>
      <AnimatePresence>
        {adding && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="hr-card p-5">
            <AnswerForm
              initial={{ question: "", answer: "", category: "other" }}
              pending={create.isPending}
              onCancel={() => setAdding(false)}
              onSave={(d) => create.mutate({ data: d }, { onSuccess: () => { setAdding(false); refresh("answers"); toast({ title: "Saved to your answers bank" }); }, onError: (e) => toast({ title: "Could not save", description: errMsg(e) }) })}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {isLoading ? <SkelCards n={2} h="h-28" /> : isError ? <ErrorState onRetry={() => refetch()} /> : !data?.length && !adding ? (
        <Empty icon={<BookOpen size={28} />} title="Nothing saved yet." body="When the agent asks you something, tick 'save to answers bank' and it lands here, ready for the next form." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>{data?.map((a) => <AnswerRow key={a.id} a={a} />)}</AnimatePresence>
        </div>
      )}
    </div>
  );
}

function AnswerRow({ a }: { a: Answer }) {
  const [edit, setEdit] = useState(false);
  const update = useUpdateAnswer();
  const del = useDeleteAnswer();
  const refresh = useRefresh();
  const { toast } = useToast();
  return (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="hr-card p-5" data-testid={`card-answer-${a.id}`}>
      {edit ? (
        <AnswerForm
          initial={{ question: a.question, answer: a.answer, category: a.category }}
          pending={update.isPending}
          onCancel={() => setEdit(false)}
          onSave={(d) => update.mutate({ id: a.id, data: d }, { onSuccess: () => { setEdit(false); refresh("answers"); }, onError: (e) => toast({ title: "Could not save", description: errMsg(e) }) })}
        />
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <Chip>{answerCategoryLabel[a.category]}</Chip>
            <div className="flex gap-1">
              <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => setEdit(true)} data-testid={`button-edit-answer-${a.id}`} aria-label="Edit"><Pencil size={13} /></button>
              <button
                className="hr-btn hr-btn-sm hr-btn-ghost hover:!text-rose"
                disabled={del.isPending}
                onClick={() => del.mutate({ id: a.id }, { onSuccess: () => refresh("answers"), onError: (e) => toast({ title: "Could not delete", description: errMsg(e) }) })}
                data-testid={`button-delete-answer-${a.id}`}
                aria-label="Delete"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
          <div className="mt-3 text-[13.5px] font-medium">{a.question}</div>
          <p className="mt-1.5 text-[13px] text-[#3A3836]">{a.answer}</p>
          <div className="mt-3 text-[11px] text-dim">Used <span className="mono">{a.timesUsed}</span> times · updated {ago(a.updatedAt)}</div>
        </>
      )}
    </motion.div>
  );
}
