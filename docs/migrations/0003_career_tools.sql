-- Additive migration only. No customer records are altered or removed.
-- Run against the intended database after taking a backup.
BEGIN;
CREATE TABLE IF NOT EXISTS interview_sessions (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL,
  job_description text NOT NULL,
  company text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'English',
  summary text NOT NULL,
  research_note text NOT NULL,
  researched_at timestamptz NOT NULL,
  sources jsonb NOT NULL,
  questions jsonb NOT NULL,
  practiced_question_ids integer[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS portfolios (
  id serial PRIMARY KEY,
  user_id integer NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  content jsonb NOT NULL,
  slug text,
  published_content jsonb,
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS portfolios_slug_unique ON portfolios (slug);
COMMIT;
