import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { isInputRequiredResult } from '@modelcontextprotocol/server';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { handleCommitTailoredCv, handlePrepareTailoredCv } from '../src/handlers.js';
import { ingestJob } from '../src/ingest.js';
import { createServer } from '../src/server.js';
import { useTempHome } from './helpers.js';

const expectedTools = [
  'check_claims',
  'commit_email_draft',
  'commit_tailored_cv',
  'draft_email',
  'draft_linkedin_message',
  'fetch_ats_boards',
  'ingest_job',
  'list_jobs',
  'check_recruiter_replies',
  'prepare_email_send',
  'prepare_portal_answers',
  'prepare_tailored_cv',
  'score_job',
  'search_linkedin_posts',
  'send_email',
  'tracker_list',
  'tracker_upsert',
  'update_profile',
];

describe('MCP server', () => {
  it('registers the v0.1.0 tools, resources, and prompts and calls a tool', async () => {
    useTempHome();
    const server = createServer();
    const client = new Client({ name: 'jobcaptain-test', version: '0.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    await client.connect(clientTransport);

    const listed = await client.listTools();
    expect(listed.tools.map((tool) => tool.name).sort()).toEqual([...expectedTools].sort());
    for (const tool of listed.tools) {
      expect(tool.annotations?.readOnlyHint).toEqual(expect.any(Boolean));
      expect(tool.annotations?.destructiveHint).toBe(false);
      expect(tool.annotations?.idempotentHint).toEqual(expect.any(Boolean));
      expect(tool.annotations?.openWorldHint).toEqual(expect.any(Boolean));
    }
    expect(listed.tools.find((tool) => tool.name === 'fetch_ats_boards')?.annotations?.openWorldHint).toBe(true);
    expect(listed.tools.find((tool) => tool.name === 'list_jobs')?.annotations?.readOnlyHint).toBe(true);
    expect(listed.tools.find((tool) => tool.name === 'draft_linkedin_message')?.annotations?.openWorldHint).toBe(false);

    const resources = await client.listResources();
    expect(resources.resources.map((resource) => resource.uri).sort()).toEqual([
      'jobcaptain://answer-bank',
      'jobcaptain://boards',
      'jobcaptain://claims',
      'jobcaptain://profile',
      'jobcaptain://tracker',
    ]);
    const profile = await client.readResource({ uri: 'jobcaptain://profile' });
    const profileText = profile.contents.map((item) => ('text' in item ? item.text : '')).join('\n');
    expect(profileText).toContain('Avery Quinn');

    const prompts = await client.listPrompts();
    expect(prompts.prompts.map((prompt) => prompt.name).sort()).toEqual(['draft-outreach', 'score-and-tailor']);

    const blocked = await client.callTool({
      name: 'check_claims',
      arguments: { text: 'Received a NASA medal and led 50 spacecraft engineers at SpaceY.' },
    });
    const blockedBody = JSON.parse(textOf(blocked));
    expect(blockedBody.ok).toBe(false);

    const calls: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string | URL | Request) => {
      calls.push(String(url));
      throw new Error('network disabled');
    }) as typeof fetch;
    try {
      const ingested = await client.callTool({
        name: 'ingest_job',
        arguments: { url: 'https://www.linkedin.com/jobs/view/999', title: 'Platform Engineer', company: 'Northwind Analytics' },
      });
      const body = JSON.parse(textOf(ingested));
      expect(body.fetched).toBe(false);
      expect(calls).toEqual([]);
    } finally {
      globalThis.fetch = original;
    }

    await client.close();
    await server.close();
  });

  it('blocks commit without a matching approval and asks for confirmation when the code is omitted', async () => {
    const home = useTempHome();
    const stored = await ingestJob({
      text: 'Platform Engineer at Northwind Analytics in Dubai. TypeScript and Node.js.',
      title: 'Platform Engineer',
      company: 'Northwind Analytics',
      location: 'Dubai',
    }, { home });
    const markdown = 'Reduced API p95 latency from 800ms to 240ms for the billing service at Northwind Analytics.';
    const missing = await handleCommitTailoredCv({
      approval_id: 'appr_does_not_exist',
      job_id: stored.job.job_id,
      markdown,
      confirmation_code: 'AAAAAAAA',
    });
    expect(missing).toMatchObject({ isError: true });

    const prepared = handlePrepareTailoredCv({ job_id: stored.job.job_id, markdown });
    expect(prepared.isError).toBeUndefined();
    const preview = JSON.parse(textBlock(prepared)) as { approval_id: string; confirmation_code: string };
    const needsConfirm = await handleCommitTailoredCv({
      approval_id: preview.approval_id,
      job_id: stored.job.job_id,
      markdown,
    });
    expect(isInputRequiredResult(needsConfirm)).toBe(true);

    const committed = await handleCommitTailoredCv({
      approval_id: preview.approval_id,
      job_id: stored.job.job_id,
      markdown,
      confirmation_code: preview.confirmation_code,
    });
    expect(committed).not.toHaveProperty('isError', true);
    const wrote = JSON.parse(textBlock(committed as { content: { type: string; text?: string }[] })) as { wrote: string[] };
    expect(readFileSync(wrote.wrote[1] ?? '')).toBeTruthy();
    expect(path.extname(wrote.wrote[1] ?? '')).toBe('.docx');
    expect(path.extname(wrote.wrote[2] ?? '')).toBe('.pdf');

    const replay = await handleCommitTailoredCv({
      approval_id: preview.approval_id,
      job_id: stored.job.job_id,
      markdown,
      confirmation_code: preview.confirmation_code,
    });
    expect(replay).toMatchObject({ isError: true });

    const changed = handlePrepareTailoredCv({ job_id: stored.job.job_id, markdown });
    const second = JSON.parse(textBlock(changed)) as { approval_id: string; confirmation_code: string };
    const tampered = await handleCommitTailoredCv({
      approval_id: second.approval_id,
      job_id: stored.job.job_id,
      markdown: `${markdown}\nLed 50 engineers at NASA.`,
      confirmation_code: second.confirmation_code,
    });
    expect(tampered).toMatchObject({ isError: true });
  });
});

function textOf(result: { content?: readonly unknown[] }): string {
  return (result.content ?? [])
    .map((block) => (block && typeof block === 'object' && 'text' in block && typeof block.text === 'string' ? block.text : ''))
    .join('\n');
}

function textBlock(result: { content: readonly { type: string; text?: string }[] }): string {
  const block = result.content[0];
  if (!block || block.type !== 'text' || typeof block.text !== 'string') {
    throw new Error('Expected a text result');
  }
  return block.text;
}
