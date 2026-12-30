import type { CallToolResult } from '@ai-sdk/mcp';

import type { Step } from '@/bakery/kitchen';
import { toCall } from '@/lib/kitchen';
import { connectInProcess } from '@/lib/server-tools';
import { textOf } from '@/lib/tool-info';
import { handleMcpRequest } from '@/mcp/server';

export interface Answer {
  isError: boolean;
  says: string;
  data?: Record<string, unknown>;
}

/** One request, as any program could send it. */
export async function send(method: string, params: object = {}, init: RequestInit = {}) {
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });
  const response = await handleMcpRequest(new Request('http://localhost/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body, ...init }));
  const text = await response.text();
  const line = text.split('\n').find((part) => part.startsWith('data: '));
  return { status: response.status, text, answer: JSON.parse(line?.slice(6) ?? (text || '{}')) as { result?: Record<string, never>; error?: { message: string } } };
}

/** An AI app that calls tools. */
export async function openApp() {
  const client = await connectInProcess();
  const call = async (name: string, input: object): Promise<Answer> => {
    try {
      const result: CallToolResult = await client.callTool({ name, arguments: { ...input } });
      return { isError: result.isError === true, says: textOf(result), data: result.structuredContent as Record<string, unknown> | undefined };
    } catch (error) {
      return { isError: true, says: (error as Error).message };
    }
  };
  /** Makes a dough step by step, each one a call. */
  const make = async (steps: Step[]) => {
    let dough: string | undefined;
    for (const step of steps) {
      const { name, input } = toCall(step, dough);
      dough = (await call(name, input)).data?.dough as string;
    }
    return dough!;
  };
  return { client, call, make };
}

const fold: Step = { do: 'fold', times: 1 };
const fridge = (minutes: number): Step => ({ do: 'rest', place: 'fridge', minutes });

/** What `skills/bake-croissants/SKILL.md` says, step by step. */
export const RECIPE: Step[] = [{ do: 'mix', flour: 'wheat', waterGrams: 540 }, fridge(30), fold, fridge(20), fold, fridge(20), fold, fridge(20), { do: 'rest', place: 'counter', minutes: 90 }];
