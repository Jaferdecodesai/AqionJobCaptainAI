import type { Claim, JobRecord, ProfileFile } from './types.js';
import { truncate } from './text.js';

export function draftLinkedInMessage(options: {
  job?: JobRecord;
  profile: ProfileFile;
  claims: Claim[];
  role?: string;
  company?: string;
  posterName?: string;
  posterProfileUrl?: string;
  maxChars?: number;
}): { message: string; char_count: number; poster_profile_url?: string; manual_send: true; note: string } {
  const maxChars = options.maxChars ?? 300;
  const role = options.role || options.job?.title || 'the role';
  const company = options.company || options.job?.company || 'your team';
  const name = options.profile.name?.trim() || 'I';
  const greeting = options.posterName ? `Hi ${options.posterName.split(' ')[0]},` : 'Hi,';
  const claim = pickClaim(options.job, options.claims);
  const proof = claim ? claim.text : 'I can share a CV built only from work I have actually done.';
  let message = `${greeting} ${name === 'I' ? 'I' : `I'm ${name}. I`} am looking at the ${role} role at ${company}. ${proof}`;
  message = message.replace(/\s+/g, ' ').trim();
  if (message.length > maxChars) message = truncate(message, maxChars);
  return {
    message,
    char_count: message.length,
    poster_profile_url: options.posterProfileUrl || options.job?.poster_profile_url,
    manual_send: true,
    note: 'Paste this into LinkedIn yourself. JobCaptain did not send it, did not open LinkedIn, and did not fetch the profile URL.',
  };
}

function pickClaim(job: JobRecord | undefined, claims: Claim[]): Claim | undefined {
  if (!job) return claims[0];
  const hay = `${job.title} ${job.description}`.toLowerCase();
  return (
    claims.find((claim) => (claim.skills ?? []).some((skill) => hay.includes(skill.toLowerCase()))) ??
    claims[0]
  );
}
