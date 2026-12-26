#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { pathToFileURL } from 'node:url';
import { createServer } from './server.js';

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  serveStdio(createServer);
  console.error('jobcaptain-mcp listening on stdio');
}
