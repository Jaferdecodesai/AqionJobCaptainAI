export const VERSION = '0.3.0';
export const USER_AGENT = `jobcaptain-mcp/${VERSION}`;
export const APPROVAL_TTL_MS = 24 * 60 * 60 * 1000;

export const SERVER_INSTRUCTIONS = [
  'JobCaptain prepares job applications. Email send is off unless JOBCAPTAIN_SEND_ENABLED=true and the user confirms a single-use approval.',
  'Never invent experience, skills, employers, numbers, or visa facts. Call check_claims before showing a CV bullet or a letter.',
  'Yes/No, legal, visa, sponsorship, salary, and unknown questions always go back to the user.',
  'Never fetch linkedin.com or lnkd.in. Find hiring posts with a Google X-Ray query, site:linkedin.com/posts, and store LinkedIn URLs as links only.',
  'draft_email writes a local draft. send_email defaults to dry_run and never blind-sends a reply.',
  'prepare_* and draft_email return a preview and a one-time confirmation code. Show the preview and stop. Commit or send only after the user confirms.',
].join(' ');
