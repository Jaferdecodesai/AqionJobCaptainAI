import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(root, '..', '..');
const skillDir = path.join(repoRoot, 'skills', 'jobcaptain');
const specFields = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);

describe('agent skill', () => {
  it('uses only Agent Skills frontmatter and needs no paid plan or npm', () => {
    const skill = readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
    const frontmatter = skill.match(/^---\n([\s\S]*?)\n---/);
    expect(frontmatter?.[1]).toBeTruthy();
    const keys = [...(frontmatter?.[1] ?? '').matchAll(/^([A-Za-z0-9-]+):/gm)].map((match) => match[1]);
    expect(keys.every((key) => specFields.has(key ?? ''))).toBe(true);
    expect(keys).toContain('name');
    expect(keys).toContain('description');
    expect(skill).toContain('name: jobcaptain');
    const description = skill.match(/^description: (.+)$/m)?.[1] ?? '';
    expect(description.length).toBeGreaterThan(20);
    expect(description.length).toBeLessThanOrEqual(1024);
    const compatibility = skill.match(/^compatibility: (.+)$/m)?.[1] ?? '';
    expect(compatibility).toMatch(/free-tier/i);
    expect(compatibility).toMatch(/zero Node\.js, npm, or MCP/i);
    expect(compatibility).toMatch(/jobcaptain-mcp/);
    expect(skill).toContain('Universal Zero-Config Mode');
    expect(skill).toContain('Optional MCP Mode');
    expect(skill).toMatch(/never invent/i);
    expect(skill).toMatch(/Yes\/No, legal, visa/);
    expect(skill).toMatch(/never automate LinkedIn/i);
    expect(skill).toMatch(/site:linkedin\.com\/posts/);
    expect(skill).toMatch(/\[source: <exact master CV line>\]/);
    expect(skill).toMatch(/fintech/);
    expect(skill).toMatch(/130 to 170/);
  });

  it('ships a self-contained prompt pack with the hard safety rules and no personal data', () => {
    const prompt = readFileSync(path.join(skillDir, 'JOBCAPTAIN-PROMPT.md'), 'utf8');
    expect(prompt.length).toBeGreaterThan(500);
    expect(prompt).toMatch(/scoring rubric/i);
    expect(prompt).toMatch(/email template/i);
    expect(prompt).toMatch(/portal answers/i);
    expect(prompt).toMatch(/tracker template/i);
    expect(prompt).toMatch(/site:linkedin\.com\/posts/);
    expect(prompt).toMatch(/\[source: <exact master CV line>\]/);
    expect(prompt).toMatch(/fintech/);
    expect(prompt).toMatch(/130 to 170/);
    expect(prompt).toMatch(/drafts only/i);
    expect(prompt).toMatch(/zero LinkedIn automation/i);
    expect(prompt).toMatch(/do not .*fetch `linkedin\.com`/i);
    expect(prompt).toMatch(/never invent/i);
    expect(prompt).toMatch(/Yes\/No, legal, visa/);
    expect(prompt).toMatch(/always go back to the user/i);
    expect(prompt).not.toMatch(new RegExp(['Jafer', 'Mohammed'].join(' '), 'i'));
    const emails = prompt.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
    expect(emails).toEqual([]);
    expect(prompt).not.toMatch(/\+\d{8,}/);
  });

  it('packages SKILL.md, JOBCAPTAIN-PROMPT.md, and references into the skill zip', () => {
    for (const reference of [
      'scoring-rubric.md',
      'email-template.md',
      'answer-bank-rules.md',
      'compliance-policy.md',
      'compatibility.md',
    ]) {
      expect(readFileSync(path.join(skillDir, 'references', reference), 'utf8').length).toBeGreaterThan(40);
    }
    execFileSync(process.execPath, [path.join(root, 'scripts', 'build-skill-zip.mjs')], { cwd: root });
    const listing = execFileSync('unzip', ['-Z1', path.join(root, 'dist', 'jobcaptain-skill.zip')], { encoding: 'utf8' });
    expect(listing).toContain('jobcaptain/SKILL.md');
    expect(listing).toContain('jobcaptain/JOBCAPTAIN-PROMPT.md');
    expect(listing).toContain('jobcaptain/references/compatibility.md');
    expect(listing).toContain('jobcaptain/references/compliance-policy.md');
    expect(listing).toContain('jobcaptain/references/scoring-rubric.md');
    expect(listing.split('\n').filter(Boolean).every((name) => name.startsWith('jobcaptain/'))).toBe(true);
  });
});
