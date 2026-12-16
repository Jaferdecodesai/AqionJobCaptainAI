import { sql, type SQL } from "drizzle-orm";
import { dialect } from "@workspace/db";

/** `count(*)::int` is Postgres-only. CAST is the same number on Postgres and D1. */
export function sqlCount(): SQL<number> {
  return sql<number>`cast(count(*) as int)`;
}

/**
 * Bind a timestamp. Postgres stores timestamptz; D1 stores Unix milliseconds.
 * A raw ISO string compared with an integer column does not match.
 */
export function sqlInstant(value: Date): SQL {
  return dialect === "d1" ? sql`${value.getTime()}` : sql`${value.toISOString()}`;
}

export function isUniqueViolation(err: unknown): boolean {
  const wrapped = err as { code?: string; cause?: { code?: string } };
  if (wrapped?.code === "23505" || wrapped?.cause?.code === "23505") return true;
  const message = err instanceof Error ? err.message : "";
  return /unique constraint failed|duplicate key/i.test(message);
}
