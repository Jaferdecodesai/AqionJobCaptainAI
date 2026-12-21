import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { CoachQuestion, InterviewSource, PortfolioContent } from "@workspace/api-zod";

/** JSON text. D1 has no Postgres arrays or jsonb. Drizzle parses it back into the same JS values. */
function jsonArray<T>(name: string) {
  return text(name, { mode: "json" }).$type<T[]>().notNull().$defaultFn(() => [] as T[]);
}

function jsonValue<T>(name: string) {
  return text(name, { mode: "json" }).$type<T>();
}

function ts(name: string) {
  return integer(name, { mode: "timestamp_ms" });
}

function tsNow(name: string) {
  return integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());
}

function flag(name: string, value: boolean) {
  return integer(name, { mode: "boolean" }).notNull().$defaultFn(() => value);
}

export const usersTable = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email"),
  fullName: text("full_name"),
  phone: text("phone"),
  city: text("city"),
  nationality: text("nationality"),
  headline: text("headline"),
  targetTitles: jsonArray<string>("target_titles"),
  targetLocations: jsonArray<string>("target_locations"),
  workModes: jsonArray<string>("work_modes"),
  seniority: text("seniority"),
  minSalaryAed: integer("min_salary_aed"),
  visaStatus: text("visa_status"),
  noticePeriodDays: integer("notice_period_days"),
  excludedCompanies: jsonArray<string>("excluded_companies"),
  excludedTitles: jsonArray<string>("excluded_titles"),
  autoPrepareScore: integer("auto_prepare_score"),
  minMatchScore: integer("min_match_score").notNull().default(60),
  plan: text("plan").notNull().default("single"),
  selectedPortal: text("selected_portal"),
  agentPaused: flag("agent_paused", false),
  onboardingComplete: flag("onboarding_complete", false),
  scheduleSlots: text("schedule_slots", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .$defaultFn(() => ["09:00", "18:00"]),
  notifyMatches: flag("notify_matches", true),
  notifyDrafts: flag("notify_drafts", true),
  createdAt: tsNow("created_at"),
});

export const cvsTable = sqliteTable(
  "cvs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    fileName: text("file_name").notNull(),
    isDefault: flag("is_default", false),
    text: text("text").notNull(),
    summary: text("summary"),
    skills: jsonArray<string>("skills"),
    titles: jsonArray<string>("titles"),
    yearsExperience: real("years_experience"),
    review: jsonValue<CvReview>("review"),
    reviewedAt: ts("reviewed_at"),
    createdAt: tsNow("created_at"),
  },
  (t) => [index("cvs_user_idx").on(t.userId)],
);

export const answersTable = sqliteTable(
  "answers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    category: text("category").notNull().default("other"),
    timesUsed: integer("times_used").notNull().default(0),
    updatedAt: tsNow("updated_at"),
  },
  (t) => [index("answers_user_idx").on(t.userId)],
);

export const employersTable = sqliteTable(
  "employers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    source: text("source").notNull(),
    slug: text("slug").notNull(),
    careersUrl: text("careers_url").notNull(),
    lastScannedAt: ts("last_scanned_at"),
    lastError: text("last_error"),
  },
  (t) => [uniqueIndex("employers_source_slug_idx").on(t.source, t.slug)],
);

export const jobsTable = sqliteTable(
  "jobs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    employerId: integer("employer_id")
      .notNull()
      .references(() => employersTable.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    externalId: text("external_id").notNull(),
    company: text("company").notNull(),
    title: text("title").notNull(),
    location: text("location").notNull(),
    department: text("department"),
    workMode: text("work_mode"),
    url: text("url").notNull(),
    description: text("description").notNull(),
    postedAt: ts("posted_at"),
    active: flag("active", true),
    firstSeenAt: tsNow("first_seen_at"),
    lastSeenAt: tsNow("last_seen_at"),
  },
  (t) => [uniqueIndex("jobs_source_external_idx").on(t.source, t.externalId)],
);

export const matchesTable = sqliteTable(
  "matches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobsTable.id, { onDelete: "cascade" }),
    cvId: integer("cv_id").references(() => cvsTable.id, { onDelete: "set null" }),
    score: integer("score").notNull(),
    verdict: text("verdict").notNull(),
    strengths: jsonArray<string>("strengths"),
    gaps: jsonArray<string>("gaps"),
    status: text("status").notNull().default("new"),
    scoredBy: text("scored_by").notNull().default("ai"),
    tailoredSummary: text("tailored_summary"),
    tailoredHighlights: jsonArray<string>("tailored_highlights"),
    coverNote: text("cover_note"),
    skipReason: text("skip_reason"),
    requirements: jsonArray<Requirement>("requirements"),
    adjustments: jsonArray<ScoreAdjustment>("adjustments"),
    tailoredCv: jsonValue<TailoredCv>("tailored_cv"),
    keywords: jsonArray<KeywordCheck>("keywords"),
    formAnswers: jsonArray<FormAnswer>("form_answers"),
    interviewPrep: jsonValue<InterviewPrep>("interview_prep"),
    autoPrepared: flag("auto_prepared", false),
    createdAt: tsNow("created_at"),
  },
  (t) => [uniqueIndex("matches_user_job_idx").on(t.userId, t.jobId)],
);

export const questionsTable = sqliteTable(
  "questions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    matchId: integer("match_id")
      .notNull()
      .references(() => matchesTable.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    why: text("why").notNull(),
    status: text("status").notNull().default("open"),
    answer: text("answer"),
    createdAt: tsNow("created_at"),
  },
  (t) => [index("questions_user_idx").on(t.userId)],
);

export const applicationsTable = sqliteTable("applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  matchId: integer("match_id")
    .notNull()
    .unique()
    .references(() => matchesTable.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("ready"),
  channel: text("channel").notNull().default("company_site"),
  notes: text("notes"),
  submittedAt: ts("submitted_at"),
  createdAt: tsNow("created_at"),
  updatedAt: tsNow("updated_at"),
});

export const activityTable = sqliteTable(
  "activity",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    message: text("message").notNull(),
    createdAt: tsNow("created_at"),
  },
  (t) => [index("activity_user_idx").on(t.userId, t.createdAt)],
);

export const runsTable = sqliteTable(
  "runs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    trigger: text("trigger").notNull(),
    slotKey: text("slot_key"),
    status: text("status").notNull().default("running"),
    jobsScanned: integer("jobs_scanned").notNull().default(0),
    newMatches: integer("new_matches").notNull().default(0),
    error: text("error"),
    startedAt: tsNow("started_at"),
    finishedAt: ts("finished_at"),
  },
  (t) => [
    index("runs_user_idx").on(t.userId, t.startedAt),
    uniqueIndex("runs_user_slot_idx").on(t.userId, t.slotKey),
  ],
);

export const outreachTable = sqliteTable(
  "outreach",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    sourceText: text("source_text").notNull(),
    url: text("url"),
    company: text("company"),
    role: text("role").notNull(),
    contactEmail: text("contact_email"),
    score: integer("score").notNull(),
    scoreScale: integer("score_scale").notNull(),
    verdict: text("verdict").notNull(),
    strengths: jsonArray<string>("strengths"),
    gaps: jsonArray<string>("gaps"),
    flags: jsonArray<string>("flags"),
    channel: text("channel").notNull(),
    subject: text("subject"),
    message: text("message"),
    prep: jsonValue<InterviewPrep>("prep"),
    status: text("status").notNull().default("draft"),
    createdAt: tsNow("created_at"),
  },
  (t) => [index("outreach_user_idx").on(t.userId, t.createdAt)],
);

export const emailsTable = sqliteTable(
  "emails",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    matchId: integer("match_id").references(() => matchesTable.id, { onDelete: "set null" }),
    outreachId: integer("outreach_id").references(() => outreachTable.id, { onDelete: "set null" }),
    toEmail: text("to_email").notNull(),
    company: text("company"),
    role: text("role").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    cvSnapshot: jsonValue<TailoredCv>("cv_snapshot").notNull(),
    candidate: jsonValue<EmailCandidate>("candidate").notNull(),
    attachmentName: text("attachment_name").notNull(),
    mode: text("mode"),
    status: text("status").notNull().default("draft"),
    placement: text("placement").notNull().default("local"),
    mailboxProvider: text("mailbox_provider"),
    providerDraftId: text("provider_draft_id"),
    providerDraftUrl: text("provider_draft_url"),
    providerMessageId: text("provider_message_id"),
    attemptCount: integer("attempt_count").notNull().default(0),
    lastAttemptAt: ts("last_attempt_at"),
    savingUntil: ts("saving_until"),
    idempotencyKey: text("idempotency_key"),
    syncUncertain: flag("sync_uncertain", false),
    error: text("error"),
    sentAt: ts("sent_at"),
    createdAt: tsNow("created_at"),
  },
  (t) => [
    index("emails_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("emails_idempotency_idx").on(t.idempotencyKey),
  ],
);

export const mailboxConnectionsTable = sqliteTable(
  "mailbox_connections",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    accountEmail: text("account_email"),
    status: text("status").notNull().default("disconnected"),
    scopes: jsonArray<string>("scopes"),
    accessTokenCipher: text("access_token_cipher"),
    refreshTokenCipher: text("refresh_token_cipher"),
    tokenExpiresAt: ts("token_expires_at"),
    connectedAt: ts("connected_at"),
    lastRefreshAt: ts("last_refresh_at"),
    lastError: text("last_error"),
    draftsSaved: integer("drafts_saved").notNull().default(0),
    createdAt: tsNow("created_at"),
    updatedAt: tsNow("updated_at"),
  },
  (t) => [uniqueIndex("mailbox_user_provider_idx").on(t.userId, t.provider)],
);

export const oauthStatesTable = sqliteTable(
  "oauth_states",
  {
    nonce: text("nonce").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    client: text("client").notNull(),
    expiresAt: ts("expires_at").notNull(),
    usedAt: ts("used_at"),
    createdAt: tsNow("created_at"),
  },
  (t) => [index("oauth_states_user_idx").on(t.userId)],
);

export const mailboxAuditTable = sqliteTable(
  "mailbox_audit",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider: text("provider"),
    action: text("action").notNull(),
    detail: text("detail").notNull(),
    emailId: integer("email_id"),
    createdAt: tsNow("created_at"),
  },
  (t) => [index("mailbox_audit_user_idx").on(t.userId, t.createdAt)],
);

export const backgroundJobsTable = sqliteTable(
  "background_jobs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    payload: text("payload", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .$defaultFn(() => ({})),
    status: text("status").notNull().default("pending"),
    runAt: tsNow("run_at"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(4),
    lastError: text("last_error"),
    idempotencyKey: text("idempotency_key"),
    lockedAt: ts("locked_at"),
    finishedAt: ts("finished_at"),
    createdAt: tsNow("created_at"),
  },
  (t) => [
    index("background_jobs_due_idx").on(t.status, t.runAt),
    uniqueIndex("background_jobs_idem_idx").on(t.idempotencyKey),
  ],
);

export const linkedinAlertsTable = sqliteTable(
  "linkedin_alerts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull(),
    posterId: text("poster_id").notNull(),
    postUrl: text("post_url").notNull(),
    profileUrl: text("profile_url").notNull(),
    role: text("role").notNull(),
    company: text("company").notNull(),
    emailedAt: ts("emailed_at"),
    dmAt: ts("dm_at"),
    dmStatus: text("dm_status"),
    createdAt: tsNow("created_at"),
  },
  (t) => [
    uniqueIndex("linkedin_alerts_user_post_idx").on(t.userId, t.postId),
    index("linkedin_alerts_user_poster_idx").on(t.userId, t.posterId),
  ],
);

export const interviewSessionsTable = sqliteTable("interview_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  jobDescription: text("job_description").notNull(),
  company: text("company").notNull().default(""),
  location: text("location").notNull().default(""),
  language: text("language").notNull().default("English"),
  summary: text("summary").notNull(),
  researchNote: text("research_note").notNull(),
  researchedAt: ts("researched_at").notNull(),
  sources: jsonValue<InterviewSource[]>("sources").notNull(),
  questions: jsonValue<CoachQuestion[]>("questions").notNull(),
  practicedQuestionIds: jsonArray<number>("practiced_question_ids"),
  createdAt: tsNow("created_at"),
});

export const portfoliosTable = sqliteTable(
  "portfolios",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .unique()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    content: jsonValue<PortfolioContent>("content").notNull(),
    slug: text("slug"),
    publishedContent: jsonValue<PortfolioContent>("published_content"),
    publishedAt: ts("published_at"),
    updatedAt: tsNow("updated_at"),
  },
  (t) => [uniqueIndex("portfolios_slug_unique").on(t.slug)],
);

export interface EmailCandidate {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
}

export interface Requirement {
  skill: string;
  requirement: string;
  type: "must" | "nice";
  status: "met" | "partial" | "gap";
  evidence: string | null;
}
export interface ScoreAdjustment {
  points: number;
  reason: string;
}
export interface TailoredCv {
  headline: string;
  summary: string;
  skills: string[];
  experience: { title: string; company: string; dates: string; bullets: string[] }[];
  education: { degree: string; school: string; dates: string }[];
  certifications: string[];
  languages: string[];
}
export interface KeywordCheck {
  keyword: string;
  inCv: boolean;
}
export interface FormAnswer {
  question: string;
  answer: string;
  source: "answers_bank" | "cv" | "profile" | "no_info";
}
export interface InterviewPrep {
  intro: string;
  talkingPoints: string[];
  likelyQuestions: { question: string; pointer: string }[];
  questionsToAsk: string[];
}
export interface CvReview {
  score: number;
  verdict: string;
  strengths: string[];
  fixes: { issue: string; fix: string }[];
  missingSkills: string[];
}

export type User = typeof usersTable.$inferSelect;
export type OutreachRow = typeof outreachTable.$inferSelect;
export type EmailRow = typeof emailsTable.$inferSelect;
export type MailboxConnectionRow = typeof mailboxConnectionsTable.$inferSelect;
export type BackgroundJobRow = typeof backgroundJobsTable.$inferSelect;
export type CvRow = typeof cvsTable.$inferSelect;
export type AnswerRow = typeof answersTable.$inferSelect;
export type EmployerRow = typeof employersTable.$inferSelect;
export type JobRow = typeof jobsTable.$inferSelect;
export type MatchRow = typeof matchesTable.$inferSelect;
export type QuestionRow = typeof questionsTable.$inferSelect;
export type ApplicationRow = typeof applicationsTable.$inferSelect;
export type RunRow = typeof runsTable.$inferSelect;
export type InterviewSessionRow = typeof interviewSessionsTable.$inferSelect;
export type PortfolioRow = typeof portfoliosTable.$inferSelect;
