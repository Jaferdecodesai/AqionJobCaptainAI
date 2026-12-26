const LINKEDIN_HOSTS = new Set(['linkedin.com', 'www.linkedin.com', 'lnkd.in', 'www.lnkd.in']);

export function isLinkedInUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return isLinkedInHost(new URL(withProtocol).hostname);
  } catch {
    return /(^|\.)linkedin\.com(\/|$)/i.test(trimmed) || /(^|\.)lnkd\.in(\/|$)/i.test(trimmed);
  }
}

export function isLinkedInHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (LINKEDIN_HOSTS.has(host)) return true;
  return host.endsWith('.linkedin.com') || host.endsWith('.lnkd.in');
}

export const ALLOWED_ATS_HOSTS = new Set([
  'boards-api.greenhouse.io',
  'api.lever.co',
  'api.ashbyhq.com',
  'api.smartrecruiters.com',
]);

export const ALLOWED_SEARCH_HOSTS = new Set([
  'google.serper.dev',
  'api.search.brave.com',
  'www.googleapis.com',
  'graph.microsoft.com',
]);

export function assertSearchFetchAllowed(url: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Refusing to fetch an invalid URL');
  }
  if (parsed.protocol !== 'https:') throw new Error('Refusing to fetch a non-HTTPS URL');
  if (isLinkedInHost(parsed.hostname)) throw new Error('Refusing to fetch a LinkedIn URL');
  if (!ALLOWED_SEARCH_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Refusing to fetch a host that is not a configured search or mail API: ${parsed.hostname}`);
  }
  return parsed;
}

export function assertFetchAllowed(url: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Refusing to fetch an invalid URL');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Refusing to fetch a non-HTTPS URL');
  }
  if (isLinkedInHost(parsed.hostname)) {
    throw new Error('Refusing to fetch a LinkedIn URL');
  }
  if (!ALLOWED_ATS_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Refusing to fetch a host that is not a public ATS API: ${parsed.hostname}`);
  }
  return parsed;
}
