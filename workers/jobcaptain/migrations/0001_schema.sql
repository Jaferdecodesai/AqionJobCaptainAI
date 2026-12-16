-- JobCaptain on Cloudflare D1 (SQLite).
-- Apply to an empty database. Arrays and jsonb from Postgres are JSON text.
-- Timestamps are Unix milliseconds. Booleans are 0 or 1.

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clerk_user_id TEXT NOT NULL UNIQUE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  city TEXT,
  nationality TEXT,
  headline TEXT,
  target_titles TEXT NOT NULL DEFAULT '[]',
  target_locations TEXT NOT NULL DEFAULT '[]',
  work_modes TEXT NOT NULL DEFAULT '[]',
  seniority TEXT,
  min_salary_aed INTEGER,
  visa_status TEXT,
  notice_period_days INTEGER,
  excluded_companies TEXT NOT NULL DEFAULT '[]',
  excluded_titles TEXT NOT NULL DEFAULT '[]',
  auto_prepare_score INTEGER,
  min_match_score INTEGER NOT NULL DEFAULT 60,
  plan TEXT NOT NULL DEFAULT 'single',
  selected_portal TEXT,
  agent_paused INTEGER NOT NULL DEFAULT 0,
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  schedule_slots TEXT NOT NULL DEFAULT '["09:00","18:00"]',
  notify_matches INTEGER NOT NULL DEFAULT 1,
  notify_drafts INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE cvs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  file_name TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL,
  summary TEXT,
  skills TEXT NOT NULL DEFAULT '[]',
  titles TEXT NOT NULL DEFAULT '[]',
  years_experience REAL,
  review TEXT,
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX cvs_user_idx ON cvs (user_id);

CREATE TABLE answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other',
  times_used INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX answers_user_idx ON answers (user_id);

CREATE TABLE employers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  source TEXT NOT NULL,
  slug TEXT NOT NULL,
  careers_url TEXT NOT NULL,
  last_scanned_at INTEGER,
  last_error TEXT
);
CREATE UNIQUE INDEX employers_source_slug_idx ON employers (source, slug);

CREATE TABLE jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employer_id INTEGER NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  department TEXT,
  work_mode TEXT,
  url TEXT NOT NULL,
  description TEXT NOT NULL,
  posted_at INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  first_seen_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  last_seen_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX jobs_source_external_idx ON jobs (source, external_id);

CREATE TABLE matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  cv_id INTEGER REFERENCES cvs(id) ON DELETE SET NULL,
  score INTEGER NOT NULL,
  verdict TEXT NOT NULL,
  strengths TEXT NOT NULL DEFAULT '[]',
  gaps TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'new',
  scored_by TEXT NOT NULL DEFAULT 'ai',
  tailored_summary TEXT,
  tailored_highlights TEXT NOT NULL DEFAULT '[]',
  cover_note TEXT,
  skip_reason TEXT,
  requirements TEXT NOT NULL DEFAULT '[]',
  adjustments TEXT NOT NULL DEFAULT '[]',
  tailored_cv TEXT,
  keywords TEXT NOT NULL DEFAULT '[]',
  form_answers TEXT NOT NULL DEFAULT '[]',
  interview_prep TEXT,
  auto_prepared INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX matches_user_job_idx ON matches (user_id, job_id);

CREATE TABLE questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  why TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  answer TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX questions_user_idx ON questions (user_id);

CREATE TABLE applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'ready',
  channel TEXT NOT NULL DEFAULT 'company_site',
  notes TEXT,
  submitted_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX activity_user_idx ON activity (user_id, created_at);

CREATE TABLE runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trigger TEXT NOT NULL,
  slot_key TEXT,
  status TEXT NOT NULL DEFAULT 'running',
  jobs_scanned INTEGER NOT NULL DEFAULT 0,
  new_matches INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  started_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  finished_at INTEGER
);
CREATE INDEX runs_user_idx ON runs (user_id, started_at);
CREATE UNIQUE INDEX runs_user_slot_idx ON runs (user_id, slot_key);

CREATE TABLE outreach (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  source_text TEXT NOT NULL,
  url TEXT,
  company TEXT,
  role TEXT NOT NULL,
  contact_email TEXT,
  score INTEGER NOT NULL,
  score_scale INTEGER NOT NULL,
  verdict TEXT NOT NULL,
  strengths TEXT NOT NULL DEFAULT '[]',
  gaps TEXT NOT NULL DEFAULT '[]',
  flags TEXT NOT NULL DEFAULT '[]',
  channel TEXT NOT NULL,
  subject TEXT,
  message TEXT,
  prep TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX outreach_user_idx ON outreach (user_id, created_at);

CREATE TABLE emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER REFERENCES matches(id) ON DELETE SET NULL,
  outreach_id INTEGER REFERENCES outreach(id) ON DELETE SET NULL,
  to_email TEXT NOT NULL,
  company TEXT,
  role TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  cv_snapshot TEXT NOT NULL,
  candidate TEXT NOT NULL,
  attachment_name TEXT NOT NULL,
  mode TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  placement TEXT NOT NULL DEFAULT 'local',
  mailbox_provider TEXT,
  provider_draft_id TEXT,
  provider_draft_url TEXT,
  provider_message_id TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_attempt_at INTEGER,
  saving_until INTEGER,
  idempotency_key TEXT,
  sync_uncertain INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  sent_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX emails_user_idx ON emails (user_id, created_at);
CREATE UNIQUE INDEX emails_idempotency_idx ON emails (idempotency_key);

CREATE TABLE mailbox_connections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  account_email TEXT,
  status TEXT NOT NULL DEFAULT 'disconnected',
  scopes TEXT NOT NULL DEFAULT '[]',
  access_token_cipher TEXT,
  refresh_token_cipher TEXT,
  token_expires_at INTEGER,
  connected_at INTEGER,
  last_refresh_at INTEGER,
  last_error TEXT,
  drafts_saved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX mailbox_user_provider_idx ON mailbox_connections (user_id, provider);

CREATE TABLE oauth_states (
  nonce TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  client TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX oauth_states_user_idx ON oauth_states (user_id);

CREATE TABLE mailbox_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  email_id INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX mailbox_audit_user_idx ON mailbox_audit (user_id, created_at);

CREATE TABLE background_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  run_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 4,
  last_error TEXT,
  idempotency_key TEXT,
  locked_at INTEGER,
  finished_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX background_jobs_due_idx ON background_jobs (status, run_at);
CREATE UNIQUE INDEX background_jobs_idem_idx ON background_jobs (idempotency_key);

CREATE TABLE linkedin_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL,
  poster_id TEXT NOT NULL,
  post_url TEXT NOT NULL,
  profile_url TEXT NOT NULL,
  role TEXT NOT NULL,
  company TEXT NOT NULL,
  emailed_at INTEGER,
  dm_at INTEGER,
  dm_status TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX linkedin_alerts_user_post_idx ON linkedin_alerts (user_id, post_id);
CREATE INDEX linkedin_alerts_user_poster_idx ON linkedin_alerts (user_id, poster_id);

CREATE TABLE interview_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  job_description TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'English',
  summary TEXT NOT NULL,
  research_note TEXT NOT NULL,
  researched_at INTEGER NOT NULL,
  sources TEXT NOT NULL,
  questions TEXT NOT NULL,
  practiced_question_ids TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE portfolios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  slug TEXT,
  published_content TEXT,
  published_at INTEGER,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX portfolios_slug_unique ON portfolios (slug);
