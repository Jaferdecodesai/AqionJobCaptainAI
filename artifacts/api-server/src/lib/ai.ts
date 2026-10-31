import { openai } from "@workspace/integrations-openai-ai-server";
import type { AnswerRow, CvRow, JobRow, User } from "@workspace/db";

const SCORING_MODEL = "gpt-5.6-luna";
const WRITING_MODEL = "gpt-5.6-terra";

const TRUTH_RULES = `You work for HireRun, a truthful job agent. Hard rules:
- Never invent, exaggerate or imply experience, skills, employers, titles, dates, degrees, certifications, languages, licences or numbers that are not stated in the candidate's CV, profile or answers bank.
- You may rephrase, reorder and emphasise real facts so they speak to the job.
- If the job needs a fact you do not have, say so instead of guessing.`;

async function jsonCompletion<T>(
  model: string,
  system: string,
  user: string,
): Promise<T> {
  const res = await openai.chat.completions.create({
    model,
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const content = res.choices[0]?.message?.content;
  if (!content) throw new Error("AI returned an empty response");
  try {
    return JSON.parse(content) as T;
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("AI response was not JSON");
    return JSON.parse(m[0]) as T;
  }
}

const strArr = (v: unknown, max: number): string[] =>
  Array.isArray(v)
    ? v
        .map((x) => String(x ?? "").trim())
        .filter(Boolean)
        .slice(0, max)
    : [];

export interface CvAnalysis {
  summary: string;
  skills: string[];
  titles: string[];
  yearsExperience: number | null;
}

export async function analyzeCv(text: string): Promise<CvAnalysis> {
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou read CVs and extract facts. Respond with JSON only.`,
    `Extract from this CV:
{"summary": "2-3 sentence factual summary in third person", "skills": ["up to 20 concrete skills/tools stated in the CV"], "titles": ["job titles the person has held, most recent first"], "yearsExperience": number or null (total professional years, only if derivable from dates)}

CV:
"""
${text.slice(0, 24000)}
"""`,
  );
  const years = Number(out.yearsExperience);
  return {
    summary: String(out.summary ?? "").trim(),
    skills: strArr(out.skills, 20),
    titles: strArr(out.titles, 8),
    yearsExperience: Number.isFinite(years) && years >= 0 ? years : null,
  };
}

function profileBlock(user: User): string {
  return JSON.stringify(
    {
      name: user.fullName,
      city: user.city,
      nationality: user.nationality,
      headline: user.headline,
      targetTitles: user.targetTitles,
      targetLocations: user.targetLocations,
      workModes: user.workModes,
      seniority: user.seniority,
      minMonthlySalaryAed: user.minSalaryAed,
      visaStatus: user.visaStatus,
      noticePeriodDays: user.noticePeriodDays,
    },
    null,
    1,
  );
}

function answersBlock(answers: AnswerRow[]): string {
  if (!answers.length) return "(none yet)";
  return answers
    .map((a) => `Q: ${a.question}\nA: ${a.answer}`)
    .join("\n")
    .slice(0, 6000);
}

function cvsBlock(cvs: CvRow[], perCv: number): string {
  return cvs
    .map(
      (c) =>
        `--- CV id=${c.id} label="${c.label}"${c.isDefault ? " (default)" : ""} ---\n${c.text.slice(0, perCv)}`,
    )
    .join("\n\n");
}

function jobBlock(job: JobRow, maxDesc: number): string {
  return `Company: ${job.company}
Title: ${job.title}
Location: ${job.location}${job.workMode ? ` (${job.workMode})` : ""}
Department: ${job.department ?? "n/a"}
Description:
${job.description.slice(0, maxDesc)}`;
}

export interface MatchScore {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  cvId: number | null;
  questions: { question: string; why: string }[];
}

export async function scoreJob(
  user: User,
  cvs: CvRow[],
  answers: AnswerRow[],
  job: JobRow,
): Promise<MatchScore> {
  const out = await jsonCompletion<Record<string, unknown>>(
    SCORING_MODEL,
    `${TRUTH_RULES}\nYou score how well a candidate fits a job in the UAE. Be honest and calibrated: 85+ is a strong fit worth applying today, 60-84 is a reasonable fit with gaps, below 60 is a weak fit. Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

Candidate CVs:
${cvsBlock(cvs, 7000)}

Answers bank (facts the candidate already confirmed):
${answersBlock(answers)}

Job:
${jobBlock(job, 7000)}

Return:
{"score": 0-100,
 "verdict": "one plain sentence explaining the score",
 "strengths": ["up to 4 short points, each grounded in the CV"],
 "gaps": ["up to 3 short honest gaps vs the job requirements"],
 "cvId": id of the best CV for this job,
 "questions": [{"question": "...", "why": "..."}]}

"questions": ONLY hard eligibility facts the employer will check on the application form and that are NOT in the CV, profile or answers bank: willingness to work in a city/country outside the candidate's target locations, a mandatory licence, certification or language, or right to work. Do NOT ask about experience or skill gaps (put those in "gaps"; the candidate can add missing experience to their CV). Phrase each as a short yes/no or one-line question. At most 1. Usually empty.`,
  );
  const score = Math.max(0, Math.min(100, Math.round(Number(out.score) || 0)));
  const cvId = Number(out.cvId);
  const questions = Array.isArray(out.questions)
    ? (out.questions as Record<string, unknown>[])
        .map((q) => ({
          question: String(q?.question ?? "").trim(),
          why: String(q?.why ?? "").trim(),
        }))
        .filter((q) => q.question)
        .slice(0, 1)
    : [];
  return {
    score,
    verdict: String(out.verdict ?? "").trim() || "Scored against your CV.",
    strengths: strArr(out.strengths, 4),
    gaps: strArr(out.gaps, 3),
    cvId: cvs.some((c) => c.id === cvId) ? cvId : (cvs[0]?.id ?? null),
    questions,
  };
}

export interface Tailoring {
  summary: string;
  highlights: string[];
  coverNote: string;
}

export async function tailorForJob(
  user: User,
  cv: CvRow,
  answers: AnswerRow[],
  job: JobRow,
): Promise<Tailoring> {
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou write tailored application material for UAE job applications. Plain, confident, specific English. No buzzwords, no emojis. Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

CV (label "${cv.label}"):
"""
${cv.text.slice(0, 16000)}
"""

Answers bank:
${answersBlock(answers)}

Job:
${jobBlock(job, 9000)}

Return:
{"summary": "3-4 sentence professional summary for the top of the CV, aimed at this job, using only real facts",
 "highlights": ["4-6 CV bullet points rewritten from real CV content to match this job's requirements"],
 "coverNote": "a cover note of at most 180 words addressed to the ${job.company} hiring team, signed with the candidate's name if known"}`,
  );
  return {
    summary: String(out.summary ?? "").trim(),
    highlights: strArr(out.highlights, 6),
    coverNote: String(out.coverNote ?? "").trim(),
  };
}
