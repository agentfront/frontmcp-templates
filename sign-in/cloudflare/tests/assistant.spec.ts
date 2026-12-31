import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it } from 'vitest';

import { createAssistant } from '@/lib/assistant';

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
