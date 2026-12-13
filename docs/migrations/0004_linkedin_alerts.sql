-- Additive migration only. No customer records are altered or removed.
-- Run against the intended database after taking a backup.
BEGIN;
CREATE TABLE IF NOT EXISTS linkedin_alerts (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id text NOT NULL,
  poster_id text NOT NULL,
  post_url text NOT NULL,
  profile_url text NOT NULL,
  role text NOT NULL,
  company text NOT NULL,
  emailed_at timestamptz,
  dm_at timestamptz,
  dm_status text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS linkedin_alerts_user_post_idx ON linkedin_alerts (user_id, post_id);
CREATE INDEX IF NOT EXISTS linkedin_alerts_user_poster_idx ON linkedin_alerts (user_id, poster_id);
COMMIT;
