import { McpServer } from '@modelcontextprotocol/server';
import { SERVER_INSTRUCTIONS, VERSION } from './constants.js';
import {
  checkClaimsSchema,
  commitCvSchema,
  commitEmailSchema,
  draftEmailSchema,
  fetchAtsBoardsSchema,
  handleCheckClaims,
  handleCheckReplies,
  handleCommitEmail,
  handleCommitTailoredCv,
  handleDraftEmail,
  handleDraftLinkedIn,
  handleFetchAtsBoards,
  handleIngestJob,
  handleListJobs,
  handlePrepareEmailSend,
  handlePreparePortalAnswers,
  handlePrepareTailoredCv,
  handleScoreJob,
  handleSearchPosts,
  handleSendEmail,
  handleTrackerList,
  handleTrackerUpsert,
  handleUpdateProfile,
  ingestJobSchema,
  linkedInSchema,
  listJobsSchema,
  portalSchema,
  prepareCvSchema,
  prepareSendSchema,
  repliesSchema,
  scoreJobSchema,
  searchPostsSchema,
  sendEmailSchema,
  trackerListSchema,
  trackerUpsertSchema,
  updateProfileSchema,
} from './handlers.js';
import { ensureHome } from './home.js';
import { layout } from './paths.js';
import { readText } from './fsutil.js';
import * as z from 'zod/v4';

const localWrite = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
} as const;

const localRead = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

export function createServer(): McpServer {
  const server = new McpServer(
    { name: 'jobcaptain', version: VERSION, title: 'JobCaptain' },
    { instructions: SERVER_INSTRUCTIONS },
  );

  server.registerTool(
    'fetch_ats_boards',
    {
      title: 'Fetch ATS boards',
      description: 'Poll enabled public Greenhouse, Lever, Ashby, and SmartRecruiters boards from boards.yaml. LinkedIn is never requested.',
      inputSchema: fetchAtsBoardsSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (args) => handleFetchAtsBoards(args),
  );

  server.registerTool(
    'ingest_job',
    {
      title: 'Ingest a job',
      description: 'Store a pasted job description, a pasted hiring post, or a public ATS URL. LinkedIn URLs are stored as links and never fetched.',
      inputSchema: ingestJobSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (args) => handleIngestJob(args),
  );

  server.registerTool(
    'list_jobs',
    {
      title: 'List jobs',
      description: 'List stored jobs and their dedupe status.',
      inputSchema: listJobsSchema,
      annotations: localRead,
    },
    async (args) => handleListJobs(args),
  );

  server.registerTool(
    'score_job',
    {
      title: 'Score a job',
      description: 'Score a stored job from 0 to 100 against profile.yaml, the master CV, and the claims ledger.',
      inputSchema: scoreJobSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) => handleScoreJob(args),
  );

  server.registerTool(
    'check_claims',
    {
      title: 'Check claims',
      description: 'Check CV bullets or letter text against cv/claims.json and cv/master.md. Invented claims return ok: false.',
      inputSchema: checkClaimsSchema,
      annotations: localRead,
    },
    async (args) => handleCheckClaims(args),
  );

  server.registerTool(
    'prepare_tailored_cv',
    {
      title: 'Prepare tailored CV',
      description: 'Preview a tailored CV, diff it against the master CV, and claim-check it. Returns an approval id only when every claim is supported.',
      inputSchema: prepareCvSchema,
      annotations: localWrite,
    },
    async (args) => handlePrepareTailoredCv(args),
  );

  server.registerTool(
    'commit_tailored_cv',
    {
      title: 'Commit tailored CV',
      description: 'Write the approved tailored CV to Markdown, DOCX, and PDF after a matching confirmation. Fails if claims are unsupported or the payload changed.',
      inputSchema: commitCvSchema,
      annotations: localWrite,
    },
    async (args, ctx) => handleCommitTailoredCv(args, ctx),
  );

  server.registerTool(
    'prepare_portal_answers',
    {
      title: 'Prepare portal answers',
      description: 'Fill portal questions from the answer bank. Yes/No, legal, visa, sponsorship, salary, and unknown questions always come back in needs_user.',
      inputSchema: portalSchema,
      annotations: localRead,
    },
    async (args) => handlePreparePortalAnswers(args),
  );

  server.registerTool(
    'draft_email',
    {
      title: 'Draft application email',
      description: 'Draft a local application email with a role opener, evidence-backed milestones, and an outro. Nothing is sent.',
      inputSchema: draftEmailSchema,
      annotations: localWrite,
    },
    async (args) => handleDraftEmail(args),
  );

  server.registerTool(
    'commit_email_draft',
    {
      title: 'Commit email draft',
      description: 'Save an approved email as local Markdown and EML draft files. This never sends email.',
      inputSchema: commitEmailSchema,
      annotations: localWrite,
    },
    async (args, ctx) => handleCommitEmail(args, ctx),
  );

  server.registerTool(
    'draft_linkedin_message',
    {
      title: 'Draft LinkedIn message',
      description: 'Return a short paste-ready LinkedIn note and the poster profile link. The user sends it manually. LinkedIn is never automated.',
      inputSchema: linkedInSchema,
      annotations: localRead,
    },
    async (args) => handleDraftLinkedIn(args),
  );

  server.registerTool(
    'update_profile',
    {
      title: 'Update profile',
      description: 'Update saved profile.yaml preferences such as desired keywords, target locations, daily search time, name, application email, and score threshold. Unspecified fields are kept.',
      inputSchema: updateProfileSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) => handleUpdateProfile(args),
  );

  server.registerTool(
    'tracker_upsert',
    {
      title: 'Update tracker',
      description: 'Add or update a row on the Applied, Pending, or DMs tab in the local tracker.',
      inputSchema: trackerUpsertSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) => handleTrackerUpsert(args),
  );

  server.registerTool(
    'tracker_list',
    {
      title: 'List tracker',
      description: 'List tracker rows. Pass format csv for a CSV export in the response.',
      inputSchema: trackerListSchema,
      annotations: localRead,
    },
    async (args) => handleTrackerList(args),
  );

  server.registerTool(
    'search_linkedin_posts',
    {
      title: 'Search hiring posts',
      description: 'Build a past-24h Google X-Ray query for LinkedIn hiring posts. Never fetches linkedin.com. Optional search API keys can run the query. Pasted results are accepted.',
      inputSchema: searchPostsSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async (args) => handleSearchPosts(args),
  );

  server.registerTool(
    'prepare_email_send',
    {
      title: 'Prepare email send',
      description: 'Bind an application email and optional CV PDF hash to a single-use approval. Does not send.',
      inputSchema: prepareSendSchema,
      annotations: localWrite,
    },
    async (args) => handlePrepareEmailSend(args),
  );

  server.registerTool(
    'send_email',
    {
      title: 'Send email',
      description: 'Dry-run by default and never sends in dry-run. Approval codes are checked on dry-run and before a real send. Credentials are checked before a single-use approval is consumed. A real send also needs JOBCAPTAIN_SEND_ENABLED=true.',
      inputSchema: sendEmailSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async (args) => handleSendEmail(args),
  );

  server.registerTool(
    'check_recruiter_replies',
    {
      title: 'Check recruiter replies',
      description: 'Match unseen inbox messages to tracked recruiter emails and job alerts. Returns draft replies only and never sends.',
      inputSchema: repliesSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async () => handleCheckReplies(),
  );

  registerResources(server);
  registerPrompts(server);
  return server;
}

function registerResources(server: McpServer): void {
  const resources: Array<{ name: string; uri: string; title: string; description: string; read: () => string }> = [
    {
      name: 'profile',
      uri: 'jobcaptain://profile',
      title: 'Profile',
      description: 'Candidate profile, targets, and standing authorizations',
      read: () => readText(layout().profile),
    },
    {
      name: 'claims',
      uri: 'jobcaptain://claims',
      title: 'Claims ledger',
      description: 'Evidence ledger checked before any CV or letter is saved',
      read: () => readText(layout().claims),
    },
    {
      name: 'answer-bank',
      uri: 'jobcaptain://answer-bank',
      title: 'Answer bank',
      description: 'Reusable answers. Sensitive questions are still asked every time',
      read: () => readText(layout().answerBank),
    },
    {
      name: 'boards',
      uri: 'jobcaptain://boards',
      title: 'ATS boards',
      description: 'Curated public Greenhouse, Lever, Ashby, and SmartRecruiters boards',
      read: () => readText(layout().boards),
    },
    {
      name: 'tracker',
      uri: 'jobcaptain://tracker',
      title: 'Tracker',
      description: 'Local Applied, Pending, and DMs tracker',
      read: () => readText(layout().trackerFile),
    },
  ];
  for (const resource of resources) {
    server.registerResource(
      resource.name,
      resource.uri,
      { title: resource.title, description: resource.description, mimeType: resource.uri.endsWith('claims') || resource.uri.endsWith('tracker') ? 'application/json' : 'text/yaml' },
      async (uri) => {
        ensureHome();
        return { contents: [{ uri: uri.href, text: resource.read() }] };
      },
    );
  }
}

function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'score-and-tailor',
    {
      title: 'Score and tailor',
      description: 'Score one stored job and prepare a truthful tailored CV',
      argsSchema: z.object({ job_id: z.string().describe('Stored job id') }),
    },
    ({ job_id }) => ({
      messages: [{
        role: 'user' as const,
        content: {
          type: 'text' as const,
          text: [
            `Score job ${job_id} with score_job, using jobcaptain://profile and jobcaptain://claims.`,
            'If it is worth a tailored CV, draft one that only rephrases the master CV.',
            'Run check_claims, then prepare_tailored_cv.',
            'Show the preview, the diff, the claim check, and the confirmation code, then stop.',
            'Do not call commit_tailored_cv until the user confirms.',
            'Never invent experience and never send email or a LinkedIn message.',
          ].join('\n'),
        },
      }],
    }),
  );

  server.registerPrompt(
    'draft-outreach',
    {
      title: 'Draft outreach',
      description: 'Draft a local application email or a paste-ready LinkedIn note',
      argsSchema: z.object({
        job_id: z.string().describe('Stored job id'),
        channel: z.enum(['email', 'linkedin']).optional().describe('email or linkedin'),
      }),
    },
    ({ job_id, channel }) => ({
      messages: [{
        role: 'user' as const,
        content: {
          type: 'text' as const,
          text: [
            `Prepare outreach for job ${job_id}. Channel: ${channel ?? 'email'}.`,
            'If the channel is email, call draft_email and stop after showing the preview and confirmation code. Commit only after the user confirms. The commit writes a local draft and does not send it.',
            'If the channel is linkedin, call draft_linkedin_message and give the user the text plus the profile link to paste themselves.',
            'Do not fetch LinkedIn. Do not claim anything that is not in the master CV.',
          ].join('\n'),
        },
      }],
    }),
  );
}
