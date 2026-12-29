import { handlePlainRequest } from '@/mcp/server';

export const GET = (request: Request) => handlePlainRequest(request);
export const POST = GET;
export const DELETE = GET;
export const OPTIONS = GET;
