import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export function useTempHome(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'jobcaptain-'));
  process.env.JOBCAPTAIN_HOME = dir;
  return dir;
}
