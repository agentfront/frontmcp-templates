import { createAgentUIStreamResponse, createGateway, simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it } from 'vitest';

import { createAssistant } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

it('stops a model that never stops', async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: 'get_my_mail', input: '{}' },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
  const { tool } = await import('ai');
  const { z } = await import('zod');
  const tools = { get_my_mail: tool({ inputSchema: z.object({}), execute: async () => ({ letters: [] }) }) };
  const { steps } = await createAssistant(model, tools).stream({ prompt: 'What’s in my mailbox?' });
  expect(await steps).toHaveLength(5);
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(600);
});

it.each([
  [402, 'quota_for_entity_exceeded', 'The shared chat has used its budget for now. Use your own key.'],
  [400, 'invalid_request_error', 'The model could not answer.'],
])('explains the %i of AI Gateway without its details', async (status, type, explanation) => {
  const details = 'Project budget exceeded. Current spend: $20.00';
  const gateway = createGateway({ apiKey: 'test', fetch: async () => Response.json({ error: { message: details, type } }, { status }) });
  const response = await createAgentUIStreamResponse({
    agent: createAssistant(gateway('openai/gpt-6-luna'), {}),
    uiMessages: [{ id: 'question', role: 'user', parts: [{ type: 'text', text: 'Hello' }] }],
    onError: describeChatError,
  });
  const answer = await response.text();
  expect(answer).toContain(explanation);
  expect(answer).not.toContain('$20.00');
});
