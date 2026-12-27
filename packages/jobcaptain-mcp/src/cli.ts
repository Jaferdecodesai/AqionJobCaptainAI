#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { ALL_CLIENTS, defaultDataHome, renderSnippets, runInit, type ClientName, type ScopeName } from './setup.js';

interface Flags {
  home?: string;
  client: string;
  scope: ScopeName;
  writeConfig: boolean;
  force: boolean;
  help: boolean;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'help';
  if (command === 'daily-plan' || command === 'daily-run') {
    const { dailyPlan } = await import('./daily.js');
    const dryRun = command === 'daily-plan' || argv.includes('--dry-run') || !argv.includes('--send');
    const plan = await dailyPlan({ dryRun });
    console.log(JSON.stringify(plan, null, 2));
    return;
  }
  const flags = parseFlags(argv.slice(command === 'help' ? 0 : 1));
  if (command === 'help' || flags.help || command !== 'init') {
    printHelp();
    process.exit(command === 'init' || command === 'help' || flags.help ? 0 : 1);
  }
  const clients = flags.client === 'all'
    ? ALL_CLIENTS
    : flags.client.split(',').map((item) => item.trim()).filter(Boolean) as ClientName[];
  for (const client of clients) {
    if (!ALL_CLIENTS.includes(client)) {
      console.error(`Unknown client "${client}". Use ${ALL_CLIENTS.join(', ')}, or all.`);
      process.exit(1);
    }
  }
  const dataHome = flags.home ? pathFrom(flags.home) : defaultDataHome();
  const scopeRoot = flags.scope === 'user' ? homeDir() : process.cwd();
  const report = runInit({
    dataHome,
    scope: flags.scope,
    scopeRoot,
    clients,
    writeConfig: flags.writeConfig,
    force: flags.force,
  });
  console.log(`JobCaptain home: ${report.dataHome}`);
  console.log(`Skill: ${report.skillCanonical}`);
  for (const link of report.skillLinks) console.log(`Linked skill: ${link}`);
  if (report.configWrites.length === 0) {
    console.log('Config files were not changed. Pass --write-config to write them.');
  } else {
    for (const file of report.configWrites) console.log(`Wrote config: ${file}`);
  }
  console.log('\nMCP config snippets:\n');
  for (const [name, snippet] of Object.entries(report.snippets)) {
    console.log(`# ${name}`);
    console.log(snippet);
  }
}

function parseFlags(argv: string[]): Flags {
  const flags: Flags = { client: 'all', scope: 'project', writeConfig: false, force: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') flags.help = true;
    else if (token === '--write-config') flags.writeConfig = true;
    else if (token === '--force') flags.force = true;
    else if (token === '--home') flags.home = requireValue(argv, ++i, '--home');
    else if (token === '--client') flags.client = requireValue(argv, ++i, '--client');
    else if (token === '--scope') {
      const scope = requireValue(argv, ++i, '--scope');
      if (scope !== 'user' && scope !== 'project') throw new Error('--scope must be user or project');
      flags.scope = scope;
    } else if (token) {
      throw new Error(`Unknown argument ${token}`);
    }
  }
  return flags;
}

function requireValue(argv: string[], index: number, flag: string): string {
  const value = argv[index];
  if (!value || value.startsWith('--')) throw new Error(`${flag} needs a value`);
  return value;
}

function printHelp(): void {
  console.log(`jobcaptain init [--home <path>] [--client claude|cursor|vscode|codex|gemini|windsurf|all] [--scope user|project] [--write-config] [--force]
jobcaptain daily-plan
jobcaptain daily-run --dry-run

Creates ~/.jobcaptain starter files when they are missing, installs the JobCaptain skill, and prints MCP config snippets.
--write-config merges the MCP server entry into the selected client config. Existing files are kept unless --force is set.

Until jobcaptain-mcp is published to npm, point clients at the local build:
  node /path/to/AqionJobCaptainAI/packages/jobcaptain-mcp/dist/index.js
  pnpm --filter jobcaptain-mcp start
npx -y jobcaptain-mcp will work only after npm publishing is live. Do not use that command as the primary setup path yet.

${Object.entries(renderSnippets()).map(([name, snippet]) => `# ${name}\n${snippet}`).join('\n')}
`);
}

function homeDir(): string {
  return process.env.HOME || process.env.USERPROFILE || defaultDataHome();
}

function pathFrom(value: string): string {
  return value.startsWith('~') ? value.replace('~', homeDir()) : value;
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  try {
    void main().catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
