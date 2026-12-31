import { handleServerRequest } from '@/mcp/server';

/** The MCP server. Everybody uses the same address, and the sign-in says whose harbor it is. */
export const GET = (request: Request) => handleServerRequest(request);
export const POST = GET;
export const DELETE = GET;
export const OPTIONS = GET;
