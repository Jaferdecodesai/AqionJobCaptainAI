-- Public career boards the agent scans. The same rows are inserted again on
-- each scheduled tick, so applying this file twice is safe.
INSERT INTO employers (name, source, slug, careers_url) VALUES
  ('Careem', 'greenhouse', 'careem', 'https://job-boards.greenhouse.io/careem'),
  ('Tamara', 'greenhouse', 'tamara', 'https://job-boards.greenhouse.io/tamara'),
  ('Binance', 'greenhouse', 'binance', 'https://job-boards.greenhouse.io/binance'),
  ('Bybit', 'greenhouse', 'bybit', 'https://job-boards.greenhouse.io/bybit'),
  ('OKX', 'greenhouse', 'okx', 'https://job-boards.greenhouse.io/okx'),
  ('MongoDB', 'greenhouse', 'mongodb', 'https://job-boards.greenhouse.io/mongodb'),
  ('GitLab', 'greenhouse', 'gitlab', 'https://job-boards.greenhouse.io/gitlab'),
  ('Scale AI', 'greenhouse', 'scaleai', 'https://job-boards.greenhouse.io/scaleai'),
  ('Deliveroo', 'greenhouse', 'deliveroo', 'https://job-boards.greenhouse.io/deliveroo'),
  ('Thndr', 'ashby', 'thndr', 'https://jobs.ashbyhq.com/thndr'),
  ('Aldar', 'lever', 'aldar', 'https://jobs.lever.co/aldar'),
  ('Crypto.com', 'lever', 'crypto', 'https://jobs.lever.co/crypto'),
  ('Palantir', 'lever', 'palantir', 'https://jobs.lever.co/palantir'),
  ('Ziina', 'ashby', 'ziina', 'https://jobs.ashbyhq.com/ziina'),
  ('Lean Technologies', 'ashby', 'leantech', 'https://jobs.ashbyhq.com/leantech'),
  ('Airwallex', 'ashby', 'airwallex', 'https://jobs.ashbyhq.com/airwallex'),
  ('Snowflake', 'ashby', 'snowflake', 'https://jobs.ashbyhq.com/snowflake'),
  ('OpenAI', 'ashby', 'openai', 'https://jobs.ashbyhq.com/openai')
ON CONFLICT(source, slug) DO UPDATE SET
  name = excluded.name,
  careers_url = excluded.careers_url;
