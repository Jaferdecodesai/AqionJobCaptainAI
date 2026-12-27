import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { appendAudit } from './audit.js';
import { codesMatch, consumeApproval, createApproval, previewApproval } from './approvals.js';
import { USER_AGENT } from './constants.js';
import { assertSearchFetchAllowed } from './guards.js';
import { ensureHome } from './home.js';
import { payloadHash } from './canonical.js';
import { layout } from './paths.js';
import { trackerList, trackerUpsert } from './tracker.js';

export interface OutboundMail {
  from: string;
  to: string;
  subject: string;
  body: string;
  attachment?: { filename: string; content: Buffer };
}

export type MailSender = (mail: OutboundMail) => Promise<{ id: string; provider: string }>;

export interface SendPayload {
  kind: 'email_send';
  job_id: string;
  to: string;
  subject: string;
  body: string;
  attachment_sha256: string | null;
}

export function nextSendDelaySec(random: () => number = Math.random): number {
  return 180 + Math.floor(random() * (420 - 180 + 1));
}

export function dailySendCap(env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env.JOBCAPTAIN_DAILY_SEND_CAP ?? '15');
  if (!Number.isFinite(raw)) return 15;
  return Math.max(1, Math.min(20, Math.floor(raw)));
}

export function attachmentForJob(jobId: string, home?: string): { filename: string; content: Buffer; sha256: string } | null {
  const paths = layout(home);
  const candidates = [
    path.join(paths.tailoredDir, jobId, 'cv.pdf'),
    path.join(paths.root, 'tailored', `${jobId}.pdf`),
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const content = fs.readFileSync(file);
    return { filename: 'cv.pdf', content, sha256: createHash('sha256').update(content).digest('hex') };
  }
  return null;
}

export function buildSendPayload(input: {
  jobId: string;
  to: string;
  subject: string;
  body: string;
  home?: string;
}): SendPayload {
  const attachment = attachmentForJob(input.jobId, input.home);
  return {
    kind: 'email_send',
    job_id: input.jobId,
    to: input.to.trim().toLowerCase(),
    subject: input.subject,
    body: input.body,
    attachment_sha256: attachment?.sha256 ?? null,
  };
}

export function prepareEmailSend(input: {
  jobId: string;
  to: string;
  subject: string;
  body: string;
  home?: string;
}): { approval_id: string; payload_hash: string; confirmation_code: string; expires_at: string; payload: SendPayload; dry_run: true } {
  ensureHome(input.home);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to)) throw new Error('Recipient must be an email address.');
  const payload = buildSendPayload(input);
  const approval = createApproval({ kind: 'email_send', payload, home: input.home });
  return {
    approval_id: approval.record.approval_id,
    payload_hash: approval.payloadHash,
    confirmation_code: approval.confirmationCode,
    expires_at: approval.record.expires_at,
    payload,
    dry_run: true,
  };
}

export async function sendEmail(input: {
  approvalId: string;
  confirmationCode: string;
  jobId: string;
  to: string;
  subject: string;
  body: string;
  dryRun?: boolean;
  home?: string;
  env?: NodeJS.ProcessEnv;
  sender?: MailSender;
  now?: Date;
}): Promise<{
  dry_run: boolean;
  sent: boolean;
  provider: string | null;
  reason?: string;
  delay_hint: { min_delay_sec: number; max_delay_sec: number };
}> {
  ensureHome(input.home);
  const env = input.env ?? process.env;
  const dryRun = input.dryRun !== false;
  const payload = buildSendPayload({
    jobId: input.jobId,
    to: input.to,
    subject: input.subject,
    body: input.body,
    home: input.home,
  });
  const delay = { min_delay_sec: 180, max_delay_sec: 420 };
  if (alreadySent(input.jobId, payload.to, input.home)) {
    throw new Error('Refusing to re-send to an already contacted job and recipient.');
  }
  if (sendsToday(input.home, input.now ?? new Date()) >= dailySendCap(env)) {
    throw new Error(`Daily send cap of ${dailySendCap(env)} has been reached.`);
  }
  if (dryRun) {
    assertApprovalReady(input, payload);
    appendAudit({
      event: 'email_dry_run',
      approval_id: input.approvalId || 'none',
      kind: 'email_send',
      result: 'dry_run',
      job_id: input.jobId,
      recipient: payload.to,
    }, input.home);
    return { dry_run: true, sent: false, provider: null, reason: 'dry_run', delay_hint: delay };
  }
  if (env.JOBCAPTAIN_SEND_ENABLED !== 'true') {
    throw new Error('Real send is disabled. Set JOBCAPTAIN_SEND_ENABLED=true and confirm the approval.');
  }
  if (!input.sender) assertMailCredentials(env);
  assertApprovalReady(input, payload);
  consumeApproval({
    approvalId: input.approvalId,
    kind: 'email_send',
    payload,
    confirmationCode: input.confirmationCode,
    home: input.home,
    now: input.now,
  });
  const attachment = attachmentForJob(input.jobId, input.home);
  const sender = input.sender ?? defaultSender(env);
  const from = senderFrom(env);
  const result = await sender({
    from,
    to: payload.to,
    subject: payload.subject,
    body: payload.body,
    attachment: attachment ? { filename: attachment.filename, content: attachment.content } : undefined,
  });
  const domain = payload.to.split('@')[1] ?? '';
  trackerUpsert({
    tab: 'applied',
    job_id: input.jobId,
    role: payload.subject,
    company: domain || 'Unknown company',
    status: 'Applied',
    method: 'email',
    recruiter_email: payload.to,
    recruiter_domain: domain,
    post_url: undefined,
  }, input.home);
  appendAudit({
    event: 'email_sent',
    approval_id: input.approvalId,
    kind: 'email_send',
    payload_hash: payloadHash(payload),
    result: 'sent',
    job_id: input.jobId,
    recipient: payload.to,
  }, input.home);
  return { dry_run: false, sent: true, provider: result.provider, delay_hint: delay };
}

export function graphSendPayload(mail: OutboundMail): Record<string, unknown> {
  const attachments = mail.attachment
    ? [{
      '@odata.type': '#microsoft.graph.fileAttachment',
      name: mail.attachment.filename,
      contentBytes: mail.attachment.content.toString('base64'),
    }]
    : [];
  return {
    message: {
      subject: mail.subject,
      body: { contentType: 'Text', content: mail.body },
      toRecipients: [{ emailAddress: { address: mail.to } }],
      attachments,
    },
    saveToSentItems: true,
  };
}

function alreadySent(jobId: string, recipient: string, home?: string): boolean {
  const rows = trackerList({ home, tab: 'applied' }).records;
  if (rows.some((row) => row.job_id === jobId && row.recruiter_email === recipient)) return true;
  const audit = layout(home).auditFile;
  if (!fs.existsSync(audit)) return false;
  return fs.readFileSync(audit, 'utf8').split('\n').some((line) => {
    if (!line.includes('"email_sent"')) return false;
    return line.includes(`"job_id":"${jobId}"`) && line.includes(`"recipient":"${recipient}"`);
  });
}

function sendsToday(home: string | undefined, now: Date): number {
  const audit = layout(home).auditFile;
  if (!fs.existsSync(audit)) return 0;
  const day = now.toISOString().slice(0, 10);
  return fs.readFileSync(audit, 'utf8').split('\n').filter((line) => line.includes('"email_sent"') && line.includes(day)).length;
}

function senderFrom(env: NodeJS.ProcessEnv): string {
  return env.GMAIL_EMAIL || env.HOSTINGER_EMAIL || env.SMTP_USER || 'candidate@example.com';
}

function assertApprovalReady(
  input: { approvalId: string; confirmationCode: string; home?: string; now?: Date },
  payload: SendPayload,
): void {
  if (!input.approvalId && !input.confirmationCode) {
    throw new Error('A matching approval id and confirmation code are required.');
  }
  const record = previewApproval({
    approvalId: input.approvalId,
    kind: 'email_send',
    payload,
    home: input.home,
    now: input.now,
  });
  if (!codesMatch(input.confirmationCode, record.code_hash)) {
    throw new Error('The confirmation code did not match. Ask the user to type the code from the preview.');
  }
}

export function mailCredentialsConfigured(env: NodeJS.ProcessEnv): boolean {
  if (env.OUTLOOK_ACCESS_TOKEN) return true;
  if (env.GMAIL_EMAIL && env.GMAIL_APP_PASS) return true;
  if (env.HOSTINGER_EMAIL && env.HOSTINGER_PASS) return true;
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) return true;
  return false;
}

function assertMailCredentials(env: NodeJS.ProcessEnv): void {
  if (!mailCredentialsConfigured(env)) {
    throw new Error('No mail credentials configured. Set Gmail, Hostinger, generic SMTP, or Outlook environment variables.');
  }
}

function defaultSender(env: NodeJS.ProcessEnv): MailSender {
  if (env.OUTLOOK_ACCESS_TOKEN) {
    return async (mail) => {
      const url = 'https://graph.microsoft.com/v1.0/me/sendMail';
      assertSearchFetchAllowed(url);
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${env.OUTLOOK_ACCESS_TOKEN}`,
          'content-type': 'application/json',
          'user-agent': USER_AGENT,
        },
        body: JSON.stringify(graphSendPayload(mail)),
      });
      if (!response.ok) throw new Error(`Outlook send failed with HTTP ${response.status}`);
      return { id: 'graph', provider: 'outlook' };
    };
  }
  const smtp = smtpConfig(env);
  return async (mail) => {
    await smtpSend(smtp, mail);
    return { id: 'smtp', provider: smtp.provider };
  };
}

function smtpConfig(env: NodeJS.ProcessEnv): { host: string; port: number; user: string; pass: string; provider: string } {
  if (env.GMAIL_EMAIL && env.GMAIL_APP_PASS) {
    return { host: 'smtp.gmail.com', port: 465, user: env.GMAIL_EMAIL, pass: env.GMAIL_APP_PASS, provider: 'gmail' };
  }
  if (env.HOSTINGER_EMAIL && env.HOSTINGER_PASS) {
    return { host: 'smtp.hostinger.com', port: 465, user: env.HOSTINGER_EMAIL, pass: env.HOSTINGER_PASS, provider: 'hostinger' };
  }
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    return {
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT ?? '465'),
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      provider: 'smtp',
    };
  }
  throw new Error('No mail credentials configured. Set Gmail, Hostinger, generic SMTP, or Outlook environment variables.');
}

async function smtpSend(
  config: { host: string; port: number; user: string; pass: string },
  mail: OutboundMail,
): Promise<void> {
  const socket = tls.connect({ host: config.host, port: config.port, servername: config.host });
  const read = smtpReader(socket);
  await read.expect(220);
  await writeLine(socket, `EHLO jobcaptain`);
  await read.expect(250);
  await writeLine(socket, 'AUTH LOGIN');
  await read.expect(334);
  await writeLine(socket, Buffer.from(config.user).toString('base64'));
  await read.expect(334);
  await writeLine(socket, Buffer.from(config.pass).toString('base64'));
  await read.expect(235);
  await writeLine(socket, `MAIL FROM:<${mail.from}>`);
  await read.expect(250);
  await writeLine(socket, `RCPT TO:<${mail.to}>`);
  await read.expect(250);
  await writeLine(socket, 'DATA');
  await read.expect(354);
  socket.write(`${buildMime(mail)}\r\n.\r\n`);
  await read.expect(250);
  await writeLine(socket, 'QUIT');
  socket.end();
}

function buildMime(mail: OutboundMail): string {
  const boundary = 'jobcaptain-boundary';
  const headers = [
    `From: ${mail.from}`,
    `To: ${mail.to}`,
    `Subject: ${mail.subject}`,
    'MIME-Version: 1.0',
  ];
  if (!mail.attachment) {
    return [...headers, 'Content-Type: text/plain; charset=utf-8', '', mail.body].join('\r\n');
  }
  return [
    ...headers,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    mail.body,
    `--${boundary}`,
    `Content-Type: application/pdf; name="${mail.attachment.filename}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${mail.attachment.filename}"`,
    '',
    mail.attachment.content.toString('base64'),
    `--${boundary}--`,
  ].join('\r\n');
}

function writeLine(socket: tls.TLSSocket, line: string): Promise<void> {
  return new Promise((resolve, reject) => {
    socket.write(`${line}\r\n`, (error) => (error ? reject(error) : resolve()));
  });
}

function smtpReader(socket: tls.TLSSocket): { expect: (code: number) => Promise<void> } {
  let buffer = '';
  const waiters: Array<(line: string) => void> = [];
  socket.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const waiter = waiters.shift();
      if (waiter) waiter(line);
    }
  });
  return {
    expect(code: number) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('SMTP response timed out')), 15000);
        waiters.push((line) => {
          clearTimeout(timer);
          if (!line.startsWith(String(code))) reject(new Error(`SMTP expected ${code}`));
          else resolve();
        });
      });
    },
  };
}
