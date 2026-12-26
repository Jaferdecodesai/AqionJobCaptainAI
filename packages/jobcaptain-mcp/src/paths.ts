import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function packageRoot(): string {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 6; i += 1) {
    const candidate = path.join(dir, 'package.json');
    if (fs.existsSync(candidate)) {
      const raw = fs.readFileSync(candidate, 'utf8');
      if (raw.includes('"jobcaptain-mcp"')) return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('Could not locate the jobcaptain-mcp package root');
}

export function jobcaptainHome(): string {
  const override = process.env.JOBCAPTAIN_HOME;
  if (override && override.trim()) return path.resolve(override);
  return path.join(os.homedir(), '.jobcaptain');
}

export interface HomeLayout {
  root: string;
  profile: string;
  answerBank: string;
  rules: string;
  boards: string;
  cvDir: string;
  masterCv: string;
  claims: string;
  tailoredDir: string;
  jobsDir: string;
  jobsFile: string;
  lettersDir: string;
  trackerDir: string;
  trackerFile: string;
  trackerExports: string;
  approvalsDir: string;
  auditFile: string;
}

export function layout(home = jobcaptainHome()): HomeLayout {
  return {
    root: home,
    profile: path.join(home, 'profile.yaml'),
    answerBank: path.join(home, 'answer-bank.yaml'),
    rules: path.join(home, 'rules.yaml'),
    boards: path.join(home, 'boards.yaml'),
    cvDir: path.join(home, 'cv'),
    masterCv: path.join(home, 'cv', 'master.md'),
    claims: path.join(home, 'cv', 'claims.json'),
    tailoredDir: path.join(home, 'cv', 'tailored'),
    jobsDir: path.join(home, 'jobs'),
    jobsFile: path.join(home, 'jobs', 'jobs.jsonl'),
    lettersDir: path.join(home, 'letters'),
    trackerDir: path.join(home, 'tracker'),
    trackerFile: path.join(home, 'tracker', 'tracker.json'),
    trackerExports: path.join(home, 'tracker', 'exports'),
    approvalsDir: path.join(home, 'approvals'),
    auditFile: path.join(home, 'audit.jsonl'),
  };
}

export function assertSafeId(id: string, label = 'id'): string {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) {
    throw new Error(`Invalid ${label}`);
  }
  return id;
}

export function resolveInside(root: string, relativePath: string): string {
  const base = path.resolve(root);
  const target = path.resolve(base, relativePath);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error('Path escapes the JobCaptain home directory');
  }
  return target;
}

export function sha256Hex(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

export function templatesDir(): string {
  return path.join(packageRoot(), 'templates');
}

export function skillSourceDir(): string {
  const local = path.join(packageRoot(), 'skills', 'jobcaptain');
  if (fs.existsSync(path.join(local, 'SKILL.md'))) return local;
  const repoSkill = path.resolve(packageRoot(), '..', '..', 'skills', 'jobcaptain');
  if (fs.existsSync(path.join(repoSkill, 'SKILL.md'))) return repoSkill;
  throw new Error('Could not locate skills/jobcaptain');
}
