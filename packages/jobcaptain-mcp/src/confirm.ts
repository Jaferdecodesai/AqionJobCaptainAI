import { acceptedContent, inputRequired, inputResponse } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { codesMatch } from './approvals.js';

export const confirmSchema = z.object({
  confirm: z.boolean().meta({ title: 'I confirm this preview' }),
});

export interface ConfirmContext {
  mcpReq?: {
    inputResponses?: Record<string, unknown>;
  };
}

export type ConfirmDecision = 'code' | 'elicitation' | 'bad_code' | 'declined' | 'needs_elicitation';

export function decideConfirmation(
  ctx: ConfirmContext | undefined,
  confirmationCode: string | undefined,
  codeHash: string,
): ConfirmDecision {
  const code = confirmationCode?.trim();
  if (code) return codesMatch(code, codeHash) ? 'code' : 'bad_code';
  const responses = ctx?.mcpReq?.inputResponses;
  const view = inputResponse(responses, 'confirm');
  if (view.kind === 'elicit' && (view.action === 'decline' || view.action === 'cancel')) return 'declined';
  const accepted = acceptedContent(responses, 'confirm', confirmSchema);
  if (accepted?.confirm === true) return 'elicitation';
  return 'needs_elicitation';
}

export function confirmationRequest(message: string) {
  return inputRequired({
    inputRequests: {
      confirm: inputRequired.elicit({
        message,
        requestedSchema: confirmSchema,
      }),
    },
  });
}
