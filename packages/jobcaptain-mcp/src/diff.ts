export function unifiedDiff(before: string, after: string, fileName = 'cv.md'): string {
  const a = before.replaceAll('\r\n', '\n').split('\n');
  const b = after.replaceAll('\r\n', '\n').split('\n');
  if (a.length * b.length > 250_000) {
    return `--- ${fileName}\n+++ ${fileName}\n@@ diff omitted (document is too large for a line diff) @@\n`;
  }
  const lcs = buildLcs(a, b);
  const lines: string[] = [`--- a/${fileName}`, `+++ b/${fileName}`];
  let i = 0;
  let j = 0;
  let k = 0;
  while (i < a.length || j < b.length) {
    if (k < lcs.length && i < a.length && j < b.length && a[i] === lcs[k] && b[j] === lcs[k]) {
      lines.push(` ${a[i]}`);
      i += 1;
      j += 1;
      k += 1;
      continue;
    }
    if (j < b.length && (k >= lcs.length || b[j] !== lcs[k])) {
      lines.push(`+${b[j]}`);
      j += 1;
      continue;
    }
    if (i < a.length) {
      lines.push(`-${a[i]}`);
      i += 1;
    }
  }
  return `${lines.join('\n')}\n`;
}

function buildLcs(a: string[], b: string[]): string[] {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      const row = dp[i];
      const next = dp[i + 1];
      if (!row || !next) continue;
      row[j] = a[i] === b[j] ? (next[j + 1] ?? 0) + 1 : Math.max(next[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push(a[i] ?? '');
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) i += 1;
    else j += 1;
  }
  return out;
}
