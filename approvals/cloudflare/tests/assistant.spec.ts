import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it } from 'vitest';

import { createAssistant } from '@/lib/assistant';
import { connectInProcess } from '@/lib/server-tools';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

const DESK = 'a'.repeat(32);
const SEARCH = JSON.stringify({ text: 'Harbour' });

it('stops a model that never stops calling tools, so one question has a highest price', async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: 'find_tickets', input: SEARCH },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
  const client = await connectInProcess(DESK);
  const assistant = createAssistant(model, await client.tools());

  const { steps } = await assistant.stream({ prompt: 'Which tickets go to Harbour?' });

  expect(await steps).toHaveLength(6);
  expect(JSON.stringify((await steps)[0]?.toolResults)).toContain('Noor Becker');
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(600);
  await client.close();
});
