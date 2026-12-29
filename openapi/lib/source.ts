import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import spec from '@/openapi.json';

import { listOperations } from './api-operations';

export interface SourceFile {
  path: string;
  code: string;
}

/** The part of openapi.json behind a tool. A tool you wrote yourself has none, so its code stays private. */
export function sourceOfTool(toolName: string): SourceFile | undefined {
  const operation = listOperations().find((candidate) => candidate.isServed && candidate.toolName === toolName);
  if (!operation) return undefined;
  const method = operation.method.toLowerCase();
  const described = (spec.paths as Record<string, Record<string, unknown>>)[operation.path]![method];
  return { path: 'openapi.json', code: JSON.stringify({ [operation.path]: { [method]: described } }, null, 2) };
}

/** The tool the page teaches, with the path to save it at. */
export function sourceOfGuide(file: string): SourceFile {
  return { path: `mcp/tools/${file}`, code: readFileSync(join(process.cwd(), 'guide', file), 'utf8').trim() };
}
