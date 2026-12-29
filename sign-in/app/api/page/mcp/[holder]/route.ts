import type { NextRequest } from 'next/server';

import { findHolder, keyOf } from '@/house/page-keys';
import { siteAddress } from '@/house/site-address';
import { refuse, refuseEarly } from '@/lib/answers';
import { handleServerRequest } from '@/mcp/server';

export const maxDuration = 60;

const PASSED_ON = ['accept', 'content-type', 'mcp-protocol-version', 'mcp-method', 'mcp-name', 'x-real-ip', 'x-forwarded-for'];

/** The page's way to the MCP server. It takes the key out of the cookie and puts it on the request, so no script ever sees it. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ holder: string }> }) {
  const refusal = refuseEarly(request);
  if (refusal) return refusal;
  const holder = findHolder((await params).holder);
  const token = holder && keyOf(request, holder);
  if (!token) return refuse(401, 'This page has no key for that person. Sign in first.');

  const headers = new Headers({ authorization: `Bearer ${token}` });
  for (const name of PASSED_ON) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  return handleServerRequest(new Request(`${siteAddress()}/mcp`, { method: 'POST', headers, body: await request.text() }));
}
