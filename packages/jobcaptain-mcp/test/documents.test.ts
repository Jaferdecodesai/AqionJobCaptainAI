import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { writeDocx, writePdf } from '../src/render.js';

const markdown = '# Avery Quinn\n\n- Reduced API p95 latency from 800ms to 240ms.\n';

describe('document rendering', () => {
  it('writes a docx and a selectable pdf', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'jobcaptain-docs-'));
    const docx = path.join(dir, 'cv.docx');
    const pdf = path.join(dir, 'cv.pdf');
    await writeDocx(docx, markdown);
    await writePdf(pdf, markdown);
    const docxBytes = readFileSync(docx);
    const pdfBytes = readFileSync(pdf);
    expect(docxBytes.subarray(0, 2).toString()).toBe('PK');
    expect(pdfBytes.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdfBytes.toString('latin1')).toContain('3830306d73');
    const xml = execFileSync('unzip', ['-p', docx, 'word/document.xml'], { encoding: 'utf8' });
    expect(xml).toContain('800ms');
  });
});
