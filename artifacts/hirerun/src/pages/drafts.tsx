import { useState } from "react";
import { Link } from "wouter";
import { useListEmails, useListMailboxes, useMarkEmailSent, useSaveEmailProviderDraft, type EmailSummary } from "@workspace/api-client-react";
import { Chip, ErrorState, PageHeader, SkelCards } from "@/components/hr";
import { errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

function stageCopy(email: EmailSummary) {
  if (email.stage === "provider_draft") {
    return `In ${email.mailboxProvider === "outlook" ? "Outlook" : "Gmail"} Drafts. Not sent.`;
  }
  if (email.stage === "submitted") return "You confirmed this was sent. Aqion JobHunter AI did not send it.";
  if (email.stage === "sent_by_jobcaptain") return "Sent from the Aqion JobHunter AI address. Replies go to you.";
  if (email.stage === "failed") return email.preview ? "The last save failed. Nothing was sent." : "Save failed.";
  return "Local draft only. It is not in your mailbox.";
}

export default function DraftsPage() {
  const emails = useListEmails();
  const mailboxes = useListMailboxes();
  const save = useSaveEmailProviderDraft();
  const mark = useMarkEmailSent();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const connected = new Set((mailboxes.data ?? []).filter((row) => row.canCreateDrafts).map((row) => row.provider));

  const act = (key: string, run: () => void) => {
    setBusy(key);
    run();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Drafts"
        title={<>Local, mailbox, <span className="serif">and submitted</span>.</>}
        sub="A local draft lives only in Aqion JobHunter AI. A provider draft is in your Gmail or Outlook Drafts folder and has not been sent. Submitted means you confirmed it went out."
      />
      {emails.isLoading ? <SkelCards n={3} /> : emails.isError ? <ErrorState onRetry={() => emails.refetch()} /> : !emails.data?.length ? (
        <div className="hr-card p-8 text-[14px] text-dim">No application emails yet. Approve a match, then create a draft from the tailored CV tab.</div>
      ) : (
        <div className="grid gap-3">
          {emails.data.map((email) => {
            const locked = email.stage === "submitted" || email.stage === "sent_by_jobcaptain";
            return (
              <article key={email.id} className="hr-card p-5" data-testid={`card-email-${email.id}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip>{stageCopy(email).split(".")[0]}</Chip>
                  <span className="text-[12px] text-dim">{email.company ?? "Recruiter"} · {email.role}</span>
                </div>
                <h2 className="mt-3 text-[16px] font-medium">{email.subject}</h2>
                <p className="mt-1 text-[13px] text-dim">{stageCopy(email)}</p>
                <p className="mt-2 text-[12.5px] text-dim">To {email.toEmail} · {email.attachmentName}</p>
                {email.providerDraftUrl && (
                  <a className="mt-2 inline-block text-[12.5px] text-indigo" href={email.providerDraftUrl} target="_blank" rel="noreferrer">Open mailbox drafts</a>
                )}
                {!locked && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className="hr-btn hr-btn-sm hr-btn-primary"
                      disabled={!connected.has("gmail") || busy === `gmail-${email.id}`}
                      onClick={() => act(`gmail-${email.id}`, () => save.mutate({ id: email.id, data: { provider: "gmail" } }, { onSuccess: () => { emails.refetch(); toast({ title: "Saved in Gmail Drafts", description: "It was not sent." }); }, onError: (e) => toast({ title: "Gmail did not save it", description: errMsg(e) }), onSettled: () => setBusy(null) }))}
                    >
                      Save to Gmail Drafts
                    </button>
                    <button
                      className="hr-btn hr-btn-sm hr-btn-primary"
                      disabled={!connected.has("outlook") || busy === `outlook-${email.id}`}
                      onClick={() => act(`outlook-${email.id}`, () => save.mutate({ id: email.id, data: { provider: "outlook" } }, { onSuccess: () => { emails.refetch(); toast({ title: "Saved in Outlook Drafts", description: "It was not sent." }); }, onError: (e) => toast({ title: "Outlook did not save it", description: errMsg(e) }), onSettled: () => setBusy(null) }))}
                    >
                      Save to Outlook Drafts
                    </button>
                    <button className="hr-btn hr-btn-sm" disabled={mark.isPending} onClick={() => mark.mutate({ id: email.id }, { onSuccess: () => { emails.refetch(); toast({ title: "Marked submitted", description: "Aqion JobHunter AI did not send this email." }); } })}>
                      I sent this
                    </button>
                  </div>
                )}
                {!connected.has("gmail") && !connected.has("outlook") && !locked && (
                  <p className="mt-3 text-[12px] text-dim">Connect a mailbox on <Link href="/app/connections" className="text-indigo">Connections</Link> before a provider draft can be saved.</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
