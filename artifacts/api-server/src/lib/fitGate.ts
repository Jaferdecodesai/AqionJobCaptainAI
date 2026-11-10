export const LOW_FIT_NOTE =
  "This job may not be a great fit for you. Want to tailor your CV and apply anyway?";

export const LOW_FIT_ACTION = "Tailor CV and apply";

/** Written by the old automatic skip. A reason the user typed does not start with this. */
export const AUTO_SKIP_REASON_PREFIX = "Below your minimum score of ";

export function isLowFit(score: number, minMatchScore: number): boolean {
  return score < minMatchScore;
}

/** Hiring posts are out of 100 (low under 50). Freelance jobs are out of 10 (low under 7). */
export function isLowFitOutreach(score: number, scoreScale: number): boolean {
  return scoreScale === 10 ? score < 7 : score < 50;
}

export type ReviewStatus = "new" | "needs_answer";

export interface ReviewDecision {
  lowFit: boolean;
  status: ReviewStatus;
  skipReason: null;
  /** Auto-prepare stays for jobs at or above the minimum, with nothing left to answer. */
  includeInAutoPrepare: boolean;
}

/**
 * A low score does not skip a job. An eligibility question still waits for an answer.
 * The user is the one who skips.
 */
export function reviewDecision(score: number, minMatchScore: number, questionCount: number): ReviewDecision {
  const lowFit = isLowFit(score, minMatchScore);
  const hasQuestions = questionCount > 0;
  return {
    lowFit,
    status: hasQuestions ? "needs_answer" : "new",
    skipReason: null,
    includeInAutoPrepare: !lowFit && !hasQuestions,
  };
}

export function wasAutoSkippedForFit(status: string, skipReason: string | null | undefined): boolean {
  return status === "skipped" && typeof skipReason === "string" && skipReason.startsWith(AUTO_SKIP_REASON_PREFIX);
}

export interface KeptDraft {
  channel: "email" | "dm" | "proposal";
  subject: string | null;
  message: string | null;
  lowFit: boolean;
}

/** A low hiring-post score does not throw away the draft. */
export function keepHiringDraft(
  score: number,
  contactEmail: string | null,
  subject: string | null,
  message: string | null,
): KeptDraft {
  return {
    lowFit: isLowFitOutreach(score, 100),
    channel: contactEmail ? "email" : "dm",
    subject: contactEmail ? subject : null,
    message,
  };
}

/** A freelance score under 7 does not throw away the proposal. */
export function keepFreelanceDraft(score: number, proposal: string | null): KeptDraft {
  return {
    lowFit: isLowFitOutreach(score, 10),
    channel: "proposal",
    subject: null,
    message: proposal,
  };
}
