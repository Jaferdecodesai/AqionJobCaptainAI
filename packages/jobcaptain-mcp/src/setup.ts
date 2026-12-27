import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ensureHome } from './home.js';
import { packageRoot, skillSourceDir } from './paths.js';

export type ClientName = 'claude' | 'cursor' | 'vscode' | 'codex' | 'gemini' | 'windsurf';
export type ScopeName = 'user' | 'project';

export const ALL_CLIENTS: ClientName[] = ['claude', 'cursor', 'vscode', 'codex', 'gemini', 'windsurf'];

export function localServerEntry(): string {
  return path.join(packageRoot(), 'dist', 'index.js');
}

function serverBlock(): { command: string; args: string[] } {
  return {
    command: 'node',
    args: [localServerEntry()],
  };
}

export interface InitOptions {
  dataHome: string;
  scope: ScopeName;
  scopeRoot: string;
  clients: ClientName[];
  writeConfig: boolean;
  force: boolean;
  platform?: NodeJS.Platform;
}

export interface InitReport {
  dataHome: string;
  created: string[];
  skipped: string[];
  skillCanonical: string;
  skillLinks: string[];
  snippets: Record<string, string>;
  configWrites: string[];
}

export function runInit(options: InitOptions): InitReport {
  const before = snapshot(options.dataHome);
  ensureHome(options.dataHome, options.force);
  const created: string[] = [];
  const skipped: string[] = [];
  for (const file of walk(options.dataHome)) {
    if (before.has(file)) skipped.push(file);
    else created.push(file);
  }
  const canonical = path.join(options.scopeRoot, '.agents', 'skills', 'jobcaptain');
  copySkill(skillSourceDir(), canonical, options.force);
  const skillLinks: string[] = [];
  for (const client of options.clients) {
    for (const relative of skillLinkDirs(client, options.scope)) {
      const link = path.join(options.scopeRoot, relative, 'jobcaptain');
      installLink(canonical, link, options.force);
      skillLinks.push(link);
    }
  }
  const snippets = renderSnippets();
  const configWrites: string[] = [];
  if (options.writeConfig) {
    for (const client of options.clients) {
      for (const target of configTargets(client, options.scope, options.scopeRoot, options.platform ?? process.platform)) {
        writeClientConfig(target, options.force);
        configWrites.push(target.file);
      }
    }
  }
  return {
    dataHome: options.dataHome,
    created,
    skipped,
    skillCanonical: canonical,
    skillLinks,
    snippets,
    configWrites,
  };
}

export function renderSnippets(): Record<string, string> {
  const block = serverBlock();
  const mcpServers = { mcpServers: { jobcaptain: block } };
  const vscode = { servers: { jobcaptain: { type: 'stdio', ...block } } };
  const toml = [
    '[mcp_servers.jobcaptain]',
    'command = "node"',
    `args = ["${localServerEntry()}"]`,
    '',
  ].join('\n');
  return {
    'Claude Desktop': json(mcpServers),
    'Claude Code': json(mcpServers),
    Cursor: json(mcpServers),
    'VS Code Copilot': json(vscode),
    'Codex CLI': toml,
    'Gemini CLI': json(mcpServers),
    Windsurf: json(mcpServers),
  };
}

function skillLinkDirs(client: ClientName, scope: ScopeName): string[] {
  if (client === 'claude') return ['.claude/skills'];
  if (client === 'cursor') return ['.cursor/skills'];
  if (client === 'vscode') return [scope === 'user' ? path.join('.copilot', 'skills') : path.join('.github', 'skills')];
  if (client === 'gemini') return ['.gemini/skills'];
  if (client === 'windsurf') {
    return [scope === 'user' ? path.join('.config', 'devin', 'skills') : path.join('.devin', 'skills')];
  }
  return [];
}

interface ConfigTarget {
  file: string;
  format: 'mcpServers' | 'vscode' | 'toml';
}

function configTargets(client: ClientName, scope: ScopeName, scopeRoot: string, platform: NodeJS.Platform): ConfigTarget[] {
  if (client === 'claude') {
    const targets: ConfigTarget[] = [{ file: path.join(scopeRoot, '.mcp.json'), format: 'mcpServers' }];
    if (scope === 'user') targets.push({ file: claudeDesktopConfig(scopeRoot, platform), format: 'mcpServers' });
    return targets;
  }
  if (client === 'cursor') return [{ file: path.join(scopeRoot, '.cursor', 'mcp.json'), format: 'mcpServers' }];
  if (client === 'vscode') return [{ file: path.join(scopeRoot, '.vscode', 'mcp.json'), format: 'vscode' }];
  if (client === 'codex') return [{ file: path.join(scopeRoot, '.codex', 'config.toml'), format: 'toml' }];
  if (client === 'gemini') return [{ file: path.join(scopeRoot, '.gemini', 'settings.json'), format: 'mcpServers' }];
  return [{ file: path.join(scopeRoot, '.codeium', 'windsurf', 'mcp_config.json'), format: 'mcpServers' }];
}

function claudeDesktopConfig(home: string, platform: NodeJS.Platform): string {
  if (platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
  if (platform === 'win32') return path.join(home, 'AppData', 'Roaming', 'Claude', 'claude_desktop_config.json');
  return path.join(home, '.config', 'Claude', 'claude_desktop_config.json');
}

function writeClientConfig(target: ConfigTarget, force: boolean): void {
  fs.mkdirSync(path.dirname(target.file), { recursive: true });
  if (target.format === 'toml') {
    const block = renderSnippets()['Codex CLI'] ?? '';
    if (!fs.existsSync(target.file)) {
      fs.writeFileSync(target.file, block, 'utf8');
      return;
    }
    const current = fs.readFileSync(target.file, 'utf8');
    if (current.includes('[mcp_servers.jobcaptain]') && !force) return;
    if (current.includes('[mcp_servers.jobcaptain]') && force) {
      const next = current.replace(/\[mcp_servers\.jobcaptain\][\s\S]*?(?=\n\[|\s*$)/, block.trim());
      fs.writeFileSync(target.file, next.endsWith('\n') ? next : `${next}\n`, 'utf8');
      return;
    }
    fs.appendFileSync(target.file, `${current.endsWith('\n') ? '' : '\n'}${block}`, 'utf8');
    return;
  }
  const existing = fs.existsSync(target.file) ? JSON.parse(fs.readFileSync(target.file, 'utf8')) as Record<string, unknown> : {};
  if (target.format === 'vscode') {
    const servers = (existing.servers && typeof existing.servers === 'object' ? existing.servers : {}) as Record<string, unknown>;
    if (servers.jobcaptain && !force) return;
    servers.jobcaptain = { type: 'stdio', ...serverBlock() };
    existing.servers = servers;
  } else {
    const servers = (existing.mcpServers && typeof existing.mcpServers === 'object' ? existing.mcpServers : {}) as Record<string, unknown>;
    if (servers.jobcaptain && !force) return;
    servers.jobcaptain = serverBlock();
    existing.mcpServers = servers;
  }
  fs.writeFileSync(target.file, `${JSON.stringify(existing, null, 2)}\n`, 'utf8');
}

function copySkill(source: string, destination: string, force: boolean): void {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) copySkill(from, to, force);
    else if (force || !fs.existsSync(to)) fs.copyFileSync(from, to);
  }
}

function installLink(canonical: string, link: string, force: boolean): void {
  fs.mkdirSync(path.dirname(link), { recursive: true });
  if (fs.existsSync(link) || isSymlink(link)) {
    if (!force) return;
    fs.rmSync(link, { recursive: true, force: true });
  }
  const relative = path.relative(path.dirname(link), canonical);
  try {
    fs.symlinkSync(relative, link, 'dir');
  } catch {
    copySkill(canonical, link, true);
  }
}

function isSymlink(file: string): boolean {
  try {
    return fs.lstatSync(file).isSymbolicLink();
  } catch {
    return false;
  }
}

function snapshot(root: string): Set<string> {
  if (!fs.existsSync(root)) return new Set();
  return new Set(walk(root));
}

function walk(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function defaultDataHome(): string {
  return path.join(os.homedir(), '.jobcaptain');
}
