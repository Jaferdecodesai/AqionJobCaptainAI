export const LOW_FIT_NOTE =
  "This job may not be a great fit for you. Want to tailor your CV and apply anyway?";

export const LOW_FIT_ACTION = "Tailor CV and apply";

export function isLowFit(score: number, minMatchScore: number): boolean {
  return score < minMatchScore;
}

/** Hiring posts are out of 100 (low under 50). Freelance jobs are out of 10 (low under 7). */
export function isLowFitOutreach(score: number, scoreScale: number): boolean {
  return scoreScale === 10 ? score < 7 : score < 50;
}
