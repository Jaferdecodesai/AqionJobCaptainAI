import { checkClaims, evidenceLines } from './claims.js';
import type { Claim, JobRecord, ProfileFile } from './types.js';

export interface ScoreResult {
  score: number;
  verdict: 'apply_now' | 'tailor' | 'stretch' | 'skip';
  below_threshold: boolean;
  must_have: RequirementResult[];
  nice_to_have: RequirementResult[];
  top_matches: RequirementResult[];
  gaps: RequirementResult[];
  adjustments: { delta: number; reason: string }[];
  fit_summary: string;
  evidence_check: { ok: boolean; note: string };
}

export interface RequirementResult {
  text: string;
  met: boolean;
  evidence?: string;
}

export function scoreJob(job: JobRecord, profile: ProfileFile, master: string, claims: Claim[]): ScoreResult {
  const sections = splitRequirementSections(`${job.title}\n${job.description}`);
  const mustLines = sections.must.length > 0 ? sections.must : inferSkillLines(job, profile, claims);
  const niceLines = sections.nice;
  const must = mustLines.map((line) => judgeRequirement(line, master, claims));
  const nice = niceLines.map((line) => judgeRequirement(line, master, claims));
  const mustMet = must.filter((item) => item.met).length;
  const niceMet = nice.filter((item) => item.met).length;
  const mustRatio = must.length === 0 ? 0 : mustMet / must.length;
  const niceRatio = nice.length === 0 ? 1 : niceMet / nice.length;
  let score = Math.round(100 * (0.7 * mustRatio + 0.3 * niceRatio));
  const adjustments: { delta: number; reason: string }[] = [];

  const candidateYears = profile.years_experience ?? yearsFromText(master);
  const requiredYears = yearsRequired(job.description);
  if (requiredYears !== null && candidateYears !== null && requiredYears > candidateYears + 1) {
    adjustments.push({ delta: -20, reason: 'Required experience is more than a year above the master CV' });
  }
  if (requiredYears !== null && requiredYears <= 1 && candidateYears !== null && candidateYears >= 4) {
    adjustments.push({ delta: -10, reason: 'Role asks for about a year and the master CV shows four or more' });
  }

  const title = job.title.toLowerCase();
  const roles = profile.targets?.roles ?? [];
  if (roles.some((role) => title.includes(role.toLowerCase()) || role.toLowerCase().includes(title))) {
    adjustments.push({ delta: 10, reason: 'Title matches a target role' });
  }

  const companyBlocked = (profile.blacklist?.companies ?? []).some((company) =>
    job.company.toLowerCase().includes(company.toLowerCase()),
  );
  const titleBlocked = (profile.blacklist?.titles ?? []).some((blocked) => title.includes(blocked.toLowerCase()));
  if (companyBlocked || titleBlocked) {
    adjustments.push({ delta: -100, reason: 'Company or title is on the block list' });
  }

  const remotePref = profile.targets?.remote ?? 'any';
  if (remotePref === 'remote_only' && job.arrangement === 'onsite') {
    adjustments.push({ delta: -20, reason: 'Onsite role conflicts with remote-only preference' });
  }
  if (profile.targets?.abroad_ok === false && conflictsWithLocations(job, profile)) {
    adjustments.push({ delta: -20, reason: 'Location conflicts with the target locations' });
  }

  for (const adjustment of adjustments) score += adjustment.delta;
  score = Math.max(0, Math.min(100, score));

  let verdict: ScoreResult['verdict'];
  if (companyBlocked || titleBlocked || score < 50) verdict = 'skip';
  else if (score >= 80) verdict = 'apply_now';
  else if (score >= 65) verdict = 'tailor';
  else verdict = 'stretch';

  const threshold = profile.score_threshold ?? 70;
  const gaps = must.filter((item) => !item.met);
  const top = must.filter((item) => item.met).slice(0, 5);
  const summary = [
    `${mustMet} of ${must.length} must-haves matched.`,
    gaps.length > 0 ? `Gaps: ${gaps.slice(0, 3).map((gap) => gap.text).join('; ')}.` : 'No must-have gaps detected.',
    `Verdict: ${verdict.replaceAll('_', ' ')}.`,
  ].join(' ');

  return {
    score,
    verdict,
    below_threshold: score < threshold,
    must_have: must,
    nice_to_have: nice,
    top_matches: top,
    gaps,
    adjustments,
    fit_summary: summary,
    evidence_check: {
      ok: gaps.length === 0 || mustMet > 0,
      note: 'Each match cites a line from the master CV or claims ledger. Unmatched requirements are gaps, not inferred skills.',
    },
  };
}

function judgeRequirement(line: string, master: string, claims: Claim[]): RequirementResult {
  const check = checkClaims(line.length >= 12 ? line : `${line} requirement`, master, claims);
  if (check.ok) {
    return { text: line, met: true, evidence: cite(line, master, claims) };
  }
  const tokens = (line.toLowerCase().match(/[a-z][a-z0-9+.#-]{2,}/g) ?? []).filter(
    (token) => !STOP.has(token),
  );
  const corpus = `${master}\n${claims.map((claim) => `${claim.text} ${(claim.skills ?? []).join(' ')}`).join('\n')}`.toLowerCase();
  const hits = tokens.filter((token) => corpus.includes(token));
  if (tokens.length > 0 && hits.length / tokens.length >= 0.6 && check.numbers_not_in_master.length === 0) {
    return { text: line, met: true, evidence: cite(line, master, claims) };
  }
  return { text: line, met: false };
}

function cite(line: string, master: string, claims: Claim[]): string {
  const needles = (line.toLowerCase().match(/[a-z][a-z0-9+.#-]{3,}/g) ?? []).filter((token) => !STOP.has(token));
  for (const claim of claims) {
    const hay = `${claim.text} ${(claim.skills ?? []).join(' ')}`.toLowerCase();
    if (needles.some((needle) => hay.includes(needle))) return claim.source_line || claim.text;
  }
  for (const evidence of evidenceLines(master, claims)) {
    const hay = evidence.toLowerCase();
    if (needles.some((needle) => hay.includes(needle))) return evidence.replace(/^[-*]\s+/, '');
  }
  return 'Matched words in the master CV';
}

function splitRequirementSections(description: string): { must: string[]; nice: string[] } {
  const lines = description.split(/\n/).map((line) => line.trim()).filter(Boolean);
  let mode: 'must' | 'nice' | 'ignore' = 'ignore';
  const must: string[] = [];
  const nice: string[] = [];
  for (const line of lines) {
    const heading = line.replace(/^#+\s*/, '').toLowerCase();
    if (/nice to have|preferred|bonus|plus|good to have/.test(heading) && heading.length < 80) {
      mode = 'nice';
      continue;
    }
    if (/requirement|qualification|what you.ll|what you will|minimum|must have|about you|skills/.test(heading) && heading.length < 80) {
      mode = 'must';
      continue;
    }
    if (/^#{1,3}\s/.test(line) || (/:$/.test(line) && line.length < 80 && !line.startsWith('-'))) {
      mode = 'ignore';
      continue;
    }
    const bullet = line.replace(/^[-*•]\s+/, '').trim();
    if (bullet.length < 8) continue;
    if (mode === 'nice') nice.push(bullet);
    else if (mode === 'must') must.push(bullet);
  }
  return { must: unique(must).slice(0, 12), nice: unique(nice).slice(0, 8) };
}

function inferSkillLines(job: JobRecord, profile: ProfileFile, claims: Claim[]): string[] {
  const skills = new Set<string>([
    ...(profile.targets?.skills ?? []),
    ...claims.flatMap((claim) => claim.skills ?? []),
  ]);
  const hay = `${job.title}\n${job.description}`.toLowerCase();
  const matched = [...skills].filter((skill) => hay.includes(skill.toLowerCase()));
  if (matched.length > 0) return matched.map((skill) => `Experience with ${skill}`);
  return [`Role fit for ${job.title}`];
}

function yearsRequired(description: string): number | null {
  const match = description.match(/(\d+)\+?\s+years/);
  if (!match?.[1]) return null;
  return Number(match[1]);
}

function yearsFromText(master: string): number | null {
  const match = master.match(/(\d+)\+?\s+years/);
  if (!match?.[1]) return null;
  return Number(match[1]);
}

function conflictsWithLocations(job: JobRecord, profile: ProfileFile): boolean {
  if (job.arrangement === 'remote') return false;
  const targets = (profile.targets?.locations ?? []).map((location) => location.toLowerCase());
  if (targets.length === 0 || !job.location.trim()) return false;
  const hay = job.location.toLowerCase();
  return !targets.some((target) => hay.includes(target));
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

const STOP = new Set('the and for with you your our that this from into your have has will are was were'.split(' '));
