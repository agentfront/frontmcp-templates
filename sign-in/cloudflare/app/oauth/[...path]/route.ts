import type { NextRequest } from 'next/server';

import { isWithinLimit } from '@/house/limits';
import { refuse } from '@/lib/answers';
import { handleServerRequest } from '@/mcp/server';

const COUNTED = ['/oauth/authorize', '/oauth/callback'];
/**
 * A browser must not keep these pages, show them inside another site, or tell their address to one.
 * With `no-referrer` it would also hide from this site that the form is its own, and FrontMCP refuses such a form.
 */
const PAGE_HEADERS = { 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' };

/** The sign-in of the MCP server. */
export async function GET(request: NextRequest) {
  if (COUNTED.includes(request.nextUrl.pathname) && !(await isWithinLimit('sign-in', request))) return refuse(429, 'Too many tries. Wait 15 minutes.');
  const response = await handleServerRequest(request);
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(PAGE_HEADERS)) headers.set(name, value);
  // The sign-in page has a policy of its own in it, but only a header can forbid a frame
  if (!headers.has('Content-Security-Policy')) headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return new Response(response.body, { status: response.status, headers });
}
export const POST = GET;
export const OPTIONS = GET;
