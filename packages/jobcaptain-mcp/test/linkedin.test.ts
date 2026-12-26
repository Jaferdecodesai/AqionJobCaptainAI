import { describe, expect, it } from 'vitest';
import { fetchAtsJson, type Fetcher } from '../src/ats/fetch.js';
import { ingestJob } from '../src/ingest.js';
import { useTempHome } from './helpers.js';

describe('LinkedIn URLs are never fetched', () => {
  it('stores linkedin.com and lnkd.in links without calling fetch', async () => {
    const home = useTempHome();
    const calls: string[] = [];
    const fetchImpl: Fetcher = async (url) => {
      const target = String(url);
      calls.push(target);
      if (/linkedin\.com|lnkd\.in/i.test(target)) throw new Error('LinkedIn was fetched');
      return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    };

    const link = await ingestJob({
      url: 'https://www.linkedin.com/jobs/view/123456',
      text: 'Role: Platform Engineer\nCompany: Northwind Analytics\nLocation: Dubai\nPoster: Sam Example\nhttps://www.linkedin.com/in/sam-example',
    }, { home, fetch: fetchImpl });
    const shortLink = await ingestJob({
      url: 'https://lnkd.in/example',
      title: 'Backend Engineer',
      company: 'Contoso Maritime',
    }, { home, fetch: fetchImpl });

    expect(calls).toEqual([]);
    expect(link.fetched).toBe(false);
    expect(link.job.url).toContain('linkedin.com');
    expect(link.job.poster_profile_url).toContain('linkedin.com/in/');
    expect(shortLink.fetched).toBe(false);
    expect(shortLink.job.source).toBe('linkedin_link');
    await expect(fetchAtsJson('https://www.linkedin.com/jobs/view/1', fetchImpl)).rejects.toThrow(/LinkedIn/);
    await expect(fetchAtsJson('https://example.com/jobs', fetchImpl)).rejects.toThrow(/not a public ATS/);
  });
});
