import type {
  AnswerRow,
  ApplicationRow,
  CvRow,
  JobRow,
  MatchRow,
  QuestionRow,
  RunRow,
  User,
} from "@workspace/db";

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

export function serializeProfile(u: User) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    city: u.city,
    nationality: u.nationality,
    headline: u.headline,
    targetTitles: u.targetTitles,
    targetLocations: u.targetLocations,
    workModes: u.workModes,
    seniority: u.seniority,
    minSalaryAed: u.minSalaryAed,
    visaStatus: u.visaStatus,
    noticePeriodDays: u.noticePeriodDays,
    excludedCompanies: u.excludedCompanies,
    minMatchScore: u.minMatchScore,
    plan: u.plan,
    selectedPortal: u.selectedPortal,
    agentPaused: u.agentPaused,
    onboardingComplete: u.onboardingComplete,
    createdAt: u.createdAt.toISOString(),
  };
}

export function serializeCv(c: CvRow) {
  return {
    id: c.id,
    label: c.label,
    fileName: c.fileName,
    isDefault: c.isDefault,
    summary: c.summary,
    skills: c.skills,
    titles: c.titles,
    yearsExperience: c.yearsExperience,
    wordCount: c.text.split(/\s+/).filter(Boolean).length,
    textPreview: c.text.slice(0, 600),
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeAnswer(a: AnswerRow) {
  return {
    id: a.id,
    question: a.question,
    answer: a.answer,
    category: a.category,
    timesUsed: a.timesUsed,
    updatedAt: a.updatedAt.toISOString(),
  };
}

export function serializeJob(j: JobRow) {
  return {
    id: j.id,
    source: j.source,
    company: j.company,
    title: j.title,
    location: j.location,
    department: j.department,
    workMode: j.workMode,
    url: j.url,
    postedAt: iso(j.postedAt),
  };
}

export function serializeMatch(m: MatchRow, j: JobRow, cvLabel: string | null) {
  return {
    id: m.id,
    job: serializeJob(j),
    score: m.score,
    verdict: m.verdict,
    strengths: m.strengths,
    gaps: m.gaps,
    status: m.status,
    cvId: m.cvId,
    cvLabel,
    scoredBy: m.scoredBy,
    hasTailoring: !!m.tailoredSummary,
    createdAt: m.createdAt.toISOString(),
  };
}

export function serializeQuestion(q: QuestionRow, company: string, jobTitle: string) {
  return {
    id: q.id,
    matchId: q.matchId,
    company,
    jobTitle,
    question: q.question,
    why: q.why,
    status: q.status,
    answer: q.answer,
    createdAt: q.createdAt.toISOString(),
  };
}

export function serializeApplication(a: ApplicationRow, m: MatchRow, j: JobRow) {
  return {
    id: a.id,
    matchId: a.matchId,
    job: serializeJob(j),
    score: m.score,
    status: a.status,
    channel: a.channel,
    notes: a.notes,
    submittedAt: iso(a.submittedAt),
    updatedAt: a.updatedAt.toISOString(),
    createdAt: a.createdAt.toISOString(),
  };
}

export function serializeRun(r: RunRow) {
  return {
    id: r.id,
    trigger: r.trigger,
    status: r.status,
    jobsScanned: r.jobsScanned,
    newMatches: r.newMatches,
    error: r.error,
    startedAt: r.startedAt.toISOString(),
    finishedAt: iso(r.finishedAt),
  };
}
