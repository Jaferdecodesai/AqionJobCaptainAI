import { useCallback } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import {
  getListMatchesQueryKey,
  getGetDashboardSummaryQueryKey,
  getListActivityQueryKey,
  getListApplicationsQueryKey,
  getListQuestionsQueryKey,
  getListAnswersQueryKey,
  getListCvsQueryKey,
  getGetProfileQueryKey,
  getListRunsQueryKey,
  getListOutreachQueryKey,
  getGetInsightsQueryKey,
} from "@workspace/api-client-react";

export type Area = "matches" | "summary" | "activity" | "applications" | "questions" | "answers" | "cvs" | "profile" | "runs" | "outreach" | "insights" | "match";

const keyFor: Record<Exclude<Area, "match">, () => QueryKey> = {
  matches: () => getListMatchesQueryKey(),
  summary: () => getGetDashboardSummaryQueryKey(),
  activity: () => getListActivityQueryKey(),
  applications: () => getListApplicationsQueryKey(),
  questions: () => getListQuestionsQueryKey(),
  answers: () => getListAnswersQueryKey(),
  cvs: () => getListCvsQueryKey(),
  profile: () => getGetProfileQueryKey(),
  runs: () => getListRunsQueryKey(),
  outreach: () => getListOutreachQueryKey(),
  insights: () => getGetInsightsQueryKey(),
};

/** Invalidate one or more data areas after a mutation. "match" covers every match detail. */
export function useRefresh() {
  const qc = useQueryClient();
  return useCallback(
    (...areas: Area[]) =>
      Promise.all(
        areas.map((a) =>
          a === "match"
            ? qc.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/matches/") })
            : qc.invalidateQueries({ queryKey: keyFor[a]() }),
        ),
      ),
    [qc],
  );
}

export function errMsg(e: unknown, fallback = "Something went wrong. Please try again."): string {
  if (e && typeof e === "object") {
    const d = (e as { data?: unknown }).data;
    if (d && typeof d === "object" && typeof (d as { error?: unknown }).error === "string") return (d as { error: string }).error;
    const m = (e as { message?: unknown }).message;
    if (typeof m === "string" && m) return m;
  }
  return fallback;
}

export function errStatus(e: unknown): number | undefined {
  if (e && typeof e === "object" && typeof (e as { status?: unknown }).status === "number") return (e as { status: number }).status;
  return undefined;
}
