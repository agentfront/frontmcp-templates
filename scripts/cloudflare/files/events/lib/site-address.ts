type Environment = Partial<Record<string, string>>;

/** The address in the settings. A request never decides it, because whoever sends one can write any address into it. */
export const siteAddress = (env: Environment = process.env): string | undefined => (env.SITE_URL ? new URL(env.SITE_URL).origin : undefined);
