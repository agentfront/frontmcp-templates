import { handleServerRequest } from '@/mcp/server';

export const maxDuration = 60;

/** The MCP server. Everybody uses the same address, and the key says who asks. */
export const GET = (request: Request) => handleServerRequest(request);
export const POST = GET;
export const DELETE = GET;
export const OPTIONS = GET;
