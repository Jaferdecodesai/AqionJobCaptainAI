import { USER_AGENT } from '../constants.js';
import { assertFetchAllowed } from '../guards.js';

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export async function fetchAtsJson(url: string, fetchImpl: Fetcher = globalThis.fetch): Promise<unknown> {
  const parsed = assertFetchAllowed(url);
  const response = await fetchImpl(parsed.toString(), {
    headers: {
      accept: 'application/json',
      'user-agent': USER_AGENT,
    },
    redirect: 'manual',
  });
  if (response.status >= 300 && response.status < 400) {
    throw new Error(`Refusing to follow a redirect from ${parsed.hostname}`);
  }
  if (!response.ok) {
    throw new Error(`ATS request failed with HTTP ${response.status} for ${parsed.hostname}`);
  }
  return response.json() as Promise<unknown>;
}
