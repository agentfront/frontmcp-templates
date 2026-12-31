import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it } from 'vitest';

import { createAssistant } from '@/lib/assistant';
import { listModelTools } from '@/lib/mcp-client';
import { connectInProcess } from '@/lib/server-tools';

import './helpers/engine';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

const NOBODY = JSON.stringify({ pictureId: 'a'.repeat(32) });

it('stops a model that never stops calling tools, so one question has a highest price', async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: 'get_picture', input: NOBODY },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
  const client = await connectInProcess();
  const assistant = createAssistant(model, client.toolsFromDefinitions(await listModelTools(client)));

  const { steps } = await assistant.stream({ prompt: 'How is my picture?' });

  expect(await steps).toHaveLength(4);
  expect(JSON.stringify((await steps)[0]?.toolResults)).toContain('There is no picture with this id');
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(500);
  await client.close();
});
