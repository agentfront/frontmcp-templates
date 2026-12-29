import type { ListToolsResult, MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { answerOneByOne, answerWithScript, tokensOfToolList } from '@/lib/answer-both-ways';
import { listTools } from '@/lib/mcp-client';
import { questions } from '@/lib/questions';
import { connectInProcess } from '@/lib/server-tools';

interface Server {
  client: MCPClient;
  tools: ListToolsResult['tools'];
}

let code: Server;
let plain: Server;

async function connect(way: 'code' | 'plain'): Promise<Server> {
  const client = await connectInProcess(way);
  return { client, tools: await listTools(client) };
}

beforeAll(async () => {
  [code, plain] = await Promise.all([connect('code'), connect('plain')]);
});

afterAll(() => Promise.all([code.client.close(), plain.client.close()]));

describe.each(questions)('$ask', (question) => {
  it('gets the same answer from the same calls, one by one and from a script', async () => {
    const oneByOne = await answerOneByOne({ ...plain, question });
    const script = await answerWithScript({ ...code, question });

    expect(script.answer).toEqual(oneByOne.answer);
    expect(script.trace.map((line) => /^\d+\. (\w+):/.exec(line)?.[1])).toEqual(oneByOne.steps.map(({ tool }) => tool));
    expect(script.steps.map(({ tool }) => tool)).toEqual(['codecall.search', 'codecall.describe', 'codecall.execute']);
  });

  it('finds the tools it describes by searching for them', async () => {
    const found = await code.client.callTool({ name: 'codecall.search', arguments: { queries: question.queries } });
    for (const tool of question.tools) expect(JSON.stringify(found.structuredContent)).toContain(`"${tool}"`);
  });
});

it('a script takes three calls, and the model reads less than half as much', async () => {
  const calls = [];
  for (const question of questions) {
    const [oneByOne, script] = [await answerOneByOne({ ...plain, question }), await answerWithScript({ ...code, question })];
    const [plainCost, scriptCost] = [oneByOne.steps.at(-1)!.cost, script.steps.at(-1)!.cost];
    calls.push([plainCost.calls, scriptCost.calls]);
    expect(scriptCost.tokens).toBeLessThan(plainCost.tokens / 2);
  }
  expect(calls).toEqual([[19, 3], [18, 3], [24, 3]]);
  expect(tokensOfToolList(code.tools)).toBeLessThan(tokensOfToolList(plain.tools));
});
