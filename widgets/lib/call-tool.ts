import type { CallToolResult } from '@ai-sdk/mcp';

import { connectFromBrowser } from './browser-client';
import { startCall, type ToolCall, type ToolInfo } from './tool-info';

const NO_ANSWER = 'The server did not answer. Check that it runs, then try again.';

export interface FinishedCall {
  call: ToolCall;
  milliseconds?: number;
}

/** Sends a call, and gives it back with its answer. An answer that never came is an answer too. */
export async function finishCall(call: ToolCall): Promise<FinishedCall> {
  const { type, toolName, toolCallId, toolMetadata, input } = call;
  const base = { type, toolName, toolCallId, toolMetadata, input };
  try {
    const client = await connectFromBrowser();
    const startedAt = performance.now();
    const output = await client.callTool({ name: toolName, arguments: input as Record<string, unknown> });
    return { call: { ...base, state: 'output-available', output }, milliseconds: performance.now() - startedAt };
  } catch (error) {
    console.error(error);
    return { call: { ...base, state: 'output-error', errorText: NO_ANSWER } };
  }
}

export const callTool = (tool: Pick<ToolInfo, 'name' | 'widgetUri'>, input: Record<string, unknown>) => finishCall(startCall(tool, input));

export const resultOf = (call?: ToolCall) => call?.output as CallToolResult | undefined;
export const dataOf = <Data>(call?: ToolCall) => resultOf(call)?.structuredContent as Data | undefined;
