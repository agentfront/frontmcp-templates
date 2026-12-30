import { handleServerRequest } from '@/mcp/server';

/** Where an AI app reads how to sign in. */
export const GET = (request: Request) => handleServerRequest(request);
export const OPTIONS = GET;
