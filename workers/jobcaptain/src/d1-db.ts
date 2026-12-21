import { AsyncLocalStorage } from "node:async_hooks";
import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../../../lib/db/src/sqlite-schema";

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = unknown>(column?: string): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Binding {
  prepare(query: string): D1Statement;
  batch<T = unknown>(statements: D1Statement[]): Promise<T[]>;
  exec(query: string): Promise<unknown>;
}

export const d1Context = new AsyncLocalStorage<D1Binding>();

function currentD1(): D1Binding {
  const stored = d1Context.getStore();
  if (stored) return stored;
  try {
    const runtime = (env as { DB?: D1Binding }).DB;
    if (runtime) return runtime;
  } catch {
    // cloudflare:workers env is only readable inside a request or cron event.
  }
  throw new Error("D1 binding DB is not available for this request.");
}

const client = new Proxy({} as D1Binding, {
  get(_target, prop) {
    const db = currentD1();
    const value = (db as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(db) : value;
  },
});

export const dialect = "d1" as "pg" | "d1";
export const db = drizzle(client, { schema });

/** History's optional Postgres import is not on D1. The route returns before using this. */
export const pool = {
  async query(): Promise<{ rows: unknown[] }> {
    return { rows: [] };
  },
};

export * from "../../../lib/db/src/sqlite-schema";
