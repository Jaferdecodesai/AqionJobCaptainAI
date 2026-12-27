import { describe, expect, it } from 'vitest';
import { readApproval } from '../src/approvals.js';
import { checkRecruiterReplies } from '../src/inbox.js';
import { ensureHome, loadProfile } from '../src/home.js';
import { handleTrackerUpsert, handleUpdateProfile } from '../src/handlers.js';
import { graphSendPayload, nextSendDelaySec, prepareEmailSend, sendEmail } from '../src/mail.js';
import { searchLinkedInPosts } from '../src/search-posts.js';
import { trackerList, trackerUpsert } from '../src/tracker.js';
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

  it('flags the same pasted hiring posts as duplicates on a second search', async () => {
    const home = useTempHome();
    const pastedResults = [
      'Hiring a Platform Engineer in Dubai. Write to recruiter@example.com',
      'https://www.linkedin.com/posts/example-repeat',
    ].join('\n');
    const first = await searchLinkedInPosts({
      home,
      keywords: ['Platform Engineer'],
      locations: ['Dubai'],
      pastedResults,
      env: {},
    });
    expect(first.leads).toHaveLength(1);
    expect(first.leads[0]?.duplicate).toBe(false);

    const second = await searchLinkedInPosts({
      home,
      keywords: ['Platform Engineer'],
      locations: ['Dubai'],
      pastedResults,
      env: {},
    });
    expect(second.leads).toHaveLength(1);
    expect(second.leads[0]?.duplicate).toBe(true);
    expect(second.leads[0]?.recruiter_email).toBe('recruiter@example.com');
  });

  it('stores post_url and recruiter_email through tracker_upsert and exports them in CSV', () => {
    const home = useTempHome();
    const saved = handleTrackerUpsert({
      tab: 'pending',
      role: 'Platform Engineer',
      company: 'Example',
      post_url: 'https://www.linkedin.com/posts/example-tracker',
      recruiter_email: 'recruiter@example.com',
    });
    expect(saved.isError).toBeUndefined();
    const row = trackerList({ home, tab: 'pending' }).records[0];
    expect(row?.post_url).toBe('https://www.linkedin.com/posts/example-tracker');
    expect(row?.recruiter_email).toBe('recruiter@example.com');
    const csv = trackerList({ home, tab: 'all', format: 'csv' }).csv ?? '';
    expect(csv.split('\n')[0]).toBe('tab,date,role,company,location,method,link,score,status,notes,contact_name,profile_url,blocking,job_id,post_url,recruiter_email');
    expect(csv).toContain('https://www.linkedin.com/posts/example-tracker');
    expect(csv).toContain('recruiter@example.com');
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
    expect(readApproval(prepared.approval_id, home)?.status).toBe('pending');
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

  it('does not consume a valid approval when mail credentials are missing', async () => {
    const home = useTempHome();
    const prepared = prepareEmailSend({ ...draft, home });
    await expect(sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true' },
    })).rejects.toThrow(/No mail credentials configured/);
    expect(readApproval(prepared.approval_id, home)?.status).toBe('pending');

    const sent = await sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      dryRun: false,
      home,
      env: { JOBCAPTAIN_SEND_ENABLED: 'true' },
      sender: async () => ({ id: 'retry', provider: 'mock' }),
    });
    expect(sent.sent).toBe(true);
    expect(readApproval(prepared.approval_id, home)?.status).toBe('consumed');
  });

  it('rejects a bad or tampered approval code during dry-run and still sends nothing', async () => {
    const home = useTempHome();
    let called = 0;
    const prepared = prepareEmailSend({ ...draft, home });
    await expect(sendEmail({
      ...draft,
      approvalId: prepared.approval_id,
      confirmationCode: 'WRONGCODE',
      dryRun: true,
      home,
      sender: async () => {
        called += 1;
        return { id: '1', provider: 'mock' };
      },
    })).rejects.toThrow(/confirmation code/i);
    await expect(sendEmail({
      ...draft,
      body: `${draft.body} Changed.`,
      approvalId: prepared.approval_id,
      confirmationCode: prepared.confirmation_code,
      dryRun: true,
      home,
      sender: async () => {
        called += 1;
        return { id: '2', provider: 'mock' };
      },
    })).rejects.toThrow(/payload hash/i);
    expect(called).toBe(0);
    expect(readApproval(prepared.approval_id, home)?.status).toBe('pending');
  });
});

describe('profile updates', () => {
  it('updates selected profile fields and keeps the rest', () => {
    const home = useTempHome();
    ensureHome(home);
    const before = loadProfile(home);
    const result = handleUpdateProfile({
      desired_keywords: ['Data Engineer'],
      target_locations: ['Abu Dhabi'],
      daily_search_time: '09:15',
      name: 'Casey Example',
      application_email: 'casey@example.com',
      score_threshold: 75,
    });
    expect(result.isError).toBeUndefined();
    const after = loadProfile(home);
    expect(after.desired_keywords).toEqual(['Data Engineer']);
    expect(after.target_locations).toEqual(['Abu Dhabi']);
    expect(after.daily_search_time).toBe('09:15');
    expect(after.name).toBe('Casey Example');
    expect(after.application_email).toBe('casey@example.com');
    expect(after.score_threshold).toBe(75);
    expect(after.timezone).toBe(before.timezone);
    expect(after.targets?.skills).toEqual(before.targets?.skills);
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
