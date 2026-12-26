import { describe, expect, it } from 'vitest';
import { consumeApproval, createApproval, readApproval } from '../src/approvals.js';
import { JobCaptainError } from '../src/errors.js';
import { auditContains } from '../src/audit.js';
import { readText } from '../src/fsutil.js';
import { layout } from '../src/paths.js';
import { useTempHome } from './helpers.js';
import fs from 'node:fs';

const payload = { kind: 'tailored_cv', job_id: 'job_abc', markdown: 'Reduced API p95 latency from 800ms to 240ms.' };

describe('approvals', () => {
  it('rejects a missing approval, a replay, and an expired approval', () => {
    const home = useTempHome();
    expect(() => consumeApproval({
      approvalId: 'appr_missing',
      kind: 'tailored_cv',
      payload,
      confirmationCode: 'ABCDEFGH',
      home,
    })).toThrow(JobCaptainError);

    const created = createApproval({ kind: 'tailored_cv', payload, home, ttlMs: -1000 });
    expect(() => consumeApproval({
      approvalId: created.record.approval_id,
      kind: 'tailored_cv',
      payload,
      confirmationCode: created.confirmationCode,
      home,
    })).toThrow(/expired/);
    expect(readApproval(created.record.approval_id, home)?.status).toBe('pending');

    const live = createApproval({ kind: 'tailored_cv', payload, home });
    consumeApproval({
      approvalId: live.record.approval_id,
      kind: 'tailored_cv',
      payload,
      confirmationCode: live.confirmationCode,
      home,
    });
    expect(() => consumeApproval({
      approvalId: live.record.approval_id,
      kind: 'tailored_cv',
      payload,
      confirmationCode: live.confirmationCode,
      home,
    })).toThrow(/already used/);
    expect(readApproval(live.record.approval_id, home)?.status).toBe('consumed');
  });

  it('rejects a modified payload and never stores the raw confirmation code', () => {
    const home = useTempHome();
    const created = createApproval({ kind: 'tailored_cv', payload, home });
    const mode = fs.statSync(layout(home).approvalsDir + `/${created.record.approval_id}.json`).mode & 0o777;
    expect(mode).toBe(0o600);
    expect(() => consumeApproval({
      approvalId: created.record.approval_id,
      kind: 'tailored_cv',
      payload: { ...payload, markdown: `${payload.markdown}\nInvented a second system.` },
      confirmationCode: created.confirmationCode,
      home,
    })).toThrow(/payload hash/);
    expect(readApproval(created.record.approval_id, home)?.status).toBe('pending');
    const approvalFile = readText(`${layout(home).approvalsDir}/${created.record.approval_id}.json`);
    expect(approvalFile).not.toContain(created.confirmationCode);
    expect(auditContains(created.confirmationCode, home)).toBe(false);
  });
});
