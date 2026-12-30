export const REPOSITORY = 'https://github.com/agentfront/frontmcp-templates/tree/main/sign-in/vercel';
/** A deployment needs a store for its sign-ins, so the Deploy button adds Upstash Redis to the new project, and asks for one secret. */
const STORES = [{ type: 'integration', protocol: 'storage', integrationSlug: 'upstash', productSlug: 'upstash-kv' }];
const SECRET = 'At least 32 random characters, for example from: openssl rand -hex 32';
export const DEPLOY = `https://vercel.com/new/clone?project-name=frontmcp-sign-in&repository-name=frontmcp-sign-in&repository-url=${encodeURIComponent(REPOSITORY)}&env=JWT_SECRET&envDescription=${encodeURIComponent(SECRET)}&stores=${encodeURIComponent(JSON.stringify(STORES))}`;
export const DOCS = 'https://frontmcp.dev/learn';
