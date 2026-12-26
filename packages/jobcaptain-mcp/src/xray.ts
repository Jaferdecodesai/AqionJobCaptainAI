export interface XrayInput {
  keywords: string[];
  locations: string[];
}

export interface XrayPlan {
  query: string;
  google_url: string;
  window: 'past_24h';
}

export function buildXrayQuery(input: XrayInput): XrayPlan {
  const keywords = cleanTerms(input.keywords);
  const locations = cleanTerms(input.locations);
  if (keywords.length === 0) throw new Error('Add at least one desired job keyword before searching.');
  const keywordClause = orClause(keywords);
  const locationClause = locations.length > 0 ? ` ${orClause(locations)}` : '';
  const query = `site:linkedin.com/posts ("hiring" OR "looking for") ${keywordClause}${locationClause} ("@")`;
  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&tbs=qdr:d`;
  return { query, google_url: googleUrl, window: 'past_24h' };
}

export function leadKey(postUrl: string, email: string): string {
  return `${postUrl.trim().toLowerCase()}|${email.trim().toLowerCase()}`;
}

function cleanTerms(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const term = value.replace(/["\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!term) continue;
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(term);
  }
  return out;
}

function orClause(terms: string[]): string {
  return `(${terms.map((term) => `"${term}"`).join(' OR ')})`;
}
