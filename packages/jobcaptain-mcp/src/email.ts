import type { Claim, JobRecord, ProfileFile } from './types.js';

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
  milestones: string[];
}

export function composeEmail(options: {
  job: JobRecord;
  profile: ProfileFile;
  claims: Claim[];
  to: string;
  subject?: string;
  body?: string;
  tone?: string;
}): EmailDraft {
  const name = options.profile.name?.trim() || 'Candidate';
  const greeting = options.tone === 'direct' ? 'Hi' : 'Hello';
  const milestones = matchingClaims(options.job, options.claims).slice(0, 3);
  const subject = options.subject?.trim() || `${options.job.title} application — ${name}`;
  const body = options.body?.trim() || defaultBody(options.job, name, greeting, milestones, options.profile.email_signature);
  return { to: options.to.trim(), subject, body, milestones: milestones.map((claim) => claim.text) };
}

export function toEml(draft: EmailDraft, from: string): string {
  const date = new Date().toUTCString();
  return [
    `From: ${from}`,
    `To: ${draft.to}`,
    `Subject: ${draft.subject}`,
    `Date: ${date}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Unsent: 1',
    'X-JobCaptain: draft; do-not-send',
    '',
    draft.body,
    '',
  ].join('\r\n');
}

export function toMarkdown(draft: EmailDraft): string {
  return [`To: ${draft.to}`, `Subject: ${draft.subject}`, '', draft.body, ''].join('\n');
}

function defaultBody(
  job: JobRecord,
  name: string,
  greeting: string,
  milestones: Claim[],
  signature?: string,
): string {
  const proofs = milestones.length > 0
    ? milestones.map((claim) => `- ${claim.text}`).join('\n')
    : '- I can walk through the relevant parts of my master CV on a call.';
  const lines = [
    `${greeting},`,
    '',
    `I am writing about the ${job.title} role at ${job.company}.`,
    '',
    'A few outcomes from my master CV that map to this work:',
    proofs,
    '',
    `I would welcome a short conversation about the ${job.title} opening.`,
    '',
    name,
  ];
  if (signature?.trim()) lines.push(signature.trim());
  return lines.join('\n');
}

function matchingClaims(job: JobRecord, claims: Claim[]): Claim[] {
  const hay = `${job.title}\n${job.description}`.toLowerCase();
  const ranked = claims
    .map((claim) => {
      const skills = claim.skills ?? [];
      const skillHits = skills.filter((skill) => hay.includes(skill.toLowerCase())).length;
      const tokenHits = (claim.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((token) => hay.includes(token)).length;
      return { claim, score: skillHits * 3 + tokenHits };
    })
    .sort((a, b) => b.score - a.score);
  const picked = ranked.filter((item) => item.score > 0).map((item) => item.claim);
  return picked.length > 0 ? picked : claims.slice(0, 2);
}
