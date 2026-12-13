export type EmailStage = "local_draft" | "provider_draft" | "submitted" | "sent_by_jobcaptain" | "failed";

/** Maps stored status onto the three things a customer must be able to tell apart,
 * plus the legacy Aqion JobHunter AI address send and a failed save. */
export function emailStage(status: string): EmailStage {
  if (status === "provider_draft") return "provider_draft";
  if (status === "submitted") return "submitted";
  if (status === "sent") return "sent_by_jobcaptain";
  if (status === "failed") return "failed";
  return "local_draft";
}

export function emailIsEditable(status: string): boolean {
  const stage = emailStage(status);
  return stage === "local_draft" || stage === "failed" || stage === "provider_draft";
}

export function emailIsFinal(status: string): boolean {
  const stage = emailStage(status);
  return stage === "submitted" || stage === "sent_by_jobcaptain";
}
