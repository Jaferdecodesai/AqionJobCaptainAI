-- Aqion JobHunter AI mailbox drafts, schedule preferences, and durable retries.
-- Apply to an existing database created from docs/handover/database-schema.sql.
-- Does not copy or print secrets.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS schedule_slots text[] NOT NULL DEFAULT ARRAY['09:00', '18:00']::text[],
  ADD COLUMN IF NOT EXISTS notify_matches boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_drafts boolean NOT NULL DEFAULT true;

ALTER TABLE emails
  ADD COLUMN IF NOT EXISTS placement text NOT NULL DEFAULT 'local',
  ADD COLUMN IF NOT EXISTS mailbox_provider text,
  ADD COLUMN IF NOT EXISTS provider_draft_id text,
  ADD COLUMN IF NOT EXISTS provider_draft_url text,
  ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS saving_until timestamptz,
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS sync_uncertain boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS emails_idempotency_idx ON emails (idempotency_key);

CREATE TABLE IF NOT EXISTS mailbox_connections (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL,
  account_email text,
  status text NOT NULL DEFAULT 'disconnected',
  scopes text[] NOT NULL DEFAULT ARRAY[]::text[],
  access_token_cipher text,
  refresh_token_cipher text,
  token_expires_at timestamptz,
  connected_at timestamptz,
  last_refresh_at timestamptz,
  last_error text,
  drafts_saved integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS mailbox_user_provider_idx ON mailbox_connections (user_id, provider);

CREATE TABLE IF NOT EXISTS oauth_states (
  nonce text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL,
  client text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS oauth_states_user_idx ON oauth_states (user_id);

CREATE TABLE IF NOT EXISTS mailbox_audit (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text,
  action text NOT NULL,
  detail text NOT NULL,
  email_id integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mailbox_audit_user_idx ON mailbox_audit (user_id, created_at);

CREATE TABLE IF NOT EXISTS background_jobs (
  id serial PRIMARY KEY,
  user_id integer REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  run_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 4,
  last_error text,
  idempotency_key text,
  locked_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS background_jobs_due_idx ON background_jobs (status, run_at);
CREATE UNIQUE INDEX IF NOT EXISTS background_jobs_idem_idx ON background_jobs (idempotency_key);
