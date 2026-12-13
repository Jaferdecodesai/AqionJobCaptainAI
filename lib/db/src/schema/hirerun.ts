import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  real,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email"),
  fullName: text("full_name"),
  phone: text("phone"),
  city: text("city"),
  nationality: text("nationality"),
  headline: text("headline"),
  targetTitles: text("target_titles").array().notNull().default([]),
  targetLocations: text("target_locations").array().notNull().default([]),
  workModes: text("work_modes").array().notNull().default([]),
  seniority: text("seniority"),
  minSalaryAed: integer("min_salary_aed"),
  visaStatus: text("visa_status"),
  noticePeriodDays: integer("notice_period_days"),
  excludedCompanies: text("excluded_companies").array().notNull().default([]),
  excludedTitles: text("excluded_titles").array().notNull().default([]),
  /** Matches at or above this score are prepared automatically (tailored CV,
   * cover letter, form answers) and queued as ready to apply. Null = off. */
  autoPrepareScore: integer("auto_prepare_score"),
  minMatchScore: integer("min_match_score").notNull().default(60),
  plan: text("plan").notNull().default("single"),
  selectedPortal: text("selected_portal"),
  agentPaused: boolean("agent_paused").notNull().default(false),
  onboardingComplete: boolean("onboarding_complete").notNull().default(false),
  /** Gulf-time slots the agent may run. Empty means scheduled runs are off. */
  scheduleSlots: text("schedule_slots").array().notNull().default(["09:00", "18:00"]),
  notifyMatches: boolean("notify_matches").notNull().default(true),
  notifyDrafts: boolean("notify_drafts").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cvsTable = pgTable(
  "cvs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    fileName: text("file_name").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    text: text("text").notNull(),
    summary: text("summary"),
    skills: text("skills").array().notNull().default([]),
    titles: text("titles").array().notNull().default([]),
    yearsExperience: real("years_experience"),
    review: jsonb("review").$type<CvReview>(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("cvs_user_idx").on(t.userId)],
);

export const answersTable = pgTable(
  "answers",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    category: text("category").notNull().default("other"),
    timesUsed: integer("times_used").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("answers_user_idx").on(t.userId)],
);

export const employersTable = pgTable(
  "employers",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    source: text("source").notNull(),
    slug: text("slug").notNull(),
    careersUrl: text("careers_url").notNull(),
    lastScannedAt: timestamp("last_scanned_at", { withTimezone: true }),
    lastError: text("last_error"),
  },
  (t) => [uniqueIndex("employers_source_slug_idx").on(t.source, t.slug)],
);

export const jobsTable = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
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
    postedAt: timestamp("posted_at", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("jobs_source_external_idx").on(t.source, t.externalId)],
);

export const matchesTable = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobsTable.id, { onDelete: "cascade" }),
    cvId: integer("cv_id").references(() => cvsTable.id, { onDelete: "set null" }),
    score: integer("score").notNull(),
    verdict: text("verdict").notNull(),
    strengths: text("strengths").array().notNull().default([]),
    gaps: text("gaps").array().notNull().default([]),
    status: text("status").notNull().default("new"),
    scoredBy: text("scored_by").notNull().default("ai"),
    tailoredSummary: text("tailored_summary"),
    tailoredHighlights: text("tailored_highlights").array().notNull().default([]),
    coverNote: text("cover_note"),
    skipReason: text("skip_reason"),
    requirements: jsonb("requirements").$type<Requirement[]>().notNull().default([]),
    adjustments: jsonb("adjustments").$type<ScoreAdjustment[]>().notNull().default([]),
    tailoredCv: jsonb("tailored_cv").$type<TailoredCv>(),
    keywords: jsonb("keywords").$type<KeywordCheck[]>().notNull().default([]),
    formAnswers: jsonb("form_answers").$type<FormAnswer[]>().notNull().default([]),
    interviewPrep: jsonb("interview_prep").$type<InterviewPrep>(),
    autoPrepared: boolean("auto_prepared").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("matches_user_job_idx").on(t.userId, t.jobId)],
);

export const questionsTable = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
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
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("questions_user_idx").on(t.userId)],
);

export const applicationsTable = pgTable("applications", {
  id: serial("id").primaryKey(),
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
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityTable = pgTable(
  "activity",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_user_idx").on(t.userId, t.createdAt)],
);

export const runsTable = pgTable(
  "runs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    trigger: text("trigger").notNull(),
    slotKey: text("slot_key"),
    status: text("status").notNull().default("running"),
    jobsScanned: integer("jobs_scanned").notNull().default(0),
    newMatches: integer("new_matches").notNull().default(0),
    error: text("error"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    index("runs_user_idx").on(t.userId, t.startedAt),
    uniqueIndex("runs_user_slot_idx").on(t.userId, t.slotKey),
  ],
);

/** Hiring posts (email/DM outreach) and freelance jobs (proposals) pasted by the user. */
export const outreachTable = pgTable(
  "outreach",
  {
    id: serial("id").primaryKey(),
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
    strengths: text("strengths").array().notNull().default([]),
    gaps: text("gaps").array().notNull().default([]),
    flags: text("flags").array().notNull().default([]),
    channel: text("channel").notNull(),
    subject: text("subject"),
    message: text("message"),
    prep: jsonb("prep").$type<InterviewPrep>(),
    status: text("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("outreach_user_idx").on(t.userId, t.createdAt)],
);

/** Emails to recruiters: tailored cover letter as the body, tailored CV PDF
 * attached. Sent either by the server ("auto") or from the user's own mail app
 * ("own_email"). The CV is snapshotted so the attachment never changes after
 * sending. */
export const emailsTable = pgTable(
  "emails",
  {
    id: serial("id").primaryKey(),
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
    cvSnapshot: jsonb("cv_snapshot").$type<TailoredCv>().notNull(),
    candidate: jsonb("candidate").$type<EmailCandidate>().notNull(),
    attachmentName: text("attachment_name").notNull(),
    mode: text("mode"),
    /** local_draft storage status: draft, provider_draft, submitted, sent, failed. */
    status: text("status").notNull().default("draft"),
    /** local = only in JobCaptain. provider = a copy exists in the customer's mailbox drafts. */
    placement: text("placement").notNull().default("local"),
    mailboxProvider: text("mailbox_provider"),
    providerDraftId: text("provider_draft_id"),
    providerDraftUrl: text("provider_draft_url"),
    providerMessageId: text("provider_message_id"),
    attemptCount: integer("attempt_count").notNull().default(0),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    /** Short lock so two saves cannot create two provider drafts. */
    savingUntil: timestamp("saving_until", { withTimezone: true }),
    idempotencyKey: text("idempotency_key"),
    /** A provider call may have created or updated a draft even though the response was lost. */
    syncUncertain: boolean("sync_uncertain").notNull().default(false),
    error: text("error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("emails_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("emails_idempotency_idx").on(t.idempotencyKey),
  ],
);

/** Customer-authorized mailbox. Tokens are ciphertext only. */
export const mailboxConnectionsTable = pgTable(
  "mailbox_connections",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    accountEmail: text("account_email"),
    status: text("status").notNull().default("disconnected"),
    scopes: text("scopes").array().notNull().default([]),
    accessTokenCipher: text("access_token_cipher"),
    refreshTokenCipher: text("refresh_token_cipher"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    connectedAt: timestamp("connected_at", { withTimezone: true }),
    lastRefreshAt: timestamp("last_refresh_at", { withTimezone: true }),
    lastError: text("last_error"),
    draftsSaved: integer("drafts_saved").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("mailbox_user_provider_idx").on(t.userId, t.provider)],
);

/** Single-use OAuth state. The nonce is consumed on callback. */
export const oauthStatesTable = pgTable(
  "oauth_states",
  {
    nonce: text("nonce").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    client: text("client").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("oauth_states_user_idx").on(t.userId)],
);

/** Audit of mailbox actions. Never stores tokens, codes, or message bodies. */
export const mailboxAuditTable = pgTable(
  "mailbox_audit",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider: text("provider"),
    action: text("action").notNull(),
    detail: text("detail").notNull(),
    emailId: integer("email_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("mailbox_audit_user_idx").on(t.userId, t.createdAt)],
);

/** Durable work the scheduler (or a Cloudflare cron ping) can claim. */
export const backgroundJobsTable = pgTable(
  "background_jobs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    status: text("status").notNull().default("pending"),
    runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(4),
    lastError: text("last_error"),
    idempotencyKey: text("idempotency_key"),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("background_jobs_due_idx").on(t.status, t.runAt),
    uniqueIndex("background_jobs_idem_idx").on(t.idempotencyKey),
  ],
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

/** LinkedIn hiring posts surfaced on a scheduled scan. One row per user and post. */
export const linkedinAlertsTable = pgTable(
  "linkedin_alerts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull(),
    posterId: text("poster_id").notNull(),
    postUrl: text("post_url").notNull(),
    profileUrl: text("profile_url").notNull(),
    role: text("role").notNull(),
    company: text("company").notNull(),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
    dmAt: timestamp("dm_at", { withTimezone: true }),
    dmStatus: text("dm_status"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("linkedin_alerts_user_post_idx").on(t.userId, t.postId),
    index("linkedin_alerts_user_poster_idx").on(t.userId, t.posterId),
  ],
);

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
