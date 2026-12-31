import { NextResponse, type NextRequest } from 'next/server';

import { createSecret, harborIdOf, isFromThisSite, modeOf } from '@/harbor/access';
import { giveHarbor, harborOf } from '@/harbor/cookies';
import { handleServerRequest } from '@/mcp/server';

/** The sign-in of the MCP server. The cookie says whose harbor an AI app gets, and nothing in the request can. */
export async function GET(request: NextRequest) {
  const harbor = await harborOf(request);
  const isPressingTheButton = request.method === 'POST' && request.nextUrl.pathname === '/oauth/callback' && isFromThisSite(request);
  if (harbor || !isPressingTheButton || modeOf() === 'password') return handleServerRequest(request, { harbor });

  // A browser that was never here gets a harbor of its own now
  const secret = createSecret();
  const response = await handleServerRequest(request, { harbor: harborIdOf(secret) });
  const isSignedIn = response.status >= 300 && response.status < 400;
  return isSignedIn ? giveHarbor(new NextResponse(response.body, response), request, secret) : response;
}
export const POST = GET;
export const OPTIONS = GET;
