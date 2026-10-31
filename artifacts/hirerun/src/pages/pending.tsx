import { useState } from "react";
import { Link } from "wouter";
import { AnimatePresence } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { useListQuestions, getListQuestionsQueryKey, type ListQuestionsStatus } from "@workspace/api-client-react";
import { Empty, ErrorState, PageHeader, Segmented, SkelCards } from "@/components/hr";
import { QuestionCard } from "@/components/question-card";

export default function Pending() {
  const [status, setStatus] = useState<ListQuestionsStatus>("open");
  const q = useListQuestions({ status }, { query: { queryKey: getListQuestionsQueryKey({ status }) } });
  return (
    <div>
      <PageHeader
        eyebrow="Questions"
        title={<>A few things <span className="serif text-sand">only you know</span>.</>}
        sub="Answer once. Save it to your bank and the agent reuses it word for word, without guessing."
        actions={<Link href="/app/profile" className="hr-btn hr-btn-sm" data-testid="link-answers-bank">Answers bank</Link>}
      />
      <div className="mb-6">
        <Segmented testId="tabs-questions" value={status} onChange={setStatus} options={[{ value: "open", label: "Open" }, { value: "answered", label: "Answered" }]} />
      </div>
      {q.isLoading ? (
        <SkelCards n={2} h="h-56" />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <Empty icon={<ShieldCheck size={30} />} title={status === "open" ? "You are all caught up." : "No answers yet."} body={status === "open" ? "When a form asks something your CV cannot prove, the question will wait here instead of being guessed." : "Questions you answer will be kept here for reference."} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>{q.data.map((x) => <QuestionCard key={x.id} q={x} />)}</AnimatePresence>
        </div>
      )}
    </div>
  );
}
