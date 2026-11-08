-- D1 / SQLite schema for the Cloudflare Worker runtime.
-- Customer Clerk accounts are not stored here. Fixture rows are labeled.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'fixture',
  label TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mailbox_connections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  account_email TEXT,
  status TEXT NOT NULL DEFAULT 'disconnected',
  scopes TEXT NOT NULL DEFAULT '[]',
  access_token_cipher TEXT,
  refresh_token_cipher TEXT,
  token_expires_at TEXT,
  connected_at TEXT,
  last_error TEXT,
  drafts_saved INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, provider)
);

CREATE TABLE IF NOT EXISTS oauth_states (
  nonce TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  provider TEXT NOT NULL,
  client TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE IF NOT EXISTS emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  attachment_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  placement TEXT NOT NULL DEFAULT 'local',
  mailbox_provider TEXT,
  provider_draft_id TEXT,
  provider_draft_url TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  sync_uncertain INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  saving_until TEXT
);

CREATE TABLE IF NOT EXISTS mailbox_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  provider TEXT,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  email_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS scheduler_ticks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ran_at TEXT NOT NULL DEFAULT (datetime('now')),
  note TEXT NOT NULL
);
