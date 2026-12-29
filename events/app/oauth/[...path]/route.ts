import { NextResponse, type NextRequest } from 'next/server';

import { createSecret, harbourIdOf, isFromThisSite, modeOf } from '@/harbour/access';
import { giveHarbour, harbourOf } from '@/harbour/cookies';
import { handleServerRequest } from '@/mcp/server';

/** The sign-in of the MCP server. The cookie says whose harbour an AI app gets, and nothing in the request can. */
export async function GET(request: NextRequest) {
  const harbour = await harbourOf(request);
  const isPressingTheButton = request.method === 'POST' && request.nextUrl.pathname === '/oauth/callback' && isFromThisSite(request);
  if (harbour || !isPressingTheButton || modeOf() === 'password') return handleServerRequest(request, { harbour });

  // A browser that was never here gets a harbour of its own now
  const secret = createSecret();
  const response = await handleServerRequest(request, { harbour: harbourIdOf(secret) });
  const isSignedIn = response.status >= 300 && response.status < 400;
  return isSignedIn ? giveHarbour(new NextResponse(response.body, response), request, secret) : response;
}
export const POST = GET;
export const OPTIONS = GET;
