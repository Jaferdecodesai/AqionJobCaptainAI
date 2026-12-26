import tls from 'node:tls';
import { USER_AGENT } from './constants.js';
import { assertSearchFetchAllowed } from './guards.js';
import { ensureHome } from './home.js';
import { trackerList, trackerUpsert } from './tracker.js';

export interface InboxMessage {
  id: string;
  from: string;
  subject: string;
  body: string;
  unseen: boolean;
}

export type InboxReader = () => Promise<InboxMessage[]>;

export interface ReplyMatch {
  message_id: string;
  from: string;
  subject: string;
  kind: 'recruiter_reply' | 'job_alert';
  tracker_id?: string;
  draft_reply: string;
}

const ALERT_MARKERS = ['naukrigulf', 'job alert', 'jobs alert'];

export async function checkRecruiterReplies(options: {
  home?: string;
  reader?: InboxReader;
}): Promise<{ matches: ReplyMatch[]; sent: false; note: string }> {
  ensureHome(options.home);
  const reader = options.reader ?? liveReader;
  const messages = (await reader()).filter((message) => message.unseen);
  const applied = trackerList({ home: options.home, tab: 'applied' }).records;
  const matches: ReplyMatch[] = [];
  for (const message of messages) {
    const from = extractAddress(message.from);
    const domain = from.split('@')[1] ?? '';
    const alert = ALERT_MARKERS.some((marker) => `${message.from} ${message.subject}`.toLowerCase().includes(marker));
    const row = applied.find((record) =>
      (record.recruiter_email && record.recruiter_email === from) ||
      (record.recruiter_domain && domain && record.recruiter_domain === domain),
    );
    if (!alert && !row) continue;
    if (row) {
      trackerUpsert({
        tab: 'applied',
        id: row.id,
        role: row.role,
        company: row.company,
        status: alert ? row.status : 'Replied',
        notes: `Reply flagged: ${message.subject}`,
      }, options.home);
    }
    matches.push({
      message_id: message.id,
      from,
      subject: message.subject,
      kind: alert ? 'job_alert' : 'recruiter_reply',
      tracker_id: row?.id,
      draft_reply: alert
        ? ''
        : `Thank you for the reply about ${row?.role ?? 'the role'}. I am happy to continue the conversation.`,
    });
  }
  return {
    matches,
    sent: false,
    note: 'Replies are drafts only. Nothing was sent.',
  };
}

async function liveReader(): Promise<InboxMessage[]> {
  const env = process.env;
  if (env.OUTLOOK_ACCESS_TOKEN) return readOutlook(env.OUTLOOK_ACCESS_TOKEN);
  if (env.GMAIL_EMAIL && env.GMAIL_APP_PASS) return readImap('imap.gmail.com', env.GMAIL_EMAIL, env.GMAIL_APP_PASS);
  if (env.HOSTINGER_EMAIL && env.HOSTINGER_PASS) {
    return readImap('imap.hostinger.com', env.HOSTINGER_EMAIL, env.HOSTINGER_PASS);
  }
  throw new Error('Configure Gmail IMAP, Hostinger IMAP, or OUTLOOK_ACCESS_TOKEN before checking replies.');
}

async function readOutlook(token: string): Promise<InboxMessage[]> {
  const url = 'https://graph.microsoft.com/v1.0/me/messages?$filter=isRead%20eq%20false&$select=id,from,subject,bodyPreview';
  assertSearchFetchAllowed(url);
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}`, 'user-agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`Outlook inbox read failed with HTTP ${response.status}`);
  const body = await response.json() as {
    value?: Array<{ id?: string; subject?: string; bodyPreview?: string; from?: { emailAddress?: { address?: string } } }>;
  };
  return (body.value ?? []).map((item) => ({
    id: item.id ?? '',
    from: item.from?.emailAddress?.address ?? '',
    subject: item.subject ?? '',
    body: item.bodyPreview ?? '',
    unseen: true,
  }));
}

async function readImap(host: string, user: string, pass: string): Promise<InboxMessage[]> {
  const socket = tls.connect({ host, port: 993, servername: host });
  const lines = imapReader(socket);
  await lines.next();
  await imapWrite(socket, `a1 LOGIN ${quote(user)} ${quote(pass)}`);
  await lines.until('a1 ');
  await imapWrite(socket, 'a2 SELECT INBOX');
  await lines.until('a2 ');
  await imapWrite(socket, 'a3 SEARCH UNSEEN');
  const search = await lines.until('a3 ');
  const ids = search.join(' ').match(/\* SEARCH([0-9 ]*)/)?.[1]?.trim().split(/\s+/).filter(Boolean) ?? [];
  const messages: InboxMessage[] = [];
  for (const [index, id] of ids.slice(0, 20).entries()) {
    const tag = `b${index}`;
    await imapWrite(socket, `${tag} FETCH ${id} (BODY.PEEK[HEADER.FIELDS (FROM SUBJECT)])`);
    const fetched = await lines.until(`${tag} `);
    const header = fetched.join('\n');
    messages.push({
      id,
      from: header.match(/^From:\s*(.+)$/im)?.[1]?.trim() ?? '',
      subject: header.match(/^Subject:\s*(.+)$/im)?.[1]?.trim() ?? '',
      body: '',
      unseen: true,
    });
  }
  await imapWrite(socket, 'a9 LOGOUT');
  socket.end();
  return messages;
}

function quote(value: string): string {
  return `"${value.replace(/["\\]/g, '')}"`;
}

function imapWrite(socket: tls.TLSSocket, line: string): Promise<void> {
  return new Promise((resolve, reject) => {
    socket.write(`${line}\r\n`, (error) => (error ? reject(error) : resolve()));
  });
}

function imapReader(socket: tls.TLSSocket): { next: () => Promise<string>; until: (tag: string) => Promise<string[]> } {
  let buffer = '';
  const pending: string[] = [];
  const waiters: Array<() => void> = [];
  socket.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const parts = buffer.split(/\r?\n/);
    buffer = parts.pop() ?? '';
    pending.push(...parts);
    while (waiters.length > 0) waiters.shift()?.();
  });
  const waitLine = () => new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('IMAP response timed out')), 15000);
    const check = () => {
      const line = pending.shift();
      if (line === undefined) {
        waiters.push(check);
        return;
      }
      clearTimeout(timer);
      resolve(line);
    };
    check();
  });
  return {
    next: waitLine,
    async until(tag: string) {
      const collected: string[] = [];
      for (;;) {
        const line = await waitLine();
        collected.push(line);
        if (line.startsWith(tag)) return collected;
      }
    },
  };
}

function extractAddress(value: string): string {
  const match = value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return (match?.[0] ?? value).toLowerCase();
}
