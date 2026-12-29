type Environment = Partial<Record<string, string>>;

/** Your own address, then the ones Vercel knows. A request never decides this: whoever sends it can write any address into it. */
export function siteAddress(env: Environment = process.env): string {
  if (env.SITE_URL) return new URL(env.SITE_URL).origin;
  const host = env.VERCEL_ENV === 'production' ? env.VERCEL_PROJECT_PRODUCTION_URL : (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL);
  return host ? `https://${host}` : `http://localhost:${env.PORT ?? 3000}`;
}

/** The id of the provider in the address it sends people back to. */
export const PROVIDER_ID = 'sign-in';

/** What you enter at your provider as the allowed return address. */
export const returnAddress = () => `${siteAddress()}/oauth/provider/${PROVIDER_ID}/callback`;

/** The same request at the address of this site, whatever address it came to. */
export function atThisSite(request: Request): Request {
  const { pathname, search } = new URL(request.url);
  const headers = new Headers(request.headers);
  for (const name of ['forwarded', 'x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-port']) headers.delete(name);
  headers.set('host', new URL(siteAddress()).host);
  return new Request(new Request(new URL(pathname + search, siteAddress()), request), { headers });
}

/** A browser says which site a request comes from. Another site can't make this one change anything (CSRF). */
export const isFromThisSite = (request: Request) => request.headers.get('origin') === siteAddress();
