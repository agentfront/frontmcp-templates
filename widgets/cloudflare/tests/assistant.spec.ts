import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it } from 'vitest';

import { createAssistant } from '@/lib/assistant';
import { listModelTools } from '@/lib/mcp-client';
import { connectInProcess } from '@/lib/server-tools';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

const SHOW = JSON.stringify({ showId: 'hamlet' });

it('stops a model that never stops calling tools, so one question has a highest price', async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: 'show_seats', input: SHOW },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
  const client = await connectInProcess();
  const assistant = createAssistant(model, client.toolsFromDefinitions(await listModelTools(client)));

  const { steps } = await assistant.stream({ prompt: 'Which seats are free on Sunday?' });

  expect(await steps).toHaveLength(5);
  expect(JSON.stringify((await steps)[0]?.toolResults)).toContain('58 of 80 seats are free');
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(500);
  await client.close();
});
