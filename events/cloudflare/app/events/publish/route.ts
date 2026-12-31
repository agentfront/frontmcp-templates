import { handleServerRequest } from '@/mcp/server';

/** Where your own backend says that something happened. FrontMCP checks the signature. */
export const POST = (request: Request) => handleServerRequest(request);
