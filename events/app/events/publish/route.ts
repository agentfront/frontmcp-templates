import { handleServerRequest } from '@/mcp/server';

export const maxDuration = 60;

/** Where your own backend says that something happened. FrontMCP checks the signature. */
export const POST = (request: Request) => handleServerRequest(request);
