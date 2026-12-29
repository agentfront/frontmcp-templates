import type { CallToolResult } from '@ai-sdk/mcp';
import type { DynamicToolUIPart } from 'ai';

/** One tool call, made on the page or by the assistant, in the shape the AI SDK uses for both. */
export type ToolCall = DynamicToolUIPart;

export const startCall = (toolName: string, input: Record<string, unknown>): ToolCall => ({
  type: 'dynamic-tool',
  toolName,
  toolCallId: crypto.randomUUID(),
  state: 'input-available',
  input,
});

/** What `codecall.execute` answers. */
export interface ScriptRun {
  status: string;
  result?: unknown;
  error?: { message: string };
  /** One line for each call the script made. */
  trace?: string[];
}

export const textOf = (result: CallToolResult) =>
  (Array.isArray(result.content) ? result.content : []).map((part) => (part.type === 'text' ? String(part.text) : '')).join('\n');

/** The script's run, when the call was one and it has an answer. */
export function readRun(call: ToolCall | undefined): ScriptRun | undefined {
  const result = call?.output as CallToolResult | undefined;
  const isScript = call?.toolName.replace('_', '.') === 'codecall.execute';
  return isScript && result && !result.isError ? (result.structuredContent as ScriptRun) : undefined;
}
