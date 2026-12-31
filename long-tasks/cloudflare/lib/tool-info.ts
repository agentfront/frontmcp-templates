import { MCP_APP_MIME_TYPE, type CallToolResult, type ListToolsResult } from '@ai-sdk/mcp';
import type { DynamicToolUIPart } from 'ai';

import type { SourceFile } from './source';

export interface ToolField {
  name: string;
  description?: string;
  kind: 'text' | 'number' | 'choice' | 'yes-no' | 'json';
  isRequired: boolean;
  choices: string[];
  examples: string[];
  pattern?: string;
}

/** What the page needs to show a tool, make a form for it and draw its widget. */
export interface ToolInfo {
  name: string;
  title: string;
  description?: string;
  fields: ToolField[];
  widgetUri?: string;
  /** The files the tool is in, if the page shows them. */
  sources?: SourceFile[];
}

interface FieldSchema {
  type?: string;
  description?: string;
  enum?: string[];
  examples?: unknown[];
  pattern?: string;
}

function kindOf(schema: FieldSchema): ToolField['kind'] {
  if (schema.enum) return 'choice';
  if (schema.type === 'string') return 'text';
  if (schema.type === 'number' || schema.type === 'integer') return 'number';
  if (schema.type === 'boolean') return 'yes-no';
  return 'json';
}

export function describeTool(tool: ListToolsResult['tools'][number]): ToolInfo {
  const properties = (tool.inputSchema.properties ?? {}) as Record<string, FieldSchema>;
  const required = (tool.inputSchema.required ?? []) as string[];
  const ui = tool._meta?.ui as { resourceUri?: string } | undefined;
  return {
    name: tool.name,
    title: tool.title ?? tool.name,
    description: tool.description,
    widgetUri: ui?.resourceUri,
    fields: Object.entries(properties).map(([name, schema]) => ({
      name,
      description: schema.description,
      kind: kindOf(schema),
      isRequired: required.includes(name),
      choices: schema.enum ?? [],
      examples: (schema.examples ?? []).map(String),
      pattern: schema.pattern,
    })),
  };
}

/** Turns what was typed in a tool's form into the arguments of the call. Empty fields are left out. */
export function readArguments(fields: ToolField[], form: FormData): Record<string, unknown> {
  const filled = fields.flatMap((field) => {
    const text = String(form.get(field.name) ?? '').trim();
    return text === '' ? [] : [[field.name, parseValue(field, text)] as const];
  });
  return Object.fromEntries(filled);
}

function parseValue(field: ToolField, text: string): unknown {
  if (field.kind === 'number') return Number(text);
  if (field.kind === 'yes-no') return text === 'yes';
  if (field.kind !== 'json') return text;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`"${field.name}" must be JSON.`);
  }
}

/** One tool call, made with the form or by the assistant, in the shape the AI SDK uses for both. */
export type ToolCall = DynamicToolUIPart;

export function startCall(tool: Pick<ToolInfo, 'name' | 'widgetUri'>, input: Record<string, unknown>): ToolCall {
  return {
    type: 'dynamic-tool',
    toolName: tool.name,
    toolCallId: crypto.randomUUID(),
    state: 'input-available',
    input,
    ...(tool.widgetUri && { toolMetadata: { app: { resourceUri: tool.widgetUri, mimeType: MCP_APP_MIME_TYPE } } }),
  };
}

export const textOf = (result?: CallToolResult) =>
  (Array.isArray(result?.content) ? result.content : []).map((part) => (part.type === 'text' ? String(part.text) : '')).join('\n');
