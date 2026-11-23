import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, Megaphone, Sparkles } from "lucide-react";
import { useCreateOutreach, useListOutreach, getListOutreachQueryKey, type Outreach, type OutreachKind } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AiProgress, Card, Empty, ErrorState, Field, PageHeader, Segmented, Skel, useElapsed } from "@/components/hr";
import { LinkedInDiscovery } from "@/components/linkedin-discovery";
import { OutreachDetail, OutreachScore, OutreachStatusChip } from "@/components/outreach-item";
import { useRefresh, errMsg } from "@/lib/api";
import { ago } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const POST_STEPS = ["Reading the post", "Checking each ask against your CV", "Scoring fit out of 100", "Finding a contact email", "Drafting a short, honest message"];
const FREE_STEPS = ["Reading the job and client details", "Checking client history for red flags", "Rating the job out of 10", "Writing a short proposal", "Preparing client-call notes"];

const kinds: Record<OutreachKind, { title: string; sub: string; ph: string; icon: typeof Megaphone }> = {
  hiring_post: {
    title: "Hiring post",
    sub: "Paste a LinkedIn-style \"we are hiring\" post. JobCaptain scores your fit and drafts an email (if the post has an address) or a short DM.",
    ph: "Paste the full post here, including any email address it mentions...",
    icon: Megaphone,
  },
  freelance: {
    title: "Freelance job",
    sub: "Paste an Upwork-style job with the client details. JobCaptain rates it 1 to 10 with client red flags, and writes a short proposal either way.",
    ph: "Paste the job description plus client info: location, spend, hire rate, reviews, payment verified...",
    icon: Briefcase,
  },
};

type Filter = "all" | OutreachKind;

export default function OutreachPage() {
  const q = useListOutreach();
  const create = useCreateOutreach();
  const qc = useQueryClient();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [kind, setKind] = useState<OutreachKind>("hiring_post");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const elapsed = useElapsed(create.isPending);

  const list = useMemo(() => [...(q.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter((o) => filter === "all" || o.kind === filter), [q.data, filter]);
  const current: Outreach | undefined = list.find((o) => o.id === selected) ?? (selected == null ? undefined : q.data?.find((o) => o.id === selected));
  const tooShort = text.trim().length < 40;

  const submit = () =>
    create.mutate({ data: { kind, text: text.trim(), url: url.trim() || null } }, {
      onSuccess: (o) => {
        qc.setQueryData<Outreach[]>(getListOutreachQueryKey(), (old) => [o, ...(old ?? [])]);
        refresh("outreach");
        setText("");
        setUrl("");
        setSelected(o.id);
        toast({ title: o.channel === "none" ? "Scored. No draft written." : "Scored and drafted", description: o.verdict });
      },
      onError: (e) => toast({ title: "Could not analyse that", description: errMsg(e) }),
    });

  const K = kinds[kind];

  return (
    <div>
      <PageHeader eyebrow="Outreach" title={<>Reach out, <span className="serif">without the spin</span>.</>} sub="Two tools for the jobs that never reach a careers page. Scored against your real CV first; drafted only when the fit is honest." />

      <LinkedInDiscovery
        onPrepared={(o) => {
          qc.setQueryData<Outreach[]>(getListOutreachQueryKey(), (old) => [o, ...(old ?? []).filter((row) => row.id !== o.id)]);
          refresh("outreach");
          setSelected(o.id);
          setFilter("all");
        }}
      />

      <div className="hr-shell">
        <Card className="p-5 md:p-7">
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(kinds) as OutreachKind[]).map((k) => {
              const Icon = kinds[k].icon;
              return (
                <button key={k} type="button" onClick={() => setKind(k)} disabled={create.isPending} className={cn("flex items-start gap-3 rounded-[16px] p-4 text-left transition-colors", kind === k ? "bg-pink-soft shadow-[0_0_0_1.5px_#18181A]" : "bg-[#F5F5F6] hover:bg-[#E9E9EC]")} data-testid={`button-kind-${k}`}>
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", kind === k ? "bg-indigo text-white" : "bg-white text-dim")}><Icon size={16} /></span>
                  <span>
                    <span className="font-display block text-[14.5px]">{kinds[k].title}</span>
                    <span className="mt-0.5 block text-[12px] text-dim">{k === "hiring_post" ? "Fit out of 100 · email or DM" : "Rating 1 to 10 · proposal at 7+"}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-5 text-[13px] text-dim">{K.sub}</p>
          {create.isPending ? (
            <div className="mt-4"><AiProgress steps={kind === "hiring_post" ? POST_STEPS : FREE_STEPS} elapsed={elapsed} /></div>
          ) : (
            <div className="mt-4 grid gap-3">
              <textarea className="hr-input min-h-[160px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={K.ph} maxLength={20000} data-testid="input-outreach-text" />
              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <Field label="Link to the post (optional)"><input className="hr-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" data-testid="input-outreach-url" /></Field>
                <button className="hr-btn hr-btn-primary hr-btn-lg" disabled={tooShort || create.isPending} onClick={submit} data-testid="button-create-outreach"><Sparkles size={14} /> {kind === "hiring_post" ? "Score and draft" : "Rate this job"}</button>
              </div>
              {text.length > 0 && tooShort && <p className="text-[12px] text-dim">Paste a little more: at least 40 characters so there is something real to score.</p>}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px]">History</h2>
        <Segmented testId="tabs-outreach" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "hiring_post", label: "Hiring posts" }, { value: "freelance", label: "Freelance" }]} />
      </div>

      <div className="mt-4">
        {q.isLoading ? (
          <div className="grid gap-3 lg:grid-cols-[360px_1fr]"><div className="grid gap-2">{[0, 1, 2].map((i) => <Skel key={i} className="h-20" />)}</div><Skel className="h-80 rounded-[18px]" /></div>
        ) : q.isError ? (
          <ErrorState onRetry={() => q.refetch()} />
        ) : !list.length ? (
          <Empty icon={<Megaphone size={22} />} title={q.data?.length ? "Nothing in this view." : "No outreach yet."} body="Paste a hiring post or a freelance job above. JobCaptain scores it and drafts a message you can send." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
            <div className="grid content-start gap-2" data-testid="list-outreach">
              <AnimatePresence initial={false}>
                {list.map((o, i) => (
                  <motion.button
                    layout
                    key={o.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.03 } }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    onClick={() => setSelected(o.id)}
                    className={cn("hr-card flex items-center gap-3 p-3.5 text-left transition-shadow", current?.id === o.id ? "shadow-[0_0_0_1.5px_#18181A]" : "hover:border-[#C6C6CC]")}
                    data-testid={`row-outreach-${o.id}`}
                  >
                    <OutreachScore o={o} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium">{o.role}</div>
                      <div className="truncate text-[11.5px] text-dim">{o.company ?? (o.kind === "freelance" ? "Freelance client" : "Hiring post")} · {ago(o.createdAt)}</div>
                    </div>
                    <OutreachStatusChip status={o.status} />
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
            <div>
              {current ? (
                <OutreachDetail o={current} onDeleted={() => setSelected(null)} />
              ) : (
                <div className="grid h-full min-h-[240px] place-items-center rounded-[18px] border border-dashed border-[#DEDEE2] p-8 text-center text-[13px] text-dim" data-testid="text-outreach-pick">
                  Pick an item on the left to see its score, draft and prep.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
