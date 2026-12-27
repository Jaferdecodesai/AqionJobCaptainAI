import fs from 'node:fs';
import path from 'node:path';
import * as z from 'zod/v4';
import { consumeApproval, createApproval, previewApproval } from './approvals.js';
import { prepareAnswers, type PortalQuestion } from './answers.js';
import { fetchAtsBoards, ingestJob, listStoredJobs } from './ingest.js';
import { checkClaims } from './claims.js';
import { confirmationRequest, decideConfirmation, type ConfirmContext } from './confirm.js';
import { unifiedDiff } from './diff.js';
import { composeEmail, toEml, toMarkdown } from './email.js';
import { JobCaptainError } from './errors.js';
import { readText } from './fsutil.js';
import { loadAnswerBank, loadClaims, loadMaster, loadProfile, updateProfile } from './home.js';
import { readJobs, updateStoredJob } from './jobs.js';
import { draftLinkedInMessage } from './linkedin-message.js';
import { layout, resolveInside } from './paths.js';
import { writeDocx, writePdf } from './render.js';
import { scoreJob } from './scoring.js';
import { asError, fail, ok, type ToolTextResult } from './tool-result.js';
import { checkRecruiterReplies } from './inbox.js';
import { prepareEmailSend, sendEmail } from './mail.js';
import { searchLinkedInPosts } from './search-posts.js';
import { trackerList, trackerUpsert } from './tracker.js';
import type { ClaimCheck } from './types.js';

export const fetchAtsBoardsSchema = z.object({
  query: z.string().optional().describe('Case-insensitive match against title, company, and description'),
  location: z.string().optional().describe('Location filter such as Dubai, UAE, or remote'),
  remote: z.boolean().optional().describe('Keep remote and hybrid roles only'),
  board_ids: z.array(z.string()).optional().describe('Board ids from boards.yaml. Omit to poll every enabled board'),
  limit: z.number().int().min(1).max(200).optional().describe('Maximum jobs to store from this poll'),
});

export const ingestJobSchema = z.object({
  source: z.enum(['paste', 'url', 'linkedin_post']).optional(),
  text: z.string().optional().describe('Pasted job description or hiring post'),
  url: z.string().optional().describe('Public ATS URL, or a LinkedIn URL to store and never fetch'),
  company: z.string().optional(),
  title: z.string().optional(),
  location: z.string().optional(),
});

export const listJobsSchema = z.object({
  status: z.string().optional(),
  min_score: z.number().optional(),
  company: z.string().optional(),
  query: z.string().optional(),
  limit: z.number().int().min(1).max(200).optional(),
});

export const scoreJobSchema = z.object({
  job_id: z.string(),
});

export const checkClaimsSchema = z.object({
  text: z.string().optional(),
  artifact_path: z.string().optional().describe('Path relative to the JobCaptain home directory'),
});

export const prepareCvSchema = z.object({
  job_id: z.string(),
  markdown: z.string().describe('Proposed tailored CV markdown. Only rephrase evidence from the master CV'),
});

export const commitCvSchema = z.object({
  approval_id: z.string(),
  job_id: z.string(),
  markdown: z.string(),
  confirmation_code: z.string().optional().describe('One-time code from the preview. Omit when the client confirmation prompt is used'),
});

export const portalSchema = z.object({
  job_id: z.string().optional(),
  questions: z.array(z.object({
    id: z.string().optional(),
    question: z.string(),
    type: z.string().optional(),
    options: z.array(z.string()).optional(),
  })).min(1),
});

export const draftEmailSchema = z.object({
  job_id: z.string(),
  to: z.string(),
  subject: z.string().optional(),
  body: z.string().optional().describe('Proposed email body. Checked against the claims ledger'),
  tone: z.enum(['formal', 'direct']).optional(),
});

export const commitEmailSchema = z.object({
  approval_id: z.string(),
  job_id: z.string(),
  to: z.string(),
  subject: z.string(),
  body: z.string(),
  confirmation_code: z.string().optional(),
});

export const linkedInSchema = z.object({
  job_id: z.string().optional(),
  role: z.string().optional(),
  company: z.string().optional(),
  poster_name: z.string().optional(),
  poster_profile_url: z.string().optional().describe('Stored and returned as a link. Never fetched'),
  max_chars: z.number().int().min(80).max(500).optional(),
});

export const trackerUpsertSchema = z.object({
  tab: z.enum(['applied', 'pending', 'dms']),
  id: z.string().optional(),
  job_id: z.string().optional(),
  date: z.string().optional(),
  role: z.string(),
  company: z.string(),
  location: z.string().optional(),
  link: z.string().optional(),
  score: z.number().optional(),
  method: z.string().optional(),
  status: z.string().optional(),
  notes: z.string().optional(),
  contact_name: z.string().optional(),
  profile_url: z.string().optional(),
  blocking: z.string().optional(),
  post_url: z.string().optional().describe('Hiring-post URL. Stored for cross-run lead dedupe. Never fetched.'),
  recruiter_email: z.string().optional().describe('Recruiter email extracted from the post or alert'),
});

export const updateProfileSchema = z.object({
  name: z.string().optional(),
  timezone: z.string().optional(),
  application_email: z.string().optional(),
  desired_keywords: z.array(z.string()).optional(),
  target_locations: z.array(z.string()).optional(),
  daily_search_time: z.string().optional(),
  score_threshold: z.number().min(0).max(100).optional(),
  email_signature: z.string().optional(),
  level: z.string().optional(),
  years_experience: z.number().optional(),
}).refine((value) => Object.values(value).some((item) => item !== undefined), {
  message: 'Provide at least one profile field to update',
});

export const trackerListSchema = z.object({
  tab: z.enum(['applied', 'pending', 'dms', 'all']).optional(),
  format: z.enum(['json', 'csv']).optional(),
});

export const searchPostsSchema = z.object({
  keywords: z.array(z.string()).optional(),
  locations: z.array(z.string()).optional(),
  pasted_results: z.string().optional().describe('Pasted Google results or hiring posts. LinkedIn URLs in the paste are stored and never fetched.'),
});

export const prepareSendSchema = z.object({
  job_id: z.string(),
  to: z.string(),
  subject: z.string(),
  body: z.string(),
});

export const sendEmailSchema = z.object({
  approval_id: z.string().optional(),
  confirmation_code: z.string().optional(),
  job_id: z.string(),
  to: z.string(),
  subject: z.string(),
  body: z.string(),
  dry_run: z.boolean().optional().describe('Defaults to true. A real send also needs JOBCAPTAIN_SEND_ENABLED=true.'),
});

export const repliesSchema = z.object({});

export async function handleFetchAtsBoards(args: z.infer<typeof fetchAtsBoardsSchema>): Promise<ToolTextResult> {
  try {
    const result = await fetchAtsBoards({
      query: args.query,
      location: args.location,
      remote: args.remote,
      boardIds: args.board_ids,
      limit: args.limit,
    });
    return ok({
      added_count: result.added.length,
      duplicate_count: result.duplicates.length,
      added: result.added.map(summarizeJob),
      duplicates: result.duplicates,
      errors: result.errors,
    });
  } catch (error) {
    return asError(error);
  }
}

export async function handleIngestJob(args: z.infer<typeof ingestJobSchema>): Promise<ToolTextResult> {
  try {
    const result = await ingestJob(args);
    return ok({
      ...summarizeJob(result.job),
      description: result.job.description,
      duplicate: result.duplicate,
      duplicate_of: result.duplicate_of ?? null,
      dedupe_status: result.duplicate ? 'duplicate' : 'unique',
      fetched: result.fetched,
      note: result.note ?? null,
    });
  } catch (error) {
    return asError(error);
  }
}

export function handleListJobs(args: z.infer<typeof listJobsSchema>): ToolTextResult {
  try {
    const jobs = listStoredJobs({
      status: args.status,
      minScore: args.min_score,
      company: args.company,
      query: args.query,
      limit: args.limit,
    });
    return ok({
      count: jobs.length,
      jobs: jobs.map((job) => ({
        ...summarizeJob(job),
        dedupe_status: job.dedupe_status,
        seen_count: job.seen_count,
      })),
    });
  } catch (error) {
    return asError(error);
  }
}

export function handleScoreJob(args: z.infer<typeof scoreJobSchema>): ToolTextResult {
  try {
    const paths = layout();
    const job = readJobs(paths.jobsFile).find((item) => item.job_id === args.job_id);
    if (!job) return fail(`No stored job ${args.job_id}`);
    const result = scoreJob(job, loadProfile(), loadMaster(), loadClaims().claims ?? []);
    updateStoredJob(paths.jobsFile, job.job_id, {
      score: result.score,
      verdict: result.verdict,
      status: result.verdict === 'skip' ? 'skipped' : 'scored',
    });
    return ok(result);
  } catch (error) {
    return asError(error);
  }
}

export function handleCheckClaims(args: z.infer<typeof checkClaimsSchema>): ToolTextResult {
  try {
    const text = resolveClaimText(args.text, args.artifact_path);
    return ok(checkClaims(text, loadMaster(), loadClaims().claims ?? []));
  } catch (error) {
    return asError(error);
  }
}

export function handlePrepareTailoredCv(args: z.infer<typeof prepareCvSchema>): ToolTextResult {
  try {
    const paths = layout();
    const job = readJobs(paths.jobsFile).find((item) => item.job_id === args.job_id);
    if (!job) return fail(`No stored job ${args.job_id}`);
    const master = loadMaster();
    const claimCheck = checkClaims(args.markdown, master, loadClaims().claims ?? []);
    const diff = unifiedDiff(master, args.markdown, 'cv.md');
    if (!claimCheck.ok) {
      return ok({
        preview: args.markdown,
        diff,
        claim_check: claimCheck,
        blockers: ['Unsupported or invented claims block this tailored CV.'],
        open_questions: [],
        approval_id: null,
        payload_hash: null,
        expires_at: null,
        confirmation_code: null,
      });
    }
    const payload = cvPayload(args.job_id, args.markdown);
    const approval = createApproval({ kind: 'tailored_cv', payload });
    return ok({
      preview: args.markdown,
      diff,
      claim_check: claimCheck,
      blockers: [],
      open_questions: [],
      approval_id: approval.record.approval_id,
      payload_hash: approval.payloadHash,
      expires_at: approval.record.expires_at,
      confirmation_code: approval.confirmationCode,
      instructions: 'Show this preview to the user and stop. Commit only after they confirm.',
    });
  } catch (error) {
    return asError(error);
  }
}

export async function handleCommitTailoredCv(
  args: z.infer<typeof commitCvSchema>,
  ctx?: ConfirmContext,
): Promise<ToolTextResult | ReturnType<typeof confirmationRequest>> {
  try {
    const payload = cvPayload(args.job_id, args.markdown);
    const record = previewApproval({ approvalId: args.approval_id, kind: 'tailored_cv', payload });
    const claimCheck = checkClaims(args.markdown, loadMaster(), loadClaims().claims ?? []);
    if (!claimCheck.ok) return blockedClaims(claimCheck);
    const decision = decideConfirmation(ctx, args.confirmation_code, record.code_hash);
    if (decision === 'needs_elicitation') {
      return confirmationRequest(
        `Confirm tailored CV ${args.job_id} (${record.payload_hash.slice(0, 12)}). Approve only if the preview matches.`,
      );
    }
    if (decision === 'declined') return fail('The user declined the tailored CV. Nothing was written.');
    consumeApproval({
      approvalId: args.approval_id,
      kind: 'tailored_cv',
      payload,
      confirmationCode: args.confirmation_code,
      elicitationAccepted: decision === 'elicitation',
    });
    const dir = path.join(layout().tailoredDir, args.job_id);
    fs.mkdirSync(dir, { recursive: true });
    const markdownPath = path.join(dir, 'cv.md');
    const docxPath = path.join(dir, 'cv.docx');
    const pdfPath = path.join(dir, 'cv.pdf');
    const reportPath = path.join(dir, 'claim-check.json');
    fs.writeFileSync(markdownPath, args.markdown.endsWith('\n') ? args.markdown : `${args.markdown}\n`, 'utf8');
    fs.writeFileSync(reportPath, `${JSON.stringify(claimCheck, null, 2)}\n`, 'utf8');
    await writeDocx(docxPath, args.markdown);
    await writePdf(pdfPath, args.markdown);
    return ok({
      job_id: args.job_id,
      wrote: [markdownPath, docxPath, pdfPath, reportPath],
      claim_check: claimCheck,
      sent: false,
    });
  } catch (error) {
    return asError(error);
  }
}

export function handlePreparePortalAnswers(args: z.infer<typeof portalSchema>): ToolTextResult {
  try {
    const prepared = prepareAnswers(args.questions as PortalQuestion[], loadAnswerBank());
    return ok({
      job_id: args.job_id ?? null,
      ...prepared,
      note: 'Yes/No, legal, visa, sponsorship, salary, and unknown questions are left for the user.',
    });
  } catch (error) {
    return asError(error);
  }
}

export function handleDraftEmail(args: z.infer<typeof draftEmailSchema>): ToolTextResult {
  try {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.to)) return fail('Recipient must be an email address. Nothing was sent.');
    const paths = layout();
    const job = readJobs(paths.jobsFile).find((item) => item.job_id === args.job_id);
    if (!job) return fail(`No stored job ${args.job_id}`);
    const profile = loadProfile();
    const claims = loadClaims().claims ?? [];
    const draft = composeEmail({
      job,
      profile,
      claims,
      to: args.to,
      subject: args.subject,
      body: args.body,
      tone: args.tone,
    });
    const claimCheck = checkClaims(args.body ? draft.body : draft.milestones.map((line) => `- ${line}`).join('\n'), loadMaster(), claims, [
      job.company,
      job.title,
      profile.name ?? '',
    ]);
    if (!claimCheck.ok) {
      return ok({
        preview: draft,
        claim_check: claimCheck,
        blockers: ['Unsupported or invented claims block this email draft.'],
        open_questions: [],
        approval_id: null,
        payload_hash: null,
        expires_at: null,
        confirmation_code: null,
        sent: false,
      });
    }
    const payload = emailPayload(args.job_id, draft.to, draft.subject, draft.body);
    const approval = createApproval({ kind: 'email_draft', payload });
    return ok({
      preview: draft,
      claim_check: claimCheck,
      blockers: [],
      open_questions: [],
      approval_id: approval.record.approval_id,
      payload_hash: approval.payloadHash,
      expires_at: approval.record.expires_at,
      confirmation_code: approval.confirmationCode,
      sent: false,
      instructions: 'Show this draft and stop. It is not sent. Commit only after the user confirms.',
    });
  } catch (error) {
    return asError(error);
  }
}

export function handleCommitEmail(
  args: z.infer<typeof commitEmailSchema>,
  ctx?: ConfirmContext,
): ToolTextResult | ReturnType<typeof confirmationRequest> {
  try {
    const payload = emailPayload(args.job_id, args.to, args.subject, args.body);
    const record = previewApproval({ approvalId: args.approval_id, kind: 'email_draft', payload });
    const claimCheck = checkClaims(args.body, loadMaster(), loadClaims().claims ?? [], [args.to]);
    if (!claimCheck.ok) return blockedClaims(claimCheck);
    const decision = decideConfirmation(ctx, args.confirmation_code, record.code_hash);
    if (decision === 'needs_elicitation') {
      return confirmationRequest(
        `Confirm the local email draft for ${args.job_id}. JobCaptain will not send it.`,
      );
    }
    if (decision === 'declined') return fail('The user declined the email draft. Nothing was written.');
    consumeApproval({
      approvalId: args.approval_id,
      kind: 'email_draft',
      payload,
      confirmationCode: args.confirmation_code,
      elicitationAccepted: decision === 'elicitation',
    });
    const paths = layout();
    const profile = loadProfile();
    const draft = { to: args.to, subject: args.subject, body: args.body, milestones: [] };
    const markdownPath = path.join(paths.lettersDir, `${args.job_id}.md`);
    const emlPath = path.join(paths.lettersDir, `${args.job_id}.eml`);
    fs.mkdirSync(paths.lettersDir, { recursive: true });
    fs.writeFileSync(markdownPath, toMarkdown(draft), 'utf8');
    fs.writeFileSync(emlPath, toEml(draft, profile.application_email || 'candidate@example.com'), 'utf8');
    return ok({ wrote: [markdownPath, emlPath], sent: false, claim_check: claimCheck });
  } catch (error) {
    return asError(error);
  }
}

export function handleDraftLinkedIn(args: z.infer<typeof linkedInSchema>): ToolTextResult {
  try {
    const job = args.job_id ? readJobs(layout().jobsFile).find((item) => item.job_id === args.job_id) : undefined;
    if (args.job_id && !job) return fail(`No stored job ${args.job_id}`);
    return ok(draftLinkedInMessage({
      job,
      profile: loadProfile(),
      claims: loadClaims().claims ?? [],
      role: args.role,
      company: args.company,
      posterName: args.poster_name,
      posterProfileUrl: args.poster_profile_url,
      maxChars: args.max_chars,
    }));
  } catch (error) {
    return asError(error);
  }
}

export function handleTrackerUpsert(args: z.infer<typeof trackerUpsertSchema>): ToolTextResult {
  try {
    return ok(trackerUpsert(args));
  } catch (error) {
    return asError(error);
  }
}

export function handleUpdateProfile(args: z.infer<typeof updateProfileSchema>): ToolTextResult {
  try {
    if (args.application_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.application_email)) {
      return fail('application_email must be an email address.');
    }
    return ok(updateProfile(args));
  } catch (error) {
    return asError(error);
  }
}

export function handleTrackerList(args: z.infer<typeof trackerListSchema>): ToolTextResult {
  try {
    const tab = args.tab === 'all' ? 'all' : args.tab;
    return ok(trackerList({ tab, format: args.format }));
  } catch (error) {
    return asError(error);
  }
}

export async function handleSearchPosts(args: z.infer<typeof searchPostsSchema>): Promise<ToolTextResult> {
  try {
    return ok(await searchLinkedInPosts({
      keywords: args.keywords,
      locations: args.locations,
      pastedResults: args.pasted_results,
    }));
  } catch (error) {
    return asError(error);
  }
}

export function handlePrepareEmailSend(args: z.infer<typeof prepareSendSchema>): ToolTextResult {
  try {
    return ok(prepareEmailSend({
      jobId: args.job_id,
      to: args.to,
      subject: args.subject,
      body: args.body,
    }));
  } catch (error) {
    return asError(error);
  }
}

export async function handleSendEmail(args: z.infer<typeof sendEmailSchema>): Promise<ToolTextResult> {
  try {
    return ok(await sendEmail({
      approvalId: args.approval_id ?? '',
      confirmationCode: args.confirmation_code ?? '',
      jobId: args.job_id,
      to: args.to,
      subject: args.subject,
      body: args.body,
      dryRun: args.dry_run !== false,
    }));
  } catch (error) {
    return asError(error);
  }
}

export async function handleCheckReplies(): Promise<ToolTextResult> {
  try {
    return ok(await checkRecruiterReplies({}));
  } catch (error) {
    return asError(error);
  }
}

function cvPayload(jobId: string, markdown: string): { kind: 'tailored_cv'; job_id: string; markdown: string } {
  return { kind: 'tailored_cv', job_id: jobId, markdown };
}

function emailPayload(jobId: string, to: string, subject: string, body: string) {
  return { kind: 'email_draft' as const, job_id: jobId, to, subject, body };
}

function resolveClaimText(text?: string, artifactPath?: string): string {
  if (text && text.trim()) return text;
  if (!artifactPath) throw new JobCaptainError('input', 'Provide text or artifact_path');
  const file = resolveInside(layout().root, artifactPath);
  return readText(file);
}

function blockedClaims(claimCheck: ClaimCheck): ToolTextResult {
  return fail('Unsupported or invented claims block this commit.', claimCheck);
}

function summarizeJob(job: {
  job_id: string;
  title: string;
  company: string;
  location: string;
  arrangement: string;
  url: string;
  source: string;
  score?: number;
  verdict?: string;
  status: string;
  dedupe_key: string;
  fetched: boolean;
}) {
  return {
    job_id: job.job_id,
    title: job.title,
    company: job.company,
    location: job.location,
    arrangement: job.arrangement,
    url: job.url,
    source: job.source,
    score: job.score ?? null,
    verdict: job.verdict ?? null,
    status: job.status,
    dedupe_key: job.dedupe_key,
    fetched: job.fetched,
  };
}
