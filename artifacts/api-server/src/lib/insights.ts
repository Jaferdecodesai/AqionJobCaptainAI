import { db, applicationsTable, cvsTable, matchesTable } from "@workspace/db";
import { asc, eq } from "drizzle-orm";
import { bucketFor, type Bucket } from "./ai";

type Status = "met" | "partial" | "gap";

/** Aggregates the requirement checks across a user's scored jobs: which skills
 * employers keep asking for, whether the CV shows them, and how each CV version
 * performs once applications go out. Pure arithmetic, no AI. */
export async function computeInsights(userId: number) {
  const matches = await db
    .select({ id: matchesTable.id, score: matchesTable.score, cvId: matchesTable.cvId, requirements: matchesTable.requirements })
    .from(matchesTable)
    .where(eq(matchesTable.userId, userId));
  const cvs = await db
    .select({ id: cvsTable.id, label: cvsTable.label })
    .from(cvsTable)
    .where(eq(cvsTable.userId, userId))
    .orderBy(asc(cvsTable.id));
  const apps = await db
    .select({ status: applicationsTable.status, cvId: matchesTable.cvId })
    .from(applicationsTable)
    .innerJoin(matchesTable, eq(matchesTable.id, applicationsTable.matchId))
    .where(eq(applicationsTable.userId, userId));

  const skills = new Map<string, { skill: string; demand: number; mustHave: number; counts: Record<Status, number> }>();
  let analysed = 0;
  for (const m of matches) {
    if (!m.requirements.length) continue;
    analysed++;
    const seen = new Set<string>();
    for (const r of m.requirements) {
      const key = r.skill.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const s = skills.get(key) ?? { skill: r.skill.trim(), demand: 0, mustHave: 0, counts: { met: 0, partial: 0, gap: 0 } };
      s.demand++;
      if (r.type === "must") s.mustHave++;
      s.counts[r.status]++;
      skills.set(key, s);
    }
  }
  const rank: Status[] = ["met", "partial", "gap"];
  const topSkills = [...skills.values()]
    .sort((a, b) => b.demand - a.demand || b.mustHave - a.mustHave)
    .slice(0, 20)
    .map((s) => ({
      skill: s.skill,
      demand: s.demand,
      mustHave: s.mustHave,
      status: rank.reduce((best, st) => (s.counts[st] > s.counts[best] ? st : best), "met" as Status),
    }));

  const cvPerformance = cvs.map((c) => {
    const ms = matches.filter((m) => m.cvId === c.id);
    const as = apps.filter((a) => a.cvId === c.id && a.status !== "ready");
    return {
      cvId: c.id,
      label: c.label,
      matches: ms.length,
      averageScore: ms.length ? Math.round(ms.reduce((a, m) => a + m.score, 0) / ms.length) : null,
      applications: as.length,
      interviews: as.filter((a) => a.status === "interview" || a.status === "offer").length,
      offers: as.filter((a) => a.status === "offer").length,
    };
  });

  const order: Bucket[] = ["apply_now", "tailor", "stretch", "skip"];
  const buckets = order.map((bucket) => ({
    bucket,
    count: matches.filter((m) => m.requirements.length > 0 && bucketFor(m.score) === bucket).length,
  }));

  return { jobsAnalyzed: analysed, topSkills, cvPerformance, buckets };
}
