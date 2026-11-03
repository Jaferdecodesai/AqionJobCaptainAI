import { openai } from "@workspace/integrations-openai-ai-server";
import type {
  AnswerRow,
  CvRow,
  CvReview,
  FormAnswer,
  InterviewPrep,
  JobRow,
  KeywordCheck,
  Requirement,
  ScoreAdjustment,
  TailoredCv,
  User,
} from "@workspace/db";

const SCORING_MODEL = "gpt-5.6-luna";
const WRITING_MODEL = "gpt-5.6-terra";

const TRUTH_RULES = `You work for HireHunt, a truthful job agent. Hard rules:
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


const str = (v: unknown, max = 2000) => String(v ?? "").trim().slice(0, max);

/* ------------------------------------------------------------------ */
/* Match scoring: requirement-by-requirement evidence, fixed rubric.   */
/* Score = 70% must-haves met + 30% nice-to-haves met, then explicit   */
/* adjustments. The AI judges evidence; the arithmetic is done here so */
/* the rubric stays identical across every job in a batch.             */
/* ------------------------------------------------------------------ */

export type Bucket = "apply_now" | "tailor" | "stretch" | "skip";

export function bucketFor(score: number): Bucket {
  if (score >= 80) return "apply_now";
  if (score >= 65) return "tailor";
  if (score >= 50) return "stretch";
  return "skip";
}

export interface RubricFlags {
  levelAbove: string | null;
  overqualified: string | null;
  matchesInterest: string | null;
  conflicts: string[];
}

function normaliseRequirements(v: unknown): Requirement[] {
  if (!Array.isArray(v)) return [];
  return (v as Record<string, unknown>[])
    .map((r) => ({
      skill: str(r?.skill, 60),
      requirement: str(r?.requirement, 300),
      type: (r?.type === "nice" ? "nice" : "must") as Requirement["type"],
      status: (["met", "partial", "gap"].includes(String(r?.status))
        ? String(r?.status)
        : "gap") as Requirement["status"],
      evidence: str(r?.evidence, 300) || null,
    }))
    .filter((r) => r.skill && r.requirement)
    .map((r) => (r.status === "gap" ? { ...r, evidence: null } : r))
    .slice(0, 14);
}

function readFlags(v: unknown): RubricFlags {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const reason = (x: unknown) => {
    if (!x) return null;
    if (typeof x === "string") return x.trim() || null;
    const r = x as Record<string, unknown>;
    return r.applies ? str(r.reason, 200) || "Applies" : null;
  };
  return {
    levelAbove: reason(o.levelAbove),
    overqualified: reason(o.overqualified),
    matchesInterest: reason(o.matchesInterest),
    conflicts: strArr(o.conflicts, 3),
  };
}

export function computeScore(reqs: Requirement[], flags: RubricFlags) {
  const credit = (r: Requirement) => (r.status === "met" ? 1 : r.status === "partial" ? 0.5 : 0);
  const must = reqs.filter((r) => r.type === "must");
  const nice = reqs.filter((r) => r.type === "nice");
  const ratio = (xs: Requirement[]) => (xs.length ? xs.reduce((a, r) => a + credit(r), 0) / xs.length : null);
  const m = ratio(must);
  const n = ratio(nice);
  let base: number;
  if (m === null && n === null) base = 0;
  else if (m === null) base = n! * 100;
  else if (n === null) base = m * 100;
  else base = m * 70 + n * 30;
  const adjustments: ScoreAdjustment[] = [];
  if (flags.levelAbove) adjustments.push({ points: -20, reason: `Role is above your level: ${flags.levelAbove}` });
  if (flags.overqualified) adjustments.push({ points: -10, reason: `You are overqualified: ${flags.overqualified}` });
  if (flags.matchesInterest) adjustments.push({ points: 10, reason: `Matches a stated interest: ${flags.matchesInterest}` });
  for (const c of flags.conflicts) adjustments.push({ points: -20, reason: `Conflicts with your preferences: ${c}` });
  const score = Math.max(1, Math.min(100, Math.round(base + adjustments.reduce((a, x) => a + x.points, 0))));
  return {
    score,
    adjustments,
    mustHavesMet: must.filter((r) => r.status === "met").length,
    mustHavesTotal: must.length,
  };
}

const RUBRIC_INSTRUCTIONS = `Method (follow exactly):
1. Normalise the posting: title, seniority, location, arrangement, salary if stated. Ignore boilerplate (benefits, EEO text, company blurb).
2. List the real requirements (at most 12). For each: a short canonical skill name (e.g. "Python", "B2B sales", "IFRS", "Arabic", "UAE driving licence", "5+ years experience"), the requirement in a few words, type "must" (required / must / essential) or "nice" (preferred / plus / bonus).
3. Map evidence: for each requirement quote or closely paraphrase the CV, profile or answers-bank line that meets it, and set status "met", "partial" (related but weaker, or about one year short on experience) or "gap". Never infer a skill that is not written down. Allow plus or minus one year on experience requirements.
4. Rubric flags: levelAbove = the required level is clearly above the candidate's; overqualified = role wants about 1 year or less and the candidate has 4+; matchesInterest = matches a target title or stated interest; conflicts = explicit clashes with the candidate's stated preferences (location, work mode, salary floor, excluded companies). Unknown means no conflict.`;

export interface MatchScore {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  cvId: number | null;
  requirements: Requirement[];
  adjustments: ScoreAdjustment[];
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
    `${TRUTH_RULES}\nYou assess how well a candidate fits a job in the UAE, requirement by requirement. Only use text given in this message. Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

Candidate CVs:
${cvsBlock(cvs, 7000)}

Answers bank (facts the candidate already confirmed):
${answersBlock(answers)}

Job:
${jobBlock(job, 7000)}

${RUBRIC_INSTRUCTIONS}

Return:
{"requirements": [{"skill": "...", "requirement": "...", "type": "must"|"nice", "status": "met"|"partial"|"gap", "evidence": "CV line or null"}],
 "flags": {"levelAbove": null or "short reason", "overqualified": null or "short reason", "matchesInterest": null or "short reason", "conflicts": ["short reason"]},
 "verdict": "one plain sentence on the fit",
 "strengths": ["up to 3 strongest matches, each grounded in the CV"],
 "gaps": ["up to 3 most important gaps"],
 "cvId": id of the best CV for this job,
 "questions": [{"question": "...", "why": "..."}]}

"questions": ONLY hard eligibility facts the employer will check on the application form and that are NOT in the CV, profile or answers bank: willingness to work in a city/country outside the candidate's target locations, a mandatory licence, certification or language, or right to work. Never ask about experience or skill gaps. Short yes/no or one-line question. At most 1. Usually empty.`,
  );
  const requirements = normaliseRequirements(out.requirements);
  const { score, adjustments } = computeScore(requirements, readFlags(out.flags));
  const cvId = Number(out.cvId);
  const questions = Array.isArray(out.questions)
    ? (out.questions as Record<string, unknown>[])
        .map((q) => ({ question: str(q?.question, 300), why: str(q?.why, 300) }))
        .filter((q) => q.question)
        .slice(0, 1)
    : [];
  return {
    score,
    verdict: str(out.verdict, 400) || "Scored against your CV.",
    strengths: strArr(out.strengths, 3),
    gaps: strArr(out.gaps, 3),
    cvId: cvs.some((c) => c.id === cvId) ? cvId : (cvs[0]?.id ?? null),
    requirements,
    adjustments,
    questions,
  };
}

/* ------------------------------------------------------------------ */
/* Tailored CV + cover letter                                          */
/* ------------------------------------------------------------------ */

const FILLER = ["perfect fit", "hardworking", "hard-working", "dedicated", "passionate", "expertise", "leverage", "synergy", "go-getter", "results-driven", "dynamic"];

function fillerFound(text: string): string[] {
  const t = text.toLowerCase();
  return FILLER.filter((w) => t.includes(w));
}

const COVER_RULES = `Cover letter rules:
- First write (internally) a profile brief of ONLY the CV parts that match this posting: skills, similar projects with metrics, domain fit. Write the letter from that brief.
- At most 3 short paragraphs and under 250 words: (1) who the candidate is, tied to the role's main problem; (2) 2-3 concrete proof points (project, outcome, metric) from the CV; (3) one specific reason for this company plus an invitation to talk.
- If the posting asks direct questions or asks applicants to include a specific word, answer or include them after the body.
- Confident and conversational. Never use: ${FILLER.join(", ")}. No placeholders like [Company]. No links. No invented facts. Spell the company name exactly as in the posting.`;

export interface Tailoring {
  summary: string;
  highlights: string[];
  coverNote: string;
  cv: TailoredCv;
  keywords: KeywordCheck[];
}

function normaliseCv(v: unknown): TailoredCv {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const arr = (x: unknown) => (Array.isArray(x) ? (x as Record<string, unknown>[]) : []);
  return {
    headline: str(o.headline, 160),
    summary: str(o.summary, 1200),
    skills: strArr(o.skills, 24),
    experience: arr(o.experience)
      .map((e) => ({ title: str(e?.title, 120), company: str(e?.company, 120), dates: str(e?.dates, 60), bullets: strArr(e?.bullets, 8) }))
      .filter((e) => e.title || e.company)
      .slice(0, 10),
    education: arr(o.education)
      .map((e) => ({ degree: str(e?.degree, 160), school: str(e?.school, 160), dates: str(e?.dates, 60) }))
      .filter((e) => e.degree || e.school)
      .slice(0, 5),
    certifications: strArr(o.certifications, 10),
    languages: strArr(o.languages, 8),
  };
}

const STOP = new Set(["and", "or", "the", "with", "for", "of", "in", "to", "a", "an", "on", "management", "experience", "skills"]);

/** A keyword counts as present when every meaningful word in it (compared on
 * its first five letters, so "integrations" matches "integration") appears in
 * the tailored CV. Plain arithmetic so the ATS check is reproducible. */
export function checkKeywords(keywords: string[], cv: TailoredCv): KeywordCheck[] {
  const hay = JSON.stringify(cv).toLowerCase();
  return keywords.map((k) => {
    const words = k
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((w) => w.length > 1 && !STOP.has(w));
    const inCv = words.length
      ? words.every((w) => hay.includes(w.length > 5 ? w.slice(0, 5) : w))
      : hay.includes(k.toLowerCase());
    return { keyword: k, inCv };
  });
}

export async function tailorForJob(
  user: User,
  cv: CvRow,
  answers: AnswerRow[],
  job: JobRow,
  requirements: Requirement[],
): Promise<Tailoring> {
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou tailor CVs and write cover letters for UAE job applications. Plain, confident, specific English. No buzzwords, no emojis. Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

CV (label "${cv.label}"):
"""
${cv.text.slice(0, 16000)}
"""

Answers bank:
${answersBlock(answers)}

Requirement check already done for this job:
${JSON.stringify(requirements)}

Job:
${jobBlock(job, 9000)}

Tailored CV rules: keep every real role, employer, date, degree and certification exactly as in the CV. Reorder and rephrase bullets so the ones that prove this job's requirements come first, and use the posting's own wording for skills the candidate really has (this is what applicant tracking systems scan for). Never add a skill, tool, metric or responsibility that is not in the CV or answers bank. Drop irrelevant detail rather than inventing relevant detail.

${COVER_RULES}

Return:
{"keywords": ["the 10 most important ATS keywords from the posting: short skill, tool or qualification names of 1-3 words, in the posting's wording"],
 "cv": {"headline": "title line aimed at this job, true to the CV", "summary": "3-4 sentence professional summary using only real facts", "skills": ["skills from the CV, most relevant first, posting wording where it is the same skill"], "experience": [{"title": "", "company": "", "dates": "", "bullets": ["3-6 bullets rewritten from real CV content"]}], "education": [{"degree": "", "school": "", "dates": ""}], "certifications": [], "languages": []},
 "highlights": ["the 4-6 strongest bullets for this job, taken from cv.experience"],
 "coverNote": "the cover letter, addressed to the ${job.company} hiring team, signed with the candidate's name if known"}`,
  );
  const tcv = normaliseCv(out.cv);
  let coverNote = str(out.coverNote, 4000);
  const bad = fillerFound(coverNote);
  if (coverNote && bad.length) {
    const fixed = await jsonCompletion<Record<string, unknown>>(
      WRITING_MODEL,
      `${TRUTH_RULES}\nYou edit cover letters. Respond with JSON only.`,
      `Rewrite this cover letter without these words or phrases: ${bad.join(", ")}. Keep every fact, keep it under 250 words and at most 3 paragraphs.\n\n${coverNote}\n\nReturn {"coverNote": "..."}`,
    );
    coverNote = str(fixed.coverNote, 4000) || coverNote;
  }
  return {
    summary: tcv.summary,
    highlights: strArr(out.highlights, 6),
    coverNote,
    cv: tcv,
    keywords: checkKeywords(strArr(out.keywords, 10), tcv),
  };
}

/* ------------------------------------------------------------------ */
/* Application kit: honest answers to common form questions            */
/* ------------------------------------------------------------------ */

export async function buildKit(
  user: User,
  cv: CvRow,
  answers: AnswerRow[],
  job: JobRow,
  requirements: Requirement[],
): Promise<{ answers: FormAnswer[]; usedAnswerIds: number[] }> {
  const bank = answers.map((a) => ({ id: a.id, question: a.question, answer: a.answer }));
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou prepare answers to job application form questions (LinkedIn Easy Apply, Bayt, company career sites). Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

CV:
"""
${cv.text.slice(0, 12000)}
"""

Answers bank (with ids):
${JSON.stringify(bank).slice(0, 8000)}

Job:
${jobBlock(job, 5000)}
Key requirements: ${requirements.map((r) => r.skill).join(", ")}

Prepare answers for the questions this application form is most likely to ask: years of experience with each of the 3-4 key skills, total years of experience, current location, right to work / visa status in the UAE, notice period, expected monthly salary in AED, willingness to relocate or commute if the job is in another emirate, languages, highest education, and "why are you interested in this role" (2-3 sentences).

Rules:
- Each answer at most 300 characters. Use full location names. Salary as a value or range with currency; convert daily rates using 22 working days a month. Years as whole numbers taken from the CV dates.
- source = "answers_bank" if it comes from the bank, "profile" if from the profile, "cv" if from the CV.
- If none of them answer it, set answer to "No info" and source "no_info". Never guess work authorisation, visa, salary, licence or legal answers.

Return {"answers": [{"question": "...", "answer": "...", "source": "..."}], "usedAnswerIds": [ids from the bank you used]}`,
  );
  const list = Array.isArray(out.answers) ? (out.answers as Record<string, unknown>[]) : [];
  const valid = ["answers_bank", "cv", "profile", "no_info"];
  return {
    answers: list
      .map((a) => {
        const source = (valid.includes(String(a?.source)) ? String(a?.source) : "no_info") as FormAnswer["source"];
        const answer = source === "no_info" ? "No info" : str(a?.answer, 300) || "No info";
        return { question: str(a?.question, 200), answer, source: answer === "No info" ? "no_info" : source } as FormAnswer;
      })
      .filter((a) => a.question)
      .slice(0, 16),
    usedAnswerIds: Array.isArray(out.usedAnswerIds)
      ? (out.usedAnswerIds as unknown[]).map(Number).filter((n) => bank.some((b) => b.id === n))
      : [],
  };
}

/* ------------------------------------------------------------------ */
/* Interview prep                                                       */
/* ------------------------------------------------------------------ */

function normalisePrep(v: unknown): InterviewPrep {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    intro: str(o.intro, 1200),
    talkingPoints: strArr(o.talkingPoints, 6),
    likelyQuestions: (Array.isArray(o.likelyQuestions) ? (o.likelyQuestions as Record<string, unknown>[]) : [])
      .map((q) => ({ question: str(q?.question, 300), pointer: str(q?.pointer, 600) }))
      .filter((q) => q.question)
      .slice(0, 10),
    questionsToAsk: strArr(o.questionsToAsk, 10),
  };
}

const PREP_SHAPE = `{"intro": "30-second introduction in first person, from real CV facts",
 "talkingPoints": ["3-5 stories or results from the CV worth bringing up, each tied to a requirement"],
 "likelyQuestions": [{"question": "...", "pointer": "how to answer, pointing at the real CV example to use (STAR: situation, task, action, result). For a gap, an honest way to address it."}],
 "questionsToAsk": ["5-8 sharp questions for the interviewer about this role and company"]}`;

export async function prepareInterview(
  user: User,
  cv: CvRow,
  job: JobRow,
  requirements: Requirement[],
): Promise<InterviewPrep> {
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou are an interview coach for UAE job seekers. Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

CV:
"""
${cv.text.slice(0, 12000)}
"""

Job:
${jobBlock(job, 7000)}

Requirement check:
${JSON.stringify(requirements)}

Write interview prep with 10 likely questions (mix of role-specific, behavioural and one on any key gap). Return:
${PREP_SHAPE}`,
  );
  return normalisePrep(out);
}

/* ------------------------------------------------------------------ */
/* Outreach: hiring posts (email/DM) and freelance jobs (proposals)    */
/* ------------------------------------------------------------------ */

export interface OutreachAnalysis {
  company: string | null;
  role: string;
  contactEmail: string | null;
  score: number;
  scoreScale: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  flags: string[];
  channel: "email" | "dm" | "proposal" | "none";
  subject: string | null;
  message: string | null;
  prep: InterviewPrep | null;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export async function analyseHiringPost(
  user: User,
  cvs: CvRow[],
  answers: AnswerRow[],
  text: string,
): Promise<OutreachAnalysis> {
  const emails = [...new Set(text.match(EMAIL_RE) ?? [])];
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou help a candidate respond to hiring posts (for example a LinkedIn post saying "we are hiring"). Respond with JSON only.`,
    `Candidate profile:
${profileBlock(user)}

Candidate CVs:
${cvsBlock(cvs, 6000)}

Answers bank:
${answersBlock(answers)}

Hiring post (pasted by the candidate):
"""
${text.slice(0, 8000)}
"""
Email addresses found in the post: ${emails.length ? emails.join(", ") : "none"}

${RUBRIC_INSTRUCTIONS}

Then draft outreach:
- If an email address was found: an email to it. Subject under 80 characters naming the role. Body follows the cover letter rules below and ends by noting the CV is attached.
- If no email: a short direct message to the person who posted (under 600 characters): interest in the role, the 1-2 strongest real proof points, and an offer to share the CV.
${COVER_RULES}

Return:
{"company": "company name or null", "role": "role title", "contactEmail": "one of the found addresses or null",
 "requirements": [{"skill": "...", "requirement": "...", "type": "must"|"nice", "status": "met"|"partial"|"gap", "evidence": "..."}],
 "flags": {"levelAbove": null, "overqualified": null, "matchesInterest": null, "conflicts": []},
 "verdict": "one sentence", "strengths": ["up to 3"], "gaps": ["up to 3"],
 "subject": "email subject or null for a DM", "message": "the email body or DM"}`,
  );
  const reqs = normaliseRequirements(out.requirements);
  const { score } = computeScore(reqs, readFlags(out.flags));
  const proposed = str(out.contactEmail, 200);
  const contactEmail = emails.find((e) => e.toLowerCase() === proposed.toLowerCase()) ?? emails[0] ?? null;
  const weak = score < 50;
  return {
    company: str(out.company, 120) || null,
    role: str(out.role, 160) || "Role in hiring post",
    contactEmail,
    score,
    scoreScale: 100,
    verdict: str(out.verdict, 400) || "Scored against your CV.",
    strengths: strArr(out.strengths, 3),
    gaps: strArr(out.gaps, 3),
    flags: weak ? ["Weak fit: no draft written. Add real experience to your CV if this role matters to you."] : [],
    channel: weak ? "none" : contactEmail ? "email" : "dm",
    subject: weak || !contactEmail ? null : str(out.subject, 120) || null,
    message: weak ? null : str(out.message, 4000) || null,
    prep: null,
  };
}

export async function analyseFreelanceJob(
  user: User,
  cvs: CvRow[],
  text: string,
): Promise<OutreachAnalysis> {
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou qualify freelance jobs (Upwork and similar) and write short proposals. Respond with JSON only.`,
    `Freelancer profile:
${profileBlock(user)}

Freelancer CVs:
${cvsBlock(cvs, 6000)}

Freelance job (pasted, may include client history):
"""
${text.slice(0, 8000)}
"""

Score 1-10. Weigh profile relevance most, then complexity fit, rate versus market, and client quality (payment verified, total spend, hire rate, reviews, member since). Subtract 2 for each red flag: payment not verified, $0 spent with no reviews, unrealistic scope for the budget. Only use what is in the text; unknown client data is not a red flag but say it is unknown.

If the score is 7 or more, write a proposal under 150 words: open on the client's problem, 2-3 short bullets of relevant past work with results from the CV, answer every requirement, screening question and code word in the post, friendly call to action, sign with the freelancer's name if known. Simple casual tone, no filler, nothing invented. Also write client-call prep.
If under 7, no proposal and no prep.

Return:
{"role": "job title", "company": "client name or null",
 "score": 1-10, "verdict": "one or two sentences of reasoning",
 "strengths": ["up to 3 reasons it fits"], "gaps": ["up to 3 concerns"],
 "flags": ["red flags or unknowns about the client"],
 "proposal": "text or null",
 "prep": null or ${PREP_SHAPE}}`,
  );
  let score = Math.max(1, Math.min(10, Math.round(Number(out.score) || 1)));
  const proposal = str(out.proposal, 2000);
  const ok = score >= 7 && !!proposal;
  if (score >= 7 && !proposal) score = 6;
  return {
    company: str(out.company, 120) || null,
    role: str(out.role, 160) || "Freelance job",
    contactEmail: null,
    score,
    scoreScale: 10,
    verdict: str(out.verdict, 600) || "Scored against your CV.",
    strengths: strArr(out.strengths, 3),
    gaps: strArr(out.gaps, 3),
    flags: strArr(out.flags, 5),
    channel: ok ? "proposal" : "none",
    subject: null,
    message: ok ? proposal : null,
    prep: ok && out.prep ? normalisePrep(out.prep) : null,
  };
}

/* ------------------------------------------------------------------ */
/* CV check                                                             */
/* ------------------------------------------------------------------ */

export async function reviewCv(user: User, cv: CvRow, demand: string[]): Promise<CvReview> {
  const out = await jsonCompletion<Record<string, unknown>>(
    WRITING_MODEL,
    `${TRUTH_RULES}\nYou review CVs for UAE job seekers for clarity and applicant-tracking-system readiness. Respond with JSON only.`,
    `Target titles: ${user.targetTitles.join(", ") || "not set"}

CV:
"""
${cv.text.slice(0, 16000)}
"""

Skills employers asked for most in this candidate's matched jobs: ${demand.join(", ") || "not enough data yet"}

Check: clear headline and summary, contact details, reverse-chronological roles with dates, measurable results in bullets, a skills section using standard names, consistent formatting that parses as plain text, length, and UAE norms (location, visa status, notice period, languages).

Return:
{"score": 0-100, "verdict": "one sentence",
 "strengths": ["up to 4"],
 "fixes": [{"issue": "...", "fix": "a concrete change. If it involves adding content, say to add it only if true."}] (up to 6, most important first),
 "missingSkills": ["skills from the employer list that this CV does not show"]}`,
  );
  const fixes = Array.isArray(out.fixes) ? (out.fixes as Record<string, unknown>[]) : [];
  const cvText = cv.text.toLowerCase();
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(out.score) || 0))),
    verdict: str(out.verdict, 400),
    strengths: strArr(out.strengths, 4),
    fixes: fixes
      .map((f) => ({ issue: str(f?.issue, 200), fix: str(f?.fix, 500) }))
      .filter((f) => f.issue && f.fix)
      .slice(0, 6),
    missingSkills: strArr(out.missingSkills, 10).filter((s) => !cvText.includes(s.toLowerCase())),
  };
}
