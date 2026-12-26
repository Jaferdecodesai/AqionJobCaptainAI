import type { CallToolResult } from '@modelcontextprotocol/server';

export type ToolTextResult = CallToolResult;

export function ok(data: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

export function fail(message: string, details?: unknown): CallToolResult {
  const body = details === undefined ? { error: message } : { error: message, details };
  return {
    content: [{ type: 'text', text: JSON.stringify(body, null, 2) }],
    isError: true,
  };
}

export function asError(error: unknown): CallToolResult {
  const message = error instanceof Error ? error.message : 'Unexpected error';
  return fail(message);
}
