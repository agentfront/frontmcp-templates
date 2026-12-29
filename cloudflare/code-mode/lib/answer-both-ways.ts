import type { ListToolsResult, MCPClient } from '@ai-sdk/mcp';

import type { Question } from './questions';
import { textOf, type ScriptRun } from './tool-call';

/** What a way of answering cost. It is counted on the real calls. */
export interface Cost {
  /** Tool calls the model makes. */
  calls: number;
  /** About how many tokens the model reads: the tool list and the answers, each counted once. */
  tokens: number;
}

/** One call, and the cost once its answer is read. */
export interface Step {
  tool: string;
  input: Record<string, unknown>;
  cost: Cost;
}

interface Asking {
  client: MCPClient;
  tools: ListToolsResult['tools'];
  question: Question;
}

/** The usual rule of thumb. Lists of numbers take more tokens than this, so the usual way is counted low. */
const CHARACTERS_PER_TOKEN = 4;
const tokensOf = (text: string) => text.length / CHARACTERS_PER_TOKEN;

/** What a model reads about the tools before it answers anything. */
export const tokensOfToolList = (tools: ListToolsResult['tools']) =>
  tokensOf(JSON.stringify(tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }))));

function startCounting({ client, tools }: Asking) {
  const start: Cost = { calls: 0, tokens: tokensOfToolList(tools) };
  const steps: Step[] = [];
  const call = async <Answer>(tool: string, input: Record<string, unknown>): Promise<Answer> => {
    const result = await client.callTool({ name: tool, arguments: input });
    const text = textOf(result);
    if (result.isError) throw new Error(text);
    const { calls, tokens } = steps.at(-1)?.cost ?? start;
    steps.push({ tool, input, cost: { calls: calls + 1, tokens: tokens + tokensOf(text) } });
    return result.structuredContent as Answer;
  };
  return { start, steps, call };
}

/** The usual way: the model calls each tool, and reads each answer. */
export async function answerOneByOne(asking: Asking) {
  const { start, steps, call } = startCounting(asking);
  const answer = await asking.question.oneByOne(call);
  return { answer, start, steps, trace: [] as string[] };
}

/** Code Mode: the model searches, reads about the tools it found, and sends one script. */
export async function answerWithScript(asking: Asking) {
  const { queries, tools, script } = asking.question;
  const { start, steps, call } = startCounting(asking);
  await call('codecall.search', { queries });
  await call('codecall.describe', { toolNames: tools });
  const run = await call<ScriptRun>('codecall.execute', { script });
  if (run.status !== 'ok') throw new Error(run.error?.message ?? run.status);
  return { answer: run.result, start, steps, trace: run.trace ?? [] };
}

export type Run = Awaited<ReturnType<typeof answerOneByOne>>;
