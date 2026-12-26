import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';

export function ensureDir(dir: string, mode = 0o700): void {
  fs.mkdirSync(dir, { recursive: true, mode });
}

export function readText(file: string): string {
  return fs.readFileSync(file, 'utf8');
}

export function writeText(file: string, contents: string, mode = 0o600): void {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, contents, { encoding: 'utf8', mode });
  try {
    fs.chmodSync(file, mode);
  } catch {
    // Windows does not honor POSIX modes. The write still succeeded.
  }
}

export function readYaml<T>(file: string): T {
  return parse(readText(file)) as T;
}

export function writeYaml(file: string, value: unknown, mode = 0o600): void {
  writeText(file, stringify(value), mode);
}

export function readJson<T>(file: string): T {
  return JSON.parse(readText(file)) as T;
}

export function writeJson(file: string, value: unknown, mode = 0o600): void {
  writeText(file, `${JSON.stringify(value, null, 2)}\n`, mode);
}

export function fileExists(file: string): boolean {
  try {
    fs.accessSync(file);
    return true;
  } catch {
    return false;
  }
}
