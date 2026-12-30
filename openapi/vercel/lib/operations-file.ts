import type { ApiOperation } from './api-operations';

/** Writes `mcp/operations.ts` for the operations a visitor ticked. For this server's own three it is the file itself. */
export function writeOperationsFile(ticked: Pick<ApiOperation, 'id' | 'toolName'>[]): string {
  const hasWidget = ticked.some(({ id }) => id === 'findFreeRooms');
  const lines = ticked.map(({ id, toolName }) => `  ${id}: { name: '${toolName}'${id === 'findFreeRooms' ? ', ui: freeRoomsWidget' : ''} },`);
  return [
    "import type { ToolTransform } from '@frontmcp/adapter-openapi';",
    '',
    ...(hasWidget ? ["import { freeRoomsWidget } from './widgets/free-rooms';", ''] : []),
    '/** The operations the model may use. The rest are not tools. */',
    ...(lines.length ? ['export const operations: Record<string, ToolTransform> = {', ...lines, '};'] : ['export const operations: Record<string, ToolTransform> = {};']),
  ].join('\n');
}
