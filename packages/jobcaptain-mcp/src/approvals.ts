import { randomBytes, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { appendAudit } from './audit.js';
import { payloadHash } from './canonical.js';
import { APPROVAL_TTL_MS } from './constants.js';
import { JobCaptainError, isErrno } from './errors.js';
import { ensureDir, readJson, writeJson } from './fsutil.js';
import { assertSafeId, layout, sha256Hex } from './paths.js';

export type ApprovalKind = 'tailored_cv' | 'email_draft' | 'email_send';
export type ApprovalStatus = 'pending' | 'consumed';

export interface ApprovalRecord {
  approval_id: string;
  kind: ApprovalKind;
  status: ApprovalStatus;
  payload_hash: string;
  code_hash: string;
  created_at: string;
  expires_at: string;
  consumed_at: string | null;
}

export interface CreatedApproval {
  record: ApprovalRecord;
  confirmationCode: string;
  payloadHash: string;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createApproval(options: {
  kind: ApprovalKind;
  payload: unknown;
  home?: string;
  now?: Date;
  ttlMs?: number;
}): CreatedApproval {
  const now = options.now ?? new Date();
  const ttl = options.ttlMs ?? APPROVAL_TTL_MS;
  const paths = layout(options.home);
  ensureDir(paths.approvalsDir, 0o700);
  try {
    fs.chmodSync(paths.approvalsDir, 0o700);
  } catch {
    // Ignore on platforms that cannot chmod.
  }
  const approvalId = `appr_${randomBytes(8).toString('hex')}`;
  const confirmationCode = mintCode();
  const hash = payloadHash(options.payload);
  const record: ApprovalRecord = {
    approval_id: approvalId,
    kind: options.kind,
    status: 'pending',
    payload_hash: hash,
    code_hash: sha256Hex(confirmationCode),
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + ttl).toISOString(),
    consumed_at: null,
  };
  writeApproval(paths.approvalsDir, record);
  appendAudit(
    {
      event: 'approval_created',
      approval_id: approvalId,
      kind: options.kind,
      payload_hash: hash,
      result: 'pending',
    },
    options.home,
  );
  return { record, confirmationCode, payloadHash: hash };
}

export type ConsumeFailure =
  | 'missing'
  | 'replay'
  | 'expired'
  | 'hash_mismatch'
  | 'bad_code'
  | 'kind_mismatch'
  | 'in_progress';

export function previewApproval(options: {
  approvalId: string;
  kind: ApprovalKind;
  payload: unknown;
  home?: string;
  now?: Date;
}): ApprovalRecord {
  const id = assertSafeId(options.approvalId, 'approval_id');
  const record = readApproval(id, options.home);
  if (!record) reject(options.home, id, options.kind, 'missing');
  assertReady(record, options.kind, options.payload, options.now ?? new Date(), options.home);
  return record;
}

export function consumeApproval(options: {
  approvalId: string;
  kind: ApprovalKind;
  payload: unknown;
  confirmationCode?: string;
  elicitationAccepted?: boolean;
  home?: string;
  now?: Date;
}): ApprovalRecord {
  const paths = layout(options.home);
  const id = assertSafeId(options.approvalId, 'approval_id');
  const file = approvalPath(paths.approvalsDir, id);
  if (!fs.existsSync(file)) {
    reject(options.home, id, options.kind, 'missing');
  }
  const marker = path.join(paths.approvalsDir, `${id}.lock`);
  let fd: number;
  try {
    fd = fs.openSync(marker, 'wx', 0o600);
  } catch (error) {
    if (isErrno(error, 'EEXIST')) {
      reject(options.home, id, options.kind, 'in_progress');
    }
    throw error;
  }
  try {
    const record = readJson<ApprovalRecord>(file);
    const now = options.now ?? new Date();
    assertReady(record, options.kind, options.payload, now, options.home);
    if (!options.elicitationAccepted && !codesMatch(options.confirmationCode ?? '', record.code_hash)) {
      reject(options.home, id, options.kind, 'bad_code', record.payload_hash);
    }
    const consumed: ApprovalRecord = {
      ...record,
      status: 'consumed',
      consumed_at: now.toISOString(),
    };
    writeApproval(paths.approvalsDir, consumed);
    appendAudit(
      {
        event: 'approval_consumed',
        approval_id: id,
        kind: options.kind,
        payload_hash: record.payload_hash,
        result: 'consumed',
      },
      options.home,
    );
    return consumed;
  } finally {
    fs.closeSync(fd);
    fs.rmSync(marker, { force: true });
  }
}

export function readApproval(approvalId: string, home?: string): ApprovalRecord | null {
  const id = assertSafeId(approvalId, 'approval_id');
  const file = approvalPath(layout(home).approvalsDir, id);
  if (!fs.existsSync(file)) return null;
  return readJson<ApprovalRecord>(file);
}

export function codesMatch(code: string, codeHash: string): boolean {
  const actual = Buffer.from(sha256Hex(code), 'utf8');
  const expected = Buffer.from(codeHash, 'utf8');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function assertReady(
  record: ApprovalRecord,
  kind: ApprovalKind,
  payload: unknown,
  now: Date,
  home: string | undefined,
): void {
  if (record.kind !== kind) reject(home, record.approval_id, kind, 'kind_mismatch', record.payload_hash);
  if (record.status !== 'pending') reject(home, record.approval_id, kind, 'replay', record.payload_hash);
  if (now.getTime() >= Date.parse(record.expires_at)) {
    reject(home, record.approval_id, kind, 'expired', record.payload_hash);
  }
  if (payloadHash(payload) !== record.payload_hash) {
    reject(home, record.approval_id, kind, 'hash_mismatch', record.payload_hash);
  }
}

function writeApproval(dir: string, record: ApprovalRecord): void {
  writeJson(approvalPath(dir, record.approval_id), record, 0o600);
}

function approvalPath(dir: string, id: string): string {
  return path.join(dir, `${id}.json`);
}

function mintCode(): string {
  const bytes = randomBytes(8);
  let code = '';
  for (const byte of bytes) {
    code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  }
  return code;
}

function reject(
  home: string | undefined,
  approvalId: string,
  kind: ApprovalKind,
  reason: ConsumeFailure,
  payloadHashValue?: string,
): never {
  appendAudit(
    {
      event: 'approval_rejected',
      approval_id: approvalId,
      kind,
      payload_hash: payloadHashValue,
      result: 'rejected',
      reason,
    },
    home,
  );
  const messages: Record<ConsumeFailure, string> = {
    missing: 'No approval exists for that id. Prepare the draft again.',
    replay: 'This approval was already used. Prepare a new draft.',
    expired: 'This approval has expired. Prepare the draft again.',
    hash_mismatch: 'The content no longer matches the approved payload hash. Prepare the draft again.',
    bad_code: 'The confirmation code did not match. Ask the user to type the code from the preview.',
    kind_mismatch: 'This approval belongs to a different draft.',
    in_progress: 'This approval is already being committed.',
  };
  throw new JobCaptainError(reason, messages[reason]);
}
