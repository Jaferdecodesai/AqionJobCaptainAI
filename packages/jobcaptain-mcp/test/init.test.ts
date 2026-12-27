import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runInit } from '../src/setup.js';

describe('jobcaptain init', () => {
  it('creates starter files, links the skill, prints snippets, and does not overwrite', () => {
    const dataHome = mkdtempSync(path.join(tmpdir(), 'jobcaptain-home-'));
    const scopeRoot = mkdtempSync(path.join(tmpdir(), 'jobcaptain-project-'));
    const report = runInit({
      dataHome,
      scope: 'project',
      scopeRoot,
      clients: ['cursor', 'claude', 'vscode', 'codex', 'gemini', 'windsurf'],
      writeConfig: true,
      force: false,
    });
    expect(readFileSync(path.join(dataHome, 'profile.yaml'), 'utf8')).toContain('Avery Quinn');
    expect(readFileSync(path.join(dataHome, 'cv', 'master.md'), 'utf8')).toContain('Northwind Analytics');
    expect(readFileSync(path.join(scopeRoot, '.agents', 'skills', 'jobcaptain', 'SKILL.md'), 'utf8')).toContain('name: jobcaptain');
    expect(report.skillLinks.length).toBeGreaterThan(0);
    expect(report.snippets['Claude Desktop']).toContain('dist/index.js');
    expect(report.snippets['Claude Code']).toContain('mcpServers');
    expect(report.snippets.Cursor).toContain('"command": "node"');
    expect(report.snippets.Cursor).not.toContain('npx');
    expect(report.snippets['VS Code Copilot']).toContain('"servers"');
    expect(report.snippets['Codex CLI']).toContain('[mcp_servers.jobcaptain]');
    expect(report.snippets['Gemini CLI']).toContain('jobcaptain');
    expect(report.snippets.Windsurf).toContain('jobcaptain');
    const cursorConfig = JSON.parse(readFileSync(path.join(scopeRoot, '.cursor', 'mcp.json'), 'utf8')) as {
      mcpServers: { other?: { command: string }; jobcaptain: { command: string } };
    };
    expect(cursorConfig.mcpServers.jobcaptain.command).toBe('node');

    const profile = path.join(dataHome, 'profile.yaml');
    writeFileSync(profile, 'name: Kept Example\n', 'utf8');
    runInit({
      dataHome,
      scope: 'project',
      scopeRoot,
      clients: ['cursor'],
      writeConfig: false,
      force: false,
    });
    expect(readFileSync(profile, 'utf8')).toContain('Kept Example');
  });
});
