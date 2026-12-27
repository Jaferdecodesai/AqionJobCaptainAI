import { randomBytes } from 'node:crypto';
import { readJson, writeJson } from './fsutil.js';
import { ensureHome } from './home.js';
import { layout } from './paths.js';
import type { TrackerFile, TrackerRecord, TrackerTab } from './types.js';

const TABS = new Set<TrackerTab>(['applied', 'pending', 'dms']);

export function trackerUpsert(input: Partial<TrackerRecord> & { tab: TrackerTab; role: string; company: string }, home?: string): TrackerRecord {
  if (!TABS.has(input.tab)) throw new Error('Tracker tab must be applied, pending, or dms');
  ensureHome(home);
  const file = layout(home).trackerFile;
  const data = readTracker(file);
  const now = new Date().toISOString();
  const existing = data.records.find((record) =>
    (input.id && record.id === input.id) || (input.job_id && record.job_id === input.job_id && record.tab === input.tab),
  );
  if (existing) {
    Object.assign(existing, stripUndefined(input), { id: existing.id, updated_at: now });
    writeJson(file, data, 0o600);
    return existing;
  }
  const record: TrackerRecord = {
    id: input.id && /^[A-Za-z0-9_-]{1,80}$/.test(input.id) ? input.id : `trk_${randomBytes(6).toString('hex')}`,
    tab: input.tab,
    job_id: input.job_id,
    date: input.date ?? now.slice(0, 10),
    role: input.role,
    company: input.company,
    location: input.location,
    link: input.link,
    score: input.score,
    method: input.method,
    status: input.status ?? defaultStatus(input.tab),
    notes: input.notes,
    contact_name: input.contact_name,
    profile_url: input.profile_url,
    blocking: input.blocking,
    recruiter_email: input.recruiter_email,
    recruiter_domain: input.recruiter_domain,
    post_url: input.post_url,
    updated_at: now,
  };
  data.records.push(record);
  writeJson(file, data, 0o600);
  return record;
}

export function trackerList(options: { home?: string; tab?: TrackerTab | 'all'; format?: 'json' | 'csv' }): {
  records: TrackerRecord[];
  csv?: string;
} {
  ensureHome(options.home);
  const data = readTracker(layout(options.home).trackerFile);
  const records = options.tab && options.tab !== 'all' ? data.records.filter((record) => record.tab === options.tab) : data.records;
  if (options.format === 'csv') return { records, csv: toCsv(records) };
  return { records };
}

export function toCsv(records: TrackerRecord[]): string {
  const header = [
    'tab',
    'date',
    'role',
    'company',
    'location',
    'method',
    'link',
    'score',
    'status',
    'notes',
    'contact_name',
    'profile_url',
    'blocking',
    'job_id',
    'post_url',
    'recruiter_email',
  ];
  const lines = [header.join(',')];
  for (const record of records) {
    lines.push(
      [
        record.tab,
        record.date,
        record.role,
        record.company,
        record.location ?? '',
        record.method ?? '',
        record.link ?? '',
        record.score ?? '',
        record.status,
        record.notes ?? '',
        record.contact_name ?? '',
        record.profile_url ?? '',
        record.blocking ?? '',
        record.job_id ?? '',
        record.post_url ?? '',
        record.recruiter_email ?? '',
      ].map(csvCell).join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

function readTracker(file: string): TrackerFile {
  const data = readJson<TrackerFile>(file);
  if (!Array.isArray(data.records)) return { records: [] };
  return data;
}

function defaultStatus(tab: TrackerTab): string {
  if (tab === 'applied') return 'Applied';
  if (tab === 'dms') return 'Drafted';
  return 'Found, not applied';
}

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function stripUndefined(input: Partial<TrackerRecord>): Partial<TrackerRecord> {
  const entries = Object.entries(input).filter(([, value]) => value !== undefined);
  return Object.fromEntries(entries);
}
