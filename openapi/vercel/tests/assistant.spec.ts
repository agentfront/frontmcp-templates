import { createAgentUIStreamResponse, createGateway, simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it } from 'vitest';

import { createAssistant } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';
import { listModelTools } from '@/lib/mcp-client';
import { connectInProcess } from '@/lib/server-tools';

import { serveSampleApi } from './api';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

it('stops a model that never stops calling tools, so one question has a highest price', async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: 'find_free_rooms', input: '{"night":"Friday"}' },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
  const api = serveSampleApi();
  const client = await connectInProcess();
  const assistant = createAssistant(model, client.toolsFromDefinitions(await listModelTools(client)));

  const { steps } = await assistant.stream({ prompt: 'Any room on Friday?' });

  expect(await steps).toHaveLength(6);
  expect(JSON.stringify((await steps)[0]?.toolResults)).toContain('Attic');
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(600);
  await client.close();
  api.stop();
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
