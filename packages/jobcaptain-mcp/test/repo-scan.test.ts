import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(root, '..', '..');
const skipDirs = new Set(['node_modules', 'dist', '.git', 'coverage']);

describe('repository safety scan', () => {
  it('has no LinkedIn login or scraping code in src or scripts', () => {
    const files = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'scripts'))];
    const forbidden = [
      /from\s+['"]playwright['"]/,
      /from\s+['"]puppeteer['"]/,
      /from\s+['"]selenium-webdriver['"]/,
      /li_at/,
      /linkedin\.com\/login/i,
      /puppeteer\.launch/,
      /chromium\.launch/,
    ];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const pattern of forbidden) {
        expect(text, file).not.toMatch(pattern);
      }
    }
  });

  it('has no personal contact data outside the kept license copyright line', () => {
    const files = [...walk(root), ...walk(path.join(repoRoot, 'skills')), ...walk(path.join(repoRoot, 'examples'))]
      .filter((file) => path.basename(file) !== 'LICENSE');
    const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
    const phone = /\+\d{1,3}[\s.-]?\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}/;
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(new RegExp(['Jafer', 'Mohammed'].join(' '), 'i'));
      expect(text, file).not.toMatch(phone);
      const emails = text.match(email) ?? [];
      for (const found of emails) {
        expect(found, file).toMatch(/@(example\.com|example\.org)$/i);
      }
    }
  });
});

function walk(dir: string): string[] {
  if (!statSafe(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function statSafe(dir: string): boolean {
  try {
    return statSync(dir).isDirectory();
  } catch {
    return false;
  }
}
