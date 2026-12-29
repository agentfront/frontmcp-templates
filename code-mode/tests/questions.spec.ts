import type { ListToolsResult, MCPClient } from '@ai-sdk/mcp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { answerOneByOne, answerWithScript, sizeOfToolList } from '@/lib/answer-both-ways';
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
    const calls: string[] = [];
    const oneByOne = await answerOneByOne({ ...plain, question, onCall: (tool) => void calls.push(tool) });
    const script = await answerWithScript({ ...code, question });

    expect(script.answer).toEqual(oneByOne.answer);
    expect(script.trace.map((line) => /^\d+\. (\w+):/.exec(line)?.[1])).toEqual(calls);
    expect(oneByOne.cost.calls).toBe(calls.length);
    expect(script.cost.calls).toBe(3);
  });

  it('finds the tools it describes by searching for them', async () => {
    const found = await code.client.callTool({ name: 'codecall.search', arguments: { queries: question.queries } });
    for (const tool of question.tools) expect(JSON.stringify(found.structuredContent)).toContain(`"${tool}"`);
  });
});

it('a script takes three calls, and the list a model reads first is shorter', async () => {
  const costs = [];
  for (const question of questions) {
    const [oneByOne, script] = [await answerOneByOne({ ...plain, question }), await answerWithScript({ ...code, question })];
    costs.push([oneByOne.cost.calls, script.cost.calls]);
  }
  expect(code.tools).toHaveLength(7);
  expect(costs).toEqual([[19, 3], [18, 3], [1, 3]]);
  expect(sizeOfToolList(code.tools)).toBeLessThan(sizeOfToolList(plain.tools));
});
