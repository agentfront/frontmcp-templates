type Environment = Partial<Record<string, string>>;

/** The address of this site: yours, or the one Vercel knows. A request never decides it, because whoever sends one can write any address into it. */
export function siteAddress(env: Environment = process.env): string | undefined {
  if (env.SITE_URL) return new URL(env.SITE_URL).origin;
  const host = env.VERCEL_ENV === 'production' ? env.VERCEL_PROJECT_PRODUCTION_URL : (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL);
  return host ? `https://${host}` : undefined;
}
