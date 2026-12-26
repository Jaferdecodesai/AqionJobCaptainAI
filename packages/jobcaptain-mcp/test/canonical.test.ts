import { describe, expect, it } from 'vitest';
import { canonicalize, payloadHash } from '../src/canonical.js';

describe('RFC 8785 canonical JSON', () => {
  it('sorts object keys and ignores insignificant whitespace', () => {
    expect(canonicalize({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
    expect(payloadHash({ b: 1, a: true, c: 'x' })).toBe(payloadHash({ c: 'x', a: true, b: 1 }));
  });

  it('changes the hash when any field changes', () => {
    const left = payloadHash({ kind: 'tailored_cv', job_id: 'job_1', markdown: 'Built a portal.' });
    const right = payloadHash({ kind: 'tailored_cv', job_id: 'job_1', markdown: 'Built a portal!' });
    expect(left).not.toBe(right);
  });

  it('rejects non-finite numbers', () => {
    expect(() => canonicalize({ n: Number.NaN })).toThrow(/non-finite/);
  });
});
