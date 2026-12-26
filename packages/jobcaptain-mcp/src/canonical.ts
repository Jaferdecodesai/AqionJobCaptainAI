import { sha256Hex } from './paths.js';

/**
 * RFC 8785 JSON Canonicalization Scheme (JCS).
 * Objects use lexicographic UTF-16 key order and no insignificant whitespace.
 * Numbers must be finite. Undefined values are rejected so a missing field
 * cannot silently change the hash.
 */
export function canonicalize(value: unknown): string {
  return serialize(value);
}

export function payloadHash(value: unknown): string {
  return sha256Hex(canonicalize(value));
}

function serialize(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return serializeNumber(value);
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => serialize(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort(compareUtf16);
    const body = keys.map((key) => {
      if (record[key] === undefined) {
        throw new Error(`Cannot canonicalize undefined property "${key}"`);
      }
      return `${JSON.stringify(key)}:${serialize(record[key])}`;
    });
    return `{${body.join(',')}}`;
  }
  throw new Error(`Cannot canonicalize value of type ${typeof value}`);
}

function serializeNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new Error('Cannot canonicalize a non-finite number');
  }
  if (Object.is(value, -0)) return '0';
  return JSON.stringify(value);
}

function compareUtf16(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
