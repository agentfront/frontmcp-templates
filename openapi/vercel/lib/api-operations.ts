import spec from '@/openapi.json';
import { operations } from '@/mcp/operations';

/** One operation of openapi.json, with what the page needs to show it. */
export interface ApiOperation {
  id: string;
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  title: string;
  description: string;
  needsKey: boolean;
  toolName: string;
  /** Whether `mcp/operations.ts` names it, so it is a tool of this server. */
  isServed: boolean;
}

interface SpecOperation {
  operationId: string;
  summary: string;
  description: string;
  security?: unknown[];
}

const toSnakeCase = (id: string) => id.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

export function listOperations(): ApiOperation[] {
  const paths = Object.entries(spec.paths as Record<string, Record<string, SpecOperation>>);
  const listed = paths.flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, { operationId, summary, description, security }]) => ({
      id: operationId,
      method: method.toUpperCase() as ApiOperation['method'],
      path,
      title: summary,
      description,
      needsKey: Boolean(security?.length),
      toolName: String(operations[operationId]?.name ?? toSnakeCase(operationId)),
      isServed: operationId in operations,
    })),
  );
  return listed.sort((one, other) => Number(other.isServed) - Number(one.isServed));
}
