import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

import type { Step } from '@/bakery/kitchen';
import { toCall } from '@/lib/kitchen';

export const USAGE = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

const DOUGH = /\\"dough\\":\\"([\w-]+)\\"/g;

type Prompt = { prompt: unknown; tools?: { name: string }[] };

/** A made-up model that bakes these steps, and opens the recipe first when it has a tool for it. */
export function bakerModel(steps: Step[], dialCelsius: number, minutes: number) {
  const next = ({ prompt, tools }: Prompt) => {
    const talk = JSON.stringify(prompt);
    const made = [...talk.matchAll(DOUGH)].map((match) => match[1]!);
    const hasRecipe = tools?.some(({ name }) => name === 'open_recipe');
    if (talk.includes('Out of the oven')) return undefined;
    if (hasRecipe && !talk.includes('# Croissants')) return { name: 'open_recipe', input: { recipe: 'bake-croissants' } };
    const count = talk.split('"type":"tool-call"').length - 1 - (hasRecipe ? 1 : 0);
    return count < steps.length ? toCall(steps[count]!, made.at(-1)) : { name: 'bake', input: { dough: made.at(-1), dialCelsius, minutes } };
  };
  return new MockLanguageModelV4({
    doGenerate: async (options) => {
      const call = next(options as Prompt);
      const content = call ? [{ type: 'tool-call' as const, toolCallId: crypto.randomUUID(), toolName: call.name, input: JSON.stringify(call.input) }] : [{ type: 'text' as const, text: 'Here you are.' }];
      return { content, finishReason: { unified: call ? ('tool-calls' as const) : ('stop' as const), raw: undefined }, usage: USAGE, warnings: [] };
    },
  });
}

/** A model that never stops calling the same tool. */
export function endlessModel(name: string, input: object) {
  let calls = 0;
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'tool-call', toolCallId: `call-${++calls}`, toolName: name, input: JSON.stringify(input) },
          { type: 'finish', finishReason: { unified: 'tool-calls', raw: undefined }, usage: USAGE },
        ],
      }),
    }),
  });
}
