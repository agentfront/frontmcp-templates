import { type UIMessage } from 'ai';
import { expect, it } from 'vitest';

import { createAssistant, openAssistant } from '@/lib/assistant';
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
