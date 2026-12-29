import type { ListToolsResult, MCPClient } from '@ai-sdk/mcp';

import type { Question } from './questions';
import { textOf, type ScriptRun } from './tool-call';

/** What a way of answering cost so far. Every number is counted on the real calls. */
export interface Cost {
  /** Tool calls the model makes. */
  calls: number;
  /** Bytes of what the model reads: the tool list and the answers, as JSON in UTF-8. */
  bytes: number;
}

interface Telling {
  client: MCPClient;
  tools: ListToolsResult['tools'];
  question: Question;
  /** Runs before each call, so the drawing can show it. */
  onCall?: (tool: string, input: Record<string, unknown>, cost: Cost) => Promise<void> | void;
  onAnswer?: (cost: Cost) => void;
}

const encoder = new TextEncoder();
const sizeOf = (text: string) => encoder.encode(text).length;

/** What a model reads about the tools before it answers anything. */
export const sizeOfToolList = (tools: ListToolsResult['tools']) =>
  sizeOf(JSON.stringify(tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))));

function startCounting({ client, tools, onCall, onAnswer }: Telling) {
  const cost: Cost = { calls: 0, bytes: sizeOfToolList(tools) };
  const call = async <Answer>(name: string, input: Record<string, unknown>): Promise<Answer> => {
    cost.calls += 1;
    await onCall?.(name, input, { ...cost });
    const result = await client.callTool({ name, arguments: input });
    const text = textOf(result);
    if (result.isError) throw new Error(text);
    cost.bytes += sizeOf(text);
    onAnswer?.({ ...cost });
    return result.structuredContent as Answer;
  };
  return { cost, call };
}

/** The usual way: the model calls each tool, and reads each answer. */
export async function answerOneByOne(telling: Telling) {
  const { cost, call } = startCounting(telling);
  const answer = await telling.question.oneByOne(call);
  return { answer, cost, trace: [] as string[] };
}

/** Code Mode: the model searches, reads about the tools it found, and sends one script. */
export async function answerWithScript(telling: Telling) {
  const { queries, tools, script } = telling.question;
  const { cost, call } = startCounting(telling);
  await call('codecall.search', { queries });
  await call('codecall.describe', { toolNames: tools });
  const run = await call<ScriptRun>('codecall.execute', { script });
  if (run.status !== 'ok') throw new Error(run.error?.message ?? run.status);
  return { answer: run.result, cost, trace: run.trace ?? [] };
}
