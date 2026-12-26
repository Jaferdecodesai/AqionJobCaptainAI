import { describe, expect, it } from 'vitest';
import { fetchBoard } from '../src/ats/boards.js';
import type { Fetcher } from '../src/ats/fetch.js';
import {
  locationMatches,
  normalizeAshbyJob,
  normalizeGreenhouseJob,
  normalizeLeverJob,
  normalizeSmartRecruitersJob,
  parseAtsUrl,
} from '../src/ats/normalize.js';
import type { BoardEntry } from '../src/types.js';

describe('ATS normalizers', () => {
  it('parses public ATS URLs and ignores tracking parameters', () => {
    expect(parseAtsUrl('https://boards.greenhouse.io/careem/jobs/887?gh_jid=887')).toMatchObject({
      ats: 'greenhouse',
      slug: 'careem',
      jobId: '887',
    });
    expect(parseAtsUrl('https://jobs.lever.co/aldar/abc')).toMatchObject({ ats: 'lever', slug: 'aldar', jobId: 'abc' });
    expect(parseAtsUrl('https://jobs.ashbyhq.com/ziina/b52d')).toMatchObject({ ats: 'ashby', slug: 'ziina', jobId: 'b52d' });
    expect(parseAtsUrl('https://jobs.smartrecruiters.com/masdar/744')).toMatchObject({
      ats: 'smartrecruiters',
      slug: 'masdar',
      jobId: '744',
    });
    expect(parseAtsUrl('https://www.linkedin.com/jobs/view/1')).toBeNull();
  });

  it('normalizes Greenhouse, Lever, Ashby, and SmartRecruiters payloads', () => {
    const greenhouse = normalizeGreenhouseJob({
      id: 887,
      title: 'Platform Engineer',
      company_name: 'Careem',
      absolute_url: 'https://boards.greenhouse.io/careem/jobs/887?gh_jid=887',
      location: { name: 'Dubai, United Arab Emirates' },
      content: '<p>Build <b>Node.js</b> services.</p>',
    }, 'Careem', 'careem');
    expect(greenhouse?.company).toBe('Careem');
    expect(greenhouse?.location).toContain('Dubai');
    expect(greenhouse?.description).toContain('Node.js');
    expect(greenhouse?.description).not.toContain('<p>');
    expect(greenhouse?.url).not.toContain('gh_jid');

    const lever = normalizeLeverJob({
      id: 'lev-1',
      text: 'Backend Engineer',
      categories: { location: 'Abu Dhabi' },
      workplaceType: 'onsite',
      descriptionPlain: 'TypeScript services in Abu Dhabi.',
      hostedUrl: 'https://jobs.lever.co/aldar/lev-1',
    }, 'Aldar', 'aldar');
    expect(lever?.ats).toBe('lever');
    expect(lever?.arrangement).toBe('onsite');

    const ashby = normalizeAshbyJob({
      id: 'ash-1',
      title: 'Payments Engineer',
      location: 'Dubai',
      isRemote: false,
      descriptionPlain: 'Payments platform work.',
      jobUrl: 'https://jobs.ashbyhq.com/ziina/ash-1',
    }, 'Ziina', 'ziina');
    expect(ashby?.ats).toBe('ashby');
    expect(ashby?.arrangement).toBe('onsite');

    const smart = normalizeSmartRecruitersJob({
      id: 'sr-1',
      name: 'Cost Analyst',
      location: { city: 'Abu Dhabi', country: 'ae', remote: false, fullLocation: 'Abu Dhabi, United Arab Emirates' },
      jobAd: { sections: { jobDescription: { text: '<p>Track project cost.</p>' } } },
    }, 'Masdar', 'masdar');
    expect(smart?.description).toContain('Track project cost');
    expect(smart?.description).not.toContain('<p>');
    expect(smart?.location).toContain('Abu Dhabi');
  });

  it('does not treat Romania as Oman', () => {
    expect(locationMatches('Romania', 'oman', 'onsite')).toBe(false);
    expect(locationMatches('Dubai, United Arab Emirates', 'uae', 'onsite')).toBe(true);
  });

  it('fetches a board through the injected HTTP client', async () => {
    const board: BoardEntry = { id: 'ziina', ats: 'ashby', slug: 'ziina', company: 'Ziina', enabled: true };
    const fetchImpl: Fetcher = async (url) => {
      expect(String(url)).toBe('https://api.ashbyhq.com/posting-api/job-board/ziina');
      return Response.json({
        jobs: [{ id: '1', title: 'Backend Engineer', location: 'Dubai', descriptionPlain: 'Node.js APIs', jobUrl: 'https://jobs.ashbyhq.com/ziina/1' }],
      });
    };
    const jobs = await fetchBoard(board, fetchImpl);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.title).toBe('Backend Engineer');
    expect(jobs[0]?.fetched).toBe(true);
  });
});
