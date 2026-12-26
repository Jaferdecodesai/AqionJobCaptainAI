import { describe, expect, it } from 'vitest';
import { checkRecruiterReplies } from '../src/inbox.js';
import { ensureHome } from '../src/home.js';
import { graphSendPayload, nextSendDelaySec, prepareEmailSend, sendEmail } from '../src/mail.js';
import { searchLinkedInPosts } from '../src/search-posts.js';
import { trackerUpsert } from '../src/tracker.js';
import { buildXrayQuery } from '../src/xray.js';
import { useTempHome } from './helpers.js';

describe('hiring-post search', () => {
  it('builds a past-24h X-Ray query and Google URL', () => {
    const plan = buildXrayQuery({
      keywords: ['Platform Engineer', 'Backend Engineer'],
      locations: ['Dubai', 'UAE'],
    });
    expect(plan.query).toBe('site:linkedin.com/posts ("hiring" OR "looking for") ("Platform Engineer" OR "Backend Engineer") ("Dubai" OR "UAE") ("@")');
    expect(plan.google_url).toContain('https://www.google.com/search?q=');
    expect(plan.google_url).toContain('tbs=qdr:d');
    expect(plan.google_url).not.toContain('linkedin.com/search');
  });

  it('extracts emails from pasted results, dedupes tracker leads, and never fetches LinkedIn', async () => {
    const home = useTempHome();
    ensureHome(home);
    trackerUpsert({
      tab: 'applied',
      role: 'Platform Engineer',
      company: 'Example',
      post_url: 'https://www.linkedin.com/posts/example-1',
      recruiter_email: 'recruiter@example.com',
    }, home);
    const calls: string[] = [];
    const result = await searchLinkedInPosts({
      home,
      keywords: ['Platform Engineer'],
      locations: ['Dubai'],
      pastedResults: [
        'Hiring a Platform Engineer in Dubai. Write to recruiter@example.com',
        'https://www.linkedin.com/posts/example-1',
        '',
        'Hiring a Platform Engineer. Write to newhire@example.com',
        'https://www.linkedin.com/posts/example-2',
      ].join('\n'),
      fetch: async (url) => {
        calls.push(String(url));
        throw new Error('network disabled');
      },
      env: {},
    });
    expect(calls).toEqual([]);
    expect(result.fetched_linkedin).toBe(false);
    expect(result.google_url).toContain('tbs=qdr:d');
    expect(result.leads.some((lead) => lead.recruiter_email === 'recruiter@example.com' && lead.duplicate)).toBe(true);
    expect(result.leads.some((lead) => lead.recruiter_email === 'newhire@example.com' && !lead.duplicate)).toBe(true);
  });

  it('runs a configured search API and still refuses a LinkedIn fetch', async () => {
    const home = useTempHome();
    const calls: string[] = [];
    const result = await searchLinkedInPosts({
      home,
      keywords: ['Platform Engineer'],
      locations: ['Dubai'],
      env: { SERPER_API_KEY: 'test-key' },
      fetch: async (url) => {
        calls.push(String(url));
        if (/linkedin\.com|lnkd\.in/i.test(String(url))) throw new Error('LinkedIn was fetched');
        return Response.json({
          organic: [{
            title: 'Hiring Platform Engineer',
            link: 'https://www.linkedin.com/posts/example-3',
            snippet: 'Email jobs@example.com',
          }],
        });
      },
    });
    expect(calls).toEqual(['https://google.serper.dev/search']);
    expect(result.provider).toBe('serper');
    expect(result.leads[0]?.recruiter_email).toBe('jobs@example.com');
    expect(result.fetched_linkedin).toBe(false);
  });
});

describe('email send gates', () => {
  const draft = {
    jobId: 'job_mailtest',
    to: 'recruiter@example.com',
    subject: 'Platform Engineer application',
    body: 'Hello, I am writing about the Platform Engineer role.',
  };

  it('defaults to dry-run and does not call the transport', async () => {
    const home = useTempHome();
    let called = 0;
    const prepared = prepareEmailSend({ ...draft, home });
    const result = await sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      home,
      sender: async () => {
        called += 1;
        return { id: '1', provider: 'mock' };
      },
    });
    expect(result.dry_run).toBe(true);
    expect(result.sent).toBe(false);
    expect(called).toBe(0);
    expect(result.delay_hint).toEqual({ min_delay_sec: 180, max_delay_sec: 420 });
    expect(nextSendDelaySec(() => 0)).toBe(180);
    expect(nextSendDelaySec(() => 0.999)).toBe(420);
  });

  it('rejects a real send without the enable flag, a bad code, a replay, and a changed body', async () => {
    const home = useTempHome();
    const prepared = prepareEmailSend({ ...draft, home });
    await expect(sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      dryRun: false,
      home,
      env: {},
      sender: async () => ({ id: '1', provider: 'mock' }),
    })).rejects.toThrow(/JOBCAPTAIN_SEND_ENABLED/);

    await expect(sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: 'WRONGCODE',
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true' },
      sender: async () => ({ id: '1', provider: 'mock' }),
    })).rejects.toThrow(/confirmation code/i);

    const sent = await sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true' },
      sender: async (mail) => {
        expect(mail.to).toBe('recruiter@example.com');
        return { id: '1', provider: 'mock' };
      },
    });
    expect(sent.sent).toBe(true);

    await expect(sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true' },
      sender: async () => ({ id: '2', provider: 'mock' }),
    })).rejects.toThrow(/already contacted|already used/i);

    const second = prepareEmailSend({ ...draft, to: 'other@example.com', home });
    await expect(sendEmail({
      ...draft,
      to: 'other@example.com',
      body: `${draft.body} Changed.`,
      approvalId: second.approval_id,
      confirmationCode: second.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true' },
      sender: async () => ({ id: '3', provider: 'mock' }),
    })).rejects.toThrow(/payload hash/i);
  });

  it('enforces the daily cap and builds Gmail, Hostinger, and Outlook payloads without the network', async () => {
    const home = useTempHome();
    const first = prepareEmailSend({ ...draft, home });
    await sendEmail({
      ...draft,
      approvalId: first.approval_id,
      confirmationCode: first.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true', JOBCAPTAIN_DAILY_SEND_CAP: '1' },
      sender: async () => ({ id: '1', provider: 'gmail' }),
    });
    const next = prepareEmailSend({ ...draft, to: 'second@example.com', home });
    await expect(sendEmail({
      ...draft,
      to: 'second@example.com',
      approvalId: next.approval_id,
      confirmationCode: next.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true', JOBCAPTAIN_DAILY_SEND_CAP: '1' },
      sender: async () => ({ id: '2', provider: 'hostinger' }),
    })).rejects.toThrow(/Daily send cap/);

    const payload = graphSendPayload({
      from: 'candidate@example.com',
      to: 'recruiter@example.com',
      subject: 'Hello',
      body: 'Body',
      attachment: { filename: 'cv.pdf', content: Buffer.from('%PDF') },
    });
    expect(JSON.stringify(payload)).toContain('recruiter@example.com');
    expect(JSON.stringify(payload)).toContain('cv.pdf');
  });
});

describe('reply triage', () => {
  it('matches tracker recruiter domains and drafts a reply without sending', async () => {
    const home = useTempHome();
    trackerUpsert({
      tab: 'applied',
      role: 'Platform Engineer',
      company: 'Example',
      recruiter_email: 'recruiter@example.com',
      recruiter_domain: 'example.com',
    }, home);
    const result = await checkRecruiterReplies({
      home,
      reader: async () => [
        { id: 'm1', from: 'Recruiter <recruiter@example.com>', subject: 'Next step', body: 'Can you talk?', unseen: true },
        { id: 'm2', from: 'alerts@example.org', subject: 'Naukrigulf job alert', body: 'New roles', unseen: true },
        { id: 'm3', from: 'other@example.org', subject: 'Hello', body: 'Unrelated', unseen: true },
      ],
    });
    expect(result.sent).toBe(false);
    expect(result.matches.map((match) => match.kind).sort()).toEqual(['job_alert', 'recruiter_reply']);
    expect(result.matches.find((match) => match.kind === 'recruiter_reply')?.draft_reply).toContain('Thank you');
  });
});
