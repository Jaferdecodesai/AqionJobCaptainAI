import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, ExternalLink, Mail, MessageCircle, Paperclip, Save, Send, Trash2, X } from "lucide-react";
import { useDeleteOutreach, useUpdateOutreach, getListOutreachQueryKey, type Outreach, type OutreachUpdateStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Chip, CopyButton, Field, ScoreRing } from "@/components/hr";
import { InterviewPrepView } from "@/components/match/kit";
import { useRefresh, errMsg } from "@/lib/api";
import { ago } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function OutreachScore({ o, size = 64 }: { o: Outreach; size?: number }) {
  if (o.scoreScale === 100) return <ScoreRing score={o.score} size={size} stroke={5} />;
  const tone = o.score >= 7 ? "#2D8460" : o.score >= 5 ? "#A86A12" : "#8A8784";
  return (
    <div className="grid shrink-0 place-items-center rounded-full border-[5px]" style={{ width: size, height: size, borderColor: tone + "40", color: tone }}>
      <span className="mono text-[18px] leading-none">{o.score}<span className="text-[10px] text-dim">/10</span></span>
    </div>
  );
}

const statusChip: Record<string, { bg: string; fg: string; label: string }> = {
  draft: { bg: "#FFE4EA", fg: "#8E2C49", label: "Draft" },
  sent: { bg: "#D3E9DE", fg: "#1E5C42", label: "Sent" },
  skipped: { bg: "#E6E6E4", fg: "#55524F", label: "Skipped" },
};

export function OutreachStatusChip({ status }: { status: string }) {
  const s = statusChip[status] ?? statusChip.draft;
  return <Chip bg={s.bg} tone={s.fg}>{s.label}</Chip>;
}

export function OutreachDetail({ o, onDeleted }: { o: Outreach; onDeleted?: () => void }) {
  const update = useUpdateOutreach();
  const del = useDeleteOutreach();
  const qc = useQueryClient();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [subject, setSubject] = useState(o.subject ?? "");
  const [message, setMessage] = useState(o.message ?? "");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { setSubject(o.subject ?? ""); setMessage(o.message ?? ""); }, [o.id, o.subject, o.message]);
  const dirty = subject !== (o.subject ?? "") || message !== (o.message ?? "");
  const hasDraft = o.channel !== "none";
  const isFreelance = o.kind === "freelance";

  const patch = (data: { status?: OutreachUpdateStatus; subject?: string | null; message?: string | null }, msg: string) =>
    update.mutate({ id: o.id, data }, {
      onSuccess: (u) => {
        qc.setQueryData<Outreach[]>(getListOutreachQueryKey(), (old) => (old ? old.map((x) => (x.id === u.id ? u : x)) : old));
        toast({ title: msg });
      },
      onError: (e) => toast({ title: "Could not save", description: errMsg(e) }),
    });

  const mailto = o.contactEmail ? `mailto:${o.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}` : null;
  const ChannelIcon = o.channel === "email" ? Mail : o.channel === "dm" ? MessageCircle : Send;

  return (
    <motion.div key={o.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4" data-testid={`detail-outreach-${o.id}`}>
      <div className="hr-card p-5 md:p-6">
        <div className="flex items-start gap-4">
          <OutreachScore o={o} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip>{isFreelance ? "Freelance job" : "Hiring post"}</Chip>
              <OutreachStatusChip status={o.status} />
              <span className="mono text-[10.5px] uppercase text-dim">{ago(o.createdAt)}</span>
            </div>
            <h2 className="mt-2 text-[19px] leading-snug" data-testid="text-outreach-role">{o.role}</h2>
            <div className="mt-1 flex flex-wrap gap-x-3 text-[12.5px] text-dim">
              {o.company && <span className="font-medium text-text">{o.company}</span>}
              {o.contactEmail && <span>{o.contactEmail}</span>}
              {o.url && <a href={o.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-pink-deep" data-testid="link-outreach-source">Source <ExternalLink size={11} /></a>}
            </div>
          </div>
        </div>
        <p className="mt-4 text-[14px] leading-relaxed">{o.verdict}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {o.strengths.length > 0 && <ul className="grid gap-1.5 text-[12.5px]">{o.strengths.map((s) => <li key={s} className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-mint" />{s}</li>)}</ul>}
          {o.gaps.length > 0 && <ul className="grid gap-1.5 text-[12.5px] text-dim">{o.gaps.map((s) => <li key={s} className="flex gap-2"><span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />{s}</li>)}</ul>}
        </div>
        {o.flags.length > 0 && (
          <div className="mt-4 rounded-[14px] bg-[#FFF4E8] p-4" data-testid="list-outreach-flags">
            <div className="eyebrow mb-2 flex items-center gap-1.5 !text-amber"><AlertTriangle size={12} /> {isFreelance ? "Client red flags" : "Watch out for"}</div>
            <ul className="grid gap-1 text-[12.5px] text-[#5A3E12]">{o.flags.map((f) => <li key={f}>· {f}</li>)}</ul>
          </div>
        )}
      </div>

      {hasDraft ? (
        <div className="hr-card p-5 md:p-6" data-testid="card-outreach-draft">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display text-[15px]"><span className="grid h-7 w-7 place-items-center rounded-full bg-pink-soft text-pink-deep"><ChannelIcon size={14} /></span>{o.channel === "email" ? "Email draft" : o.channel === "dm" ? "Direct message draft" : "Proposal draft"}</div>
            <span className="mono text-[10.5px] uppercase text-dim">{message.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>
          <div className="grid gap-3">
            {(o.channel === "email" || subject) && (
              <Field label="Subject"><input className="hr-input" value={subject} onChange={(e) => setSubject(e.target.value)} data-testid="input-outreach-subject" /></Field>
            )}
            <Field label="Message"><textarea className="hr-input" rows={10} value={message} onChange={(e) => setMessage(e.target.value)} data-testid="input-outreach-message" /></Field>
          </div>
          {o.channel === "email" && (
            <div className="mt-3 flex items-start gap-2 rounded-[12px] bg-mint-soft/60 p-3 text-[12.5px] text-[#1E5C42]" data-testid="text-attach-reminder">
              <Paperclip size={14} className="mt-0.5 shrink-0" /> Remember to attach your CV before you send. Email apps cannot attach it from a link.
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {mailto && <a href={mailto} className="hr-btn hr-btn-primary" data-testid="link-outreach-mailto"><Mail size={13} /> Open in email app</a>}
            <CopyButton text={o.channel === "email" && subject ? `Subject: ${subject}\n\n${message}` : message} label="Copy message" testId="button-copy-outreach" />
            <button className="hr-btn hr-btn-sm hr-btn-outline" disabled={!dirty || update.isPending} onClick={() => patch({ subject: subject || null, message: message || null }, "Draft saved")} data-testid="button-save-outreach"><Save size={12} /> Save edits</button>
          </div>
        </div>
      ) : (
        <div className="rounded-[18px] border border-dashed border-[#D6D3CE] bg-white/60 p-6 text-center" data-testid="text-outreach-no-draft">
          <div className="font-display text-[16px]">No draft written.</div>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] text-dim">
            {isFreelance ? "This job scored under 7 out of 10, so HireHunt did not write a proposal. Your time is better spent elsewhere." : "The fit is too weak to reach out honestly, so HireHunt did not write a message."}
          </p>
        </div>
      )}

      {o.prep && (
        <div className="hr-card p-5 md:p-6">
          <div className="mb-4 font-display text-[15px]">{isFreelance ? "Client call prep" : "Conversation prep"}</div>
          <InterviewPrepView prep={o.prep} idPrefix={`outreach-prep-${o.id}`} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap gap-2">
          {o.status !== "sent" && <button className="hr-btn hr-btn-sm hr-btn-mint" disabled={update.isPending} onClick={() => patch({ status: "sent" }, "Marked as sent")} data-testid="button-outreach-sent"><Send size={12} /> Mark sent</button>}
          {o.status !== "skipped" && <button className="hr-btn hr-btn-sm" disabled={update.isPending} onClick={() => patch({ status: "skipped" }, "Skipped")} data-testid="button-outreach-skip"><X size={12} /> Skip</button>}
          {o.status !== "draft" && <button className="hr-btn hr-btn-sm hr-btn-ghost" disabled={update.isPending} onClick={() => patch({ status: "draft" }, "Back to draft")} data-testid="button-outreach-draft">Back to draft</button>}
        </div>
        <button className={cn("hr-btn hr-btn-sm hr-btn-ghost hover:!text-rose")} onClick={() => setConfirm(true)} data-testid="button-outreach-delete"><Trash2 size={13} /> Delete</button>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-[22px] border-line bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {isFreelance ? "proposal" : "outreach"}?</AlertDialogTitle>
            <AlertDialogDescription>The score and draft for "{o.role}" will be removed from your history.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-rose text-white hover:bg-rose/90"
              data-testid="button-confirm-delete-outreach"
              onClick={() => del.mutate({ id: o.id }, { onSuccess: () => { refresh("outreach"); onDeleted?.(); toast({ title: "Deleted" }); }, onError: (e) => toast({ title: "Could not delete", description: errMsg(e) }) })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
