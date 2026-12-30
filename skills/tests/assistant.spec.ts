import { createAgentUIStreamResponse, createGateway, type UIMessage } from 'ai';
import { expect, it } from 'vitest';

import { createAssistant, openAssistant } from '@/lib/assistant';
import { describeChatError } from '@/lib/chat-error';
import { connectInProcess } from '@/lib/server-tools';
import { withoutOldSteps } from '@/lib/switchable-transport';

import { endlessModel } from './helpers/model';

it('stops a model that never stops calling tools, so one question has a highest price', async () => {
  const model = endlessModel('bake', { dough: 'made-up', dialCelsius: 170, minutes: 18 });
  const client = await connectInProcess();
  const { steps } = await (await openAssistant(model, client)).stream({ prompt: 'Bake croissants.' });

  expect(await steps).toHaveLength(18);
  expect(JSON.stringify((await steps)[0]?.toolResults)).toContain('This is not a dough from this kitchen');
  expect(model.doStreamCalls[0]?.maxOutputTokens).toBe(1200);
  await client.close();
});

it('knows about the recipes only from the server', async () => {
  const model = endlessModel('open_recipe', { recipe: 'bake-croissants' });
  const client = await connectInProcess();
  await (await (await openAssistant(model, client)).stream({ prompt: 'Hello' })).steps;
  const [system] = model.doStreamCalls[0]!.prompt;
  expect(system!.content).toContain(client.instructions);
  expect(String(system!.content).replace(client.instructions!, '')).not.toMatch(/recipe|bake|skill|oven/i);
  await client.close();
});

it('leaves out the steps of older breads, and messages that are empty without them', () => {
  const tool = { type: 'dynamic-tool', toolName: 'bake', toolCallId: '1', state: 'output-available', input: {}, output: {} } as const;
  const messages: UIMessage[] = [
    { id: '1', role: 'user', parts: [{ type: 'text', text: 'Bake' }] },
    { id: '2', role: 'assistant', parts: [{ type: 'step-start' }, tool, { type: 'text', text: 'Done' }] },
    { id: '3', role: 'assistant', parts: [tool] },
  ];
  expect(withoutOldSteps(messages)).toEqual([messages[0], { id: '2', role: 'assistant', parts: [{ type: 'text', text: 'Done' }] }]);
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
