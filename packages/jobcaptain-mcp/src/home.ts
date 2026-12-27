import fs from 'node:fs';
import path from 'node:path';
import { readJson, readYaml, writeJson, writeText, writeYaml, fileExists, ensureDir } from './fsutil.js';
import { layout, templatesDir, type HomeLayout } from './paths.js';
import type { AnswerBankFile, ClaimsFile, ProfileFile } from './types.js';

export function ensureHome(home?: string, force = false): HomeLayout {
  const paths = layout(home);
  ensureDir(paths.root, 0o700);
  ensureDir(paths.cvDir, 0o700);
  ensureDir(paths.tailoredDir, 0o700);
  ensureDir(paths.jobsDir, 0o700);
  ensureDir(paths.lettersDir, 0o700);
  ensureDir(paths.trackerDir, 0o700);
  ensureDir(paths.trackerExports, 0o700);
  ensureDir(paths.approvalsDir, 0o700);
  const copies: Array<[string, string]> = [
    ['profile.yaml', paths.profile],
    ['answer-bank.yaml', paths.answerBank],
    ['rules.yaml', paths.rules],
    ['boards.yaml', paths.boards],
    [path.join('cv', 'master.md'), paths.masterCv],
    [path.join('cv', 'claims.json'), paths.claims],
  ];
  for (const [relative, destination] of copies) {
    if (force || !fileExists(destination)) copyTemplate(relative, destination);
  }
  if (force || !fileExists(paths.jobsFile)) writeText(paths.jobsFile, '', 0o600);
  if (force || !fileExists(paths.trackerFile)) writeJson(paths.trackerFile, { records: [] }, 0o600);
  if (force || !fileExists(paths.auditFile)) writeText(paths.auditFile, '', 0o600);
  return paths;
}

export function loadProfile(home?: string): ProfileFile {
  ensureHome(home);
  return readYaml<ProfileFile>(layout(home).profile);
}

export function updateProfile(patch: Partial<ProfileFile>, home?: string): ProfileFile {
  ensureHome(home);
  const file = layout(home).profile;
  const current = readYaml<Record<string, unknown>>(file) ?? {};
  const next: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) next[key] = value;
  }
  writeYaml(file, next, 0o600);
  return readYaml<ProfileFile>(file);
}

export function loadClaims(home?: string): ClaimsFile {
  ensureHome(home);
  return readJson<ClaimsFile>(layout(home).claims);
}

export function loadAnswerBank(home?: string): AnswerBankFile {
  ensureHome(home);
  return readYaml<AnswerBankFile>(layout(home).answerBank);
}

export function loadMaster(home?: string): string {
  ensureHome(home);
  return fs.readFileSync(layout(home).masterCv, 'utf8');
}

function copyTemplate(relative: string, destination: string): void {
  const source = path.join(templatesDir(), relative);
  ensureDir(path.dirname(destination));
  fs.copyFileSync(source, destination);
  try {
    fs.chmodSync(destination, 0o600);
  } catch {
    // POSIX modes are not available on every platform.
  }
}
