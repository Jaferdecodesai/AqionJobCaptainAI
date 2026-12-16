import { AsyncLocalStorage } from "node:async_hooks";

type WaitUntil = { waitUntil(promise: Promise<unknown>): void };

/** Set by the Cloudflare Worker around a request or cron tick. Empty on Node. */
export const executionContext = new AsyncLocalStorage<WaitUntil>();

/** Keep a promise alive after the Worker response. A no-op in the Node process. */
export function keepAlive(promise: Promise<unknown>): void {
  executionContext.getStore()?.waitUntil(promise);
}
