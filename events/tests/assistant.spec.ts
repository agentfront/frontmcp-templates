import { createAgentUIStreamResponse, createGateway, simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { expect, it, vi } from 'vitest';

import { createAssistant, describeForModel } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';

const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

it('follows the ship the model names, and stops a model that never stops', async () => {
  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: 'follow_ship', input: JSON.stringify({ ship: 'Juniper' }) },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
  const follow = vi.fn().mockResolvedValue({ until: '2027-01-01T00:00:00Z' });
  const { steps } = await createAssistant(model, {}, follow).stream({ prompt: 'Tell me when the Juniper comes in.' });

  expect(await steps).toHaveLength(6);
  expect(follow).toHaveBeenCalledWith('Juniper');
  expect((await steps)[0]?.toolResults).toMatchObject([{ output: { ship: 'Juniper', until: '2027-01-01T00:00:00Z' } }]);
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(600);
});

it('tells the model what came in, as an event and not as a wish of the person', () => {
  const letter = { id: 'msg_1', event: 'ship.arrived', data: { ship: 'Juniper', pier: 3 }, happenedAt: 0, receivedAt: 0, headers: {}, body: '' };
  expect(describeForModel(letter)).toBe('[event] ship.arrived {"ship":"Juniper","pier":3}');
});

it.each([
  [402, 'quota_for_entity_exceeded', 'The shared chat has used its budget for now. Use your own key.'],
  [400, 'invalid_request_error', 'The model could not answer.'],
])('explains the %i of AI Gateway without its details', async (status, type, explanation) => {
  const details = 'Project budget exceeded. Current spend: $20.00';
  const gateway = createGateway({ apiKey: 'test', fetch: async () => Response.json({ error: { message: details, type } }, { status }) });
  const response = await createAgentUIStreamResponse({
    agent: createAssistant(gateway('openai/gpt-6-luna'), {}, vi.fn()),
    uiMessages: [{ id: 'question', role: 'user', parts: [{ type: 'text', text: 'Hello' }] }],
    onError: describeChatError,
  });
  const answer = await response.text();
  expect(answer).toContain(explanation);
  expect(answer).not.toContain('$20.00');
});
